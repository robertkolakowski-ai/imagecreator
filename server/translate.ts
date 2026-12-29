import {
  detectPromptLanguage,
  enrichNorwegianLandmarks,
  fixNorwegianAnimals,
  translateNorwegianConceptToStudioEnglish,
} from '../agents/studio-graph/dictionary';

/**
 * Fjerner norske "kommando-fraser" i starten av prompten (f.eks. "lag et bilde av ...")
 * slik at bilde-AI-en fokuserer 100 % på selve motivet.
 */
export function stripNorwegianCommandPrefix(input: string): string {
  return input
    .trim()
    .replace(
      /^(kan\s+du\s+)?(vær\s+så\s+snill\s+og\s+)?(lage?|generere?|tegne?|vise?|skape?|male?|ta)(\s+meg)?(\s+(et|en|ei))?(\s+(flott|fint|kult|nydelig|realistisk|fotorealistisk|skarpt))?(\s+(bilde|foto|fotografi|illustrasjon|maleri|portrett|design))?\s+(av|med|fra|over)\s+/iu,
      ''
    )
    .replace(/^(et|en|ei)\s+(bilde|foto|fotografi)\s+(av|fra|med)\s+/iu, '')
    .trim();
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 3500): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 ImageCreatorStudio/1.4',
        Accept: 'application/json',
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Oversetter enhver norsk beskrivelse (f.eks. "ung dame foran operaen i oslo")
 * til presis engelsk OG beriker norske landemerker med visuell arkitektur/geografi.
 * Bevarer sitert tekst ("...") uendret for logoer/skilt.
 */
export async function translateNorwegianSubjectServer(rawPrompt: string): Promise<string> {
  return (await translateNorwegianSubjectWithStatus(rawPrompt)).text;
}

/** Som over, men sier også om en ekte oversetter svarte. */
export async function translateNorwegianSubjectWithStatus(
  rawPrompt: string
): Promise<{ text: string; translated: boolean }> {
  const stripped = stripNorwegianCommandPrefix(rawPrompt);
  if (!stripped) return { text: 'scenic Norwegian landscape', translated: true };

  const lang = detectPromptLanguage(rawPrompt);
  if (lang === 'en') {
    return { text: enrichNorwegianLandmarks(stripped, rawPrompt), translated: true };
  }

  // Beskytt eksakt sitert tekst for skilt / logoer
  const quotes: string[] = [];
  const masked = stripped.replace(/(«[^»]+»|"[^"]+"|'[^']+')/g, (m) => {
    quotes.push(m.replace(/[«»]/g, '"'));
    return `__Q${quotes.length - 1}__`;
  });

  const finalize = (englishText: string) => {
    const withLandmarks = enrichNorwegianLandmarks(fixNorwegianAnimals(englishText, rawPrompt), rawPrompt);
    return withLandmarks.replace(/__Q(\d+)__/gi, (_, i) => quotes[Number(i)] ?? '');
  };

  // 1. Primær: Rask, nøkkelfri oversettelse som dekker hele det norske språket
  try {
    const gtxUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=no&tl=en&dt=t&q=${encodeURIComponent(
      masked
    )}`;
    const data = (await fetchJsonWithTimeout(gtxUrl, 3200)) as unknown[];
    if (Array.isArray(data) && Array.isArray(data[0])) {
      const joined = (data[0] as unknown[])
        .map((seg) => (Array.isArray(seg) && typeof seg[0] === 'string' ? seg[0] : ''))
        .join('')
        .trim();
      if (joined.length > 1) {
        return { text: finalize(joined), translated: true };
      }
    }
  } catch {
    // Gå videre til sekundær oversetter
  }

  // 2. Sekundær: MyMemory gratis oversettelses-API
  try {
    const mmUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
      masked
    )}&langpair=no|en`;
    const mmData = (await fetchJsonWithTimeout(mmUrl, 3500)) as {
      responseData?: { translatedText?: string };
    };
    const txt = mmData?.responseData?.translatedText?.trim();
    if (txt && txt.length > 1 && !txt.includes('MYMEMORY WARNING')) {
      return { text: finalize(txt), translated: true };
    }
  } catch {
    // Gå videre til lokalt leksikon
  }

  // 3. Offline fallback: Lokalt visuelt leksikon + landemerkeberikelse
  return { text: finalize(translateNorwegianConceptToStudioEnglish(masked)), translated: false };
}
