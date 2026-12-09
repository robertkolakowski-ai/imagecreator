import React from 'react';
import { PinBadge as BasePinBadge } from './pinHelpers';
import { ringClass as baseRingClass } from './ringClass';

interface Props {
  activePin: number;
  setPin: (n: number) => void;
}

/** Illustrert skjermbilde: LinkedIn Studio. */
export const LinkedInScreen: React.FC<Props> = ({ activePin, setPin }) => {
  const ringClass = (n: number) => baseRingClass(activePin, n);

  return (
    <div className="p-3 grid grid-cols-12 gap-2.5 bg-[#07080C] text-[11px]">
      <div className="col-span-12 sm:col-span-5 space-y-2">
        {/* ① Kildebilde */}
        <div
          role="presentation"
          onClick={() => setPin(1)}
          className={`rounded-xl p-2.5 bg-[#0D101A] relative cursor-pointer transition-all ${ringClass(
            1
          )}`}
        >
          <BasePinBadge
            n={1}
            className="absolute -top-2 -left-2"
            activePin={activePin}
            setPin={setPin}
          />
          <div className="flex items-center gap-2.5">
            <img
              src="/showcase/nordic-portrait.jpg"
              alt="Opplastet selfie"
              className="w-11 h-11 rounded-lg object-cover border border-indigo-400/40"
            />
            <div>
              <div className="font-semibold text-white">Eget mobilfoto lastet opp</div>
              <div className="text-[11px] text-emerald-300">
                ✓ Ansiktet ditt låses 100 % med FLUX Kontext
              </div>
            </div>
          </div>
        </div>

        {/* ② Bransjestil & Mikro-retusj */}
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
          <div className="font-semibold text-zinc-200">Bransjepakke & Finpuss</div>
          <div className="p-1.5 rounded-lg bg-indigo-500/20 border border-indigo-400/50 text-white font-medium">
            ✓ Tech, AI & Produktleder (Marineblå blazer)
          </div>
          <div className="p-1.5 rounded-lg bg-[#090B11] text-zinc-400">Toppleder, Finans & Jus</div>
          <div className="flex flex-wrap gap-1 pt-1">
            <span className="px-1.5 py-0.5 rounded bg-indigo-500/25 text-indigo-200">
              ✓ Fjern brillerefleks
            </span>
            <span className="px-1.5 py-0.5 rounded bg-indigo-500/25 text-indigo-200">
              ✓ Klarere blikk
            </span>
          </div>
        </div>
      </div>

      {/* Høyre: LinkedIn-kort med ③ Sirkel & øyelinje + ④ Toppbanner */}
      <div className="col-span-12 sm:col-span-7 space-y-2">
        <div className="rounded-xl overflow-hidden bg-[#0E111A] border border-white/10">
          {/* ④ Toppbanner */}
          <div
            role="presentation"
            onClick={() => setPin(4)}
            className={`relative h-20 overflow-hidden cursor-pointer transition-all ${ringClass(
              4
            )}`}
          >
            <BasePinBadge
              n={4}
              className="absolute top-2 right-2"
              activePin={activePin}
              setPin={setPin}
            />
            <img
              src="/showcase/nordic-architecture.jpg"
              alt="LinkedIn toppbanner 1584x396"
              className="w-full h-full object-cover opacity-80"
            />
            <span className="absolute bottom-1.5 right-2 px-1.5 py-0.5 rounded bg-black/70 text-[11px] font-mono text-zinc-200">
              Toppbanner 1584×396 px
            </span>
          </div>

          {/* ③ Rundt profilbilde med øyelinje */}
          <div className="px-4 pb-3 relative">
            <div className="flex items-end justify-between -mt-10 mb-2">
              <div
                role="presentation"
                onClick={() => setPin(3)}
                className={`relative w-20 h-20 rounded-full border-4 border-[#0E111A] overflow-hidden cursor-pointer transition-all ${ringClass(
                  3
                )}`}
              >
                <BasePinBadge
                  n={3}
                  className="absolute top-0.5 left-0.5 scale-75"
                  activePin={activePin}
                  setPin={setPin}
                />
                <img
                  src="/showcase/nordic-portrait.jpg"
                  alt="LinkedIn profilsirkel"
                  className="w-full h-full object-cover scale-110"
                />
                <div
                  className="absolute left-0 right-0 border-t border-dashed border-emerald-400"
                  style={{ top: '38%' }}
                />
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-semibold">
                Last ned 800×800 PNG
              </span>
            </div>
            <div className="font-bold text-white text-xs">Kari Nordmann</div>
            <div className="text-[11px] text-zinc-400">
              Produktleder · AI & Digitalisering · Oslo
            </div>
          </div>
        </div>

        <div className="p-2 rounded-xl bg-[#0D101A] border border-white/5 flex items-center justify-between text-[11px] font-mono text-emerald-300">
          <span>Øyelinje på 38 % (Optimal blikkontakt)</span>
          <span>Zoom: 1.12x · Klar for LinkedIn</span>
        </div>
      </div>
    </div>
  );
};
