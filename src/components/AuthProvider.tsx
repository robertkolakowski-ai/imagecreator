import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../services/supabase';

interface AuthState {
  /** false når Supabase ikke er satt opp for denne installasjonen. */
  enabled: boolean;
  user: User | null;
  /** null mens godkjenningen sjekkes. */
  approved: boolean | null;
  error: string | null;
  recheckApproval: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function useAuth(): AuthState {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth må brukes inne i AuthProvider');
  return value;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(!supabase);
  const [user, setUser] = useState<User | null>(null);
  const [approved, setApproved] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const userId = user?.id ?? null;
  const currentUserId = useRef(userId);
  currentUserId.current = userId;

  useEffect(() => {
    if (!supabase) return;
    // Uten nett kan fornyelse av innloggingen ta lang tid; da starter appen uten konto i mellomtiden.
    const timeout = window.setTimeout(() => setReady(true), 5000);
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session) setError(null);
    });
    void supabase.auth.initialize().then(({ error: initError }) => {
      if (initError) setError('Innloggingen ble ikke fullført. Åpne lenken i samme nettleser som du startet i, eller prøv på nytt.');
      return supabase!.auth.getSession();
    }).then(({ data: { session } }) => setUser(session?.user ?? null)).catch(() => {}).finally(() => {
      window.clearTimeout(timeout);
      setReady(true);
    });
    return () => {
      window.clearTimeout(timeout);
      data.subscription.unsubscribe();
    };
  }, []);

  const recheckApproval = async () => {
    if (!supabase || !userId) return;
    const { data, error: rpcError } = await supabase.rpc('is_approved_member');
    if (currentUserId.current !== userId) return;
    if (rpcError) {
      setError('Får ikke kontakt med skylagringen. Bildene lagres i nettleseren så lenge.');
      return;
    }
    setError(null);
    setApproved(Boolean(data));
  };

  useEffect(() => {
    setApproved(null);
    void recheckApproval();
    const wake = () => { if (document.visibilityState === 'visible') void recheckApproval(); };
    window.addEventListener('online', wake);
    document.addEventListener('visibilitychange', wake);
    return () => {
      window.removeEventListener('online', wake);
      document.removeEventListener('visibilitychange', wake);
    };
  }, [userId]);

  const value = useMemo(
    () => ({ enabled: Boolean(supabase), user, approved, error, recheckApproval }),
    [user, approved, error]
  );

  if (!ready) {
    return <div className="min-h-screen bg-[#07080C] text-zinc-500 text-sm flex items-center justify-center">Åpner kontoen din…</div>;
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
