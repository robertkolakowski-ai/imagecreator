import React from 'react';
import { PinBadge as BasePinBadge } from './pinHelpers';
import { ringClass as baseRingClass } from './ringClass';

interface Props {
  activePin: number;
  setPin: (n: number) => void;
}

/** Illustrert skjermbilde: AI-agentene under panseret. */
export const AgentsScreen: React.FC<Props> = ({ activePin, setPin }) => {
  const ringClass = (n: number) => baseRingClass(activePin, n);

  return (
    <div className="p-4 bg-[#07080C] space-y-3 text-[11px]">
      <div className="text-[11px] font-mono text-zinc-400 flex items-center justify-between">
        <span>DIN NORSKE TEKST INN: «Portrett ved Operaen i Oslo i blåtime»</span>
        <span className="text-emerald-400">Behandlingstid: ~0,2 sek</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
        <div
          role="presentation"
          onClick={() => setPin(1)}
          className={`rounded-xl p-3 bg-[#0D101A] space-y-1 relative cursor-pointer transition-all ${ringClass(
            1
          )}`}
        >
          <BasePinBadge
            n={1}
            className="absolute -top-2 -left-2"
            activePin={activePin}
            setPin={setPin}
          />
          <div className="font-mono text-[11px] text-indigo-300">NODE 1–2 · SPRÅK & STED</div>
          <div className="font-semibold text-white">Norsk Stedsnavn-tolk</div>
          <p className="text-[11px] text-zinc-400 leading-relaxed">
            Oversetter norsk og vet at «Operaen i Oslo» har hvit skrå Carrara-marmor og glass ved
            vannkanten i Bjørvika.
          </p>
        </div>

        <div
          role="presentation"
          onClick={() => setPin(2)}
          className={`rounded-xl p-3 bg-[#0D101A] space-y-1 relative cursor-pointer transition-all ${ringClass(
            2
          )}`}
        >
          <BasePinBadge
            n={2}
            className="absolute -top-2 -left-2"
            activePin={activePin}
            setPin={setPin}
          />
          <div className="font-mono text-[11px] text-indigo-300">NODE 3 · FOTO-REGISSØR</div>
          <div className="font-semibold text-white">Optikk & Lysfysikk</div>
          <p className="text-[11px] text-zinc-400 leading-relaxed">
            Velger 85mm f/1.4 portrettobjektiv, kremet bakgrunnsuskarphet, ekte hudporer og arktisk
            blåtime-lys.
          </p>
        </div>

        <div
          role="presentation"
          onClick={() => setPin(3)}
          className={`rounded-xl p-3 bg-[#0D101A] space-y-1 relative cursor-pointer transition-all ${ringClass(
            3
          )}`}
        >
          <BasePinBadge
            n={3}
            className="absolute -top-2 -left-2"
            activePin={activePin}
            setPin={setPin}
          />
          <div className="font-mono text-[11px] text-indigo-300">NODE 4 · KVALITETSVAKT</div>
          <div className="font-semibold text-white">Anti-AI Sikkerhetsfilter</div>
          <p className="text-[11px] text-zinc-400 leading-relaxed">
            Blokkerer voks-aktig plastikkhud, feil på hender/fingre, rare artefakter og uønskede
            vannmerker.
          </p>
        </div>

        <div
          role="presentation"
          onClick={() => setPin(4)}
          className={`rounded-xl p-3 bg-[#0D101A] space-y-1 relative cursor-pointer transition-all ${ringClass(
            4
          )}`}
        >
          <BasePinBadge
            n={4}
            className="absolute -top-2 -left-2"
            activePin={activePin}
            setPin={setPin}
          />
          <div className="font-mono text-[11px] text-emerald-300">NODE 5–6 · MODELL-RUTER</div>
          <div className="font-semibold text-white">Riktig AI-motor hver gang</div>
          <p className="text-[11px] text-zinc-400 leading-relaxed">
            Ruter automatisk til FLUX Pro/Schnell (foto), FLUX Kontext (eget bilde) eller Ideogram
            V3 (tekst/plakat).
          </p>
        </div>
      </div>
    </div>
  );
};
