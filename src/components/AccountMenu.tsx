import React, { useEffect, useRef, useState } from 'react';
import { CloudOff, Cloud, LogIn, RefreshCw, UserRound } from 'lucide-react';
import { emailLoginEnabled, supabase } from '../services/supabase';
import type { SyncStatus } from '../services/useLibrarySync';
import { useAuth } from './AuthProvider';

interface AccountMenuProps {
  syncStatus: SyncStatus;
  syncError: string | null;
  onRetrySync: () => void;
  onSignOut: () => Promise<void>;
  onDeleteAccount: () => Promise<void>;
}

const buttonClass = 'w-full rounded-xl px-3 py-2.5 text-sm font-medium transition disabled:opacity-50';

export const AccountMenu: React.FC<AccountMenuProps> = (props) => {
  const { enabled, user, approved, error } = useAuth();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => { if (error && !user) setOpen(true); }, [error, user]);
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!enabled) return null;
  const dot = approved === false || props.syncStatus === 'error' ? 'bg-amber-400' : props.syncStatus === 'synced' ? 'bg-emerald-400' : 'bg-zinc-500';

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={user ? 'Min konto' : 'Logg inn'}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border bg-[#111420] border-white/[0.07] text-xs font-medium text-zinc-200 hover:border-white/20 transition"
      >
        {user ? <><span className={`w-2 h-2 rounded-full ${dot}`} /><UserRound className="w-3.5 h-3.5" /></> : <LogIn className="w-3.5 h-3.5 text-indigo-400" />}
        <span className="hidden sm:inline">{user ? 'Konto' : 'Logg inn'}</span>
      </button>
      {open && (
        <div role="dialog" aria-label={user ? 'Min konto' : 'Logg inn'} className="fixed right-3 top-16 z-50 w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-white/10 bg-[#0D101A] p-4 shadow-2xl space-y-4 text-sm text-zinc-300">
          {error && <p role="alert" className="text-xs text-amber-300">{error}</p>}
          {user ? <SignedIn {...props} email={user.email ?? ''} /> : <SignedOut />}
        </div>
      )}
    </div>
  );
};

const SignedOut: React.FC = () => {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (work: () => Promise<{ error: { message: string } | null }>, done?: string) => {
    setBusy(true);
    setMessage(null);
    try {
      const { error } = await work();
      setMessage(error ? `Innloggingen feilet: ${error.message}` : done ?? null);
    } catch {
      setMessage('Får ikke kontakt med innloggingen. Prøv igjen.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="space-y-1">
        <h2 className="font-semibold text-white">Logg inn</h2>
        <p className="text-xs text-zinc-400">Bildene, oppskriftene og prosjektene dine lagres i kontoen din, og følger med på alle enheter. Andre brukere kan ikke se dem.</p>
      </div>
      <button
        type="button"
        disabled={busy}
        onClick={() => void run(() => supabase!.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } }))}
        className={`${buttonClass} bg-white text-zinc-900 hover:bg-zinc-200`}
      >
        Fortsett med Google
      </button>
      {emailLoginEnabled && (
        <form
          className="space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            void run(
              () => supabase!.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: window.location.origin } }),
              'Vi har sendt deg en lenke. Åpne den i denne nettleseren.'
            );
          }}
        >
          <label className="block text-xs text-zinc-400 space-y-1">
            <span>Eller få en lenke på e-post</span>
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="navn@example.com" className="w-full rounded-xl border border-white/10 bg-[#090B11] px-3 py-2.5 text-sm text-white outline-none focus:border-indigo-400" />
          </label>
          <button type="submit" disabled={busy} className={`${buttonClass} bg-indigo-600 text-white hover:bg-indigo-500`}>Send lenke</button>
        </form>
      )}
      {message && <p role="status" className="text-xs text-zinc-200">{message}</p>}
    </>
  );
};

const SignedIn: React.FC<AccountMenuProps & { email: string }> = ({ email, syncStatus, syncError, onRetrySync, onSignOut, onDeleteAccount }) => {
  const { approved, recheckApproval } = useAuth();
  const [busy, setBusy] = useState<'out' | 'delete' | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const run = async (kind: 'out' | 'delete', work: () => Promise<void>) => {
    setBusy(kind);
    setFailure(null);
    try {
      await work();
    } catch (err) {
      setFailure(err instanceof Error ? err.message : 'Noe gikk galt. Prøv igjen.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <div>
        <p className="text-xs text-zinc-500">Innlogget som</p>
        <p className="text-white break-all">{email}</p>
      </div>

      {approved === false ? (
        <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-3 space-y-2 text-xs text-amber-100">
          <p>Kontoen din venter på godkjenning fra den som eier appen. Du kan bruke appen som vanlig, men bildene lagres bare i denne nettleseren så lenge.</p>
          <button type="button" onClick={() => void recheckApproval()} className="underline hover:text-white">Sjekk igjen</button>
        </div>
      ) : (
        <div className="flex items-start gap-2 text-xs">
          {syncStatus === 'synced' && <><Cloud className="w-4 h-4 text-emerald-400 shrink-0" /> Alt er lagret i kontoen din</>}
          {(syncStatus === 'syncing' || syncStatus === 'off') && <><RefreshCw className="w-4 h-4 text-zinc-400 shrink-0" /> Lagrer og henter…</>}
          {syncStatus === 'error' && (
            <>
              <CloudOff className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Noe er ikke lagret i kontoen ennå, men ligger trygt i nettleseren. <button type="button" onClick={onRetrySync} className="underline hover:text-white">Prøv igjen</button>{syncError && <span className="block text-zinc-500 mt-1">{syncError}</span>}</span>
            </>
          )}
        </div>
      )}

      <div className="space-y-2">
        <button type="button" disabled={busy !== null} onClick={() => void run('out', onSignOut)} className={`${buttonClass} bg-white/10 text-white hover:bg-white/15`}>{busy === 'out' ? 'Logger ut…' : 'Logg ut'}</button>
        <p className="text-[11px] text-zinc-500">API-nøklene dine lagres bare i denne nettleseren, og ligger her også etter at du har logget ut.</p>
      </div>
      <button
        type="button"
        disabled={busy !== null}
        onClick={() => {
          if (window.confirm('Slette kontoen din og alle bildene, oppskriftene og prosjektene i den? Dette kan ikke angres.')) void run('delete', onDeleteAccount);
        }}
        className="text-xs text-rose-300 hover:text-rose-200 disabled:opacity-50"
      >
        {busy === 'delete' ? 'Sletter kontoen…' : 'Slett kontoen min'}
      </button>
      {failure && <p role="alert" className="text-xs text-rose-300">{failure}</p>}
    </>
  );
};
