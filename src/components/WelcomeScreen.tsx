import { Aperture, Pause, Play } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { SignInOptions } from './AccountMenu';
import { useAuth } from './AuthProvider';

/** `focus` er punktet i bildet som skal være synlig når det beskjæres til en smal skjerm. */
const EXAMPLES = [
  { image: '/showcase/nordic-architecture.webp', sentence: 'En hytte ytterst på kanten, blå vinterkveld og lys i vinduene', focus: '46% 50%' },
  { image: '/showcase/stylized-3d-fox.webp', sentence: 'En liten fjellrev med ryggsekk i en trolsk skog', focus: '55% 50%' },
  { image: '/showcase/trollstigen-car.webp', sentence: 'En rød sportsbil på en våt fjellvei over fjorden', focus: '68% 50%' },
  { image: '/showcase/nordic-portrait.webp', sentence: 'Portrett ved vinduet mens regnet renner nedover ruta', focus: '64% 50%' },
  { image: '/showcase/cyber-anime.webp', sentence: 'Nordlys over en storby, tegnet som anime', focus: '27% 50%' },
];

const EXAMPLE_MS = 7500;
const WORD_MS = 70;

/** Første side for den som ikke er logget inn. */
export const WelcomeScreen: React.FC<{ onContinueAsGuest: () => void }> = ({ onContinueAsGuest }) => {
  const { error } = useAuth();
  const [shown, setShown] = useState<{ current: number; previous: number | null }>({ current: 0, previous: null });
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const { current, previous } = shown;
  const words = EXAMPLES[current].sentence.split(' ');

  const show = (next: number) => setShown((s) => (s.current === next ? s : { current: next, previous: s.current }));

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => show((current + 1) % EXAMPLES.length), EXAMPLE_MS);
    return () => window.clearTimeout(timer);
  }, [playing, current]);

  return (
    <main className="welcome">
      <div className="welcome-stage" aria-hidden>
        {previous !== null && (
          <img key={`under-${previous}`} src={EXAMPLES[previous].image} alt="" style={{ objectPosition: EXAMPLES[previous].focus }} />
        )}
        <img
          key={current}
          src={EXAMPLES[current].image}
          alt=""
          className="welcome-develop"
          style={{ objectPosition: EXAMPLES[current].focus, animationDelay: `${previous === null ? 0 : words.length * WORD_MS}ms` }}
        />
      </div>

      <div className="welcome-brand">
        <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center">
          <Aperture aria-hidden className="w-5 h-5 text-white" />
        </span>
        ImageCreator
      </div>

      <div className="welcome-content">
        <h1><span className="block">Beskriv et bilde. </span><span className="block">Se det bli til.</span></h1>
        <p className="welcome-lead">Lag bilder med egne ord, gi gamle familiebilder nytt liv, eller se stua di i en ny stil.</p>

        {error && (
          <p role="alert" className="mt-5 rounded-xl bg-amber-950/80 border border-amber-500/40 p-3 text-sm text-amber-100">
            {error}
          </p>
        )}

        <div className="mt-6 space-y-3 lg:mt-9">
          <SignInOptions />
          <button
            type="button"
            onClick={onContinueAsGuest}
            className="w-full min-h-11 rounded-xl border border-white/25 bg-black/30 px-3 py-2.5 text-sm font-medium text-white transition hover:bg-white/15"
          >
            Fortsett uten konto
          </button>
        </div>
        <p className="mt-4 text-xs leading-relaxed text-zinc-300">
          Med konto finner du bildene igjen på alle enheter, og andre brukere kan ikke se dem. Uten konto lagres de bare i denne nettleseren.
        </p>
      </div>

      <section className="welcome-examples" aria-label="Eksempler på bilder">
        <p key={current} className="welcome-sentence">
          <span className="sr-only">{EXAMPLES[current].sentence}</span>
          <span aria-hidden>
            {words.map((word, i) => (
              <span key={i} className="welcome-word" style={{ animationDelay: `${i * WORD_MS}ms` }}>
                {i === 0 && '«'}{word}{i === words.length - 1 ? '»' : ' '}
              </span>
            ))}
          </span>
        </p>
        <div className="flex items-center gap-1.5">
          {EXAMPLES.map((example, i) => (
            <button
              key={example.image}
              type="button"
              aria-label={`Vis eksempel: ${example.sentence}`}
              aria-pressed={i === current}
              onClick={() => { setPlaying(false); show(i); }}
              className="welcome-thumb"
            >
              <img src={example.image} alt="" style={{ objectPosition: example.focus }} />
            </button>
          ))}
          <button
            type="button"
            aria-label={playing ? 'Stopp bildebyttet' : 'Start bildebyttet'}
            onClick={() => setPlaying(!playing)}
            className="w-11 h-11 rounded-xl flex items-center justify-center text-white hover:bg-white/15"
          >
            {playing ? <Pause aria-hidden className="w-4 h-4" /> : <Play aria-hidden className="w-4 h-4" />}
          </button>
        </div>
      </section>
    </main>
  );
};
