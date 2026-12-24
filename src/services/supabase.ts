import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

/** null når innlogging ikke er satt opp; appen lagrer da bare i nettleseren. */
export const supabase: SupabaseClient | null = url && key ? createClient(url, key, { auth: { flowType: 'pkce' } }) : null;

/** Supabase sin innebygde e-post når bare prosjektets eget team, så e-postlenke krever egen SMTP. */
export const emailLoginEnabled = import.meta.env.VITE_AUTH_EMAIL === 'true';
