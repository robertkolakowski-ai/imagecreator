import React from 'react';
import { Camera } from 'lucide-react';
import { PinBadge as BasePinBadge } from './pinHelpers';
import { ringClass as baseRingClass } from './ringClass';

interface Props {
  activePin: number;
  setPin: (n: number) => void;
}

/** Illustrert skjermbilde: Skaperstudio. */
export const StudioScreen: React.FC<Props> = ({ activePin, setPin }) => {
  const ringClass = (n: number) => baseRingClass(activePin, n);

  return (
    <div className="p-3 grid grid-cols-12 gap-2.5 bg-[#07080C] text-[11px]">
      {/* ① Venstre kamerapanel */}
      <div
        role="presentation"
        onClick={() => setPin(1)}
        className={`col-span-12 sm:col-span-4 rounded-xl p-2.5 bg-[#0C0F18] space-y-2 relative cursor-pointer transition-all ${ringClass(
          1
        )}`}
      >
        <BasePinBadge
          n={1}
          className="absolute -top-2 -left-2"
          activePin={activePin}
          setPin={setPin}
        />
        <div className="text-[11px] font-mono uppercase text-indigo-300">Kamera & Sjanger</div>
        <div className="p-1.5 rounded-lg border border-dashed border-indigo-400/40 bg-indigo-500/10 text-indigo-200 flex items-center gap-1.5">
          <Camera className="w-3 h-3 shrink-0" />
          <span className="truncate">Last opp eget foto / selfie</span>
        </div>
        <div className="grid grid-cols-2 gap-1">
          <span className="px-1.5 py-1 rounded bg-indigo-500/25 border border-indigo-400/50 text-white font-medium">
            • Fotorealisme
          </span>
          <span className="px-1.5 py-1 rounded bg-[#121624] text-zinc-400">• Portrett</span>
          <span className="px-1.5 py-1 rounded bg-[#121624] text-zinc-400">• Produkt</span>
          <span className="px-1.5 py-1 rounded bg-[#121624] text-zinc-400">• Kunst / 3D</span>
        </div>
        <div className="flex justify-between text-[11px] font-mono text-zinc-400 pt-1 border-t border-white/5">
          <span>Format: 16:9 Kino</span>
          <span className="text-emerald-400">0,00 kr</span>
        </div>
      </div>

      {/* Høyre: ② Lerret + ③ AI-Regissør + ④ Prompt-Coach */}
      <div className="col-span-12 sm:col-span-8 space-y-2">
        {/* ② Hovedlerret */}
        <div
          role="presentation"
          onClick={() => setPin(2)}
          className={`relative rounded-xl overflow-hidden bg-black aspect-[16/9] cursor-pointer transition-all ${ringClass(
            2
          )}`}
        >
          <BasePinBadge
            n={2}
            className="absolute top-2 left-2"
            activePin={activePin}
            setPin={setPin}
          />
          <img
            src="/showcase/trollstigen-car.jpg"
            alt="Skaperstudio eksempelbilde fra Trollstigen"
            className="w-full h-full object-cover"
          />
          <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-black/75 border border-white/15 font-mono text-[11px] text-zinc-200">
            1344×768 · 35mm f/1.8 · FLUX
          </div>
        </div>

        {/* ③ AI-Regissør & verktøylinje */}
        <div
          role="presentation"
          onClick={() => setPin(3)}
          className={`rounded-xl p-2 bg-[#0D121D] relative cursor-pointer transition-all ${ringClass(
            3
          )}`}
        >
          <BasePinBadge
            n={3}
            className="absolute -top-2 -left-2"
            activePin={activePin}
            setPin={setPin}
          />
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5">
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono font-bold">
                AI-Regissør: analyse
              </span>
              <span className="text-zinc-300 hidden md:inline">
                Balansert eksponering & rik refleksjon i våt asfalt
              </span>
            </div>
            <div className="flex items-center gap-1 font-medium">
              <span className="px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-200">
                Kontext
              </span>
              <span className="px-1.5 py-0.5 rounded bg-white/10 text-zinc-200">Pensel / BG</span>
              <span className="px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-200">Lag Video</span>
            </div>
          </div>
        </div>

        {/* ④ Norsk Prompt-Coach */}
        <div
          role="presentation"
          onClick={() => setPin(4)}
          className={`rounded-xl p-2.5 bg-[#0C0F18] relative cursor-pointer transition-all ${ringClass(
            4
          )}`}
        >
          <BasePinBadge
            n={4}
            className="absolute -top-2 -left-2"
            activePin={activePin}
            setPin={setPin}
          />
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-mono text-emerald-300">
              Prompt-Coach: kvalitetsmåler (eksempel)
            </span>
            <span className="text-[11px] text-indigo-300">✨ Forbedre automatisk</span>
          </div>
          <div className="flex items-center justify-between gap-2 bg-[#07090F] rounded-lg px-2.5 py-1.5 border border-white/10">
            <span className="text-zinc-200 truncate">
              «Rød elektrisk sportsbil på Trollstigen i regnvær og dramatisk kveldslys»
            </span>
            <span className="px-2.5 py-1 rounded-md bg-indigo-600 text-white font-semibold shrink-0">
              Skap bilde
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
