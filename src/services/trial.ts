import { QUALITY_TIERS } from '@agents/studio-graph/catalog';
import { autoModelFor, getImageModelCostOre } from '@agents/studio-graph/imageModels';
import type { ImageModelId, QualityTierId } from '@agents/types';
import { TRIAL_PHOTOS, TRIAL_TASKS, type TrialPhotoId, type TrialTask } from '../data/trialTasks';
import type { ProviderApiKeys } from '../types/studio';
import { RESTORE_MODEL } from './photoRestore/prompts';

export type TrialModelId = 'auto' | 'nano_banana' | 'free';

export const TRIAL_MODELS: Record<TrialModelId, { label: string; imageModel: ImageModelId; qualityTier: QualityTierId }> = {
  nano_banana: { label: 'Nano Banana 3', imageModel: 'nano_banana', qualityTier: 'studio_hd' },
  auto: { label: 'Automatisk', imageModel: 'auto', qualityTier: 'studio_hd' },
  free: { label: 'Gratis', imageModel: 'flux_free', qualityTier: 'free' },
};

export const WRONG_REASONS = ['Gjorde ikke det jeg ba om', 'Endret for mye', 'Personen ble annerledes', 'Ser rart ut'] as const;
export type WrongReason = (typeof WRONG_REASONS)[number];

export interface TrialResult {
  imageUrl?: string;
  error?: string;
  engine?: string;
  costOre: number;
  correct?: boolean;
  reason?: WrongReason;
}

export type TrialPhotos = Partial<Record<TrialPhotoId, string>>;

export interface TrialRun {
  startedAt: string;
  model: TrialModelId;
  /** Egne bilder slik de var da prøven startet. */
  photos: TrialPhotos;
  results: Record<number, TrialResult>;
}

/** Det bildet en oppgave skal endre, eller undefined når oppgaven lager et nytt. */
export const photoFor = (task: TrialTask, photos: TrialPhotos): string | undefined =>
  task.photo && (photos[task.photo] ?? TRIAL_PHOTOS[task.photo].example);

/** Oppgavene som kan kjøres med bildene som er valgt. */
export const readyTasks = (photos: TrialPhotos): TrialTask[] =>
  TRIAL_TASKS.filter((task) => !task.photo || photoFor(task, photos));

/** Betalt redigering på Automatisk går alltid til FLUX Kontext, som koster 42 øre her. */
const AUTO_EDIT_ORE = 42;

export function taskCostOre(task: TrialTask, model: TrialModelId): number {
  if (model === 'free') return 0;
  if (task.restore) return getImageModelCostOre(RESTORE_MODEL.id, RESTORE_MODEL.variantId);
  if (model === 'nano_banana') return getImageModelCostOre('nano_banana');
  if (task.photo) return AUTO_EDIT_ORE;
  const chosen = autoModelFor({ qualityTier: 'studio_hd', genre: 'photorealism', hasQuotedText: task.prompt.includes('«') });
  return chosen ? getImageModelCostOre(chosen) : QUALITY_TIERS.studio_hd.costOre;
}

export const trialCostOre = (tasks: TrialTask[], model: TrialModelId): number =>
  tasks.reduce((sum, task) => sum + taskCostOre(task, model), 0);

export function summary(run: TrialRun): { correct: number; judged: number; made: number; costOre: number } {
  const results = Object.values(run.results);
  return {
    correct: results.filter((r) => r.correct).length,
    judged: results.filter((r) => r.correct !== undefined).length,
    made: results.filter((r) => r.imageUrl).length,
    costOre: results.reduce((sum, r) => sum + r.costOre, 0),
  };
}

/** Resultatet som tekst, uten bilder og nøkler. */
export function trialReport(run: TrialRun): string {
  const { correct, judged } = summary(run);
  const lines = TRIAL_TASKS.map((task) => {
    const result = run.results[task.id];
    let verdict = 'ikke kjørt';
    if (result?.error) verdict = `ikke laget (${result.error})`;
    else if (result?.correct) verdict = 'riktig';
    else if (result?.correct === false) verdict = `feil${result.reason ? `: ${result.reason}` : ''}`;
    else if (result) verdict = 'ikke vurdert';
    return `${task.id}. ${task.prompt}: ${verdict}`;
  });
  return [
    `Prøven ${new Date(run.startedAt).toLocaleDateString('nb-NO')} med ${TRIAL_MODELS[run.model].label}`,
    `${correct} riktige av ${judged} vurderte`,
    '',
    ...lines,
  ].join('\n');
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

/** Stort nok til å vurdere, og lite nok til at mange prøver får plass på telefonen. */
export async function shrink(src: string, maxSide = 1280): Promise<string> {
  const img = await loadImage(src);
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.86);
}

/** Kjører én oppgave på samme måte som når den skrives i Lag eller Endre. */
export async function runTrialTask(
  task: TrialTask,
  model: TrialModelId,
  photos: TrialPhotos,
  apiKeys: ProviderApiKeys,
  signal: AbortSignal
): Promise<TrialResult> {
  const { imageModel, qualityTier } = TRIAL_MODELS[model];
  const source = photoFor(task, photos);
  const photo = source && (await shrink(source, 1536));

  if (photo && task.restore) {
    const { restoreWithAi } = await import('./photoRestore');
    const restored = await restoreWithAi(
      photo,
      task.restore,
      model === 'free' ? { id: 'flux_free' } : { id: RESTORE_MODEL.id, variantId: RESTORE_MODEL.variantId },
      apiKeys,
      signal
    );
    return { imageUrl: await shrink(restored.dataUrl), costOre: restored.costOre };
  }

  const [{ runStudioImageSynthesis }, { closestAspectRatio }] = await Promise.all([
    import('./imageEngine'),
    import('./uploadedItem'),
  ]);
  const size = photo && (await loadImage(photo));
  const made = await runStudioImageSynthesis(
    {
      prompt: task.prompt,
      genre: 'photorealism',
      qualityTier,
      aspectRatio: size ? closestAspectRatio(size.naturalWidth, size.naturalHeight) : '3:2',
      lens: 'auto',
      lighting: 'auto',
      specialistModel: photo && imageModel === 'auto' ? 'flux_kontext_edit' : 'auto',
      imageModel,
      magicPrompt: true,
      creativity: 4.5,
      batchCount: 1,
      preferredProvider: apiKeys.activeProvider,
      hasReferenceImage: Boolean(photo),
      referenceImageDataUrl: photo ?? null,
    },
    apiKeys,
    undefined,
    signal
  );
  return { imageUrl: await shrink(made.imageUrl), engine: made.providerUsed, costOre: made.actualCostOre };
}

/** Alle svarene i ett bilde: nummer, tekst, før og etter. */
export async function trialSheet(run: TrialRun): Promise<string> {
  const tasks = TRIAL_TASKS.filter((task) => run.results[task.id]?.imageUrl);
  const columns = 3;
  const cell = { w: 620, h: 400 };
  const canvas = document.createElement('canvas');
  canvas.width = columns * cell.w;
  canvas.height = Math.ceil(tasks.length / columns) * cell.h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (const [i, task] of tasks.entries()) {
    const x = (i % columns) * cell.w + 10;
    const y = Math.floor(i / columns) * cell.h + 10;
    const result = run.results[task.id];
    const sources = [photoFor(task, run.photos), result.imageUrl].filter((src): src is string => Boolean(src));
    const box = { w: (cell.w - 20 - (sources.length - 1) * 10) / sources.length, h: cell.h - 80 };
    for (const [j, src] of sources.entries()) {
      const img = await loadImage(src);
      const scale = Math.min(box.w / img.naturalWidth, box.h / img.naturalHeight);
      ctx.drawImage(img, x + j * (box.w + 10), y, img.naturalWidth * scale, img.naturalHeight * scale);
    }
    const verdict = result.correct === undefined ? '' : result.correct ? 'Riktig' : `Feil${result.reason ? `: ${result.reason}` : ''}`;
    ctx.fillStyle = '#18181b';
    ctx.font = '600 17px Inter, system-ui, sans-serif';
    ctx.fillText(`${task.id}. ${task.prompt}`, x, y + box.h + 24, cell.w - 20);
    ctx.font = '17px Inter, system-ui, sans-serif';
    ctx.fillText(verdict, x, y + box.h + 48, cell.w - 20);
  }
  return canvas.toDataURL('image/jpeg', 0.88);
}
