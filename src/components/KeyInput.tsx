import React from 'react';
import { isSavedKey, savedKeyHint } from '@agents/accountKeys';

interface KeyInputProps {
  value: string;
  /** Verdien som er lagret nå. Tømmes feltet igjen, beholdes den. */
  saved: string;
  onChange: (value: string) => void;
  label: string;
  placeholder: string;
  className: string;
  type?: 'text' | 'password';
}

/** Felt for en API-nøkkel. En nøkkel på kontoen vises bare med de siste tegnene. */
export const KeyInput: React.FC<KeyInputProps> = ({ value, saved, onChange, label, placeholder, className, type = 'password' }) => {
  const onAccount = isSavedKey(saved);
  const hint = onAccount ? savedKeyHint(saved) : '';
  return (
    <>
      <input
        type={type}
        aria-label={label}
        autoComplete="off"
        value={isSavedKey(value) ? '' : value}
        placeholder={isSavedKey(value) ? `Lagret på kontoen din${hint && ` (slutter på ${hint})`}` : placeholder}
        onChange={(e) => onChange(e.target.value || (onAccount ? saved : ''))}
        className={className}
      />
      {onAccount && (
        <button
          type="button"
          onClick={() => onChange(value ? '' : saved)}
          className="absolute right-0 bottom-full mb-1 text-[11px] text-zinc-400 hover:text-white underline"
        >
          {value ? 'Fjern nøkkelen' : 'Fjernes når du lagrer. Angre'}
        </button>
      )}
    </>
  );
};
