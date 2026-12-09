import React from 'react';
import { Slider } from '../ui';
import type { DarkroomAdjustments } from '../../types/studio';

type ToneKey =
  'exposure' | 'contrast' | 'saturation' | 'warmth' | 'sharpness' | 'vignette' | 'grain';

const TONE_SLIDERS: Array<{ key: ToneKey; label: string; min: number; max: number }> = [
  { key: 'exposure', label: 'Eksponering', min: -40, max: 40 },
  { key: 'contrast', label: 'Kontrast', min: -40, max: 50 },
  { key: 'saturation', label: 'Fargemetning', min: -60, max: 60 },
  { key: 'warmth', label: 'Temperatur (Kjølig/Varm)', min: -40, max: 40 },
  { key: 'sharpness', label: 'Optisk Skarphet (Detaljer)', min: 0, max: 100 },
  { key: 'vignette', label: 'Optisk Vignett', min: 0, max: 80 },
  { key: 'grain', label: 'Analogt Filmkorn (35mm)', min: 0, max: 70 },
];

interface Props {
  adj: DarkroomAdjustments;
  setAdj: React.Dispatch<React.SetStateAction<DarkroomAdjustments>>;
}

/** Eksponering, kontrast, fargevarme, skarphet, vignett og filmkorn. */
export const ToneSliders: React.FC<Props> = ({ adj, setAdj }) => (
  <div className="space-y-3 pt-2 border-t border-white/[0.06]">
    <div className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
      Tone, Skarphet & Filmtekstur
    </div>

    {TONE_SLIDERS.map((s) => (
      <Slider
        key={s.key}
        label={s.label}
        min={s.min}
        max={s.max}
        value={adj[s.key]}
        formatValue={(v) => (v > 0 ? `+${v}` : String(v))}
        onValueChange={(v) => setAdj((p) => ({ ...p, [s.key]: v }))}
      />
    ))}
  </div>
);
