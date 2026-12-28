import { ImagePlus, X } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { getImageModelBlock, IMAGE_MODELS, isPaidImageModel } from '@agents/studio-graph/imageModels';
import type { ImageModelId } from '@agents/types';
import { beforeAfterImage, cleanOnDevice, removeSpot, restoreWithAi, type Rendered } from '../services/photoRestore';
import type { CleanSettings } from '../services/photoRestore/clean';
import { RESTORE_MODEL, type RestoreTask } from '../services/photoRestore/prompts';
import { FULL_FRAME, type Corners } from '../services/photoRestore/straighten';
import { CANCELLED_PAID, errorText } from '../services/errors';
import { saveMedia } from '../services/saveImage';
import { createUploadedItem } from '../services/uploadedItem';
import {
  DEFAULT_DARKROOM,
  type DarkroomAdjustments,
  type ProviderApiKeys,
  type StudioImageItem,
} from '../types/studio';
import { CornerPicker } from './CornerPicker';
import { ImageChooser } from './ImageChooser';
import { CancelButton, ErrorNotice } from './JobStatus';
import { orderPriceLabel, withPrice } from './ImageModelPicker';
import { ImageModelStep } from './ImageModelStep';
import { StepHeading } from './ModelDropdown';
import { MoreOptions } from './MoreOptions';

interface RestoreViewProps {
  items: StudioImageItem[];
  apiKeys: ProviderApiKeys;
  hasFalKey: boolean;
  onAddKey: () => void;
  onSave: (
    base: StudioImageItem,
    dataUrl: string,
    width: number,
    height: number,
    adjustments: DarkroomAdjustments,
    titleSuffix: string
  ) => void;
  onRecordCostNok: (nok: number) => void;
}

interface Draft extends Rendered {
  label: string;
  /** Tidligere utgaver av samme forslag, så flekker kan angres. */
  undo: Rendered[];
  saved: boolean;
}

const PHOTO_TIPS = [
  'Bruk dagslys fra siden, for eksempel ved et vindu. Slå av blits og taklampe.',
  'Er papiret blankt, vipp det litt til gjenskinnet forsvinner.',
  'Hold mobilen rett over, og få med hele papiret.',
  'Får du ikke bort gjenskinnet, ta to–fire bilder fra litt ulik vinkel. Appen kan sette sammen de gode delene.',
  'Har du en skanner, gir den ofte jevnere lys enn mobilen.',
];

const SLIDERS: Array<{ id: 'texture' | 'light' | 'contrast'; label: string }> = [
  { id: 'texture', label: 'Fjern mønster, prikker og korn' },
  { id: 'light', label: 'Jevn ut lyset' },
  { id: 'contrast', label: 'Frisk opp falmede toner' },
];

const TASK_TEXT: Record<RestoreTask, { button: string; busy: string; label: string }> = {
  repair: { button: 'Reparer med AI', busy: 'Reparerer bildet…', label: 'Reparert' },
  colorize: { button: 'Fargelegg med AI', busy: 'Fargelegger bildet…', label: 'Farger' },
};

/** Flere bilder gir lite ekstra, og tar lang tid på telefonen. */
const MAX_OTHERS = 3;

const primaryClass =
  'min-h-12 rounded-xl bg-indigo-600 px-5 text-base font-semibold text-white hover:bg-indigo-500 disabled:opacity-50';
const secondaryClass =
  'min-h-12 rounded-xl bg-white/10 px-4 text-sm font-medium text-white hover:bg-white/15 disabled:opacity-50';

const PhotoTips: React.FC = () => (
  <ul className="list-disc space-y-1.5 pl-5 text-sm text-zinc-300">
    {PHOTO_TIPS.map((tip) => (
      <li key={tip}>{tip}</li>
    ))}
  </ul>
);

function mergeText(others: number, unmatched: number): string | null {
  if (others === 0) return null;
  const used = others - unmatched + 1;
  if (unmatched === 0) return `Satt sammen av ${used} bilder. Se etter at ansikter og kanter er skarpe.`;
  if (used === 1) return 'De andre bildene passet ikke oppå det første, så bare det første er brukt. Prøv med bilder tatt fra nesten samme vinkel.';
  return `Satt sammen av ${used} bilder. ${unmatched === 1 ? 'Ett bilde' : `${unmatched} bilder`} passet ikke, og er ikke brukt.`;
}

export const RestoreView: React.FC<RestoreViewProps> = ({ items, apiKeys, hasFalKey, onAddKey, onSave, onRecordCostNok }) => {
  const [photo, setPhoto] = useState<StudioImageItem | null>(null);
  const [corners, setCorners] = useState<Corners>(FULL_FRAME);
  const [others, setOthers] = useState<string[]>([]);
  const othersRef = useRef<HTMLInputElement>(null);
  const [mergeNote, setMergeNote] = useState<string | null>(null);
  const [settings, setSettings] = useState<CleanSettings | null>(null);
  const [before, setBefore] = useState<Rendered | null>(null);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [active, setActive] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<{ message: string; retry?: () => void } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [showBefore, setShowBefore] = useState(false);
  const [pickedModel, setPickedModel] = useState<{ id: ImageModelId; variantId?: string } | null>(null);
  const [spotMode, setSpotMode] = useState(false);
  const [spotSize, setSpotSize] = useState(3);
  const topRef = useRef<HTMLDivElement>(null);
  // Svar som kommer etter at et annet bilde er valgt, skal ikke vises på det nye.
  const photoIdRef = useRef<string | null>(null);

  useEffect(
    () => () => {
      photoIdRef.current = null;
    },
    []
  );

  const choosePhoto = (next: StudioImageItem | null) => {
    photoIdRef.current = next?.id ?? null;
    setPhoto(next);
    setCorners(FULL_FRAME);
    setOthers([]);
    setMergeNote(null);
    setSettings(null);
    setBefore(null);
    setDrafts([]);
    setActive(0);
    setSpotMode(false);
    setShowBefore(false);
    setBusy(null);
    setError(null);
  };

  const run = async (message: string, job: (signal: AbortSignal) => Promise<void>) => {
    const abort = new AbortController();
    abortRef.current = abort;
    setBusy(message);
    setError(null);
    const id = photoIdRef.current;
    try {
      await job(abort.signal);
    } catch (err) {
      if (photoIdRef.current !== id) return;
      if (!abort.signal.aborted) setError({ message: errorText(err), retry: () => void run(message, job) });
      else if (isPaidImageModel(model.id)) setError({ message: CANCELLED_PAID });
    } finally {
      if (photoIdRef.current === id) setBusy(null);
    }
  };

  const model = pickedModel ?? (hasFalKey ? RESTORE_MODEL : { id: 'flux_free' as const });
  const priceText = orderPriceLabel(model.id, model.variantId, 1) ?? '';
  const modelBlocked = Boolean(getImageModelBlock(model.id, { hasFalKey, hasOwnPhoto: true }));

  if (!photo) {
    return (
      <main className="mx-auto max-w-2xl space-y-6 px-4 py-6 lg:py-10">
        <h2 className="text-2xl font-semibold tracking-tight text-white">Hvilket bilde vil du restaurere?</h2>
        <section className="space-y-2 rounded-2xl bg-[#141824] p-4">
          <h3 className="text-base font-semibold text-white">Slik tar du bilde av papirbildet</h3>
          <PhotoTips />
        </section>
        <ImageChooser items={items} onSelect={choosePhoto} onUpload={async (file) => choosePhoto(await createUploadedItem(file))} />
      </main>
    );
  }

  const clean = () =>
    run(others.length > 0 ? 'Setter sammen og renser…' : 'Renser bildet…', async () => {
      const result = await cleanOnDevice(photo.imageUrl, others, corners, settings);
      if (photoIdRef.current !== photo.id) return;
      setMergeNote(mergeText(others.length, result.unmatched.length));
      setBefore(result.before);
      setSettings(result.settings);
      setDrafts((prev) => [{ ...result.after, label: 'Renset', undo: [], saved: false }, ...prev.slice(1)]);
      setActive(0);
      topRef.current?.scrollIntoView({ block: 'start' });
    });

  const addOthers = (files: File[]) =>
    run('Åpner bildene…', async () => {
      const added: string[] = [];
      for (const file of files.slice(0, MAX_OTHERS - others.length)) added.push((await createUploadedItem(file)).imageUrl);
      if (photoIdRef.current === photo.id) setOthers((prev) => [...prev, ...added].slice(0, MAX_OTHERS));
    });

  const errorBox = error && <ErrorNotice message={error.message} onRetry={error.retry} onClose={() => setError(null)} />;

  const draft = drafts[active];
  if (!draft || !before || !settings) {
    return (
      <main ref={topRef} className="mx-auto max-w-3xl space-y-5 px-4 py-6">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold text-white">Dra hjørnene til kanten av papiret</h2>
          <p className="text-sm text-zinc-400">Da rettes bildet opp, og bordet rundt blir borte.</p>
        </div>
        <CornerPicker src={photo.imageUrl} corners={corners} onChange={setCorners} />
        <section className="space-y-3 rounded-2xl bg-[#141824] p-4">
          <h3 className="text-base font-semibold text-white">Er det gjenskinn i bildet?</h3>
          <p className="text-sm text-zinc-300">
            Legg til flere bilder av det samme papirbildet, tatt fra litt ulik vinkel. Appen bruker delene uten gjenskinn.
          </p>
          {others.length > 0 && (
            <ul className="flex flex-wrap gap-3">
              {others.map((src, i) => (
                <li key={src} className="relative">
                  <img src={src} alt={`Ekstra bilde ${i + 1}`} className="h-24 w-20 rounded-lg object-cover" />
                  <button
                    type="button"
                    disabled={Boolean(busy)}
                    aria-label={`Fjern ekstra bilde ${i + 1}`}
                    onClick={() => setOthers((prev) => prev.filter((other) => other !== src))}
                    className="absolute right-0 top-0 flex h-11 w-11 items-start justify-end p-1 text-white"
                  >
                    <X aria-hidden className="h-6 w-6 rounded-full bg-[#07080C]/80 p-1" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <input
            ref={othersRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              e.target.value = '';
              if (files.length > 0) void addOthers(files);
            }}
          />
          {others.length < MAX_OTHERS && (
            <button type="button" disabled={Boolean(busy)} onClick={() => othersRef.current?.click()} className={`${secondaryClass} flex items-center gap-2`}>
              <ImagePlus aria-hidden className="h-5 w-5" />
              Legg til bilder
            </button>
          )}
        </section>
        {errorBox}
        <div className="flex flex-col gap-2 sm:flex-row">
          <button type="button" disabled={Boolean(busy)} onClick={() => void clean()} className={`${primaryClass} sm:flex-1`}>
            {busy ?? 'Rens bildet'}
          </button>
          <button type="button" onClick={() => choosePhoto(null)} className={secondaryClass}>
            Bytt bilde
          </button>
        </div>
        <p className="text-sm text-zinc-400">Rensingen er gratis og skjer på enheten din. Ansiktene tegnes ikke på nytt.{others.length > 0 && ' Med flere bilder kan det ta et halvt minutt.'}</p>
      </main>
    );
  }

  const updateDraft = (change: Partial<Draft>) =>
    setDrafts((prev) => prev.map((d, i) => (i === active ? { ...d, ...change } : d)));

  const save = async () => {
    if (!draft.saved) {
      onSave(photo, draft.dataUrl, draft.width, draft.height, { ...DEFAULT_DARKROOM, sharpness: 0 }, draft.label);
      updateDraft({ saved: true });
    }
    await saveMedia(draft.dataUrl, `restaurert-${Date.now()}.jpg`);
  };

  const saveComparison = () =>
    run('Lager bildet…', async () => {
      await saveMedia(await beforeAfterImage(before, draft), `for-og-etter-${Date.now()}.jpg`);
    });

  const runAi = (task: RestoreTask) =>
    run(TASK_TEXT[task].busy, async (signal) => {
      const result = await restoreWithAi(draft.dataUrl, task, model, apiKeys, signal);
      if (result.costOre > 0) onRecordCostNok(result.costOre / 100);
      const number = drafts.filter((d) => d.label.startsWith(TASK_TEXT[task].label)).length + 1;
      const label = `${TASK_TEXT[task].label} ${number}`;
      const { costOre: _costOre, ...image } = result;
      // AI-forslag lagres med en gang, også om du har gått til en annen side.
      onSave(photo, image.dataUrl, image.width, image.height, { ...DEFAULT_DARKROOM, sharpness: 0 }, label);
      if (photoIdRef.current !== photo.id) return;
      setDrafts((prev) => [...prev, { ...image, label, undo: [], saved: true }]);
      setActive(drafts.length);
      setSpotMode(false);
      topRef.current?.scrollIntoView({ block: 'start' });
    });

  const removeSpotAt = (event: React.MouseEvent<HTMLImageElement>) => {
    if (!spotMode || busy) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.height;
    void run('Fjerner flekken…', async () => {
      const next = await removeSpot(draft.dataUrl, x, y, spotSize / 100);
      if (!next || photoIdRef.current !== photo.id) return;
      const { dataUrl, width, height } = draft;
      updateDraft({ ...next, saved: false, undo: [...draft.undo.slice(-9), { dataUrl, width, height }] });
    });
  };

  const undoSpot = () => {
    const last = draft.undo[draft.undo.length - 1];
    if (last) updateDraft({ ...last, saved: false, undo: draft.undo.slice(0, -1) });
  };

  const provider = isPaidImageModel(model.id)
    ? `Bildet sendes til ${IMAGE_MODELS[model.id].maker} via fal.ai.`
    : 'Bildet sendes til en åpen tjeneste hos Hugging Face, og det kan være kø.';

  return (
    <main ref={topRef} className="mx-auto max-w-6xl scroll-mt-20 px-4 py-6">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <figure className="hidden space-y-2 md:block">
              <img src={before.dataUrl} alt="Bildet før" className="mx-auto max-h-[70vh] rounded-xl" />
              <figcaption className="text-center text-sm text-zinc-400">Før</figcaption>
            </figure>
            <figure className="space-y-2">
              <div className="relative mx-auto w-fit overflow-hidden rounded-xl">
                <img
                  src={showBefore ? before.dataUrl : draft.dataUrl}
                  alt={showBefore ? 'Bildet før' : `Bildet etter: ${draft.label}`}
                  onClick={removeSpotAt}
                  className={`max-h-[70vh] ${spotMode ? 'cursor-crosshair' : ''}`}
                />
                {busy && (
                  <div role="status" className="absolute inset-0 flex flex-col items-center justify-center bg-[#07080C]/60 text-sm font-semibold text-white">
                    {busy}
                    {Object.values(TASK_TEXT).some((t) => t.busy === busy) && <CancelButton onClick={() => abortRef.current?.abort()} />}
                  </div>
                )}
              </div>
              <figcaption className="text-center text-sm text-zinc-400">{showBefore ? 'Før' : draft.label}</figcaption>
            </figure>
          </div>

          {mergeNote && active === 0 && <p role="status" className="text-sm text-zinc-300">{mergeNote}</p>}

          {drafts.length > 1 && (
            <div className="space-y-2">
              <div role="group" aria-label="Velg forslag" className="flex gap-2 overflow-x-auto pb-1">
                {drafts.map((d, i) => (
                  <button
                    key={d.label}
                    type="button"
                    aria-pressed={i === active}
                    onClick={() => {
                      setActive(i);
                      setShowBefore(false);
                    }}
                    className={`shrink-0 rounded-xl p-1.5 text-xs text-white ${i === active ? 'bg-indigo-600' : 'bg-white/10 hover:bg-white/15'}`}
                  >
                    <img src={d.dataUrl} alt="" className="mb-1 h-20 w-16 rounded-lg object-cover" />
                    {d.label}
                  </button>
                ))}
              </div>
              <p className="text-sm text-zinc-300">
                AI kan gjette på ansiktstrekk. Sammenlign med originalen, og velg det som ligner mest.
              </p>
            </div>
          )}
          {errorBox}
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled={Boolean(busy)} onClick={() => void save()} className={`${primaryClass} max-md:col-span-1 md:col-span-2`}>
              Lagre
            </button>
            <button type="button" aria-pressed={showBefore} onClick={() => setShowBefore((v) => !v)} className={`${secondaryClass} md:hidden`}>
              {showBefore ? 'Vis etter' : 'Vis før'}
            </button>
            <button type="button" disabled={Boolean(busy)} onClick={() => void saveComparison()} className={`${secondaryClass} col-span-2`}>
              Lagre før og etter i ett bilde
            </button>
          </div>

          <section className="space-y-3 rounded-2xl bg-[#141824] p-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-white">Flekker og riper</h3>
              {draft.undo.length > 0 && (
                <button type="button" disabled={Boolean(busy)} onClick={undoSpot} className="text-sm text-indigo-300 underline underline-offset-4 hover:text-white">
                  Angre
                </button>
              )}
            </div>
            <button
              type="button"
              aria-pressed={spotMode}
              onClick={() => {
                if (!spotMode) topRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
                setSpotMode((v) => !v);
                setShowBefore(false);
              }}
              className={`w-full ${spotMode ? primaryClass : secondaryClass}`}
            >
              {spotMode ? 'Ferdig med flekker' : 'Fjern flekker'}
            </button>
            {spotMode && (
              <label className="block space-y-1 text-sm text-zinc-300">
                Trykk på flekkene i bildet. Størrelse:
                <input type="range" min={1} max={12} step={0.5} value={spotSize} onChange={(e) => setSpotSize(Number(e.target.value))} className="w-full accent-indigo-500" />
              </label>
            )}
          </section>

          <section className="space-y-3 rounded-2xl bg-[#141824] p-4">
            <h3 className="text-sm font-semibold text-white">Når noe er ødelagt</h3>
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-white">
                <StepHeading step={1}>Velg modell</StepHeading>
              </h4>
              <ImageModelStep
                hideAuto
                hasOwnPhoto
                value={model.id}
                variantId={model.variantId}
                qualityTier="free"
                priceText={priceText}
                hasFalKey={hasFalKey}
                hasPaidKey={hasFalKey}
                onChange={(id, variantId) => setPickedModel({ id, variantId })}
                onChangeTier={() => {}}
                onAddKey={onAddKey}
              />
            </div>
            <h4 className="text-sm font-medium text-white">
              <StepHeading step={2}>Velg hva AI skal gjøre</StepHeading>
            </h4>
            <div className="grid grid-cols-2 gap-2">
              {(['repair', 'colorize'] as const).map((task) => (
                <button key={task} type="button" disabled={Boolean(busy) || modelBlocked} onClick={() => void runAi(task)} className={secondaryClass}>
                  {withPrice(TASK_TEXT[task].button, priceText)}
                </button>
              ))}
            </div>
            <p className="text-xs text-zinc-400">{provider} Lag gjerne flere, og velg det beste. Fargene er gjetning.</p>
          </section>

          <MoreOptions title="Juster rensingen">
            {SLIDERS.map(({ id, label }) => (
              <label key={id} className="block space-y-1 text-sm text-zinc-300">
                {label}
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={settings[id]}
                  onChange={(e) => setSettings({ ...settings, [id]: Number(e.target.value) })}
                  className="w-full accent-indigo-500"
                />
              </label>
            ))}
            <label className="flex min-h-11 items-center gap-3 text-sm text-zinc-200">
              <input
                type="checkbox"
                checked={settings.blackAndWhite}
                onChange={(e) => setSettings({ ...settings, blackAndWhite: e.target.checked })}
                className="h-5 w-5 accent-indigo-500"
              />
              Rent svart-hvitt, uten gulning
            </label>
            <button type="button" disabled={Boolean(busy)} onClick={() => void clean()} className={`w-full ${secondaryClass}`}>
              Rens på nytt
            </button>
          </MoreOptions>

          <MoreOptions title="Råd for et bedre resultat">
            <PhotoTips />
          </MoreOptions>

          <div className="flex gap-4 text-sm">
            <button
              type="button"
              disabled={Boolean(busy)}
              onClick={() => {
                setDrafts([]);
                setBefore(null);
                setSpotMode(false);
              }}
              className="py-2 text-indigo-300 underline underline-offset-4 hover:text-white"
            >
              Flytt hjørnene
            </button>
            <button type="button" onClick={() => choosePhoto(null)} className="py-2 text-indigo-300 underline underline-offset-4 hover:text-white">
              Bytt bilde
            </button>
          </div>
        </div>
      </div>
    </main>
  );
};
