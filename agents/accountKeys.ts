/** Nøkler som lagres kryptert på kontoen. Hugging Face-token brukes direkte fra nettleseren og er derfor ikke med. */
export const ACCOUNT_KEY_FIELDS = ['falKey', 'togetherKey', 'openaiKey', 'geminiKey'] as const;
export type AccountKeyField = (typeof ACCOUNT_KEY_FIELDS)[number];
export type AccountKeys = Partial<Record<AccountKeyField, string>>;

/** Står i nettleseren i stedet for nøkkelen. Serveren bytter den ut med den ekte. */
const MARK = 'konto:';

export const savedKeyMark = (hint: string) => MARK + hint;
export const isSavedKey = (value: unknown): boolean => typeof value === 'string' && value.startsWith(MARK);
export const savedKeyHint = (value: string) => value.slice(MARK.length);

/** Merket når brukeren låner eierens fal.ai-nøkkel. */
export const SHARED_KEY = `${MARK}*delt`;
export const isOwnSavedKey = (value: unknown): boolean => isSavedKey(value) && value !== SHARED_KEY;

export interface SharedKeyStatus {
  isOwner: boolean;
  enabled: boolean;
  /** Om eieren har lagt inn en nøkkel på kontoen sin. */
  hasKey: boolean;
  limitOre: number;
  usedOre: number;
}
