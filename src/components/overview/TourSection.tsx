import React from 'react';
import { ArrowRight } from 'lucide-react';
import type { TourChapter, TourChapterId } from './types';
import { AnnotatedScreen } from './AnnotatedScreen';

interface Props {
  chapters: TourChapter[];
  activePinByChapter: Record<TourChapterId, number>;
  setPin: (chapter: TourChapterId, num: number) => void;
  onZoom: (chapter: TourChapterId) => void;
}

/** 2. Steg-for-steg-omvisning med interaktive skjermbilder. */
export const TourSection: React.FC<Props> = ({ chapters, activePinByChapter, setPin, onZoom }) => {
  return (
    <section className="space-y-8">
      <div className="space-y-1">
        <h2 className="text-xl sm:text-2xl font-bold text-white">
          Slik fungerer verktøyene – skjermbilder med enkle 1-2-3 forklaringer
        </h2>
        <p className="text-xs sm:text-sm text-zinc-400">
          Tips: Pek eller klikk på tallene <span className="font-mono text-indigo-300">(1, 2, 3, 4)</span> for å lyse opp akkurat den delen av skjermbildet!
        </p>
      </div>

      <div className="space-y-10">
        {chapters.map((ch, idx) => {
          const activePin = activePinByChapter[ch.id];
          const even = idx % 2 === 1;
          return (
            <div
              key={ch.id}
              className="rounded-3xl bg-[#0B0E17] border border-white/[0.08] p-5 lg:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
            >
              {/* Skjermbilde-kolonne */}
              <div
                className={`lg:col-span-7 ${
                  even ? 'lg:order-2' : 'lg:order-1'
                }`}
              >
                <AnnotatedScreen
            chapterId={ch.id}
            activePin={activePin}
            setPin={(n) => setPin(ch.id, n)}
            onZoom={() => onZoom(ch.id)}
          />
              </div>

              {/* Enkel forklaring-kolonne */}
              <div
                className={`lg:col-span-5 space-y-4 ${
                  even ? 'lg:order-1' : 'lg:order-2'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-mono uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300">
                    {ch.badge}
                  </span>
                  <span className="text-[11px] font-mono text-emerald-400">
                    {ch.costNote}
                  </span>
                </div>

                <div>
                  <h3 className="text-lg font-bold text-white leading-snug">
                    {ch.title}
                  </h3>
                  <p className="text-xs text-zinc-300 mt-1.5 leading-relaxed">
                    {ch.subtitle}
                  </p>
                </div>

                {/* Nummererte punkter som kobles mot tallene i skjermbildet */}
                <div className="space-y-2">
                  {ch.steps.map((st) => {
                    const selected = activePin === st.num;
                    return (
                      <button
                        key={st.num}
                        type="button"
                        onMouseEnter={() => setPin(ch.id, st.num)}
                        onClick={() => setPin(ch.id, st.num)}
                        className={`w-full text-left p-2.5 rounded-xl border transition flex items-start gap-2.5 ${
                          selected
                            ? 'bg-indigo-500/15 border-indigo-400/50'
                            : 'bg-[#080A11] border-white/[0.06] hover:border-white/15'
                        }`}
                      >
                        <span
                          className={`w-5 h-5 rounded-full font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                            selected
                              ? 'bg-indigo-500 text-white'
                              : 'bg-white/10 text-zinc-300'
                          }`}
                        >
                          {st.num}
                        </span>
                        <div>
                          <div className="text-xs font-semibold text-white">
                            {st.title}
                          </div>
                          <p className="text-[11px] text-zinc-400 leading-relaxed mt-0.5">
                            {st.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <button
                  onClick={ch.action}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20 transition"
                >
                  <span>{ch.ctaLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
