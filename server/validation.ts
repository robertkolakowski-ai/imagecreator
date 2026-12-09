/**
 * Delt inputvalidering for alle POST-ruter (brukes av både Express og Vercel-handlerne).
 * Gir `null` når kroppen er gyldig, ellers en norsk feilmelding som sendes som 400
 * `{ ok: false, errorMessage }`. Validerer kun typer/lengder/verdiområder; gyldige
 * forespørsler endres aldri.
 */
import {
  ASPECT_RATIOS,
  GENRES,
  LENSES,
  LIGHTING_PRESETS,
  QUALITY_TIERS,
} from '../agents/studio-graph/catalog';

export const MAX_PROMPT_CHARS = 4000;
export const MIN_DIMENSION = 256;
export const MAX_DIMENSION = 4096;
/** Tak på totalt antall piksler (≈ 8 MP; 4096×2048 er maks). */
export const MAX_PIXELS = 4096 * 2048;
export const MAX_IMAGE_DATAURL_CHARS = 12_000_000;
export const MAX_PIN_CHARS = 200;
export const MAX_KEY_CHARS = 500;
export const MAX_SEED = Number.MAX_SAFE_INTEGER;

const QUALITY_TIER_IDS: readonly string[] = Object.keys(QUALITY_TIERS);
const GENRE_IDS: readonly string[] = Object.keys(GENRES);
const ASPECT_RATIO_IDS: readonly string[] = Object.keys(ASPECT_RATIOS);
const LENS_IDS: readonly string[] = Object.keys(LENSES);
const LIGHTING_IDS: readonly string[] = Object.keys(LIGHTING_PRESETS);
export const PROVIDER_IDS: readonly string[] = [
  'builtin_free',
  'fal',
  'together',
  'openai',
  'gemini',
];
export const SPECIALIST_MODEL_IDS: readonly string[] = [
  'auto',
  'flux_photoreal',
  'flux_kontext_edit',
  'ideogram_text',
  'recraft_vector',
  'gpt_image',
  'imagen3',
];
export const VIDEO_ENGINES: readonly string[] = ['cinema_free', 'ltx_free', 'ltx_fal', 'kling_fal'];

/** Modell-ID-er som koden faktisk bruker (katalog + eksplisitte spesialistmodeller). */
export const ALLOWED_MODEL_IDS: readonly string[] = [
  ...new Set([
    ...Object.values(QUALITY_TIERS).map((t) => t.modelId),
    'fal-ai/flux/schnell',
    'fal-ai/flux-pro/v1.1',
    'fal-ai/flux-pro/v1.1-ultra',
    'fal-ai/flux-pro/kontext',
    'fal-ai/recraft-v3',
    'fal-ai/ideogram/v3',
    'black-forest-labs/FLUX.1-Kontext-Dev',
    'gpt-image-1',
    'imagen-3.0-generate-002',
  ]),
];

export type ValidationResult = string | null;

const IMAGE_DATA_URL_RE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=\s]+$/;

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

const absent = (v: unknown) => v === undefined || v === null || v === '';

function checkString(v: unknown, field: string, max: number): ValidationResult {
  if (absent(v)) return null;
  if (typeof v !== 'string') return `Ugyldig verdi for «${field}»: må være tekst.`;
  if (v.length > max) return `«${field}» er for lang (maks ${max} tegn).`;
  return null;
}

function checkEnum(v: unknown, field: string, allowed: readonly string[]): ValidationResult {
  if (absent(v)) return null;
  if (typeof v !== 'string' || !allowed.includes(v)) return `Ugyldig verdi for «${field}».`;
  return null;
}

function checkNumber(
  v: unknown,
  field: string,
  min: number,
  max: number,
  integer = false
): ValidationResult {
  if (absent(v)) return null;
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
  if (typeof n !== 'number' || !Number.isFinite(n)) return `«${field}» må være et tall.`;
  if (integer && !Number.isInteger(n)) return `«${field}» må være et heltall.`;
  if (n < min || n > max) return `«${field}» må være mellom ${min} og ${max}.`;
  return null;
}

function checkBool(v: unknown, field: string): ValidationResult {
  if (absent(v) || typeof v === 'boolean') return null;
  return `«${field}» må være sant eller usant.`;
}

/** Bilde-dataURL (png/jpeg/webp som base64, under størrelsestaket). http(s)-URL-er avvises. */
function checkImageDataUrl(v: unknown, field: string, required: boolean): ValidationResult {
  if (absent(v)) return required ? `«${field}» mangler.` : null;
  if (typeof v !== 'string') return `«${field}» må være en bilde-dataURL.`;
  if (v.length > MAX_IMAGE_DATAURL_CHARS) return `«${field}» er for stort (maks ca. 12 MB).`;
  if (!IMAGE_DATA_URL_RE.test(v)) {
    return `«${field}» må være en data:image/(png|jpeg|webp);base64-URL. Eksterne URL-er er ikke tillatt.`;
  }
  return null;
}

function firstError(...results: ValidationResult[]): ValidationResult {
  for (const r of results) if (r) return r;
  return null;
}

function checkPin(body: Record<string, unknown>): ValidationResult {
  return checkString(body.accessPin, 'accessPin', MAX_PIN_CHARS);
}

function checkApiKeys(v: unknown): ValidationResult {
  if (absent(v)) return null;
  if (!isPlainObject(v)) return '«apiKeys» må være et objekt.';
  for (const [k, val] of Object.entries(v)) {
    const err = checkString(val, `apiKeys.${k}`, MAX_KEY_CHARS);
    if (err) return err;
  }
  return null;
}

function checkKeyFields(body: Record<string, unknown>, names: string[]): ValidationResult {
  for (const n of names) {
    const err = checkString(body[n], n, MAX_KEY_CHARS);
    if (err) return err;
  }
  return null;
}

function checkBodyObject(body: unknown): ValidationResult {
  return isPlainObject(body) ? null : 'Ugyldig forespørsel: JSON-objekt forventet.';
}

/** POST /api/generate */
export function validateGenerateBody(body: unknown): ValidationResult {
  const objErr = checkBodyObject(body);
  if (objErr) return objErr;
  const b = body as Record<string, unknown>;

  const dimErr = firstError(
    checkNumber(b.width, 'width', MIN_DIMENSION, MAX_DIMENSION),
    checkNumber(b.height, 'height', MIN_DIMENSION, MAX_DIMENSION)
  );
  if (dimErr) return dimErr;
  const w = Number(b.width || 1024);
  const h = Number(b.height || 1024);
  if (w * h > MAX_PIXELS) {
    return `Bildestørrelsen er for stor (maks ${MAX_PIXELS.toLocaleString('nb-NO')} piksler totalt).`;
  }

  return firstError(
    checkString(b.masterPrompt, 'masterPrompt', MAX_PROMPT_CHARS),
    checkString(b.negativePrompt, 'negativePrompt', MAX_PROMPT_CHARS),
    checkNumber(b.seed, 'seed', -MAX_SEED, MAX_SEED),
    checkEnum(b.qualityTier, 'qualityTier', QUALITY_TIER_IDS),
    checkEnum(b.activeProvider, 'activeProvider', PROVIDER_IDS),
    checkEnum(b.selectedModelId, 'selectedModelId', ALLOWED_MODEL_IDS),
    checkImageDataUrl(b.referenceImageDataUrl, 'referenceImageDataUrl', false),
    checkPin(b),
    checkApiKeys(b.apiKeys)
  );
}

/** POST /api/agent-graph/plan */
export function validatePlanBody(body: unknown): ValidationResult {
  const objErr = checkBodyObject(body);
  if (objErr) return objErr;
  const b = body as Record<string, unknown>;
  return firstError(
    checkString(b.prompt, 'prompt', MAX_PROMPT_CHARS),
    checkString(b.userPriorityInstruction, 'userPriorityInstruction', MAX_PROMPT_CHARS),
    checkString(b.negativePrompt, 'negativePrompt', MAX_PROMPT_CHARS),
    checkEnum(b.genre, 'genre', GENRE_IDS),
    checkEnum(b.qualityTier, 'qualityTier', QUALITY_TIER_IDS),
    checkEnum(b.aspectRatio, 'aspectRatio', ASPECT_RATIO_IDS),
    checkEnum(b.lens, 'lens', LENS_IDS),
    checkEnum(b.lighting, 'lighting', LIGHTING_IDS),
    checkEnum(b.preferredProvider, 'preferredProvider', PROVIDER_IDS),
    checkEnum(b.specialistModel, 'specialistModel', SPECIALIST_MODEL_IDS),
    checkBool(b.magicPrompt, 'magicPrompt'),
    checkBool(b.hasReferenceImage, 'hasReferenceImage'),
    checkNumber(b.seed, 'seed', -MAX_SEED, MAX_SEED),
    checkNumber(b.creativity, 'creativity', 0, 10),
    checkNumber(b.batchCount, 'batchCount', 1, 4, true),
    checkImageDataUrl(b.referenceImageDataUrl, 'referenceImageDataUrl', false),
    checkPin(b),
    checkApiKeys(b.apiKeys)
  );
}

/** POST /api/video */
export function validateVideoBody(body: unknown): ValidationResult {
  const objErr = checkBodyObject(body);
  if (objErr) return objErr;
  const b = body as Record<string, unknown>;
  return firstError(
    checkImageDataUrl(b.imageDataUrl, 'imageDataUrl', true),
    checkString(b.motionPrompt, 'motionPrompt', MAX_PROMPT_CHARS),
    checkEnum(b.engine, 'engine', VIDEO_ENGINES),
    checkKeyFields(b, ['falKey', 'hfToken']),
    checkPin(b)
  );
}

/** POST /api/remove-bg */
export function validateRemoveBgBody(body: unknown): ValidationResult {
  const objErr = checkBodyObject(body);
  if (objErr) return objErr;
  const b = body as Record<string, unknown>;
  return firstError(
    checkImageDataUrl(b.imageDataUrl, 'imageDataUrl', true),
    checkKeyFields(b, ['falKey', 'hfToken']),
    checkPin(b)
  );
}

/** POST /api/critic */
export function validateCriticBody(body: unknown): ValidationResult {
  const objErr = checkBodyObject(body);
  if (objErr) return objErr;
  const b = body as Record<string, unknown>;
  return firstError(
    checkImageDataUrl(b.imageDataUrl, 'imageDataUrl', true),
    checkString(b.originalPrompt, 'originalPrompt', MAX_PROMPT_CHARS),
    checkEnum(b.genre, 'genre', GENRE_IDS),
    checkKeyFields(b, ['geminiKey', 'openaiKey']),
    checkPin(b)
  );
}

export const VALIDATORS = {
  generate: validateGenerateBody,
  plan: validatePlanBody,
  video: validateVideoBody,
  removeBg: validateRemoveBgBody,
  critic: validateCriticBody,
} as const;

export type ValidatedRoute = keyof typeof VALIDATORS;

/** Mapping fra Express-sti til validator. */
export const ROUTE_VALIDATORS: Record<string, (body: unknown) => ValidationResult> = {
  '/api/generate': validateGenerateBody,
  '/api/agent-graph/plan': validatePlanBody,
  '/api/video': validateVideoBody,
  '/api/remove-bg': validateRemoveBgBody,
  '/api/critic': validateCriticBody,
};
