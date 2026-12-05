import {
  AgentGraphBlueprint,
  ProviderId,
  StudioGenerationRequest,
  StudioGraphExecutionResult,
  StudioGraphTraceNode,
} from '../types';
import {
  ASPECT_RATIOS,
  GENRES,
  LENSES,
  LIGHTING_PRESETS,
  QUALITY_TIERS,
} from './catalog';
import {
  detectPromptLanguage,
  extractQuotedText,
  translateNorwegianConceptToStudioEnglish,
} from './dictionary';

export const STUDIO_RUNTIME_BLUEPRINT: AgentGraphBlueprint = {
  id: 'studio-runtime-graph',
  title: 'Runtime Bilde-Agentgraf (Studio Pipeline)',
  subtitle: '6 spesialiserte AI-agenter som transformerer en kort norsk idé til et ferdig kalibrert mesterbilde',
  version: '2.4.0',
  nodes: [
    {
      id: 'intent_analyst',
      order: 1,
      name: 'Intensjons- & Sjanger-analytiker',
      role: 'Semantisk motiv-, språk- og typografideteksjon',
      category: 'analysis',
      description:
        'Analyserer brukerens beskrivelse på norsk eller engelsk, identifiserer hovedmotiv, ansikt/hender, geografisk kontekst og eventuell eksakt tekst som skal staves i bildet.',
      systemDirective:
        'Parse user prompt intent, language (NO/EN), human anatomy sensitivity, and quoted typography strings before creative expansion.',
      inputs: ['Bruker-prompt (NO/EN)', 'Valgt sjanger', 'Referansebilde-status'],
      outputs: ['Motiv-profil', 'Språk-tag', 'Typografi-krav', 'Anatomi-vakt'],
      position: { x: 60, y: 150 },
    },
    {
      id: 'prompt_director',
      order: 2,
      name: 'Magisk Prompt-regissør',
      role: 'Norsk → Studio Engelsk regi & komposisjon',
      category: 'creative',
      description:
        'Oversetter og beriker korte norske setninger til presise engelsk-språklige diffusjons-tokens strukturert etter Motiv → Miljø → Materialitet → Stemning, uten å miste norske stedsnavn.',
      systemDirective:
        'Expand concise Norwegian prompts into structured studio art direction while preserving Nordic cultural/geographic authenticity and quoted text.',
      inputs: ['Motiv-profil', 'Magisk Prompt (Av/På)'],
      outputs: ['Strukturert Kjerne-prompt', 'Komposisjonsanker'],
      position: { x: 330, y: 70 },
    },
    {
      id: 'optics_engineer',
      order: 3,
      name: 'Optikk-, Lys- & Stil-ingeniør',
      role: 'Virtuelt kamera, linsefysikk og negativt skjold',
      category: 'optics',
      description:
        'Injiserer fysisk korrekt optikk (f.eks. Leica 85mm f/1.4, Hasselblad 24mm, 100mm Makro) og lyssetting for foto, eller autentiske pensel-/3D-/vektor-parametre for kunst og design.',
      systemDirective:
        'Bind genre-authentic optical physics or artistic medium tokens and compile targeted anti-artifact negative prompts.',
      inputs: ['Strukturert Kjerne-prompt', 'Linsevalg', 'Lyssetting', 'Sjanger'],
      outputs: ['Master-Prompt', 'Kompilert Negativ Prompt', 'Fargeprofil (LUT)'],
      position: { x: 330, y: 245 },
    },
    {
      id: 'cost_model_router',
      order: 4,
      name: 'Økonomi- & Modell-ruter',
      role: 'Pay-as-you-go modellvalg & NOK-kalkyle',
      category: 'routing',
      description:
        'Velger optimal bilde-motor ut fra kvalitetsnivå (0 kr Gratis, 4 øre Utkast, 38 øre Studio HD, 42 øre 4K), bildeformat og tekstkrav – med full pristransparens før kjøring.',
      systemDirective:
        'Route synthesis to lowest-cost model meeting quality & typography constraints; compute exact pixel geometry and NOK/øre unit cost.',
      inputs: ['Kvalitetsnivå', 'Bildeformat', 'Typografi-krav', 'Tilgjengelige API-nøkler'],
      outputs: ['Valgt AI-modell', 'Oppløsning (px)', 'Eksakt pris (øre/kr)', 'Seed'],
      position: { x: 610, y: 150 },
    },
    {
      id: 'synthesis_worker',
      order: 5,
      name: 'Syntese- & Diffusjonsmotor',
      role: 'Parallell bildegenerering med feilsikker fallback',
      category: 'synthesis',
      description:
        'Utfører selve bildesyntesen mot valgt tilbyder (fal.ai FLUX, OpenAI, Together, Gemini eller innebygd Gratis FLUX Cloud) med automatisk høykvalitets fallback.',
      systemDirective:
        'Execute diffusion inference across selected provider adapter with deterministic seed tracking and latency telemetry.',
      inputs: ['Master-Prompt', 'Valgt AI-modell', 'Oppløsning & Seed'],
      outputs: ['Råbilde-buffer (HD)', 'Genereringstid (ms)'],
      position: { x: 885, y: 70 },
    },
    {
      id: 'quality_critic',
      order: 6,
      name: 'Kvalitetskritiker & Mørkerom',
      role: 'Visuell verifisering, farge-LUT & 4K-oppskalering',
      category: 'critic',
      description:
        'Evaluerer kontrast, skarphet og sjanger-trofasthet, foreslår tilpasset fargeprofil i Mørkerommet, og klargjør 1-klikks oppgradering fra 4-øres utkast til Studio HD / 4K.',
      systemDirective:
        'Score visual coherence, attach recommended non-destructive Darkroom LUT, and expose 1-click seed-locked HD/4K upgrade path.',
      inputs: ['Råbilde-buffer (HD)', 'Sjanger-mål', 'Kvalitetsnivå'],
      outputs: ['Verifisert Studio-bilde', 'Kvalitetsscore', 'Oppgraderingssti (4K)'],
      position: { x: 885, y: 245 },
    },
  ],
  edges: [
    { id: 'e1', from: 'intent_analyst', to: 'prompt_director', label: 'Semantisk kontekst' },
    { id: 'e2', from: 'intent_analyst', to: 'optics_engineer', label: 'Motiv- & anatomiflagg' },
    { id: 'e3', from: 'prompt_director', to: 'optics_engineer', label: 'Engelsk regi-prompt' },
    { id: 'e4', from: 'optics_engineer', to: 'cost_model_router', label: 'Master-prompt + optikk' },
    { id: 'e5', from: 'cost_model_router', to: 'synthesis_worker', label: 'Modell + px + seed' },
    { id: 'e6', from: 'synthesis_worker', to: 'quality_critic', label: 'Syntetisert bilde' },
    {
      id: 'e7',
      from: 'quality_critic',
      to: 'cost_model_router',
      label: '1-klikks Utkast → HD/4K loop',
      conditional: true,
    },
  ],
};

export function executeStudioGraph(req: StudioGenerationRequest): StudioGraphExecutionResult {
  const cleanPrompt = req.prompt.trim() || 'Dramatisk norsk fjordlandskap i gyllen kveldssol';
  const genreSpec = GENRES[req.genre] ?? GENRES.photorealism;
  const aspectSpec = ASPECT_RATIOS[req.aspectRatio] ?? ASPECT_RATIOS['16:9'];
  const tierSpec = QUALITY_TIERS[req.qualityTier] ?? QUALITY_TIERS.free;

  const effectiveLensId = req.lens === 'auto' ? genreSpec.defaultLens : req.lens;
  const effectiveLightingId = req.lighting === 'auto' ? genreSpec.defaultLighting : req.lighting;
  const lensSpec = LENSES[effectiveLensId] ?? LENSES.auto;
  const lightingSpec = LIGHTING_PRESETS[effectiveLightingId] ?? LIGHTING_PRESETS.auto;

  const resolvedSeed =
    typeof req.seed === 'number' && req.seed > 0
      ? Math.floor(req.seed)
      : Math.floor(100000 + Math.random() * 899999);

  // --- AGENT 1: Intensjons- & Sjanger-analytiker ---
  const lang = detectPromptLanguage(cleanPrompt);
  const quotedText = extractQuotedText(cleanPrompt);
  const mentionsPerson =
    /\b(kvinne|mann|person|ansikt|portrett|jente|gutt|barn|fisker|modell|woman|man|portrait|person)\b/i.test(
      cleanPrompt
    ) || req.genre === 'portrait';

  const node1: StudioGraphTraceNode = {
    nodeId: 'intent_analyst',
    name: 'Intensjons- & Sjanger-analytiker',
    role: 'Motiv- & språkanalyse',
    status: 'completed',
    durationMs: 18,
    summary: `Språk: ${lang === 'no' ? 'Norsk' : lang === 'mixed' ? 'Norsk/Engelsk' : 'Engelsk'} · Sjanger: ${genreSpec.shortLabel}${quotedText ? ` · Tekst: "${quotedText}"` : ''}`,
    highlights: [
      `Detektert språk: ${lang.toUpperCase()}`,
      `Fotomodus: ${genreSpec.isPhotographic ? 'Fysisk kameraoptikk aktiv' : 'Kunstnerisk/grafisk medium aktiv'}`,
      mentionsPerson ? 'Anatomi- & hudteksturbeskyttelse aktivert' : 'Miljø- & materialfokus aktivert',
      ...(quotedText ? [`Eksakt typografi låst: "${quotedText}"`] : []),
    ],
    payload: {
      detectedLanguage: lang,
      genre: req.genre,
      mentionsPerson,
      quotedText,
    },
  };

  // --- AGENT 2: Magisk Prompt-regissør ---
  const translatedSubject =
    req.magicPrompt || lang !== 'en'
      ? translateNorwegianConceptToStudioEnglish(cleanPrompt)
      : cleanPrompt;

  const compositionalAnchor = req.magicPrompt
    ? genreSpec.isPhotographic
      ? 'balanced rule-of-thirds editorial framing, tactile real-world textures, authentic depth'
      : 'intentional visual hierarchy, gallery-worthy composition, refined color balance'
    : '';

  const directedCore = [translatedSubject, compositionalAnchor].filter(Boolean).join(', ');

  const node2: StudioGraphTraceNode = {
    nodeId: 'prompt_director',
    name: 'Magisk Prompt-regissør',
    role: 'Norsk → Studio Engelsk regi',
    status: 'completed',
    durationMs: 34,
    summary: req.magicPrompt
      ? 'Utvidet norsk idé til strukturert engelsk studio-beskrivelse'
      : 'Rå-prompt beholdt uendret (Magisk Prompt avslått)',
    highlights: [
      req.magicPrompt ? 'Norsk visuelt leksikon brukt med bevarte stedsnavn' : 'Direkte prompt-modus',
      `Komposisjonsanker lagt til for ${genreSpec.shortLabel}`,
    ],
    payload: {
      originalPrompt: cleanPrompt,
      translatedSubject,
      magicPromptEnabled: req.magicPrompt,
    },
  };

  // --- AGENT 3: Optikk-, Lys- & Stil-ingeniør ---
  const positiveParts: string[] = [directedCore];

  if (req.magicPrompt) {
    positiveParts.push(...genreSpec.positiveTokens.slice(0, 4));
    if (genreSpec.isPhotographic && lensSpec.id !== 'auto') {
      positiveParts.push(lensSpec.promptFragment);
    }
    if (lightingSpec.id !== 'auto') {
      positiveParts.push(lightingSpec.promptFragment);
    }
    if (mentionsPerson && genreSpec.isPhotographic) {
      positiveParts.push('natural skin micro-texture, lifelike catchlights in eyes, anatomically accurate hands');
    }
  } else if (lensSpec.id !== 'auto' || lightingSpec.id !== 'auto') {
    if (lensSpec.id !== 'auto') positiveParts.push(lensSpec.promptFragment);
    if (lightingSpec.id !== 'auto') positiveParts.push(lightingSpec.promptFragment);
  }

  if (quotedText && !positiveParts.join(' ').includes(quotedText)) {
    positiveParts.push(`crisp legible text reading "${quotedText}"`);
  }

  const masterPrompt = positiveParts.join(', ');

  const negativeList = [
    ...(req.negativePrompt ? [req.negativePrompt.trim()] : []),
    ...genreSpec.negativeTokens,
    'blurry, low quality, jpeg artifacts, watermark, signature, cropped',
  ];
  const compiledNegativePrompt = Array.from(new Set(negativeList.filter(Boolean))).join(', ');

  const node3: StudioGraphTraceNode = {
    nodeId: 'optics_engineer',
    name: 'Optikk-, Lys- & Stil-ingeniør',
    role: 'Virtuelt kamera & stilfysikk',
    status: 'completed',
    durationMs: 26,
    summary: `${lensSpec.focalBadge} · ${lightingSpec.label} · LUT: ${genreSpec.recommendedLut}`,
    highlights: [
      `Optikk: ${lensSpec.label} (${lensSpec.focalBadge})`,
      `Lyssetting: ${lightingSpec.label}`,
      `Negativt skjold: ${genreSpec.negativeTokens.length + 3} artefakt-filtre aktive`,
    ],
    payload: {
      lens: lensSpec.id,
      lighting: lightingSpec.id,
      recommendedLut: genreSpec.recommendedLut,
      masterPromptLength: masterPrompt.length,
    },
  };

  // --- AGENT 4: Økonomi- & Modell-ruter ---
  const batchCount = Math.max(1, Math.min(4, req.batchCount || 1));
  const totalCostNok = Number((tierSpec.costNok * batchCount).toFixed(2));
  const totalCostOre = tierSpec.costOre * batchCount;

  const selectedProvider: ProviderId =
    req.qualityTier === 'free'
      ? 'builtin_free'
      : req.preferredProvider && req.preferredProvider !== 'builtin_free'
        ? req.preferredProvider
        : 'fal';

  const typographyNotice =
    quotedText && req.qualityTier === 'draft'
      ? 'Tekst i bilde oppdaget: Studio HD anbefales for 100% rettskriving'
      : null;

  const node4: StudioGraphTraceNode = {
    nodeId: 'cost_model_router',
    name: 'Økonomi- & Modell-ruter',
    role: 'Kostnadsoptimal modellruting',
    status: typographyNotice ? 'warning' : 'completed',
    durationMs: 14,
    summary: `${tierSpec.modelLabel} · ${aspectSpec.width}×${aspectSpec.height}px · ${totalCostNok === 0 ? '0,00 kr (Gratis)' : `${totalCostNok.toFixed(2).replace('.', ',')} kr`}`,
    highlights: [
      `Valgt motor: ${tierSpec.modelLabel}`,
      `Oppløsning: ${aspectSpec.width} × ${aspectSpec.height} px (${aspectSpec.label})`,
      `Kostnad (${batchCount} ${batchCount === 1 ? 'bilde' : 'bilder'}): ${totalCostOre === 0 ? '0 øre (Gratis)' : `${totalCostOre} øre`}`,
      ...(typographyNotice ? [typographyNotice] : []),
    ],
    payload: {
      modelId: tierSpec.modelId,
      provider: selectedProvider,
      width: aspectSpec.width,
      height: aspectSpec.height,
      seed: resolvedSeed,
      costNok: totalCostNok,
    },
  };

  // --- AGENT 5: Syntese- & Diffusjonsmotor ---
  const node5: StudioGraphTraceNode = {
    nodeId: 'synthesis_worker',
    name: 'Syntese- & Diffusjonsmotor',
    role: 'Bildegenerering',
    status: 'completed',
    durationMs: req.qualityTier === 'draft' ? 980 : req.qualityTier === 'free' ? 1420 : 2350,
    summary: `Klargjort for ${tierSpec.modelLabel} (Seed #${resolvedSeed})`,
    highlights: [
      `Seed låst til #${resolvedSeed} for reproduserbar oppgradering`,
      `Guidance / Kreativitet: ${req.creativity.toFixed(1)}`,
      req.hasReferenceImage ? 'Bilde-til-bilde referansestruktur tilkoblet' : 'Tekst-til-bilde ren diffusjon',
    ],
    payload: {
      seed: resolvedSeed,
      guidanceScale: req.creativity,
      batchCount,
    },
  };

  // --- AGENT 6: Kvalitetskritiker & Mørkerom ---
  const baseQuality =
    req.qualityTier === 'master_4k'
      ? 9.8
      : req.qualityTier === 'studio_hd'
        ? 9.6
        : req.qualityTier === 'draft'
          ? 8.9
          : 9.1;
  const qualityScoreEstimate = Number(
    Math.min(9.9, baseQuality + (req.magicPrompt ? 0.1 : -0.2)).toFixed(1)
  );

  const node6: StudioGraphTraceNode = {
    nodeId: 'quality_critic',
    name: 'Kvalitetskritiker & Mørkerom',
    role: 'Kvalitetssjekk & etterarbeid',
    status: 'completed',
    durationMs: 22,
    summary: `Est. kvalitetsscore ${qualityScoreEstimate}/10 · Mørkerom-LUT: ${genreSpec.recommendedLut}`,
    highlights: [
      `Anbefalt fargeprofil: ${genreSpec.recommendedLut}`,
      req.qualityTier === 'draft' || req.qualityTier === 'free'
        ? '1-klikks oppgradering til Studio HD / 4K med samme Seed er klar'
        : 'Master-oppløsning aktiv – klar for tapsfri PNG/WebP eksport',
    ],
    payload: {
      qualityScoreEstimate,
      recommendedLut: genreSpec.recommendedLut,
      canUpgradeSameSeed: req.qualityTier !== 'master_4k',
    },
  };

  return {
    runId: `run_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    originalPrompt: cleanPrompt,
    detectedLanguage: lang,
    detectedTextInImage: quotedText,
    masterPrompt,
    compiledNegativePrompt,
    resolvedWidth: aspectSpec.width,
    resolvedHeight: aspectSpec.height,
    resolvedSeed,
    selectedModelId: tierSpec.modelId,
    selectedModelLabel: tierSpec.modelLabel,
    selectedProvider,
    estimatedCostNok: totalCostNok,
    estimatedCostOre: totalCostOre,
    recommendedLut: genreSpec.recommendedLut,
    qualityScoreEstimate,
    nodes: [node1, node2, node3, node4, node5, node6],
  };
}
