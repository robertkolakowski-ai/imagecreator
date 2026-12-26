import { QUALITY_TIERS } from '@agents/studio-graph/catalog';
import {
  formatOre,
  getImageModelBlock,
  getImageModelVariant,
  IMAGE_MODELS,
  imageModelsFor,
  isPaidImageModel,
  usdToOre,
} from '@agents/studio-graph/imageModels';
import type { ImageModelId, QualityTierId } from '@agents/types';
import { Check, ChevronDown, KeyRound } from 'lucide-react';
import React, { useEffect, useId, useRef, useState } from 'react';
import {
  imageModelBlockText,
  imageModelName,
  ImageModelPicker,
  imageModelPriceLabel,
} from './ImageModelPicker';

const EDIT_TIERS: Array<{ id: QualityTierId; label: string }> = [
  { id: 'free', label: 'Gratis' },
  { id: 'studio_hd', label: 'Betalt, ca. 42 øre' },
];
const CREATE_TIERS = (Object.keys(QUALITY_TIERS) as QualityTierId[]).map((id) => ({
  id,
  label: id === 'free' ? 'Gratis' : `${QUALITY_TIERS[id].label}, ${QUALITY_TIERS[id].badge}`,
}));

export const StepHeading: React.FC<{ step: number; children: React.ReactNode }> = ({ step, children }) => (
  <span className="flex items-center gap-2.5">
    <span
      aria-hidden
      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-xs font-semibold text-indigo-200"
    >
      {step}
    </span>
    {children}
  </span>
);

const Chips: React.FC<{
  label: string;
  options: Array<{ id: string; label: string }>;
  value: string;
  onChange: (id: string) => void;
}> = ({ label, options, value, onChange }) => (
  <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
    {options.map((o) => (
      <button
        key={o.id}
        type="button"
        aria-pressed={o.id === value}
        onClick={() => onChange(o.id)}
        className={`rounded-lg border px-3 py-1.5 text-xs transition ${
          o.id === value
            ? 'border-indigo-400 bg-indigo-500/20 text-white'
            : 'border-white/[0.12] text-zinc-300 hover:border-white/30'
        }`}
      >
        {o.label}
      </button>
    ))}
  </div>
);

interface ImageModelStepProps {
  value: ImageModelId;
  variantId?: string;
  qualityTier: QualityTierId;
  priceText: string;
  hasFalKey: boolean;
  /** Om brukeren har en betalt nøkkel av noe slag. Uten den er Automatisk alltid gratis. */
  hasPaidKey: boolean;
  hasOwnPhoto: boolean;
  onChange: (id: ImageModelId, variantId?: string) => void;
  onChangeTier: (tier: QualityTierId) => void;
  onAddKey: () => void;
}

/** Steget «Velg modell»: en rullegardin med pris, rett før bildet lages. */
export const ImageModelStep: React.FC<ImageModelStepProps> = ({
  value,
  variantId,
  qualityTier,
  priceText,
  hasFalKey,
  hasPaidKey,
  hasOwnPhoto,
  onChange,
  onChangeTier,
  onAddKey,
}) => {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);

  const listRef = useRef<HTMLDivElement>(null);

  // På PC ligger steget langt nede, så listen rulles fram når den åpnes.
  useEffect(() => {
    if (open && window.matchMedia('(min-width: 1024px)').matches) {
      listRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [open]);

  const close = () => {
    setOpen(false);
    requestAnimationFrame(() => {
      const trigger = triggerRef.current;
      if (!trigger) return;
      trigger.focus({ preventScroll: true });
      // Listen er lang på mobil. Uten dette blir valget liggende over skjermkanten.
      if (trigger.getBoundingClientRect().top < 80) trigger.scrollIntoView({ block: 'center' });
    });
  };
  const choose = (id: ImageModelId) => {
    if (id !== value) onChange(id, isPaidImageModel(id) ? getImageModelVariant(id).id : undefined);
    close();
  };

  // Gratis redigering går gjennom andre modeller enn gratis bildelaging.
  const isFreeEdit = (id: ImageModelId) => id === 'flux_free' && hasOwnPhoto;
  const nameOf = (id: ImageModelId) => (isFreeEdit(id) ? 'Gratis redigering' : imageModelName(id));
  const block = getImageModelBlock(value, { hasFalKey, hasOwnPhoto });
  const variants = isPaidImageModel(value) ? IMAGE_MODELS[value].variants : [];
  const showTiers = value === 'auto' && (hasPaidKey || qualityTier !== 'free');
  const options: Array<{ id: ImageModelId; name: string; text: string; price: string; needsKey: boolean }> = [
    {
      id: 'auto',
      name: 'Automatisk',
      text: 'Appen velger modell ut fra motivet',
      price: hasPaidKey ? '' : 'Gratis',
      needsKey: false,
    },
    ...imageModelsFor(hasOwnPhoto).map((id) => ({
      id,
      name: nameOf(id),
      text: isFreeEdit(id) ? 'Svarer ikke alltid når det er kø' : IMAGE_MODELS[id].tagline,
      price: imageModelPriceLabel(IMAGE_MODELS[id]),
      needsKey: getImageModelBlock(id, { hasFalKey, hasOwnPhoto }) === 'needs_key',
    })),
  ];

  return (
    <div
      className="space-y-2.5"
      onKeyDown={(e) => {
        if (open && e.key === 'Escape') {
          e.stopPropagation();
          close();
        }
      }}
    >
      <div className="overflow-hidden rounded-xl border border-white/[0.12] bg-[#10131D]">
        <button
          ref={triggerRef}
          type="button"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          onClick={() => setOpen((v) => !v)}
          className="flex min-h-12 w-full items-center gap-3 px-3.5 py-2.5 text-left hover:bg-white/[0.03] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-400"
        >
          <span className="min-w-0 flex-1 truncate text-sm font-semibold text-white">
            <span className="sr-only">Modell: </span>
            {nameOf(value)}
          </span>
          <span className="shrink-0 text-sm text-zinc-300">{priceText}</span>
          <ChevronDown
            aria-hidden
            className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform ${open ? 'rotate-180' : ''}`}
          />
        </button>

        {open && (
          <div ref={listRef} id={listId} className="motion-safe:animate-dropdown border-t border-white/[0.08]">
            <ul className="lg:max-h-72 lg:overflow-y-auto">
              {options.map((o) => (
                <li key={o.id}>
                  <button
                    type="button"
                    aria-pressed={o.id === value}
                    onClick={() => choose(o.id)}
                    className={`flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-400 ${
                      o.id === value ? 'bg-indigo-500/15' : 'hover:bg-white/[0.04]'
                    }`}
                  >
                    <Check
                      aria-hidden
                      className={`h-4 w-4 shrink-0 text-indigo-300 ${o.id === value ? '' : 'invisible'}`}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-white">{o.name}</span>
                      <span className="block text-xs text-zinc-400">{o.text}</span>
                    </span>
                    <span className="shrink-0 text-right text-xs text-zinc-300">
                      {o.price}
                      {o.needsKey && (
                        <span className="mt-0.5 flex items-center justify-end gap-1 text-amber-200">
                          <KeyRound aria-hidden className="h-3 w-3" />
                          Krever nøkkel
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="border-t border-white/[0.08] px-3.5 py-2.5">
              <ImageModelPicker
                asLink
                value={value}
                variantId={variantId}
                hasFalKey={hasFalKey}
                hasOwnPhoto={hasOwnPhoto}
                onChange={(id, variant) => {
                  onChange(id, variant);
                  setOpen(false);
                }}
                onAddKey={onAddKey}
              />
            </div>
          </div>
        )}
      </div>

      {!block && variants.length > 1 && (
        <Chips
          label="Kvalitet"
          options={variants.map((v) => ({ id: v.id, label: `${v.label}, ca. ${formatOre(usdToOre(v.usd))}` }))}
          value={getImageModelVariant(value as Parameters<typeof getImageModelVariant>[0], variantId).id}
          onChange={(id) => onChange(value, id)}
        />
      )}
      {showTiers && (
        <Chips
          label="Kvalitet"
          options={hasOwnPhoto ? EDIT_TIERS : CREATE_TIERS}
          value={hasOwnPhoto && qualityTier !== 'free' ? 'studio_hd' : qualityTier}
          onChange={(id) => onChangeTier(id as QualityTierId)}
        />
      )}

      {block && (
        <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-amber-200">
          <span>
            {imageModelName(value)}: {imageModelBlockText(block)}.
          </span>
          {block === 'needs_key' && (
            <button type="button" onClick={onAddKey} className="underline underline-offset-2 hover:text-white">
              Legg inn nøkkel
            </button>
          )}
          <button
            type="button"
            onClick={() => onChange('flux_free')}
            className="underline underline-offset-2 hover:text-white"
          >
            Bruk gratis
          </button>
        </div>
      )}
    </div>
  );
};
