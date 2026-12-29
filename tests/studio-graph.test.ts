import test from 'node:test';
import assert from 'node:assert/strict';

import { QUALITY_TIERS } from '../agents/studio-graph/catalog';
import { detectPromptLanguage } from '../agents/studio-graph/dictionary';
import { executeStudioGraph } from '../agents/studio-graph/executeStudioGraph';
import { parseSemanticStudioIntent } from '../agents/studio-graph/intentParser';
import type { StudioGenerationRequest } from '../agents/types';

function baseRequest(overrides: Partial<StudioGenerationRequest> = {}): StudioGenerationRequest {
  return {
    prompt: 'En rød sportsbil på en fjellvei ved solnedgang',
    negativePrompt: '',
    genre: 'photorealism',
    qualityTier: 'free',
    aspectRatio: '16:9',
    lens: 'auto',
    lighting: 'auto',
    magicPrompt: true,
    seed: 123456,
    creativity: 4.5,
    batchCount: 1,
    preferredProvider: 'builtin_free',
    specialistModel: 'auto',
    hasReferenceImage: false,
    referenceImageDataUrl: null,
    ...overrides,
  };
}

test('intent parser fjerner negasjoner fra positiv prompt og legger dem i negative', () => {
  const intent = parseSemanticStudioIntent(
    'Profesjonelt portrett av en mann uten slips',
    '',
  );

  assert.match(intent.englishVisualDirective.toLowerCase(), /open shirt collar|bare neck/);
  assert.doesNotMatch(intent.englishVisualDirective.toLowerCase(), /\bwithout\b.*\bnecktie\b/);
  assert.ok(
    intent.extractedNegativesEn.some((n) => n.toLowerCase().includes('necktie')),
    'forventer necktie i negative-liste',
  );
});

test('intent parser gir sterk rynkereduksjon når brukeren ber om større del av rynker', () => {
  const intent = parseSemanticStudioIntent(
    'Kan du fjerne en større del av rynkene i ansiktet, men beholde ansiktstrekkene naturlige?',
    '',
  );

  assert.ok(intent.retouchDirectives.wrinkleSmoothPct >= 80);
  assert.match(intent.understoodSummaryNo.toLowerCase(), /rynke/);
  assert.ok(intent.detectedActionsNo.length >= 1);
});

test('intent parser prioriterer brukerens fritekst over standardklesvalg', () => {
  const intent = parseSemanticStudioIntent(
    'Portrett av en kvinne i studio',
    'jeg vil ha en mørk grønn ullgenser, ikke dress',
  );

  assert.equal(intent.retouchDirectives.customClothesNo, 'jeg vil ha en mørk grønn ullgenser, ikke dress');
  assert.match(intent.englishVisualDirective.toLowerCase(), /green|ullgenser|wool/i);
});

test('executeStudioGraph holder gratis tier gratis og planlegger syntese/critic som pending', () => {
  const trace = executeStudioGraph(baseRequest({ qualityTier: 'free' }));

  assert.equal(trace.selectedProvider, 'builtin_free');
  assert.equal(trace.estimatedCostNok, 0);
  assert.equal(trace.estimatedCostOre, 0);
  assert.equal(trace.selectedModelId, QUALITY_TIERS.free.modelId);

  const synthesis = trace.nodes.find((n) => n.nodeId === 'synthesis_worker');
  const critic = trace.nodes.find((n) => n.nodeId === 'quality_critic');
  assert.equal(synthesis?.status, 'pending');
  assert.equal(critic?.status, 'pending');
});

test('executeStudioGraph ruter Master 4K til ultra-modell med korrekt kostnad', () => {
  const trace = executeStudioGraph(baseRequest({ qualityTier: 'master_4k', preferredProvider: 'fal' }));

  assert.equal(trace.selectedModelId, 'fal-ai/flux-pro/v1.1-ultra');
  assert.equal(trace.estimatedCostOre, 42);
  assert.equal(trace.estimatedCostNok, 0.42);
  assert.equal(trace.selectedProvider, 'fal');
});

test('executeStudioGraph bruker gratis Kontext-edit for referansebilde i gratis tier', () => {
  const trace = executeStudioGraph(
    baseRequest({
      qualityTier: 'free',
      hasReferenceImage: true,
      specialistModel: 'flux_kontext_edit',
      prompt: 'Gjør dette til et profesjonelt LinkedIn-portrett',
      genre: 'portrait',
    }),
  );

  assert.equal(trace.selectedModelId, 'black-forest-labs/FLUX.1-Kontext-Dev');
  assert.equal(trace.estimatedCostOre, 0);
  assert.equal(trace.selectedProvider, 'builtin_free');
  assert.match(trace.masterPrompt.toLowerCase(), /keep the exact same person|facial identity|preserv/);
});

test('executeStudioGraph bruker betalt Kontext-edit for referansebilde i betalt tier', () => {
  const trace = executeStudioGraph(
    baseRequest({
      qualityTier: 'studio_hd',
      hasReferenceImage: true,
      specialistModel: 'flux_kontext_edit',
      prompt: 'Bytt bakgrunn til lyst kontor',
      genre: 'portrait',
      preferredProvider: 'fal',
    }),
  );

  assert.equal(trace.selectedModelId, 'fal-ai/flux-pro/kontext');
  assert.equal(trace.estimatedCostOre, 42);
  assert.equal(trace.selectedProvider, 'fal');
});

test('intent parser bevarer briller men fjerner gjenskinn når bruker ber om det', () => {
  const intent = parseSemanticStudioIntent(
    'Portrett i studio med mykt lys',
    'behold brillene men fjern gjenskinn i glassene',
  );

  assert.ok(intent.detectedActionsNo.some((a) => a.toLowerCase().includes('gjenskinn')));
  assert.ok(intent.extractedNegativesEn.some((n) => n.toLowerCase().includes('glare')));
  assert.doesNotMatch(intent.englishVisualDirective.toLowerCase(), /no eyewear|without glasses/);
  assert.match(intent.englishVisualDirective.toLowerCase(), /keep eyeglasses|anti-reflective|glare/);
});

test('executeStudioGraph inkluderer bruker-prioritet først i masterPrompt', () => {
  const trace = executeStudioGraph(
    baseRequest({
      prompt: 'Portrett i studio med mykt lys',
      userPriorityInstruction: 'behold brillene men fjern gjenskinn i glassene',
    }),
  );

  const idxPriority = trace.masterPrompt.toLowerCase().indexOf('glare');
  const idxStudio = trace.masterPrompt.toLowerCase().indexOf('studio');
  assert.ok(idxPriority >= 0, 'forventer at prioritet er med i masterPrompt');
  assert.ok(idxStudio >= 0, 'forventer at promptinnhold er med i masterPrompt');
  assert.ok(idxPriority < idxStudio, 'prioritet bør komme før resten av prompten');
});

test('interiørregi holder dagslys og brukerens stil uten skjult nordisk standard', () => {
  const result = executeStudioGraph(baseRequest({ genre: 'architecture', prompt: 'Rustikk stue med mørkt tre i dagslys', lighting: 'auto' }));
  assert.match(result.masterPrompt, /room geometry/);
  assert.doesNotMatch(result.masterPrompt, /blue hour|scandinavian|warm inviting interior tungsten glow/i);
  assert.doesNotMatch(result.compiledNegativePrompt, /cluttered furniture/i);
  assert.equal(result.estimatedCostNok, 0);
  const exterior = executeStudioGraph(baseRequest({ genre: 'architecture', prompt: 'A modern building exterior', lighting: 'auto' }));
  assert.doesNotMatch(exterior.masterPrompt, /plausible room geometry/);
});

const edit = (prompt: string, english: string, overrides: Partial<StudioGenerationRequest> = {}) =>
  executeStudioGraph(
    baseRequest({ prompt, hasReferenceImage: true, ...overrides }),
    english,
    parseSemanticStudioIntent(prompt, '', english),
  ).masterPrompt;

test('redigering legger ikke til studio eller portrett brukeren ikke ba om', () => {
  for (const [no, en] of [
    ['Gjør hunden brun', 'Make the dog brown'],
    ['Fjern bilen i bakgrunnen', 'Remove the car in the background'],
    ['Bytt bakgrunnen til en strand', 'Change the background to a beach'],
  ]) {
    const prompt = edit(no, en);
    assert.ok(prompt.startsWith(en));
    assert.doesNotMatch(prompt, /studio|portrait|same person/i);
  }
});

test('når personen skal byttes ut, låses ikke det gamle ansiktet', () => {
  const no = 'Bytt ut henne med en 25 år gammel kvinne i de samme klærne, der man ser ansiktet og glatt hud';
  const prompt = edit(no, 'Replace her with a 25 year old woman in the same clothes, face visible');
  assert.match(prompt, /fully replace the original person/);
  assert.doesNotMatch(prompt, /exact same person/);
  assert.equal(parseSemanticStudioIntent(no).retouchDirectives.wrinkleSmoothPct, 0);
  assert.doesNotMatch(parseSemanticStudioIntent(no).englishVisualDirective, /weathered|vintage/);
  // Bytte av klær på en person skal fortsatt bevare ansiktet.
  assert.match(edit('Bytt jakken på mannen til en grønn frakk', "Change the man's jacket to a green coat", { genre: 'portrait' }), /exact same person/);
});

test('ønske om tegning får ikke fotoord, men vanlig motiv får det', () => {
  const drawing = executeStudioGraph(baseRequest({ prompt: 'En blyantskisse av en katt' }));
  assert.doesNotMatch(drawing.masterPrompt, /photo|optical/i);
  assert.doesNotMatch(drawing.compiledNegativePrompt, /cartoon|painting/);
  assert.match(executeStudioGraph(baseRequest()).masterPrompt, /photorealistic/);
});

test('reserveoversettelsen holder på tall, barn og briller', () => {
  assert.match(parseSemanticStudioIntent('Tre barn i en hage').englishVisualDirective, /^three children/);
  assert.match(parseSemanticStudioIntent('Et tre ved en hytte').englishVisualDirective, /^a tree/);
  const glasses = parseSemanticStudioIntent('Behold brillene, men bytt jakke').englishVisualDirective;
  assert.doesNotMatch(glasses, /klart|clear bare face/);
});

test('korte norske beskjeder blir kjent igjen som norsk', () => {
  for (const text of ['Fjern bilen', 'Bytt jakken til hvit', 'Sett meg foran huset']) {
    assert.notEqual(detectPromptLanguage(text), 'en', text);
  }
  assert.equal(detectPromptLanguage('A red barn on a hill at sunset'), 'en');
});

test('unntak følger med i teksten bare til modeller som forstår dem', () => {
  const request = { prompt: 'Portrett av en mann uten slips', qualityTier: 'studio_hd' as const };
  assert.match(executeStudioGraph(baseRequest({ ...request, imageModel: 'nano_banana' })).masterPrompt, /Do not include: necktie/);
  assert.doesNotMatch(executeStudioGraph(baseRequest({ ...request, imageModel: 'flux3' })).masterPrompt, /Do not include/);
});

test('hele bildet om til akvarell males på nytt, men en logo på genseren gjør ikke det', () => {
  for (const no of [
    'gjør om bildet til en akvarell, men personen må være lett å kjenne igjen',
    'gjør bildet om til en fargerik tegning av mannen',
    'lag dette som et gammelt oljemaleri',
  ]) {
    const prompt = edit(no, 'Turn it into art', { genre: 'portrait' });
    assert.match(prompt, /redraw the entire image from scratch/, no);
    assert.match(prompt, /same likeness/);
    assert.doesNotMatch(prompt, /exact same person|change only/);
  }
  for (const no of ['sett en logo på genseren til mannen', 'heng et maleri på veggen', 'gjør bildet på veggen til et maleri', 'gjør bildet svart-hvitt']) {
    assert.doesNotMatch(edit(no, 'Do it'), /redraw the entire image/, no);
  }
});
