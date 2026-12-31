import type { StudioImageItem } from '../types/studio';

/** Én endring brukeren har skrevet, slik den vises i samtalen under bildet. */
export interface EditStep {
  id: string;
  /** Det brukeren skrev. */
  typed: string;
  /** Det appen gjorde ut av det. Likt `typed` når teksten sto på egne bein. */
  instruction: string;
}

const LESS_RE =
  /^(?:nei,?\s+|men\s+|gjør\s+(?:det\s+|den\s+)?)?(?:(litt|mye|enda|enda\s+litt|ganske)\s+)?(?:mindre|svakere|for\s+(?:mye|sterkt|kraftig)|ikke\s+(?:fullt\s+)?så\s+(?:mye|sterkt|kraftig))(?:\s+(?:enn\s+det|nå|takk))*\s*[.!]*$/iu;
const MORE_RE =
  /^(?:ja,?\s+|men\s+|gjør\s+(?:det\s+|den\s+)?)?(?:(litt|mye|enda|enda\s+litt|ganske)\s+)?(?:mer|meir|sterkere|kraftigere|for\s+(?:lite|svakt))(?:\s+(?:enn\s+det|nå|takk|til))*\s*[.!]*$/iu;

const OPPOSITE_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ['mørkere', 'lysere'],
  ['varmere', 'kaldere'],
  ['større', 'mindre'],
  ['høyere', 'lavere'],
  ['bredere', 'smalere'],
  ['lengre', 'kortere'],
  ['yngre', 'eldre'],
  ['skarpere', 'mykere'],
  ['tykkere', 'tynnere'],
  ['sterkere', 'svakere'],
];
const OPPOSITES = new Map(OPPOSITE_PAIRS.flatMap(([a, b]) => [[a, b], [b, a]] as const));
const COMPARATIVE_RE = new RegExp(
  `(?<!\\p{L})(?:(?:litt|mye|enda|ganske|veldig)\\s+)*(${[...OPPOSITES.keys()].join('|')})(?!\\p{L})`,
  'giu'
);

/** «Litt mindre» sier ikke hva som skal bli mindre. Det står i endringen før. */
export function isDegreeFollowUp(text: string): boolean {
  return LESS_RE.test(text.trim()) || MORE_RE.test(text.trim());
}

/**
 * Gjør «litt mindre» om til en hel beskjed ut fra den siste endringen: «gjør himmelen mørkere» blir
 * «gjør himmelen litt lysere». Endringen gjøres på bildet slik det er nå, og modellen ser ikke det forrige.
 * Gir `null` når det ikke er sikkert hva som menes. Da får språkmodellen de tidligere endringene i stedet.
 */
export function resolveDegreeFollowUp(text: string, steps: readonly EditStep[]): string | null {
  const less = LESS_RE.exec(text.trim());
  const more = less ? null : MORE_RE.exec(text.trim());
  if (!less && !more) return null;
  // «Litt mindre» to ganger på rad gjelder begge gangene den samme endringen.
  const anchor = steps.filter((step) => !isDegreeFollowUp(step.typed)).at(-1)?.instruction;
  if (!anchor) return null;
  const found = [...anchor.matchAll(COMPARATIVE_RE)];
  // Med flere endringer i samme setning vet vi ikke hvilken det gjelder.
  if (found.length !== 1 || /(?<!\p{L})og(?!\p{L})|[,.;]\s*\p{L}/iu.test(anchor)) return null;
  // «Mindre støy» er en mengde, ikke en størrelse, og kan ikke snus til «større støy».
  const word = found[0][1].toLowerCase();
  if (word === 'mindre' && /^\s*\p{L}/u.test(anchor.slice(found[0].index + found[0][0].length))) return null;
  const degree = (less ?? more)![1]?.toLowerCase().replace(/\s+/g, ' ');
  const amount = degree === 'mye' ? 'mye' : less ? 'litt' : 'enda litt';
  return anchor.replace(COMPARATIVE_RE, `${amount} ${less ? OPPOSITES.get(word) : word}`);
}

/** Endringene som ligger bak dette bildet, eldste først. Endringer i andre versjoner er ikke med. */
export function editSteps(versions: readonly StudioImageItem[], selectedId: string): EditStep[] {
  const steps: EditStep[] = [];
  const seen = new Set<string>();
  let item = versions.find((v) => v.id === selectedId);
  while (item && !seen.has(item.id)) {
    seen.add(item.id);
    const before: string | undefined = item.compareBeforeUrl;
    // Bilder som er justert for hånd, arver teksten fra bildet før.
    if (before && item.id.startsWith('gen-')) {
      steps.unshift({ id: item.id, typed: item.typedPrompt ?? item.promptNo, instruction: item.promptNo });
    }
    const { parentId } = item;
    // Eldre endringer har ikke `parentId`. To versjoner kan være helt like, så den nærmeste før denne gjelder.
    item = parentId
      ? versions.find((v) => v.id === parentId)
      : versions.slice(0, versions.indexOf(item)).filter((v) => v.imageUrl === before).at(-1);
  }
  return steps;
}
