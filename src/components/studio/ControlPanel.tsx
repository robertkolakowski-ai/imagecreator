import React, { useState } from 'react';
import {
  ASPECT_RATIOS,
  GENRES,
  LENSES,
  LIGHTING_PRESETS,
} from '@agents/studio-graph/catalog';
import {
  AspectRatioId,
  GenreId,
  LensPresetId,
  LightingPresetId,
  SpecialistModelId,
} from '@agents/types';
import {
  Briefcase,
  Camera,
  ChevronDown,
  ChevronUp,
  Cpu,
  ImagePlus,
  Lock,
  SlidersHorizontal,
  SunMedium,
  Unlock,
  X,
} from 'lucide-react';
import { MainTabId } from '../../types/studio';
import { Slider } from '../ui';
import type { SetStudioForm, StudioFormState } from './types';

const SPECIALIST_MODEL_OPTIONS: Array<{
  id: SpecialistModelId;
  label: string;
}> = [
  { id: 'auto', label: 'AI Auto-Ruter (Anbefalt)' },
  { id: 'flux_photoreal', label: 'FLUX Pro / Schnell · Foto & Portrett' },
  { id: 'flux_kontext_edit', label: 'FLUX.1 Kontext · Bilderedigering' },
  { id: 'ideogram_text', label: 'Ideogram V3 · Tekst, Plakat & Skilt' },
  { id: 'recraft_vector', label: 'Recraft V3 · Logo & Vektordesign' },
  { id: 'gpt_image', label: 'OpenAI GPT Image / DALL·E 3' },
  { id: 'imagen3', label: 'Google Imagen 3' },
];

interface ControlPanelProps {
  studioForm: StudioFormState;
  setStudioForm: SetStudioForm;
  uploadPromptBanner?: boolean;
  onNavigateTab: (tab: MainTabId) => void;
  fileInputRef: React.RefObject<HTMLInputElement>;
  onPickFile: () => void;
  onReferenceUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

/** Venstre panel: kildebilde, sjanger, format, kamera/lys og avanserte valg. */
export const ControlPanel: React.FC<ControlPanelProps> = ({
  studioForm,
  setStudioForm,
  uploadPromptBanner,
  onNavigateTab,
  fileInputRef,
  onPickFile,
  onReferenceUpload,
}) => {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const currentAspect = ASPECT_RATIOS[studioForm.aspectRatio];
  const currentGenre = GENRES[studioForm.genre];
  const currentLens = LENSES[studioForm.lens];
  const currentLighting = LIGHTING_PRESETS[studioForm.lighting];

  return (
      <aside
        aria-label="Bildeinnstillinger"
        className="order-2 lg:order-1 border-b lg:border-b-0 lg:border-r border-white/[0.07] bg-[#0A0C13] p-4 overflow-y-auto lg:max-h-[calc(100vh-3.5rem)]"
      >
        {/* Mobil: innstillingene er foldet sammen slik at tekstboksen og Generer-knappen er nær */}
        <button
          type="button"
          aria-expanded={mobileOpen}
          aria-controls="studio-controls"
          onClick={() => setMobileOpen((v) => !v)}
          className="lg:hidden w-full min-h-[44px] flex items-center justify-between gap-2 rounded-xl bg-[#10131D] border border-white/[0.08] px-3 py-2 text-left text-xs font-medium text-zinc-200 [@media(pointer:coarse)]:min-h-[44px]"
        >
          <span className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-indigo-400" aria-hidden="true" />
            Bildeinnstillinger
            <span className="text-[11px] font-normal text-zinc-400">
              {currentGenre.shortLabel} · {currentAspect.label.split(' ')[0]}
            </span>
          </span>
          {mobileOpen ? (
            <ChevronUp className="w-4 h-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4" aria-hidden="true" />
          )}
        </button>
        <div
          id="studio-controls"
          className={`space-y-5 ${mobileOpen ? 'mt-4 block' : 'hidden'} lg:mt-0 lg:block`}
        >
        {/* 1. Kildebilde (Valgfritt) */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              1. Kildebilde
            </span>
            <span className="text-[11px] text-zinc-400">Valgfritt</span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={onReferenceUpload}
            className="hidden"
          />

          {studioForm.referenceImageDataUrl ? (
            <div className="rounded-xl border border-indigo-400/45 bg-indigo-500/10 p-2.5 space-y-2">
              <div className="flex items-center gap-2.5">
                <img
                  src={studioForm.referenceImageDataUrl}
                  alt="Kildebilde for redigering"
                  className="w-12 h-12 rounded-lg object-cover border border-white/15 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-indigo-100">
                    Bilde-redigering aktiv
                  </p>
                  <p className="text-[11px] text-indigo-200/80 leading-snug">
                    Beholder motivet og endrer det du beskriver i tekstboksen.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setStudioForm((prev) => ({
                      ...prev,
                      referenceImageDataUrl: null,
                      specialistModel:
                        prev.specialistModel === 'flux_kontext_edit'
                          ? 'auto'
                          : prev.specialistModel,
                    }))
                  }
                  title="Fjern kildebilde" aria-label="Fjern kildebilde"
                  className="p-1.5 rounded-lg bg-black/30 text-zinc-300 hover:text-white [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px] [@media(pointer:coarse)]:inline-flex [@media(pointer:coarse)]:items-center [@media(pointer:coarse)]:justify-center"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('linkedin')}
                className="w-full py-1.5 px-2.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-[11px] text-zinc-200 flex items-center justify-center gap-1.5 transition [@media(pointer:coarse)]:min-h-[44px]"
              >
                <Briefcase className="w-3 h-3 text-indigo-300" />
                <span>Skal du lage profilbilde? Åpne LinkedIn Studio →</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onPickFile}
              className={`[@media(pointer:coarse)]:min-h-[44px] w-full py-2.5 px-3 rounded-xl border border-dashed text-left transition flex items-center gap-2.5 ${
                uploadPromptBanner
                  ? 'border-indigo-400 bg-indigo-500/15 text-white ring-2 ring-indigo-500/30'
                  : 'border-white/15 hover:border-indigo-400/50 bg-[#10131D]/70 text-zinc-300'
              }`}
            >
              <ImagePlus className="w-4 h-4 text-indigo-400 shrink-0" />
              <div className="min-w-0">
                <span className="text-xs font-medium block">
                  Last opp bilde du vil endre
                </span>
                <span className="text-[11px] text-zinc-400 block">
                  Eller la stå tom for å skape helt nytt bilde
                </span>
              </div>
            </button>
          )}
        </section>

        {/* 2. Stil & Sjanger */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              2. Stil & Sjanger
            </span>
            <span className="text-[11px] text-zinc-400">
              {currentGenre.shortLabel}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {(Object.keys(GENRES) as GenreId[]).map((gId) => {
              const g = GENRES[gId];
              const active = studioForm.genre === gId;
              return (
                <button
                  key={gId}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setStudioForm((prev) => ({
                      ...prev,
                      genre: gId,
                    }))
                  }
                  className={`[@media(pointer:coarse)]:min-h-[44px] px-2 py-2 rounded-lg text-left transition border ${
                    active
                      ? 'bg-indigo-500/20 border-indigo-400/50 text-white'
                      : 'bg-[#10131D] border-white/[0.05] text-zinc-400 hover:text-zinc-200 hover:border-white/15'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: g.accentColor }}
                    />
                    <span className="text-[11px] font-medium leading-tight">
                      {g.shortLabel}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3. Bildeformat */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
              3. Bildeformat
            </span>
            <span className="text-[11px] font-mono text-zinc-400">
              {currentAspect.width}×{currentAspect.height}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {(Object.keys(ASPECT_RATIOS) as AspectRatioId[]).map((arId) => {
              const ar = ASPECT_RATIOS[arId];
              const active = studioForm.aspectRatio === arId;
              return (
                <button
                  key={arId}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    setStudioForm((prev) => ({ ...prev, aspectRatio: arId }))
                  }
                  className={`[@media(pointer:coarse)]:min-h-[44px] py-2 px-2 rounded-lg border text-center transition ${
                    active
                      ? 'bg-indigo-500/20 border-indigo-400/50 text-white'
                      : 'bg-[#10131D] border-white/[0.05] text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <div className="text-xs font-mono font-medium">{ar.label}</div>
                  <div className="text-[11px] text-zinc-400 leading-tight mt-0.5">
                    {ar.useCase.split('·')[0]}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 4. Kamera & Lyssetting */}
        <section className="space-y-3">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 block">
            4. Kamera & Lyssetting
          </span>

          <div>
            <label htmlFor="studio-lens" className="flex items-center gap-1.5 text-[11px] text-zinc-400 mb-1">
              <Camera className="w-3.5 h-3.5 text-zinc-400" />
              <span>Linse / Utsnitt</span>
            </label>
            <select id="studio-lens"
              value={studioForm.lens}
              onChange={(e) =>
                setStudioForm((prev) => ({
                  ...prev,
                  lens: e.target.value as LensPresetId,
                }))
              }
              className="w-full bg-[#10131D] border border-white/[0.08] rounded-lg px-2.5 py-2 text-xs text-zinc-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 focus:border-indigo-400 [@media(pointer:coarse)]:min-h-[44px]"
            >
              {(Object.keys(LENSES) as LensPresetId[]).map((lId) => {
                const l = LENSES[lId];
                return (
                  <option key={lId} value={lId} className="bg-[#10131D]">
                    {l.label} ({l.focalBadge})
                  </option>
                );
              })}
            </select>
            <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
              {currentLens.description}
            </p>
          </div>

          <div>
            <label htmlFor="studio-lighting" className="flex items-center gap-1.5 text-[11px] text-zinc-400 mb-1">
              <SunMedium className="w-3.5 h-3.5 text-zinc-400" />
              <span>Lys & Atmosfære</span>
            </label>
            <select id="studio-lighting"
              value={studioForm.lighting}
              onChange={(e) =>
                setStudioForm((prev) => ({
                  ...prev,
                  lighting: e.target.value as LightingPresetId,
                }))
              }
              className="w-full bg-[#10131D] border border-white/[0.08] rounded-lg px-2.5 py-2 text-xs text-zinc-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 focus:border-indigo-400 [@media(pointer:coarse)]:min-h-[44px]"
            >
              {(Object.keys(LIGHTING_PRESETS) as LightingPresetId[]).map(
                (ltId) => {
                  const lt = LIGHTING_PRESETS[ltId];
                  return (
                    <option key={ltId} value={ltId} className="bg-[#10131D]">
                      {lt.label}
                    </option>
                  );
                }
              )}
            </select>
            <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
              {currentLighting.description}
            </p>
          </div>
        </section>

        {/* Sammenleggbare Avanserte Bildevalg */}
        <section className="pt-2 border-t border-white/[0.06]">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="w-full flex items-center justify-between py-1 text-xs font-medium text-zinc-400 hover:text-zinc-200 [@media(pointer:coarse)]:min-h-[44px]"
          >
            <span>Avanserte bildevalg</span>
            {showAdvanced ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>

          {showAdvanced && (
            <div className="mt-3 space-y-3.5">
              <div>
                <label htmlFor="studio-model" className="flex items-center gap-1.5 text-[11px] text-zinc-400 mb-1">
                  <Cpu className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Spesialist-modell</span>
                </label>
                <select id="studio-model"
                  value={studioForm.specialistModel}
                  onChange={(e) =>
                    setStudioForm((prev) => ({
                      ...prev,
                      specialistModel: e.target.value as SpecialistModelId,
                    }))
                  }
                  className="w-full bg-[#10131D] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 focus:border-indigo-400 [@media(pointer:coarse)]:min-h-[44px]"
                >
                  {SPECIALIST_MODEL_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id} className="bg-[#10131D]">
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <Slider
                label="Prompt-trofasthet"
                min={2}
                max={9}
                step={0.5}
                value={studioForm.creativity}
                onValueChange={(creativity) =>
                  setStudioForm((prev) => ({ ...prev, creativity }))
                }
                formatValue={(n) => n.toFixed(1)}
              />

              <div className="flex items-center justify-between text-[11px]">
                <span className="text-zinc-400">Antall varianter</span>
                <div className="flex items-center gap-1 bg-[#10131D] rounded-lg p-0.5 border border-white/[0.07]">
                  {[1, 2].map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() =>
                        setStudioForm((prev) => ({ ...prev, batchCount: count }))
                      }
                      className={`[@media(pointer:coarse)]:min-h-[44px] px-2.5 py-0.5 rounded text-[11px] font-mono transition ${
                        studioForm.batchCount === count
                          ? 'bg-indigo-500/30 text-white'
                          : 'text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {count}x
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="text-zinc-400">Seed (Lås komposisjon)</span>
                  <button
                    type="button"
                    onClick={() =>
                      setStudioForm((prev) => ({
                        ...prev,
                        seedLocked: !prev.seedLocked,
                      }))
                    }
                    className={`[@media(pointer:coarse)]:min-h-[44px] flex items-center gap-1 text-[11px] font-mono px-1.5 py-0.5 rounded ${
                      studioForm.seedLocked
                        ? 'bg-indigo-500/25 text-indigo-200'
                        : 'bg-white/[0.05] text-zinc-400'
                    }`}
                  >
                    {studioForm.seedLocked ? (
                      <>
                        <Lock className="w-2.5 h-2.5" /> Låst
                      </>
                    ) : (
                      <>
                        <Unlock className="w-2.5 h-2.5" /> Tilfeldig
                      </>
                    )}
                  </button>
                </div>
                <input
                  type="number"
                  aria-label="Seed-verdi"
                  disabled={!studioForm.seedLocked}
                  value={studioForm.seedValue}
                  onChange={(e) =>
                    setStudioForm((prev) => ({
                      ...prev,
                      seedValue: Number(e.target.value) || 100000,
                    }))
                  }
                  className="w-full bg-[#10131D] border border-white/[0.08] disabled:opacity-50 rounded-lg px-2.5 py-1.5 text-xs font-mono text-zinc-200"
                />
              </div>

              <div>
                <label htmlFor="studio-negative" className="block text-[11px] text-zinc-400 mb-1">
                  Ekstra negativt filter (unngå i bildet)
                </label>
                <input
                  id="studio-negative"
                  type="text"
                  placeholder="f.eks. briller, tekst, vannmerke..."
                  value={studioForm.negativePrompt}
                  onChange={(e) =>
                    setStudioForm((prev) => ({
                      ...prev,
                      negativePrompt: e.target.value,
                    }))
                  }
                  className="w-full bg-[#10131D] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-xs text-zinc-200 placeholder:text-zinc-500"
                />
              </div>
            </div>
          )}
        </section>
        </div>
      </aside>
  );
};
