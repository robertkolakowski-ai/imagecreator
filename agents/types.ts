export type GenreId =
  | 'photorealism'
  | 'portrait'
  | 'landscape'
  | 'product'
  | 'architecture'
  | 'illustration'
  | 'stylized3d'
  | 'anime'
  | 'design_logo';

export type QualityTierId = 'free' | 'draft' | 'studio_hd' | 'master_4k';

export type AspectRatioId = '1:1' | '16:9' | '9:16' | '4:5' | '3:2' | '21:9';

export type LensPresetId =
  | 'auto'
  | '85mm-f1.4'
  | '35mm-f2'
  | '24mm-wide'
  | '100mm-macro'
  | '50mm-leica';

export type LightingPresetId =
  | 'auto'
  | 'golden-hour'
  | 'nordic-overcast'
  | 'studio-softbox'
  | 'cinema-noir'
  | 'blue-hour';

export type ProviderId = 'builtin_free' | 'fal' | 'together';

export type SpecialistModelId =
  | 'auto'
  | 'flux_photoreal'
  | 'flux_kontext_edit'
  | 'ideogram_text'
  | 'recraft_vector'
  | 'gpt_image'
  | 'imagen3';

/** Modellen brukeren selv har valgt. «auto» lar appen velge ut fra kvalitet og motiv. */
export type ImageModelId =
  | 'auto'
  | 'flux_free'
  | 'flux3'
  | 'nano_banana'
  | 'gpt_image'
  | 'ideogram'
  | 'recraft'
  | 'seedream'
  | 'kontext';

export interface AgentNodeSpec {
  id: string;
  order: number;
  name: string;
  role: string;
  category: 'analysis' | 'creative' | 'optics' | 'routing' | 'synthesis' | 'critic' | 'architecture' | 'ui';
  description: string;
  systemDirective: string;
  inputs: string[];
  outputs: string[];
  position: { x: number; y: number };
}

export interface GraphEdgeSpec {
  id: string;
  from: string;
  to: string;
  label?: string;
  conditional?: boolean;
}

export interface AgentGraphBlueprint {
  id: 'studio-runtime-graph' | 'app-builder-graph' | 'interior-improvement-graph';
  title: string;
  subtitle: string;
  version: string;
  nodes: AgentNodeSpec[];
  edges: GraphEdgeSpec[];
}

export interface PortraitRetouchDirectives {
  wrinkleSmoothPct: number; // 0..100
  underEyeBrightenPct: number; // 0..100
  skinGlowWarmth: number; // -40..+50
  eyeClarityPct: number; // 0..100
  keepOriginalClothes: boolean;
  customClothesNo?: string;
  /** Brukerens tekst ber selv om å beholde eller bytte klær. */
  clothesFromText?: boolean;
  keepOriginalBackground: boolean;
  customBackgroundNo?: string;
}

export interface ParsedStudioIntent {
  understoodSummaryNo: string;
  detectedActionsNo: string[];
  englishVisualDirective: string;
  extractedNegativesEn: string[];
  exactTextToRender?: string | null;
  retouchDirectives: PortraitRetouchDirectives;
  interpreterEngine: string;
  /** Oversettelsen sviktet, og teksten er bare byttet ord for ord. */
  needsTranslation?: boolean;
  /** En språkmodell har lest teksten, ikke bare en ordrett oversetter. */
  understoodByModel?: boolean;
  /** Det språkmodellen kostet hos fal.ai. */
  costOre?: number;
}

export interface StudioGenerationRequest {
  prompt: string;
  /** Brukerens eksplisitte fritekst-beskjed (får alltid 1. prioritet over maler) */
  userPriorityInstruction?: string;
  /** Endringer som alt er gjort i bildet, eldste først. Brukes bare til å forstå «den» og «litt mindre». */
  previousInstructions?: string[];
  negativePrompt?: string;
  genre: GenreId;
  qualityTier: QualityTierId;
  aspectRatio: AspectRatioId;
  lens: LensPresetId;
  lighting: LightingPresetId;
  magicPrompt: boolean;
  seed?: number | null;
  creativity: number; // 1.0 - 10.0 (CFG / guidance)
  batchCount: number;
  preferredProvider?: ProviderId;
  specialistModel?: SpecialistModelId;
  imageModel?: ImageModelId;
  imageModelVariant?: string;
  hasReferenceImage?: boolean;
  referenceImageDataUrl?: string | null;
}

export interface StudioGraphTraceNode {
  nodeId: string;
  name: string;
  role: string;
  status: 'pending' | 'running' | 'completed' | 'warning';
  durationMs: number;
  summary: string;
  highlights: string[];
  payload: Record<string, unknown>;
}

export interface StudioGraphExecutionResult {
  runId: string;
  timestamp: string;
  originalPrompt: string;
  detectedLanguage: 'no' | 'en' | 'mixed';
  detectedTextInImage: string | null;
  masterPrompt: string;
  compiledNegativePrompt: string;
  resolvedWidth: number;
  resolvedHeight: number;
  resolvedSeed: number;
  selectedModelId: string;
  selectedModelLabel: string;
  /** Satt når planen peker på en modell fra modellkatalogen. */
  catalogModel?: { id: ImageModelId; variantId: string };
  selectedProvider: ProviderId;
  estimatedCostNok: number;
  estimatedCostOre: number;
  recommendedLut: string;
  qualityScoreEstimate: number;
  parsedIntent?: ParsedStudioIntent;
  nodes: StudioGraphTraceNode[];
}

export interface BuilderCriticCheck {
  id: string;
  dimension: 'Visuell Kvalitet' | 'UI & Interaksjon' | 'AI Agent-Pipeline' | 'Pris & Økonomi' | 'Ytelse & Responsivitet';
  check: string;
  passed: boolean;
  score: number;
  evidence: string;
}

export interface BuilderVerificationReport {
  graphId: string;
  executedAt: string;
  iterationCount: number;
  overallScore: number;
  passedGate: boolean;
  threshold: number;
  checks: BuilderCriticCheck[];
  agentSummaries: Array<{
    agentId: string;
    name: string;
    deliverable: string;
    status: 'verified';
  }>;
}
