import { apiErrorFromResponse, isFinalApiError, safeParseJson } from './studioApiError';
import {
  DarkroomAdjustments,
  DEFAULT_DARKROOM,
  ProviderApiKeys,
  StudioImageItem,
} from '../types/studio';

export interface PhotoCritiqueReport {
  overallScore: number; // 0..10
  exposureScore: number;
  colorScore: number;
  sharpnessScore: number;
  usedVisionAi: boolean;
  headlineNo: string;
  strengthsNo: string[];
  improvementsNo: string[];
  recommendedDarkroom: DarkroomAdjustments;
  darkroomSummaryNo: string;
  suggestedKontextPromptNo: string;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('/')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Kunne ikke lese bilde for analyse'));
    img.src = src;
  });
}

/**
 * Analyserer ekte pikseldata (eksponering, skyggegroing, høylys, fargestikk og skarphet)
 * kombinert med valgfri Multimodal Vision AI (Gemini 2.0 Flash / GPT-4o-mini).
 */
export async function analyzeImageWithDirector(
  item: StudioImageItem,
  apiKeys: ProviderApiKeys
): Promise<PhotoCritiqueReport> {
  const img = await loadImage(item.imageUrl);
  const sampleSize = 240;
  const c = document.createElement('canvas');
  c.width = sampleSize;
  c.height = sampleSize;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0, sampleSize, sampleSize);

  const { data } = ctx.getImageData(0, 0, sampleSize, sampleSize);
  const lumValues: number[] = [];
  let sumR = 0;
  let sumB = 0;
  let darkClip = 0;
  let brightClip = 0;
  const totalPx = sampleSize * sampleSize;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    lumValues.push(lum);
    sumR += r;
    sumB += b;
    if (lum < 16) darkClip++;
    if (lum > 242) brightClip++;
  }

  // Beregn lokal kant-skarphet (gradient-energi i sentrum)
  let edgeSum = 0;
  let edgeCount = 0;
  for (let y = 40; y < sampleSize - 40; y += 2) {
    for (let x = 40; x < sampleSize - 40; x += 2) {
      const idx = (y * sampleSize + x) * 4;
      const idxRight = (y * sampleSize + (x + 1)) * 4;
      const idxDown = ((y + 1) * sampleSize + x) * 4;
      const diff =
        Math.abs(data[idx] - data[idxRight]) +
        Math.abs(data[idx + 1] - data[idxDown + 1]);
      edgeSum += diff;
      edgeCount++;
    }
  }

  lumValues.sort((a, b) => a - b);
  const avgLumPct = Math.round(
    (lumValues.reduce((a, b) => a + b, 0) / totalPx / 255) * 100
  );
  const p5 = lumValues[Math.floor(totalPx * 0.05)];
  const p95 = lumValues[Math.floor(totalPx * 0.95)];
  const dynamicSpread = p95 - p5;
  const warmthDiff = (sumR - sumB) / totalPx; // positiv = varm, negativ = kjølig
  const avgEdge = edgeSum / Math.max(1, edgeCount);

  // Kalkuler eksakte Mørkeroms-forbedringer ut fra målt optikk!
  const recommendedDarkroom: DarkroomAdjustments = {
    ...DEFAULT_DARKROOM,
    ...(item.darkroom || {}),
  };
  const strengthsNo: string[] = [];
  const improvementsNo: string[] = [];
  const darkroomNotes: string[] = [];

  // 1. Eksponering
  let exposureScore = 9.3;
  if (avgLumPct < 36) {
    exposureScore = 7.9;
    const boost = Math.min(20, Math.round((44 - avgLumPct) * 0.9));
    recommendedDarkroom.exposure = boost;
    improvementsNo.push(
      `Mellomtonene er litt mørke (snittlysstyrke ${avgLumPct} %) – et løft på +${boost} i eksponering åpner opp detaljer i skygger og ansikt.`
    );
    darkroomNotes.push(`+${boost} eksponering`);
  } else if (avgLumPct > 72 || brightClip / totalPx > 0.08) {
    exposureScore = 8.1;
    recommendedDarkroom.exposure = -10;
    improvementsNo.push(
      `Høylysene er svært lyse (${avgLumPct} % snittlys) – demper eksponeringen med -10 for mer tegning i lyse flater.`
    );
    darkroomNotes.push(`-10 eksponering`);
  } else {
    strengthsNo.push(
      `Velbalansert eksponering (${avgLumPct} % snittlysstyrke) med god tegning i både lys og skygge.`
    );
  }

  // 2. Kontrast & Dynamikk
  if (dynamicSpread < 135) {
    recommendedDarkroom.contrast = 14;
    improvementsNo.push(
      'Litt flatt toneomfang mellom mørkeste og lyseste parti – økt mikro-kontrast (+14) gir bildet mer «smell».'
    );
    darkroomNotes.push('+14 kontrast');
  } else {
    strengthsNo.push('Rikt dynamisk kontrastomfang som gir god dybdefølelse.');
    recommendedDarkroom.contrast = 5;
  }

  // 3. Fargebalanse
  let colorScore = 9.2;
  if (warmthDiff < -18 && item.genre === 'portrait') {
    colorScore = 8.3;
    recommendedDarkroom.warmth = 12;
    recommendedDarkroom.lutId = 'portra-400';
    improvementsNo.push(
      'Fargetemperaturen er litt kjølig for hudtoner – +12 varme og Kodak Portra-profil gir lunere og mer levende hud.'
    );
    darkroomNotes.push('+12 fargevarme (Portra 400)');
  } else if (warmthDiff > 34) {
    colorScore = 8.4;
    recommendedDarkroom.warmth = -10;
    improvementsNo.push(
      'Bildet har et ganske kraftig gult/oransje fargestikk – -10 kjøligere hvitbalanse gir renere hvittoner.'
    );
    darkroomNotes.push('-10 hvitbalanse');
  } else {
    strengthsNo.push('Harmonisk fargebalanse uten unaturlig fargestikk.');
  }

  // 4. Skarphet
  let sharpnessScore = 9.4;
  if (avgEdge < 14) {
    sharpnessScore = 8.2;
    recommendedDarkroom.sharpness = 34;
    improvementsNo.push(
      'Fin-detaljene kan fremheves mer – +34 optisk skarphet løfter øyne, teksturer og linjer.'
    );
    darkroomNotes.push('+34 detaljskarphet');
  } else {
    strengthsNo.push('Høy detaljskarphet og tydelig mikro-tekstur i motivet.');
    recommendedDarkroom.sharpness = 18;
  }

  let suggestedKontextPromptNo =
    avgLumPct < 38
      ? 'Legg på mykt, flatterende utfyllingslys forfra på hovedmotivet og gi klarere dybde i bakgrunnen mens motivet og ansiktet beholdes helt uendret'
      : item.genre === 'portrait'
        ? 'Forbedre til mykt redaksjonelt portrettlys med ekstra klarhet i øynene og roligere uskarp bakgrunn mens personens ansikt beholdes helt uendret'
        : 'Forbedre lysbrytning, materialdetaljer og atmosfærisk dybde mens komposisjonen og hovedmotivet beholdes uendret';

  let headlineNo =
    improvementsNo.length === 0
      ? 'Teknisk meget sterkt bilde med balansert lys, god skarphet og naturlige toner!'
      : 'Godt utgangspunkt – vi fant konkrete lys- og detaljgrep som løfter bildet ett hakk videre.';

  // Valgfritt: Berik med Multimodal Vision LLM på server hvis Gemini/OpenAI-nøkkel er satt!
  let usedVisionAi = false;
  const smallDataUrl = c.toDataURL('image/jpeg', 0.85);
  try {
    const res = await fetch('/api/critic', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        imageDataUrl: smallDataUrl,
        originalPrompt: item.promptNo,
        genre: item.genre,
        geminiKey: apiKeys.geminiKey,
        openaiKey: apiKeys.openaiKey,
        accessPin: apiKeys.accessPin,
      }),
    });
    if (!res.ok) {
      const apiErr = apiErrorFromResponse(res, safeParseJson(await res.text()), '/api/critic');
      if (isFinalApiError(apiErr)) throw apiErr;
    }
    if (res.ok) {
      const vData = (await res.json()) as {
        ok?: boolean;
        usedVisionLlm?: boolean;
        headlineNo?: string;
        strengthsNo?: string[];
        improvementsNo?: string[];
        suggestedKontextPromptNo?: string;
      };
      if (vData.ok && vData.usedVisionLlm) {
        usedVisionAi = true;
        if (vData.headlineNo) headlineNo = vData.headlineNo;
        if (vData.strengthsNo?.length) {
          strengthsNo.unshift(...vData.strengthsNo.slice(0, 2));
        }
        if (vData.improvementsNo?.length) {
          improvementsNo.unshift(...vData.improvementsNo.slice(0, 2));
        }
        if (vData.suggestedKontextPromptNo) {
          suggestedKontextPromptNo = vData.suggestedKontextPromptNo;
        }
      }
    }
  } catch (e) {
    if (isFinalApiError(e)) throw e;
    // Bruk vår presise optiske piksel-rapport
  }

  const overallScore = Number(
    ((exposureScore + colorScore + sharpnessScore) / 3).toFixed(1)
  );

  return {
    overallScore,
    exposureScore: Number(exposureScore.toFixed(1)),
    colorScore: Number(colorScore.toFixed(1)),
    sharpnessScore: Number(sharpnessScore.toFixed(1)),
    usedVisionAi,
    headlineNo,
    strengthsNo: strengthsNo.slice(0, 3),
    improvementsNo:
      improvementsNo.length > 0
        ? improvementsNo.slice(0, 3)
        : ['Prøv gjerne 2x/4K oppskalering i Mørkerommet for maksimal utskriftskvalitet.'],
    recommendedDarkroom,
    darkroomSummaryNo:
      darkroomNotes.length > 0
        ? darkroomNotes.join(' · ')
        : 'Lett mikro-kontrast (+5) og finskarphet (+18)',
    suggestedKontextPromptNo,
  };
}
