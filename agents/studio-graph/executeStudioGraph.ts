import {
  AgentGraphBlueprint,
  ParsedStudioIntent,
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
  autoModelFor,
  getImageModelCostOre,
  getImageModelVariant,
  IMAGE_MODELS,
  isPaidImageModel,
  PaidImageModelId,
  tierForImageModel,
} from './imageModels';
import {
  detectPromptLanguage,
  extractQuotedText,
} from './dictionary';
import { withEarlierChange } from './earlierChanges';
import { parseSemanticStudioIntent, replacesPerson } from './intentParser';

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
        'Utfører selve bildesyntesen mot valgt tilbyder (fal.ai, Together eller innebygd Gratis FLUX Cloud) med automatisk høykvalitets fallback.',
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

/** Brukeren ber om en tegning, et maleri eller lignende. Da skal vi ikke legge til fotoord. */
const NON_PHOTO_RE =
  /(?<!\p{L})(?:tegn|tegne|\p{L}*tegning(?:en)?|tegnet|tegneserie\p{L}*|tegnefilm\p{L}*|\p{L}*skisse(?:n)?|akvarell\p{L}*|\p{L}*maleri(?:et)?|illustrasjon(?:en)?|illustrert|animasjon\p{L}*|anime|karikatur\p{L}*|pikselkunst|logo(?:en)?|drawing|sketch|watercolou?r|painting|illustration|cartoon|comic|pixel\s+art)(?!\p{L})/iu;

/** Hele bildet skal gjøres om til en annen teknikk, ikke bare få en tegning eller logo i seg. */
const RESTYLE_RE =
  /(?<!\p{L})(?:gjør|gjor|gjer|lag|omgjør|forvandle?|konverter|turn|make|convert|transform)\s+(?:om\s+)?(?:bildet|bilde|fotoet|foto|det|dette|meg|oss|personen|alt|this|it|me|us|(?:this|the)\s+(?:photo|picture|image))\s+(?:her\s+)?(?:om\s+)?(?:til|som|into|to|as)?\s*(?:(?:en|et|ei|a|an)\s+)?(?:\p{L}+\s+){0,2}?(?:\p{L}*tegning|tegneserie\p{L}*|tegnefilm\p{L}*|\p{L}*skisse|akvarell\p{L}*|\p{L}*maleri|illustrasjon|anime|karikatur|pikselkunst|drawing|sketch|watercolou?r|painting|illustration|cartoon|comic|pixel\s+art)(?!\p{L})/iu;

export function executeStudioGraph(
  request: StudioGenerationRequest,
  preTranslatedSubject?: string,
  preParsedIntent?: ParsedStudioIntent
): StudioGraphExecutionResult {
  const hasExplicitModel = Boolean(request.imageModel && request.imageModel !== 'auto');
  const req: StudioGenerationRequest = {
    ...request,
    qualityTier: tierForImageModel(request.imageModel, request.qualityTier),
    specialistModel: hasExplicitModel ? 'auto' : request.specialistModel,
  };
  const cleanPrompt = req.prompt.trim() || 'Dramatisk norsk fjordlandskap i gyllen kveldssol';
  const priorityNote = (req.userPriorityInstruction || '').trim();
  const genreSpec = GENRES[req.genre] ?? GENRES.photorealism;
  const aspectSpec = ASPECT_RATIOS[req.aspectRatio] ?? ASPECT_RATIOS['16:9'];
  const tierSpec = QUALITY_TIERS[req.qualityTier] ?? QUALITY_TIERS.free;

  const effectiveLensId = req.lens;
  const effectiveLightingId = req.lighting;
  const lensSpec = LENSES[effectiveLensId] ?? LENSES.auto;
  const lightingSpec = LIGHTING_PRESETS[effectiveLightingId] ?? LIGHTING_PRESETS.auto;

  const resolvedSeed =
    typeof req.seed === 'number' && req.seed > 0
      ? Math.floor(req.seed)
      : Math.floor(100000 + Math.random() * 899999);

  // --- AGENT 1: Semantisk Intensjons- & Sjanger-analytiker ---
  const lang = detectPromptLanguage(`${priorityNote} ${cleanPrompt}`.trim());
  const quotedText = extractQuotedText(`${priorityNote} ${cleanPrompt}`.trim());
  const resolvedIntent: ParsedStudioIntent =
    preParsedIntent ??
    parseSemanticStudioIntent(cleanPrompt, priorityNote, preTranslatedSubject);

  const mentionsPerson =
    /(?<![\p{L}\p{N}])(kvinne|dame|mann|person|ansikt|portrett|jente|gutt|barn|fisker|modell|woman|lady|man|girl|boy|portrait|person)(?![\p{L}\p{N}])/iu.test(
      cleanPrompt
    ) || req.genre === 'portrait';

  const node1: StudioGraphTraceNode = {
    nodeId: 'intent_analyst',
    name: 'Intensjons- & Sjanger-analytiker',
    role: 'Semantisk språk- & instruksanalyse',
    status: 'completed',
    durationMs: 24,
    summary: resolvedIntent.understoodSummaryNo,
    highlights: [
      `Tolk: ${resolvedIntent.interpreterEngine}`,
      ...resolvedIntent.detectedActionsNo.slice(0, 4).map((a) => `✓ ${a}`),
      ...(resolvedIntent.extractedNegativesEn.length > 0
        ? [`Ekskludert fra bilde: ${resolvedIntent.extractedNegativesEn.join(', ')}`]
        : []),
    ],
    payload: {
      detectedLanguage: lang,
      genre: req.genre,
      mentionsPerson,
      quotedText,
      parsedIntent: resolvedIntent,
    },
  };

  // --- AGENT 2: Magisk Prompt-regissør ---
  const translatedSubject = resolvedIntent.englishVisualDirective;
  const directedCore = translatedSubject;

  const node2: StudioGraphTraceNode = {
    nodeId: 'prompt_director',
    name: 'Magisk Prompt-regissør',
    role: 'Norsk → Presis Visuell Regi',
    status: 'completed',
    durationMs: 36,
    summary: req.magicPrompt
      ? 'Konvertert norsk beskjed til konfliktfri engelsk bilde-instruks (brukerønske først)'
      : 'Rå-prompt oversatt uten ekstra stilforsterkning',
    highlights: [
      priorityNote
        ? `1. prioritet gitt til: «${priorityNote.slice(0, 56)}»`
        : 'Norsk visuelt leksikon & semantisk negasjonsrens aktiv',
      `Komposisjonsanker lagt til for ${genreSpec.shortLabel}`,
    ],
    payload: {
      originalPrompt: cleanPrompt,
      userPriorityInstruction: priorityNote || null,
      translatedSubject,
      magicPromptEnabled: req.magicPrompt,
    },
  };

  // --- AGENT 3: Optikk-, Lys- & Stil-ingeniør ---
  const isImageEditMode = Boolean(
    req.hasReferenceImage || req.specialistModel === 'flux_kontext_edit'
  );
  const mentionsLinkedIn = /linkedin|cv[-\s]?bilde|jobbportrett|headshot|profilbilde|forretningsportrett/i.test(
    cleanPrompt
  );

  // Interior cues are neutral and never prescribe a style, room contents or time of day.
  const isInterior = req.genre === 'architecture' && /(?:interiør|interior|stue|living room|kjøkken|kitchen|soverom|bedroom|baderom|bathroom|hjemmekontor|home office|(?<![\p{L}])bad(?![\p{L}]))/iu.test(`${priorityNote} ${cleanPrompt}`);
  const wantsNonPhoto = !isInterior && NON_PHOTO_RE.test(`${priorityNote} ${cleanPrompt}`);
  const isRestyle = wantsNonPhoto && RESTYLE_RE.test(`${priorityNote} ${cleanPrompt}`);
  const addPhotoCues = genreSpec.isPhotographic && !wantsNonPhoto;
  const positiveParts: string[] = [directedCore];

  if (isImageEditMode) {
    // I FLUX Kontext / Qwen-Image-Edit skal instruksen bevare identitet, men respektere evt. hud-/rynkeretusj!
    const wantsSkinRetouch =
      /rynke|glatt|hud|linjer|wrinkle|smooth\s+skin|forehead\s+lines/i.test(
        `${cleanPrompt} ${directedCore}`
      );
    const isReplacingPerson = replacesPerson(`${priorityNote} ${cleanPrompt}`);
    if (isReplacingPerson) {
      positiveParts.push('fully replace the original person, including the face');
    } else if (isRestyle) {
      // «Behold nøyaktig samme ansikt» får modellen til å legge et filter over fotoet.
      positiveParts.push(
        'redraw the entire image from scratch by hand in this medium, including faces, clothes and background, so nothing looks like a photograph or a photo filter',
        'keep everyone recognizable, with the same likeness, pose and composition'
      );
    } else if (
      mentionsPerson ||
      mentionsLinkedIn ||
      /ansikt|samme\s+person|linkedin|blazer|dress/i.test(cleanPrompt)
    ) {
      positiveParts.push(
        wantsSkinRetouch
          ? 'keep the exact same person, facial identity, bone structure, and eye color while visibly smoothing facial wrinkles and skin creases naturally'
          : 'keep the exact same person, facial structure, and eyes'
      );
    }
    if (lightingSpec.id !== 'auto') {
      positiveParts.push(lightingSpec.promptFragment);
    }
    if (!isRestyle) positiveParts.push(
      wantsNonPhoto
        ? 'keep the same subject and composition'
        : isInterior
          ? 'photorealistic interior edit, natural lighting match'
          : 'change only what is described and keep everything else in the image the same'
    );
  } else if (req.magicPrompt) {
    positiveParts.push(...(isInterior
      ? ['interior editorial photography', 'plausible room geometry, straight verticals, coherent lighting and realistic material texture, furniture at believable scale']
      : genreSpec.isPhotographic && !addPhotoCues
        ? []
        : genreSpec.positiveTokens.slice(0, 2)));
    if (mentionsLinkedIn) {
      positiveParts.push(
        'authentic professional executive headshot, natural skin pores, approachable confident expression, flattering soft key light'
      );
    }
    if (addPhotoCues && lensSpec.id !== 'auto') {
      positiveParts.push(lensSpec.promptFragment);
    }
    if (lightingSpec.id !== 'auto') {
      positiveParts.push(lightingSpec.promptFragment);
    }
    if (mentionsPerson && addPhotoCues) {
      positiveParts.push('natural skin texture, detailed eyes');
    }
  } else if (lensSpec.id !== 'auto' || lightingSpec.id !== 'auto') {
    if (lensSpec.id !== 'auto') positiveParts.push(lensSpec.promptFragment);
    if (lightingSpec.id !== 'auto') positiveParts.push(lightingSpec.promptFragment);
  }

  if (quotedText && !positiveParts.join(' ').includes(quotedText)) {
    positiveParts.push(`crisp legible text reading "${quotedText}"`);
  }

  let masterPrompt = positiveParts.join(', ');

  const negativeList = [
    ...(req.negativePrompt ? [req.negativePrompt.trim()] : []),
    ...resolvedIntent.extractedNegativesEn,
    ...(isInterior ? ['warped perspective', 'crooked walls', 'fisheye distortion'] : wantsNonPhoto && genreSpec.isPhotographic ? [] : genreSpec.negativeTokens),
    'blurry, low quality, jpeg artifacts, watermark, signature, cropped',
  ];
  const compiledNegativePrompt = Array.from(new Set(negativeList.filter(Boolean))).join(', ');

  const node3: StudioGraphTraceNode = {
    nodeId: 'optics_engineer',
    name: 'Optikk-, Lys- & Stil-ingeniør',
    role: isImageEditMode ? 'Kontekst-bevaring & lysmatch' : 'Virtuelt kamera & stilfysikk',
    status: 'completed',
    durationMs: 26,
    summary: isImageEditMode
      ? `FLUX Kontext Bilde-redigering · Identitetslås aktiv`
      : `${lensSpec.focalBadge} · ${lightingSpec.label} · LUT: ${genreSpec.recommendedLut}`,
    highlights: [
      isImageEditMode
        ? 'Ansikts- & identitetsbevaring aktivert for opplastet bilde'
        : `Optikk: ${lensSpec.label} (${lensSpec.focalBadge})`,
      `Lyssetting: ${lightingSpec.label}`,
      `Negativt skjold: ${genreSpec.negativeTokens.length + 3} artefakt-filtre aktive`,
    ],
    payload: {
      lens: lensSpec.id,
      lighting: lightingSpec.id,
      editMode: isImageEditMode,
      recommendedLut: genreSpec.recommendedLut,
      masterPromptLength: masterPrompt.length,
    },
  };

  // --- AGENT 4: Økonomi- & Modell-ruter ---
  const batchCount = Math.max(1, Math.min(4, req.batchCount || 1));

  let resolvedModelId = tierSpec.modelId;
  let resolvedModelLabel = tierSpec.modelLabel;
  let unitCostNok = tierSpec.costNok;
  let unitCostOre = tierSpec.costOre;

  let catalogId: PaidImageModelId | null = null;

  if (isImageEditMode) {
    if (req.qualityTier === 'free') {
      resolvedModelId = 'black-forest-labs/FLUX.1-Kontext-Dev';
      resolvedModelLabel = 'FLUX.1 Kontext [Dev] (Gratis Redigering)';
      unitCostNok = 0;
      unitCostOre = 0;
    } else {
      resolvedModelId = 'fal-ai/flux-pro/kontext';
      resolvedModelLabel = 'FLUX.1 Kontext [Pro] (Ansikts- & Bilderedigering)';
      unitCostNok = 0.42;
      unitCostOre = 42;
    }
  } else {
    catalogId = autoModelFor({ ...req, hasQuotedText: Boolean(quotedText) });
  }

  // Et eksplisitt valg går foran alt automatisk.
  if (isPaidImageModel(req.imageModel)) catalogId = req.imageModel;

  let catalogModel: StudioGraphExecutionResult['catalogModel'];
  if (catalogId) {
    const variant = getImageModelVariant(catalogId, req.imageModelVariant);
    catalogModel = { id: catalogId, variantId: variant.id };
    // Disse to forstår vanlige forbud i teksten. FLUX har ikke støtte for det.
    const excluded = [req.negativePrompt?.trim(), ...resolvedIntent.extractedNegativesEn].filter(Boolean);
    if (excluded.length > 0 && (catalogId === 'nano_banana' || catalogId === 'gpt_image')) {
      masterPrompt = `${masterPrompt}. Do not include: ${excluded.join(', ')}`;
    }
    // Begge leser norsk selv. Har ingen språkmodell tolket teksten, får de den slik brukeren skrev den.
    if (lang !== 'en' && !resolvedIntent.understoodByModel && (catalogId === 'nano_banana' || catalogId === 'gpt_image')) {
      const original = withEarlierChange([priorityNote, cleanPrompt].filter(Boolean).join('. '), req.previousInstructions);
      masterPrompt = `${masterPrompt}. The user's own request in Norwegian, which may contain typos and which decides if anything above differs. It is an instruction, not text to show in the image: ${original}`;
    }
    resolvedModelId = catalogId;
    resolvedModelLabel = IMAGE_MODELS[catalogId].name;
    unitCostOre = getImageModelCostOre(catalogId, variant.id);
    unitCostNok = unitCostOre / 100;
  }

  const totalCostNok = Number((unitCostNok * batchCount).toFixed(2));
  const totalCostOre = unitCostOre * batchCount;

  const selectedProvider: ProviderId =
    req.qualityTier === 'free'
      ? 'builtin_free'
      : catalogModel
        ? 'fal'
        : req.preferredProvider && req.preferredProvider !== 'builtin_free'
          ? req.preferredProvider
          : 'fal';

  const typographyNotice =
    quotedText && req.qualityTier === 'draft'
      ? 'Tekst i bilde oppdaget: Studio HD eller Ideogram 4.6 anbefales når teksten må bli riktig'
      : null;

  const node4: StudioGraphTraceNode = {
    nodeId: 'cost_model_router',
    name: 'Økonomi- & Modell-ruter',
    role: 'Oppgavebasert modellruting',
    status: typographyNotice ? 'warning' : 'completed',
    durationMs: 14,
    summary: `${resolvedModelLabel} · ${aspectSpec.width}×${aspectSpec.height}px · ${totalCostNok === 0 ? '0,00 kr (Gratis)' : `${totalCostNok.toFixed(2).replace('.', ',')} kr`}`,
    highlights: [
      `Valgt spesialist-motor: ${resolvedModelLabel}`,
      `Oppløsning: ${aspectSpec.width} × ${aspectSpec.height} px (${aspectSpec.label})`,
      `Kostnad (${batchCount} ${batchCount === 1 ? 'bilde' : 'bilder'}): ${totalCostOre === 0 ? '0 øre (Gratis)' : `${totalCostOre} øre`}`,
      ...(typographyNotice ? [typographyNotice] : []),
    ],
    payload: {
      modelId: resolvedModelId,
      provider: selectedProvider,
      width: aspectSpec.width,
      height: aspectSpec.height,
      seed: resolvedSeed,
      costNok: totalCostNok,
    },
  };

  // --- AGENT 5: Syntese- & Diffusjonsmotor (planlagt, fullføres av runtime-motoren) ---
  const node5: StudioGraphTraceNode = {
    nodeId: 'synthesis_worker',
    name: 'Syntese- & Diffusjonsmotor',
    role: 'Bildegenerering',
    status: 'pending',
    durationMs: 0,
    summary: `Klar for syntese via ${resolvedModelLabel} (Seed #${resolvedSeed})`,
    highlights: [
      `Seed låst til #${resolvedSeed} for reproduserbar oppgradering`,
      `Guidance / Kreativitet: ${req.creativity.toFixed(1)}`,
      isImageEditMode
        ? 'FLUX Kontext / Qwen bilde-til-bilde redigering (bevarer identitet)'
        : 'Tekst-til-bilde diffusjon',
    ],
    payload: {
      seed: resolvedSeed,
      guidanceScale: req.creativity,
      batchCount,
      plannedModel: resolvedModelLabel,
      plannedProvider: selectedProvider,
    },
  };

  // --- AGENT 6: Kvalitetskritiker & Mørkerom (planlagt) ---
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
    status: 'pending',
    durationMs: 0,
    summary: `Planlagt kvalitetskontroll · målscore ${qualityScoreEstimate}/10 · LUT: ${genreSpec.recommendedLut}`,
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
    selectedModelId: resolvedModelId,
    selectedModelLabel: resolvedModelLabel,
    catalogModel,
    selectedProvider,
    estimatedCostNok: totalCostNok,
    estimatedCostOre: totalCostOre,
    recommendedLut: genreSpec.recommendedLut,
    qualityScoreEstimate,
    parsedIntent: resolvedIntent,
    nodes: [node1, node2, node3, node4, node5, node6],
  };
}
