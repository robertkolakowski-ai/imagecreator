import { QUALITY_TIERS } from '@agents/studio-graph/catalog';
import {
  COMMON_CONTENT_RULES,
  formatOre,
  getImageModelBlock,
  getImageModelCostOre,
  getImageModelVariant,
  IMAGE_MODELS,
  IMAGE_MODEL_ORDER,
  IMAGE_MODELS_CHECKED_AT,
  ImageModelBlock,
  ImageModelSpec,
  isPaidImageModel,
  usdToOre,
} from '@agents/studio-graph/imageModels';
import type { ImageModelId, QualityTierId } from '@agents/types';
import { Check, ChevronDown, Cpu, Minus, X } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';

const BLOCK_TEXT: Record<ImageModelBlock, string> = {
  needs_key: 'Trenger en nøkkel fra fal.ai',
  no_own_photo: 'Kan ikke endre bildet du har lastet opp',
  needs_own_photo: 'Last opp et bilde først',
};

const CHECKED_DATE = new Date(`${IMAGE_MODELS_CHECKED_AT}T12:00:00`).toLocaleDateString('nb-NO', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

export function imageModelBlockText(block: ImageModelBlock): string {
  return BLOCK_TEXT[block];
}

export function imageModelName(id: ImageModelId): string {
  return id === 'auto' ? 'Automatisk' : IMAGE_MODELS[id].name;
}

/** Hvem som har laget modellen, og om den går gjennom fal.ai-nøkkelen. */
export function modelSourceLabel(spec: ImageModelSpec): string {
  return isPaidImageModel(spec.id) ? `${spec.maker}, via fal.ai` : spec.maker;
}

type Need = 'all' | 'free' | 'photo' | 'text' | 'logo' | 'edit' | 'print';

const NEEDS: Array<{ id: Need; label: string; models: ImageModelSpec['id'][] }> = [
  { id: 'all', label: 'Alle', models: IMAGE_MODEL_ORDER },
  { id: 'free', label: 'Gratis', models: ['flux_free'] },
  { id: 'photo', label: 'Foto', models: ['flux3', 'nano_banana', 'seedream'] },
  { id: 'text', label: 'Tekst i bildet', models: ['ideogram', 'gpt_image'] },
  { id: 'logo', label: 'Logo og grafikk', models: ['recraft', 'ideogram'] },
  { id: 'edit', label: 'Endre eget bilde', models: ['nano_banana', 'flux3', 'kontext', 'flux_free'] },
  { id: 'print', label: 'Store bilder', models: ['seedream', 'nano_banana'] },
];

/** Reglene som gjelder uansett modell. Brukes i velgeren og i guiden. */
export const ImageContentRules: React.FC = () => (
  <div className="space-y-3 text-xs leading-relaxed">
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <p className="font-semibold text-emerald-300 mb-1">Dette går fint</p>
        <ul className="space-y-1 text-zinc-300">
          {COMMON_CONTENT_RULES.allowed.map((t) => (
            <li key={t} className="flex gap-1.5">
              <Check aria-hidden className="w-3.5 h-3.5 mt-0.5 shrink-0 text-emerald-400" />
              {t}
            </li>
          ))}
        </ul>
      </div>
      <div>
        <p className="font-semibold text-rose-300 mb-1">Dette er ikke lov</p>
        <ul className="space-y-1 text-zinc-300">
          {COMMON_CONTENT_RULES.notAllowed.map((t) => (
            <li key={t} className="flex gap-1.5">
              <X aria-hidden className="w-3.5 h-3.5 mt-0.5 shrink-0 text-rose-400" />
              {t}
            </li>
          ))}
        </ul>
      </div>
    </div>
    <p className="text-zinc-400">{COMMON_CONTENT_RULES.note}</p>
  </div>
);

export const ImageModelFacts: React.FC<{ spec: ImageModelSpec }> = ({ spec }) => (
  <div className="space-y-3 text-xs leading-relaxed">
    <div>
      <p className="font-medium text-zinc-400 mb-1">Best til</p>
      <ul className="space-y-1 text-zinc-200">
        {spec.bestFor.map((t) => (
          <li key={t} className="flex gap-1.5">
            <Check aria-hidden className="w-3.5 h-3.5 mt-0.5 shrink-0 text-emerald-400" />
            {t}
          </li>
        ))}
      </ul>
    </div>
    <div>
      <p className="font-medium text-zinc-400 mb-1">Begrensninger</p>
      <ul className="space-y-1 text-zinc-300">
        {spec.weakerAt.map((t) => (
          <li key={t} className="flex gap-1.5">
            <Minus aria-hidden className="w-3.5 h-3.5 mt-0.5 shrink-0 text-amber-400" />
            {t}
          </li>
        ))}
      </ul>
    </div>
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-zinc-300">
      <dt className="text-zinc-400">Tekst i bildet</dt>
      <dd>{spec.text}</dd>
      <dt className="text-zinc-400">Endre eget bilde</dt>
      <dd>{spec.supportsOwnPhoto ? 'ja' : 'nei'}</dd>
      <dt className="text-zinc-400">Størrelse</dt>
      <dd>{spec.maxSizeLabel}</dd>
      <dt className="text-zinc-400">Tid</dt>
      <dd>{spec.speedLabel}</dd>
    </dl>
    <p className="text-zinc-400">
      <span className="font-medium">Innhold: </span>
      {spec.contentNote}
    </p>
    <p className="flex flex-wrap gap-x-3 gap-y-1">
      {spec.sources.map((s) => (
        <a
          key={s.url}
          href={s.url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 items-center text-indigo-300 underline underline-offset-2 hover:text-indigo-200 lg:min-h-0"
        >
          {s.label}
        </a>
      ))}
    </p>
  </div>
);

export function imageModelPriceLabel(spec: ImageModelSpec): string {
  if (spec.variants.length === 0) return 'Gratis';
  const ores = spec.variants.map((v) => usdToOre(v.usd));
  const min = Math.min(...ores);
  const max = Math.max(...ores);
  if (min === max) return `ca. ${formatOre(min)}`;
  const from = max < 100 ? String(min) : (min / 100).toFixed(2).replace('.', ',');
  return `ca. ${from}–${formatOre(max)}`;
}

export const PriceNote: React.FC = () => (
  <p className="text-2xs text-zinc-400 leading-relaxed">
    Prisene er per bilde, regnet om med 10 kr per dollar og sjekket {CHECKED_DATE}. fal.ai trekker beløpet fra
    kontoen nøkkelen hører til. Vi har ikke funnet ut om et bilde som stoppes av filteret, også koster penger.
  </p>
);

interface ImageModelPickerProps {
  value: ImageModelId;
  variantId?: string;
  hasFalKey: boolean;
  hasOwnPhoto: boolean;
  onChange: (id: ImageModelId, variantId?: string) => void;
  onAddKey: () => void;
  /** Vis som lenken «Sammenlign modellene» i stedet for en knapp med valgt modell. */
  asLink?: boolean;
  hideAuto?: boolean;
}

export const ImageModelPicker: React.FC<ImageModelPickerProps> = ({
  value,
  variantId,
  hasFalKey,
  hasOwnPhoto,
  onChange,
  onAddKey,
  asLink,
  hideAuto,
}) => {
  const [open, setOpen] = useState(false);
  const [need, setNeed] = useState<Need>('all');
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && dialog && !dialog.open) dialog.showModal();
  }, [open]);

  const close = () => {
    dialogRef.current?.close();
    setOpen(false);
  };
  const choose = (id: ImageModelId, variant?: string) => {
    onChange(id, variant);
    close();
  };
  const visible = NEEDS.find((n) => n.id === need)?.models ?? IMAGE_MODEL_ORDER;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className={
          asLink
            ? 'text-xs text-indigo-300 underline underline-offset-4 hover:text-indigo-200'
            : 'bg-[#10131D] border border-white/[0.09] hover:border-indigo-400/60 rounded-xl px-2.5 py-2 text-xs text-zinc-200 flex items-center gap-1.5 focus:outline-none focus-visible:border-indigo-400'
        }
      >
        {asLink ? (
          'Sammenlign modellene og se reglene'
        ) : (
          <>
            <Cpu aria-hidden className="w-3.5 h-3.5 text-indigo-400" />
            <span className="sr-only">Velg modell. Valgt: </span>
            {imageModelName(value)}
            <ChevronDown aria-hidden className="w-3.5 h-3.5 text-zinc-400" />
          </>
        )}
      </button>

      {open && (
        <dialog
          ref={dialogRef}
          aria-labelledby="model-picker-title"
          onClose={() => setOpen(false)}
          onClick={(e) => e.target === e.currentTarget && close()}
          className="m-auto w-[min(64rem,calc(100vw-1.5rem))] max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-2xl border border-white/[0.12] bg-[#0B0E16] p-0 text-zinc-100 backdrop:bg-black/70"
        >
          <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-white/[0.08] bg-[#0B0E16] p-4 sm:px-6">
            <div>
              <h2 id="model-picker-title" className="text-base font-semibold text-white">
                Velg bildemodell
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                Velger du en betalt modell, brukes bare den. Feiler den, får du beskjed i stedet for et bilde fra en annen modell.
              </p>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Lukk"
              className="p-2 -m-1 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-4 p-4 sm:p-6">
            <details className="rounded-xl border border-white/[0.09] bg-[#10131D] p-3.5">
              <summary className="cursor-pointer text-sm font-medium text-zinc-100">
                Kan jeg lage hva jeg vil? Nesten. Se hva som ikke er lov
              </summary>
              <div className="mt-3">
                <ImageContentRules />
              </div>
            </details>

            {!hideAuto && (
              <button
                type="button"
                onClick={() => choose('auto')}
                aria-pressed={value === 'auto'}
                className={`w-full rounded-xl border p-3.5 text-left transition ${
                  value === 'auto'
                    ? 'border-indigo-400 bg-indigo-500/10'
                    : 'border-white/[0.09] bg-[#10131D] hover:border-white/25'
                }`}
              >
                <span className="block text-sm font-semibold text-white">Automatisk</span>
                <span className="block text-xs text-zinc-400 mt-0.5">
                  Du velger kvalitet, og appen velger modell ut fra motivet. Er modellen opptatt, kan en annen ta over.
                </span>
              </button>
            )}

            <div role="group" aria-label="Hva skal du lage?" className="flex flex-wrap gap-1.5">
              {NEEDS.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  aria-pressed={need === n.id}
                  onClick={() => setNeed(n.id)}
                  className={`rounded-lg border px-3 py-1.5 text-xs transition ${
                    need === n.id
                      ? 'border-indigo-400 bg-indigo-500/20 text-white'
                      : 'border-white/[0.09] text-zinc-300 hover:border-white/25'
                  }`}
                >
                  {n.label}
                </button>
              ))}
            </div>

            <ul className="grid gap-3 md:grid-cols-2">
              {visible.map((id) => {
                const spec = IMAGE_MODELS[id];
                const selected = value === id;
                const block = getImageModelBlock(id, { hasFalKey, hasOwnPhoto });
                const chosenVariant = isPaidImageModel(id)
                  ? getImageModelVariant(id, selected ? variantId : undefined).id
                  : undefined;
                return (
                  <li
                    key={id}
                    className={`flex flex-col gap-3 rounded-xl border p-4 ${
                      selected ? 'border-indigo-400 bg-indigo-500/[0.07]' : 'border-white/[0.09] bg-[#10131D]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-semibold text-white">{spec.name}</h3>
                        <p className="text-2xs text-zinc-400">{modelSourceLabel(spec)}</p>
                      </div>
                      <span className="shrink-0 text-sm font-semibold text-indigo-200">
                        {imageModelPriceLabel(spec)}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-200">{spec.tagline}</p>
                    <ImageModelFacts spec={spec} />

                    <div className="mt-auto space-y-2 pt-1">
                      {block ? (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                          <span>{BLOCK_TEXT[block]}</span>
                          {block === 'needs_key' && (
                            <button
                              type="button"
                              onClick={() => {
                                close();
                                onAddKey();
                              }}
                              className="font-semibold underline underline-offset-2 hover:text-white"
                            >
                              Legg inn nøkkel
                            </button>
                          )}
                        </div>
                      ) : spec.variants.length > 1 ? (
                        <div className="grid gap-1.5">
                          {spec.variants.map((v) => {
                            const on = selected && chosenVariant === v.id;
                            return (
                              <button
                                key={v.id}
                                type="button"
                                aria-pressed={on}
                                aria-label={`Velg ${spec.name}, ${v.label}, ca. ${formatOre(usdToOre(v.usd))}`}
                                onClick={() => choose(id, v.id)}
                                className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs transition ${
                                  on
                                    ? 'border-indigo-400 bg-indigo-500/25 text-white'
                                    : 'border-white/[0.12] text-zinc-200 hover:border-indigo-400/70'
                                }`}
                              >
                                <span>{v.label}</span>
                                <span>ca. {formatOre(usdToOre(v.usd))}</span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <button
                          type="button"
                          aria-pressed={selected}
                          onClick={() => choose(id, spec.variants[0]?.id)}
                          className={`w-full rounded-lg border px-3 py-2 text-xs font-medium transition ${
                            selected
                              ? 'border-indigo-400 bg-indigo-500/25 text-white'
                              : 'border-white/[0.12] text-zinc-200 hover:border-indigo-400/70'
                          }`}
                        >
                          {selected ? 'Valgt' : `Velg ${spec.name}`}
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            <PriceNote />
          </div>
        </dialog>
      )}
    </>
  );
};

/** Pris for hele bestillingen slik den vises ved Generer-knappen. */
export function orderPriceLabel(id: ImageModelId, variantId: string | undefined, count: number): string | null {
  if (id === 'auto') return null;
  const ore = getImageModelCostOre(id, variantId) * count;
  return ore === 0 ? 'Gratis' : `ca. ${formatOre(ore)}${count > 1 ? ` for ${count} bilder` : ''}`;
}

/** Teksten på en knapp som bestiller noe. Prisen står der bare når det koster penger. */
export function withPrice(label: string, price: string): string {
  return price === 'Gratis' || price === '' ? label : `${label}, ${price.charAt(0).toLowerCase()}${price.slice(1)}`;
}

/** Pris for å endre et bilde når appen velger modell selv. Betalt redigering bruker alltid FLUX Kontext. */
export function editPriceLabel(tier: QualityTierId): string {
  return tier === 'free' ? 'Gratis' : `ca. ${formatOre(42)}`;
}

/** Pris for et nytt bilde når appen velger modell selv. */
export function createPriceLabel(tier: QualityTierId): string {
  return QUALITY_TIERS[tier].badge.replace(/^0 kr$/, 'Gratis');
}

/** Nøkler utenom fal.ai som også kan gi betalte bilder på Automatisk. */
export function hasOtherPaidKey(keys: { togetherKey?: string }): boolean {
  return Boolean(keys.togetherKey?.trim());
}
