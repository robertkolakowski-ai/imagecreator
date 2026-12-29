import { formatOre } from '@agents/studio-graph/imageModels';
import React, { useEffect, useRef, useState } from 'react';
import { TRIAL_GOAL, TRIAL_PHOTOS, TRIAL_TASKS, type TrialPhotoId, type TrialTask } from '../data/trialTasks';
import { useDraft } from '../services/drafts';
import { CANCELLED_PAID, errorText, UserError } from '../services/errors';
import { saveMedia } from '../services/saveImage';
import {
  photoFor,
  readyTasks,
  runTrialTask,
  shrink,
  summary,
  taskCostOre,
  TRIAL_MODELS,
  trialCostOre,
  type TrialModelId,
  type TrialPhotos,
  trialReport,
  type TrialResult,
  type TrialRun,
  trialSheet,
  WRONG_REASONS,
} from '../services/trial';
import type { ProviderApiKeys } from '../types/studio';
import { withPrice } from './ImageModelPicker';

/** Flere enn dette samtidig gir kø hos bildetjenesten. */
const PARALLEL = 3;
/** Den eldste prøven slettes når det kommer en ny, så telefonen ikke fylles opp. */
const KEEP_RUNS = 3;

interface TrialViewProps {
  userId: string | null;
  apiKeys: ProviderApiKeys;
  hasFalKey: boolean;
  onAddKey: () => void;
  onRecordCostNok: (nok: number) => void;
}

const card = 'rounded-2xl bg-[#141824] p-4';
const primary =
  'min-h-12 w-full rounded-xl bg-indigo-600 px-4 text-base font-semibold text-white hover:bg-indigo-500 disabled:opacity-50';
const secondary = 'min-h-11 flex-1 rounded-xl bg-white/10 px-4 text-sm font-medium text-white hover:bg-white/15 disabled:opacity-50';
const choice = (active: boolean) =>
  `min-h-11 rounded-xl border px-4 text-sm ${
    active ? 'border-indigo-400 bg-indigo-500/20 text-white' : 'border-white/[0.12] text-zinc-200 hover:border-white/30'
  }`;

const PhotoSlot: React.FC<{
  id: TrialPhotoId;
  own?: string;
  disabled: boolean;
  onPick: (file: File) => void;
  onRemove: () => void;
}> = ({ id, own, disabled, onPick, onRemove }) => {
  const { label, hint, example } = TRIAL_PHOTOS[id];
  const src = own ?? example;
  return (
    <li className="flex items-center gap-3">
      {src ? (
        <img src={src} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
      ) : (
        <span aria-hidden className="h-14 w-14 shrink-0 rounded-lg border border-dashed border-white/25" />
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-base text-white">{label}</span>
        <span className="block text-sm text-zinc-400">{own ? 'Ditt bilde' : example ? `Eksempel. ${hint}` : `Mangler. ${hint}`}</span>
      </span>
      {own ? (
        <button type="button" disabled={disabled} onClick={onRemove} aria-label={`Fjern bildet: ${label}`} className="min-h-11 px-2 text-sm text-indigo-300 disabled:opacity-50">
          Fjern
        </button>
      ) : (
        <label className="flex min-h-11 cursor-pointer items-center px-2 text-sm text-indigo-300 focus-within:underline">
          Velg bilde
          <input
            type="file"
            accept="image/*"
            aria-label={`Velg bilde: ${label}`}
            disabled={disabled}
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) onPick(file);
            }}
          />
        </label>
      )}
    </li>
  );
};

const TaskResult: React.FC<{
  task: TrialTask;
  run: TrialRun;
  waiting: boolean;
  retryPrice: string;
  onJudge: (change: Partial<TrialResult>) => void;
  onRetry: () => void;
  retryDisabled: boolean;
}> = ({ task, run, waiting, retryPrice, onJudge, onRetry, retryDisabled }) => {
  const result = run.results[task.id];
  const before = photoFor(task, run.photos);
  return (
    <li className={`${card} space-y-3`}>
      <h3 className="text-base font-medium text-white">
        {task.id}. {task.prompt}
      </h3>
      {result?.imageUrl && (
        <div className={before ? 'grid grid-cols-2 gap-2' : ''}>
          {before && (
            <figure>
              <img src={before} alt="Før" loading="lazy" className="w-full rounded-lg" />
              <figcaption className="pt-1 text-sm text-zinc-400">Før</figcaption>
            </figure>
          )}
          <figure>
            <img src={result.imageUrl} alt={`Svaret på oppgave ${task.id}`} loading="lazy" className="w-full rounded-lg" />
            {before && <figcaption className="pt-1 text-sm text-zinc-400">Etter</figcaption>}
          </figure>
        </div>
      )}
      {result?.imageUrl && (
        <>
          <p className="text-sm text-zinc-300">Se etter: {task.check}</p>
          <div role="group" aria-label={`Vurder oppgave ${task.id}`} className="flex gap-2">
            <button type="button" aria-pressed={result.correct === true} onClick={() => onJudge({ correct: true, reason: undefined })} className={`${choice(result.correct === true)} flex-1`}>
              Riktig
            </button>
            <button type="button" aria-pressed={result.correct === false} onClick={() => onJudge({ correct: false })} className={`${choice(result.correct === false)} flex-1`}>
              Feil
            </button>
          </div>
          {result.correct === false && (
            <div role="group" aria-label="Hva var feil?" className="flex flex-wrap gap-2">
              {WRONG_REASONS.map((reason) => (
                <button key={reason} type="button" aria-pressed={result.reason === reason} onClick={() => onJudge({ reason })} className={choice(result.reason === reason)}>
                  {reason}
                </button>
              ))}
            </div>
          )}
        </>
      )}
      {result?.error && (
        <div className="space-y-2">
          <p className="text-sm text-rose-300">{result.error}</p>
          <button type="button" disabled={retryDisabled} onClick={onRetry} className="min-h-11 text-sm text-indigo-300 underline underline-offset-2 disabled:opacity-50">
            {withPrice('Prøv igjen', retryPrice)}
          </button>
        </div>
      )}
      {!result && <p className="text-sm text-zinc-400">{waiting ? 'Lages snart…' : 'Ikke kjørt'}</p>}
    </li>
  );
};

/** De samme 24 oppgavene hver gang, så vi ser om appen blir bedre til å gjøre det du ber om. */
export const TrialView: React.FC<TrialViewProps> = ({ userId, apiKeys, hasFalKey, onAddKey, onRecordCostNok }) => {
  const [photos, setPhotos] = useState<TrialPhotos>({});
  const [runs, setRuns] = useState<TrialRun[]>([]);
  const [model, setModel] = useState<TrialModelId>('nano_banana');
  const [shown, setShown] = useState(0);
  const [pending, setPending] = useState<number[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useDraft('prove', userId, { photos, runs, model }, (saved) => {
    if (saved.photos) setPhotos(saved.photos);
    if (saved.runs) setRuns(saved.runs);
    if (saved.model) setModel(saved.model);
  });
  useEffect(() => () => abortRef.current?.abort(), []);

  const busy = pending.length > 0;
  const run = runs[shown];
  const ready = readyTasks(photos);
  const needsKey = model !== 'free' && !hasFalKey;
  const cost = trialCostOre(ready, model);
  const missing = run ? readyTasks(run.photos).filter((task) => !run.results[task.id]) : [];

  const priceText = (ore: number) => (ore === 0 ? 'Gratis' : `ca. ${formatOre(ore)}`);

  const setResult = (startedAt: string, id: number, result: TrialResult) =>
    setRuns((prev) => prev.map((r) => (r.startedAt === startedAt ? { ...r, results: { ...r.results, [id]: result } } : r)));

  const work = async (target: TrialRun, tasks: TrialTask[]) => {
    const abort = new AbortController();
    abortRef.current = abort;
    setNotice(null);
    setPending(tasks.map((t) => t.id));
    const queue = [...tasks];
    const worker = async () => {
      for (let task = queue.shift(); task && !abort.signal.aborted; task = queue.shift()) {
        const { id } = task;
        try {
          const result = await runTrialTask(task, target.model, target.photos, apiKeys, abort.signal);
          if (result.costOre > 0) onRecordCostNok(result.costOre / 100);
          setResult(target.startedAt, id, result);
        } catch (err) {
          if (abort.signal.aborted) return;
          setResult(target.startedAt, id, { error: errorText(err), costOre: 0 });
        }
        setPending((prev) => prev.filter((p) => p !== id));
      }
    };
    await Promise.all(Array.from({ length: target.model === 'free' ? 1 : PARALLEL }, worker));
    if (abort.signal.aborted && target.model !== 'free') setNotice(CANCELLED_PAID);
    setPending([]);
  };

  const start = () => {
    const next: TrialRun = { startedAt: new Date().toISOString(), model, photos, results: {} };
    setRuns((prev) => [next, ...prev].slice(0, KEEP_RUNS));
    setShown(0);
    void work(next, ready);
  };

  const pickPhoto = async (id: TrialPhotoId, file: File) => {
    const url = URL.createObjectURL(file);
    try {
      const small = await shrink(url, 1536).catch(() => {
        throw new UserError('Kunne ikke lese bildet. Prøv en JPG- eller PNG-fil.');
      });
      setPhotos((prev) => ({ ...prev, [id]: small }));
      setNotice(null);
    } catch (err) {
      setNotice(errorText(err));
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  const copyReport = async () => {
    try {
      await navigator.clipboard.writeText(trialReport(run));
      setNotice('Resultatet er kopiert.');
    } catch {
      setNotice('Resultatet ble ikke kopiert. Lagre svarene som bilde i stedet.');
    }
  };

  const saveSheet = async () => {
    try {
      await saveMedia(await trialSheet(run), `proven-${run.startedAt.slice(0, 10)}.jpg`);
    } catch (err) {
      setNotice(errorText(err, 'Bildet ble ikke laget. Prøv igjen.'));
    }
  };

  const score = run && summary(run);

  return (
    <main className="mx-auto max-w-2xl space-y-6 px-4 py-6 lg:py-10">
      <p className="text-base text-zinc-200">
        Appen gjør 24 vanlige oppgaver, og du sier om svarene er riktige. Målet er minst {TRIAL_GOAL}. Kjør prøven på nytt
        senere, så ser vi om appen er blitt bedre.
      </p>

      <section className={`${card} space-y-4`}>
        <h2 className="text-lg font-semibold text-white">Bildene som skal endres</h2>
        <p className="text-sm text-zinc-300">
          Bruk gjerne egne. De sendes til bildetjenesten når prøven kjøres, så velg bilder av folk som har sagt ja.
        </p>
        <ul className="space-y-3">
          {(Object.keys(TRIAL_PHOTOS) as TrialPhotoId[]).map((id) => (
            <PhotoSlot
              key={id}
              id={id}
              own={photos[id]}
              disabled={busy}
              onPick={(file) => void pickPhoto(id, file)}
              onRemove={() => setPhotos(({ [id]: _removed, ...rest }) => rest)}
            />
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-white">Modell</h2>
        <div role="group" aria-label="Modell" className="flex flex-wrap gap-2">
          {(Object.keys(TRIAL_MODELS) as TrialModelId[]).map((id) => (
            <button key={id} type="button" disabled={busy} aria-pressed={model === id} onClick={() => setModel(id)} className={choice(model === id)}>
              {TRIAL_MODELS[id].label}
              {id !== 'free' && `, ${priceText(trialCostOre(ready, id))}`}
            </button>
          ))}
        </div>
        {ready.length < TRIAL_TASKS.length && (
          <p className="text-sm text-amber-200">
            {TRIAL_TASKS.length - ready.length} oppgaver hoppes over fordi bildene mangler.
          </p>
        )}
        {busy ? (
          <div className="space-y-3">
            <p role="status" className="text-base text-white">
              {pending.length} oppgaver igjen. La siden stå åpen.
            </p>
            <button type="button" onClick={() => abortRef.current?.abort()} className={`${secondary} w-full`}>
              Avbryt
            </button>
          </div>
        ) : needsKey ? (
          <button type="button" onClick={onAddKey} className={primary}>
            Legg inn nøkkel fra fal.ai
          </button>
        ) : (
          <button type="button" onClick={start} className={primary}>
            {withPrice(`Start prøven med ${ready.length} oppgaver`, priceText(cost))}
          </button>
        )}
        {notice && <p role="status" className="text-sm text-zinc-200">{notice}</p>}
      </section>

      {run && score && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-white">Resultat</h2>
          {runs.length > 1 && (
            <div role="group" aria-label="Velg prøve" className="flex flex-wrap gap-2">
              {runs.map((r, i) => (
                <button key={r.startedAt} type="button" aria-pressed={i === shown} onClick={() => setShown(i)} className={choice(i === shown)}>
                  {new Date(r.startedAt).toLocaleString('nb-NO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  , {TRIAL_MODELS[r.model].label}: {summary(r).correct} riktige
                </button>
              ))}
            </div>
          )}
          <p className="text-base text-white">
            {score.correct} riktige av {score.judged} vurderte. {score.made} bilder laget
            {score.costOre > 0 && ` for ca. ${formatOre(score.costOre)}`}.
          </p>
          {!busy && score.judged < score.made && (
            <p className="text-base text-zinc-300">
              {score.made - score.judged} av bildene er ikke vurdert. Trykk Riktig eller Feil under dem, så kommer svaret med i bildet du lagrer.
            </p>
          )}
          <div className="flex gap-3">
            <button type="button" disabled={busy || score.made === 0} onClick={() => void saveSheet()} className={secondary}>
              Lagre alt i ett bilde
            </button>
            <button type="button" disabled={busy} onClick={() => void copyReport()} className={secondary}>
              Kopier resultatet
            </button>
          </div>
          {!busy && missing.length > 0 && !(run.model !== 'free' && !hasFalKey) && (
            <button type="button" onClick={() => void work(run, missing)} className={primary}>
              {withPrice(`Fortsett med ${missing.length} oppgaver`, priceText(trialCostOre(missing, run.model)))}
            </button>
          )}
          <ul className="space-y-4">
            {TRIAL_TASKS.map((task) => (
              <TaskResult
                key={task.id}
                task={task}
                run={run}
                waiting={shown === 0 && pending.includes(task.id)}
                retryPrice={priceText(taskCostOre(task, run.model))}
                retryDisabled={busy}
                onRetry={() => void work(run, [task])}
                onJudge={(change) => setResult(run.startedAt, task.id, { ...run.results[task.id], ...change })}
              />
            ))}
          </ul>
        </section>
      )}
    </main>
  );
};
