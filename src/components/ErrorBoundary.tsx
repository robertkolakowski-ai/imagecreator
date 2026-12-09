import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  /** Navn på visningen (brukes i feilteksten). */
  viewName?: string;
  onGoToStudio?: () => void;
  /** Endres når brukeren bytter fane, slik at feilen nullstilles. */
  resetKey?: string;
}

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Visningen krasjet:', error, info.componentStack);
  }

  componentDidUpdate(prev: ErrorBoundaryProps) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div
        role="alert"
        className="max-w-xl mx-auto my-16 px-4 text-center space-y-4"
      >
        <div className="mx-auto w-12 h-12 rounded-xl bg-rose-500/15 border border-rose-400/30 flex items-center justify-center">
          <AlertTriangle className="w-6 h-6 text-rose-300" aria-hidden="true" />
        </div>
        <h2 className="text-lg font-semibold text-white">
          Noe gikk galt{this.props.viewName ? ` i ${this.props.viewName}` : ''}
        </h2>
        <p className="text-sm text-zinc-400">
          Denne visningen krasjet uventet. Resten av appen fungerer fortsatt, og
          bildene dine er lagret.
        </p>
        <p className="text-[11px] font-mono text-zinc-500 break-words">
          {this.state.error.message}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" /> Last inn på nytt
          </button>
          {this.props.onGoToStudio && (
            <button
              type="button"
              onClick={() => {
                this.setState({ error: null });
                this.props.onGoToStudio?.();
              }}
              className="px-4 py-2 rounded-xl bg-[#111420] border border-white/10 text-zinc-200 hover:text-white text-sm font-medium"
            >
              Tilbake til Skaperstudio
            </button>
          )}
        </div>
      </div>
    );
  }
}
