/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
  readonly VITE_AUTH_EMAIL?: string;
}

/** Dato og kode for utgaven, satt når appen bygges. */
declare const __APP_VERSION__: string;
