import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from './ui';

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
        <h1 className="text-lg font-semibold text-white">
          Noe gikk galt{this.props.viewName ? ` i ${this.props.viewName}` : ''}
        </h1>
        <p className="text-sm text-zinc-400">
          Denne visningen krasjet uventet. Resten av appen fungerer fortsatt, og
          bildene dine er lagret.
        </p>
        <p className="text-[11px] font-mono text-zinc-400 break-words">
          {this.state.error.message}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button
            onClick={() => window.location.reload()}
            icon={<RefreshCw className="w-4 h-4" aria-hidden="true" />}
          >
            Last inn på nytt
          </Button>
          {this.props.onGoToStudio && (
            <Button
              variant="secondary"
              onClick={() => {
                this.setState({ error: null });
                this.props.onGoToStudio?.();
              }}
            >
              Tilbake til Skaperstudio
            </Button>
          )}
        </div>
      </div>
    );
  }
}
