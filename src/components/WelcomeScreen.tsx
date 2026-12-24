import { Aperture } from 'lucide-react';
import React from 'react';
import { SignInOptions } from './AccountMenu';
import { useAuth } from './AuthProvider';

/** Første side for den som ikke er logget inn. */
export const WelcomeScreen: React.FC<{ onContinueAsGuest: () => void }> = ({ onContinueAsGuest }) => {
  const { error } = useAuth();
  return (
    <main className="min-h-dvh bg-[#07080C] text-zinc-300 flex items-center justify-center px-5 py-10">
      <div className="w-full max-w-sm space-y-6">
        <div className="space-y-3 text-center">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-violet-600 flex items-center justify-center ring-1 ring-white/15">
            <Aperture aria-hidden className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">Velkommen til ImageCreator</h1>
          <p className="text-sm leading-relaxed">
            Logg inn for å lagre bildene dine og finne dem igjen på alle enheter. Andre brukere kan ikke se dem.
          </p>
        </div>

        {error && (
          <p role="alert" className="rounded-xl bg-amber-500/10 border border-amber-500/25 p-3 text-sm text-amber-200">
            {error}
          </p>
        )}

        <div className="space-y-3">
          <SignInOptions />
        </div>

        <div className="space-y-1 border-t border-white/10 pt-5 text-center">
          <button
            type="button"
            onClick={onContinueAsGuest}
            className="min-h-11 px-4 rounded-xl text-sm font-medium text-indigo-300 hover:text-white hover:bg-white/[0.06]"
          >
            Fortsett uten konto
          </button>
          <p className="text-xs text-zinc-400">Da lagres bildene bare i denne nettleseren.</p>
        </div>
      </div>
    </main>
  );
};
