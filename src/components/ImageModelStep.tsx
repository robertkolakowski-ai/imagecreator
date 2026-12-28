import { QUALITY_TIERS } from '@agents/studio-graph/catalog';
import {
  formatOre,
  getImageModelBlock,
  getImageModelVariant,
  imageModelAdvice,
  IMAGE_MODELS,
  imageModelsFor,
  isPaidImageModel,
  usdToOre,
} from '@agents/studio-graph/imageModels';
import type { ImageModelId, QualityTierId } from '@agents/types';
import React from 'react';
import {
  imageModelBlockText,
  imageModelName,
  ImageModelPicker,
  imageModelPriceLabel,
} from './ImageModelPicker';
import { ModelDropdown, type ModelOption } from './ModelDropdown';

const EDIT_TIERS: Array<{ id: QualityTierId; label: string }> = [
  { id: 'free', label: 'Gratis' },
  { id: 'studio_hd', label: 'Betalt, ca. 42 øre' },
];
const CREATE_TIERS = (Object.keys(QUALITY_TIERS) as QualityTierId[]).map((id) => ({
  id,
  label: id === 'free' ? 'Gratis' : `${QUALITY_TIERS[id].label}, ${QUALITY_TIERS[id].badge}`,
}));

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

/** Modellvalget slik det skal brukes i én oppgave. */
export interface ImageModelChoice {
  imageModel: ImageModelId;
  imageModelVariant?: string;
  qualityTier: QualityTierId;
  /** Prisen for ett bilde, slik den vises til brukeren. */
  priceText: string;
  /** Sant når modellen ikke kan brukes ennå, for eksempel fordi nøkkelen mangler. */
  blocked: boolean;
}

interface ImageModelStepProps {
  value: ImageModelId;
  variantId?: string;
  qualityTier: QualityTierId;
  priceText: string;
  hasFalKey: boolean;
  /** Om brukeren har en betalt nøkkel av noe slag. Uten den er Automatisk alltid gratis. */
  hasPaidKey: boolean;
  hasOwnPhoto: boolean;
  /** Skjuler «Automatisk» der appen ikke velger modell selv. */
  hideAuto?: boolean;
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
  hideAuto,
  onChange,
  onChangeTier,
  onAddKey,
}) => {
  // Gratis redigering går gjennom andre modeller enn gratis bildelaging.
  const isFreeEdit = (id: ImageModelId) => id === 'flux_free' && hasOwnPhoto;
  const nameOf = (id: ImageModelId) => (isFreeEdit(id) ? 'Gratis redigering' : imageModelName(id));
  const block = getImageModelBlock(value, { hasFalKey, hasOwnPhoto });
  const variants = isPaidImageModel(value) ? IMAGE_MODELS[value].variants : [];
  const showTiers = value === 'auto' && (hasPaidKey || qualityTier !== 'free');
  const options: ModelOption<ImageModelId>[] = imageModelsFor(hasOwnPhoto).map((id) => ({
    id,
    name: nameOf(id),
    text: imageModelAdvice(id, hasOwnPhoto),
    price: imageModelPriceLabel(IMAGE_MODELS[id]),
    viaFal: isPaidImageModel(id),
  }));
  if (!hideAuto) {
    options.unshift({
      id: 'auto',
      name: 'Automatisk',
      text: imageModelAdvice('auto', hasOwnPhoto),
      price: hasPaidKey ? '' : 'Gratis',
      viaFal: false,
    });
  }

  return (
    <div className="space-y-2.5">
      <ModelDropdown
        value={value}
        options={options}
        priceText={priceText}
        hasFalKey={hasFalKey}
        onSelect={(id) => {
          if (id !== value) onChange(id, isPaidImageModel(id) ? getImageModelVariant(id).id : undefined);
        }}
        footer={(close) => (
          <ImageModelPicker
            asLink
            hideAuto={hideAuto}
            value={value}
            variantId={variantId}
            hasFalKey={hasFalKey}
            hasOwnPhoto={hasOwnPhoto}
            onChange={(id, variant) => {
              onChange(id, variant);
              close();
            }}
            onAddKey={onAddKey}
          />
        )}
      />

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
