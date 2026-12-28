import { RefreshCw } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { logError } from '../services/errorReport';

const SLOW_MS = 8_000;

const ReloadButton: React.FC = () => (
  <button
    type="button"
    onClick={() => window.location.reload()}
    className="min-h-[44px] rounded-xl bg-indigo-600 px-5 text-base font-semibold text-white hover:bg-indigo-500"
  >
    Last inn på nytt
  </button>
);

export const ViewLoading: React.FC = () => {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), SLOW_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div role="status" className="min-h-[60vh] flex flex-col items-center justify-center gap-4 px-6 text-center text-zinc-400 text-sm">
      <span className="flex items-center">
        <RefreshCw aria-hidden className="w-4 h-4 animate-spin mr-2" /> Laster visning…
      </span>
      {slow && (
        <>
          <p>Dette tar lengre tid enn vanlig. Sjekk nettet, eller prøv på nytt.</p>
          <ReloadButton />
        </>
      )}
    </div>
  );
};

/** Holder menyen i live når én side feiler. Gi den siden som key, så den nullstilles ved sidebytte. */
export class ViewErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    logError(error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="min-h-[60vh] flex flex-col items-center justify-center gap-4 px-6 text-center">
        <h2 className="text-lg font-semibold text-white">Siden kunne ikke åpnes</h2>
        <p className="text-sm text-zinc-300">
          Last inn på nytt, eller velg en annen side i menyen. Skjer det igjen, kan du melde fra under Meg og Hjelp.
        </p>
        <ReloadButton />
      </div>
    );
  }
}
