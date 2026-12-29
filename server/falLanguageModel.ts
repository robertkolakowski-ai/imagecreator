import { usdToOre } from '../agents/studio-graph/imageModels';

/** Modellen som tolker norsk. Samme nøkkel som bildene, og fal.ai tar betalt per ord. */
const MODEL = 'google/gemini-2.5-flash';

/** Holdes av fra månedsgrensen når nøkkelen er lånt, og rettes til det som ble brukt. */
export const LANGUAGE_MODEL_RESERVE_ORE = 2;

/** Slik skriver folk på mobilen. Gjelder både bilder og video. */
export const NORWEGIAN_RULES = `Language rules:
- The text is everyday Norwegian: bokmål, nynorsk or dialect, often typed on a phone with typos, swapped or missing letters, missing æøå, split compounds and no punctuation. Work out the intended word from the context, e.g. "Ikærne" or "klrne" = "klærne" (the clothes), "blondeine" = "blondine" (a blonde woman), "gronn" = "grønn" (green).
- Translate the meaning, not word by word. Watch for words that look English: "barn" = child, "tre" = tree or three, "gift" = married, "glass" on a face = glasses, "dress" = suit.
- Norwegian animals: "elg" = moose (never "elk", which gives a deer), "hjort" = red deer, "rådyr" = roe deer, "rein" = reindeer, "gaupe" = lynx, "jerv" = wolverine, "rype" = ptarmigan.
- Keep every detail the user gave: who, how many, colours, positions, and what must stay unchanged. Do not add objects, people or styles the user did not ask for.
- Never leave Norwegian words in the English text, except names of people and places and text in quotes.`;

export interface LanguageModelReply {
  ok: true;
  text: string;
  costOre: number;
}

export async function askFalLanguageModel(
  falKey: string,
  systemPrompt: string,
  prompt: string,
  timeoutMs = 6000,
  imageUrls: string[] = []
): Promise<LanguageModelReply> {
  const res = await fetch(`https://fal.run/openrouter/router${imageUrls.length ? '/vision' : ''}`, {
    method: 'POST',
    headers: { Authorization: `Key ${falKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: MODEL,
      system_prompt: systemPrompt,
      prompt,
      ...(imageUrls.length ? { image_urls: imageUrls } : {}),
      temperature: 0.1,
      max_tokens: 900,
    }),
    signal: AbortSignal.timeout(timeoutMs),
  }).catch((error: unknown) => {
    // Ordet «tidsavbrudd» gjør at prisen blir stående på en lånt nøkkel. fal.ai kan ha tatt betalt.
    throw new Error(error instanceof Error && error.name === 'TimeoutError' ? 'Tidsavbrudd hos fal.ai' : 'Fikk ikke kontakt med fal.ai');
  });
  if (!res.ok) throw new Error(`fal.ai svarte ${res.status}`);
  const data = (await res.json()) as { output?: string; error?: string | null; usage?: { cost?: number } | null };
  const text = data.output?.trim();
  if (!text || data.error) throw new Error(data.error || 'Tomt svar fra fal.ai');
  const cost = data.usage?.cost;
  return { ok: true, text, costOre: typeof cost === 'number' && cost > 0 ? usdToOre(cost) : 1 };
}
