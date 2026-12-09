/**
 * Bakoverkompatibel inngang: selve implementasjonen ligger nå i én modul per leverandør
 * under server/providers/ (fal, together, openai, gemini, huggingface, pollinations, horde, gradio).
 * Offentlige eksporter er uendret, så server/index.ts, server/vercel/* og bundle-api.mjs
 * fortsetter å importere fra './providers'.
 */
export * from './providers/index';
export { generateViaFalServer } from './providers/fal';
export { generateViaTogetherServer } from './providers/together';
export { generateViaOpenAIServer } from './providers/openai';
export { generateViaGeminiServer } from './providers/gemini';
