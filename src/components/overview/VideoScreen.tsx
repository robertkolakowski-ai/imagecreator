import React from 'react';
import { PinBadge as BasePinBadge } from './pinHelpers';
import { ringClass as baseRingClass } from './ringClass';

interface Props {
  activePin: number;
  setPin: (n: number) => void;
}

/** Illustrert skjermbilde: Video Studio. */
export const VideoScreen: React.FC<Props> = ({ activePin, setPin }) => {
  const ringClass = (n: number) => baseRingClass(activePin, n);

  return (
    <div className="p-3 grid grid-cols-12 gap-2.5 bg-[#07080C] text-[11px]">
      <div className="col-span-12 sm:col-span-5 space-y-2">
        {/* ① Videomotorer */}
        <div
          role="presentation"
          onClick={() => setPin(1)}
          className={`rounded-xl p-2.5 bg-[#0D101A] space-y-1.5 relative cursor-pointer transition-all ${ringClass(
            1
          )}`}
        >
          <BasePinBadge
            n={1}
            className="absolute -top-2 -left-2"
            activePin={activePin}
            setPin={setPin}
          />
          <div className="font-semibold text-white">1. Velg Videomotor</div>
          <div className="p-1.5 rounded-lg bg-indigo-500/20 border border-indigo-400/50 flex items-center justify-between">
            <span className="text-white font-medium">Kino-Kameramotor HD</span>
            <span className="text-[8px] font-mono bg-emerald-500/20 text-emerald-300 px-1.5 rounded">
              0,00 kr
            </span>
          </div>
          <div className="p-1.5 rounded-lg bg-[#090B11] flex items-center justify-between text-zinc-300">
            <span>LTX-Video AI (ZeroGPU)</span>
            <span className="text-[8px] font-mono text-emerald-300">0,00 kr</span>
          </div>
          <div className="p-1.5 rounded-lg bg-[#090B11] flex items-center justify-between text-zinc-300">
            <span>Kling 2.6 Pro (Ansikt/Mennesker)</span>
            <span className="text-[8px] font-mono text-indigo-300">~3,80 kr</span>
          </div>
        </div>

        {/* ② Kamerabane & Atmosfære */}
        <div
          role="presentation"
          onClick={() => setPin(2)}
          className={`rounded-xl p-2.5 bg-[#0D101A] space-y-1.5 relative cursor-pointer transition-all ${ringClass(
            2
          )}`}
        >
          <BasePinBadge
            n={2}
            className="absolute -top-2 -left-2"
            activePin={activePin}
            setPin={setPin}
          />
          <div className="font-semibold text-white">2. Kamerabane & Atmosfære</div>
          <div className="text-[11px] text-indigo-200">
            ✓ Rolig Kino-Zoom Inn · + Nordisk Snødrev
          </div>
        </div>
      </div>

      {/* ③ Videospiller */}
      <div
        role="presentation"
        onClick={() => setPin(3)}
        className={`col-span-12 sm:col-span-7 rounded-xl overflow-hidden relative bg-black aspect-[16/10] cursor-pointer transition-all ${ringClass(
          3
        )}`}
      >
        <BasePinBadge
          n={3}
          className="absolute top-2 left-2"
          activePin={activePin}
          setPin={setPin}
        />
        <img
          src="/showcase/nordic-architecture.jpg"
          alt="5 sekunders HD Video"
          className="w-full h-full object-cover scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent flex flex-col justify-end p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-full bg-indigo-500 text-white flex items-center justify-center font-bold">
                ▶
              </span>
              <div>
                <div className="text-white font-semibold">00:05 HD Loop · 30 fps</div>
                <div className="text-[11px] text-emerald-300 font-mono">
                  Klar til nedlasting (.mp4 / .webm)
                </div>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-semibold">
              Last ned video
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
