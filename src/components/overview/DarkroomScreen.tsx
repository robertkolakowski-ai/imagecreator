import React from 'react';
import { PinBadge as BasePinBadge } from './pinHelpers';
import { ringClass as baseRingClass } from './ringClass';

interface Props {
  activePin: number;
  setPin: (n: number) => void;
}

/** Illustrert skjermbilde: Mørkerom & Pensel. */
export const DarkroomScreen: React.FC<Props> = ({ activePin, setPin }) => {
  const ringClass = (n: number) => baseRingClass(activePin, n);

  return (
    <div className="p-3 space-y-2.5 bg-[#07080C] text-[11px]">
      {/* ① De 3 verktøyfanene øverst */}
      <div
        role="presentation"
        onClick={() => setPin(1)}
        className={`p-1.5 rounded-xl bg-[#0D101A] flex flex-wrap items-center justify-between gap-2 relative cursor-pointer transition-all ${ringClass(
          1
        )}`}
      >
        <BasePinBadge
          n={1}
          className="absolute -top-2 -left-2"
          activePin={activePin}
          setPin={setPin}
        />
        <div className="flex items-center gap-1">
          <span className="px-2.5 py-1 rounded-lg bg-[#141826] text-zinc-300">
            🎨 Lys, Farge & 4K
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-semibold">
            🖌️ Pensel-Redigering
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-[#141826] text-zinc-300">
            ✂️ Fjern Bakgrunn
          </span>
        </div>
        <span className="text-[11px] font-mono text-indigo-300 pr-2">
          Piksel-lås utenfor penselen: PÅ
        </span>
      </div>

      <div className="grid grid-cols-12 gap-2.5">
        {/* ② Pensel-Inpainting visning */}
        <div
          role="presentation"
          onClick={() => setPin(2)}
          className={`col-span-12 sm:col-span-5 rounded-xl overflow-hidden relative bg-black aspect-[4/3] cursor-pointer transition-all ${ringClass(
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
            src="/showcase/nordic-portrait.jpg"
            alt="Pensel-redigering eksempel"
            className="w-full h-full object-cover"
          />
          {/* Illustrert lilla penselstrøk over skulder/jakke */}
          <div className="absolute bottom-3 left-1/4 right-1/4 h-14 rounded-full bg-violet-500/55 blur-[4px] border border-violet-300/70 flex items-center justify-center">
            <span className="text-[11px] font-mono font-semibold text-white drop-shadow">
              Malt med pensel
            </span>
          </div>
          <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-black/75 text-[8px] font-mono text-emerald-300">
            Ansikt 100 % urørt
          </span>
        </div>

        {/* ③ 1-Klikks Bakgrunnsfjerner (Sjakkmønster + Utklipp) */}
        <div
          role="presentation"
          onClick={() => setPin(3)}
          className={`col-span-12 sm:col-span-4 rounded-xl overflow-hidden relative aspect-[4/3] p-2 flex flex-col justify-between cursor-pointer transition-all ${ringClass(
            3
          )}`}
          style={{
            background: 'repeating-conic-gradient(#1d2232 0% 25%, #0f121b 0% 50%) 50% / 16px 16px',
          }}
        >
          <BasePinBadge
            n={3}
            className="absolute top-2 left-2"
            activePin={activePin}
            setPin={setPin}
          />
          <div className="ml-auto px-1.5 py-0.5 rounded bg-black/80 text-[8px] font-mono text-indigo-200">
            BiRefNet Utklippet PNG
          </div>
          <img
            src="/showcase/luxury-product.jpg"
            alt="Produkt utklipp"
            className="w-24 h-24 mx-auto rounded-2xl object-cover shadow-2xl border border-white/20"
          />
          <div className="flex justify-center gap-1">
            <span className="px-1.5 py-0.5 rounded bg-black/80 text-[11px] text-white border border-indigo-400">
              Gjennomsiktig
            </span>
            <span className="px-1.5 py-0.5 rounded bg-white text-[11px] text-zinc-900 font-semibold">
              Ren Hvit
            </span>
          </div>
        </div>

        {/* ④ Film-LUTs & 4K oppskalering */}
        <div
          role="presentation"
          onClick={() => setPin(4)}
          className={`col-span-12 sm:col-span-3 rounded-xl p-2.5 bg-[#0D101A] flex flex-col justify-between relative cursor-pointer transition-all ${ringClass(
            4
          )}`}
        >
          <BasePinBadge
            n={4}
            className="absolute -top-2 -left-2"
            activePin={activePin}
            setPin={setPin}
          />
          <div className="space-y-1.5">
            <div className="font-semibold text-white">Farge & 4K Print</div>
            <div className="p-1.5 rounded bg-indigo-500/20 border border-indigo-400/40 text-indigo-100 text-[11px]">
              LUT: Kodak Portra 400
            </div>
            <div className="text-[11px] text-zinc-400 font-mono">
              Eksponering: +8 · Skarphet: +24
            </div>
          </div>
          <div className="mt-2 py-1.5 px-2 rounded-lg bg-gradient-to-r from-indigo-500 to-violet-600 text-white font-semibold text-center text-[11px]">
            Last ned 4K (3840px)
          </div>
        </div>
      </div>
    </div>
  );
};
