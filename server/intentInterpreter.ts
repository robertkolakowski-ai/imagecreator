import { parseSemanticStudioIntent, replacesPerson, stripConversationalWrappers } from '../agents/studio-graph/intentParser';
import { ParsedStudioIntent } from '../agents/types';
import { type LanguageModelReply, NORWEGIAN_RULES } from './falLanguageModel';
import { fixNorwegianAnimals } from '../agents/studio-graph/dictionary';
import { withEarlierChange } from '../agents/studio-graph/earlierChanges';
import { translateNorwegianSubjectWithStatus } from './translate';

export type AskLanguageModel = (systemPrompt: string, prompt: string) => Promise<LanguageModelReply>;

export interface InterpretIntentInput {
  rawPrompt: string;
  userPriorityInstruction?: string;
  isImageEdit: boolean;
  /** Endringer som alt er gjort i bildet, eldste først. */
  previousInstructions?: string[];
  genre: string;
  apiKeys?: {
    openaiKey?: string;
    geminiKey?: string;
    togetherKey?: string;
    hfToken?: string;
  };
  /** Språkmodell hos fal.ai. Settes bare når brukeren betaler for bildet der. */
  askLanguageModel?: AskLanguageModel;
}

const SYSTEM_PROMPT = `You are the Lead Norwegian-to-English Visual Instruction Interpreter for a professional AI Photography & Image Editing Studio (FLUX.1 Kontext, Qwen-Image-Edit, FLUX.1 Pro).

Your job is to TRULY UNDERSTAND every detail, nuance, degree, and negation in the user's Norwegian (or English) message and return ONLY valid JSON matching this schema:
{
  "understoodSummaryNo": "Kort norsk bekreftelse (1 setning) som viser nøyaktig hva som ble forstått",
  "detectedActionsNo": ["Kort norsk punkt 1", "Kort norsk punkt 2", "Kort norsk punkt 3"],
  "englishVisualDirective": "Precise, imperative English visual prompt/edit instruction. Put the user's explicit priority request FIRST. NEVER phrase as a question ('Can you...'). In IMAGE_EDIT mode write direct edit commands ('Change the clothes to...', 'Remove the car behind the house') and say what must stay unchanged if the user said so. In NEW_IMAGE mode describe the scene, and never put negated objects ('no tie', 'without glasses') here: describe the positive visual state instead ('open shirt collar with bare neck'). Preserve quoted text verbatim.",
  "extractedNegativesEn": ["items explicitly excluded by the user, e.g. necktie, eyeglasses, text"],
  "wrinkleSmoothPct": 0,
  "underEyeBrightenPct": 0,
  "skinGlowWarmth": 0,
  "eyeClarityPct": 0,
  "keepOriginalClothes": false,
  "keepOriginalBackground": false
}

${NORWEGIAN_RULES}

Rules for IMAGE_EDIT:
- If the user wants the whole picture turned into a drawing, painting or another style, say that everything is redrawn from scratch in that medium, and name what is typical of it (watercolour: loose washes, soft edges, visible paper, simplified detail). Never write only "apply a watercolour effect".
- EARLIER CHANGES are already done and visible in the photo you get. Use them only to work out what the new message refers to ("den", "det", "samme", "litt mindre", "for mye"). Never repeat them, and never undo them unless asked. The image model sees only the photo as it is now, so write a complete instruction that stands on its own. After "gjør himmelen mørkere", the message "litt mindre" = "Make the sky slightly lighter than it is now".
- "Litt" (a little) still means a change that is easy to see next to the original. "Få alle til å smile litt" = "Give every person a gentle but clearly visible smile, with raised mouth corners and cheeks".

Calibration rules for portrait retouch numbers:
- wrinkleSmoothPct (0..100): 0 unless user asks to reduce wrinkles/lines/look younger. Subtle ("litt mindre rynker") = 50. Normal ("fjern/demp rynker") = 74. Strong ("fjerne en større del av rynkene", "mye mindre rynker", "10 år yngre") = 86.
- underEyeBrightenPct (0..100): 75 if user mentions bags/dark circles/tired eyes ("poser/mørke ringer under øynene", "ser trøtt ut").
- skinGlowWarmth (-40..50): +34 for warmer/tanned/glowing skin ("mer glød", "mindre blek"), -25 to reduce facial redness ("mindre rød i huden"), else 0.
- eyeClarityPct (0..100): 65 if user asks for sharper eyes / eye catchlights ("klarere blikk", "øyeglans").`;

async function fetchJsonPost(
  url: string,
  headers: Record<string, string>,
  body: unknown,
  timeoutMs = 4200
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function extractFirstJsonObject(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim();
  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(trimmed.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function mergeLlmWithBaseline(
  llmObj: Record<string, unknown>,
  baseline: ParsedStudioIntent,
  engineLabel: string,
  isReplacingPerson: boolean,
  norwegianText: string
): ParsedStudioIntent {
  const eng =
    typeof llmObj.englishVisualDirective === 'string' &&
    llmObj.englishVisualDirective.trim().length > 4
      ? fixNorwegianAnimals(llmObj.englishVisualDirective.trim(), norwegianText)
      : baseline.englishVisualDirective;

  const summaryNo =
    typeof llmObj.understoodSummaryNo === 'string' &&
    llmObj.understoodSummaryNo.trim().length > 4
      ? llmObj.understoodSummaryNo.trim()
      : baseline.understoodSummaryNo;

  const llmActions = Array.isArray(llmObj.detectedActionsNo)
    ? llmObj.detectedActionsNo
        .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
        .map((x) => x.trim())
    : [];

  const mergedActions =
    llmActions.length > 0
      ? Array.from(new Set([...llmActions, ...baseline.detectedActionsNo])).slice(0, 6)
      : baseline.detectedActionsNo;

  const llmNegs = Array.isArray(llmObj.extractedNegativesEn)
    ? llmObj.extractedNegativesEn
        .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
        .map((x) => x.trim())
    : [];

  const clamp = (v: unknown, min: number, max: number, fallback: number) => {
    if (isReplacingPerson) return 0;
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, Math.round(n)));
  };

  const llmWrinkle = clamp(llmObj.wrinkleSmoothPct, 0, 100, 0);
  const llmUnderEye = clamp(llmObj.underEyeBrightenPct, 0, 100, 0);
  const llmGlow = clamp(llmObj.skinGlowWarmth, -40, 50, 0);
  const llmEye = clamp(llmObj.eyeClarityPct, 0, 100, 0);

  return {
    understoodSummaryNo: summaryNo,
    detectedActionsNo: mergedActions,
    englishVisualDirective: eng,
    extractedNegativesEn: Array.from(
      new Set([...baseline.extractedNegativesEn, ...llmNegs])
    ),
    exactTextToRender: baseline.exactTextToRender,
    retouchDirectives: {
      wrinkleSmoothPct: Math.max(baseline.retouchDirectives.wrinkleSmoothPct, llmWrinkle),
      underEyeBrightenPct: Math.max(
        baseline.retouchDirectives.underEyeBrightenPct,
        llmUnderEye
      ),
      skinGlowWarmth:
        baseline.retouchDirectives.skinGlowWarmth !== 0
          ? baseline.retouchDirectives.skinGlowWarmth
          : llmGlow,
      eyeClarityPct: Math.max(baseline.retouchDirectives.eyeClarityPct, llmEye),
      keepOriginalClothes:
        baseline.retouchDirectives.keepOriginalClothes ||
        Boolean(llmObj.keepOriginalClothes),
      customClothesNo: baseline.retouchDirectives.customClothesNo,
      keepOriginalBackground:
        baseline.retouchDirectives.keepOriginalBackground ||
        Boolean(llmObj.keepOriginalBackground),
      customBackgroundNo: baseline.retouchDirectives.customBackgroundNo,
    },
    interpreterEngine: engineLabel,
    understoodByModel: true,
  };
}

export async function interpretStudioInstructionServer(
  input: InterpretIntentInput,
  useServerKeys = false
): Promise<ParsedStudioIntent> {
  const rawPrompt = input.rawPrompt.trim();
  const priorityNote = (input.userPriorityInstruction || '').trim();
  const baseline = parseSemanticStudioIntent(rawPrompt, priorityNote);

  const earlier = input.isImageEdit ? input.previousInstructions ?? [] : [];

  const norwegianText = `${priorityNote} ${rawPrompt}`;
  const isReplacingPerson = replacesPerson(norwegianText);

  const geminiKey =
    input.apiKeys?.geminiKey?.trim() ||
    (useServerKeys ? process.env.GEMINI_API_KEY?.trim() : '') ||
    '';
  const openaiKey =
    input.apiKeys?.openaiKey?.trim() ||
    (useServerKeys ? process.env.OPENAI_API_KEY?.trim() : '') ||
    '';
  const togetherKey =
    input.apiKeys?.togetherKey?.trim() ||
    (useServerKeys ? process.env.TOGETHER_API_KEY?.trim() : '') ||
    '';
  const hfToken =
    input.apiKeys?.hfToken?.trim() || (useServerKeys ? process.env.HF_TOKEN?.trim() : '') || '';

  const userPayloadText = [
    `Mode: ${input.isImageEdit ? 'IMAGE_EDIT (preserve subject identity unless told otherwise)' : `NEW_IMAGE (${input.genre})`}`,
    priorityNote ? `USER PRIORITY INSTRUCTION (MUST BE OBEYED #1): "${priorityNote}"` : '',
    earlier.length ? `EARLIER CHANGES (already done, oldest first): ${earlier.map((text) => `"${text}"`).join('; ')}` : '',
    `FULL STUDIO PROMPT: "${rawPrompt}"`,
  ]
    .filter(Boolean)
    .join('\n');

  // 0. Samme fal.ai-nøkkel som betaler for bildet
  if (input.askLanguageModel) {
    try {
      const { text, costOre } = await input.askLanguageModel(SYSTEM_PROMPT, userPayloadText);
      const parsed = extractFirstJsonObject(text);
      if (parsed) {
        return { ...mergeLlmWithBaseline(parsed, baseline, 'Språkmodell via fal.ai', isReplacingPerson, norwegianText), costOre };
      }
    } catch (error) {
      console.error('Språktolk:', error instanceof Error ? error.message : error);
    }
  }

  // 1. Google Gemini Flash (hvis nøkkel er satt)
  if (geminiKey) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        geminiKey
      )}`;
      const data = (await fetchJsonPost(
        url,
        {},
        {
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [{ role: 'user', parts: [{ text: userPayloadText }] }],
          generationConfig: {
            temperature: 0.15,
            responseMimeType: 'application/json',
            thinkingConfig: { thinkingBudget: 0 },
          },
        },
        4000
      )) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const parsed = extractFirstJsonObject(txt);
      if (parsed) {
        return mergeLlmWithBaseline(parsed, baseline, 'Gemini 2.5 Flash NLU', isReplacingPerson, norwegianText);
      }
    } catch {
      // Gå videre til neste tolk
    }
  }

  // 2. OpenAI GPT-4o-mini (hvis nøkkel er satt)
  if (openaiKey) {
    try {
      const data = (await fetchJsonPost(
        'https://api.openai.com/v1/chat/completions',
        { Authorization: `Bearer ${openaiKey}` },
        {
          model: 'gpt-4o-mini',
          temperature: 0.15,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: userPayloadText },
          ],
        },
        4200
      )) as { choices?: Array<{ message?: { content?: string } }> };
      const txt = data?.choices?.[0]?.message?.content || '';
      const parsed = extractFirstJsonObject(txt);
      if (parsed) {
        return mergeLlmWithBaseline(parsed, baseline, 'OpenAI GPT-4o-mini NLU', isReplacingPerson, norwegianText);
      }
    } catch {
      // Gå videre
    }
  }

  // 3. Together AI Llama-3.3-70B (hvis nøkkel er satt)
  if (togetherKey) {
    try {
      const data = (await fetchJsonPost(
        'https://api.together.xyz/v1/chat/completions',
        { Authorization: `Bearer ${togetherKey}` },
        {
          model: 'meta-llama/Llama-3.3-70B-Instruct-Turbo',
          temperature: 0.15,
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: userPayloadText },
          ],
        },
        4200
      )) as { choices?: Array<{ message?: { content?: string } }> };
      const txt = data?.choices?.[0]?.message?.content || '';
      const parsed = extractFirstJsonObject(txt);
      if (parsed) {
        return mergeLlmWithBaseline(parsed, baseline, 'Llama 3.3 70B NLU', isReplacingPerson, norwegianText);
      }
    } catch {
      // Gå videre
    }
  }

  // 4. Hugging Face Router Qwen2.5-72B-Instruct (hvis HF_TOKEN er satt)
  if (hfToken && hfToken.startsWith('hf_')) {
    try {
      const data = (await fetchJsonPost(
        'https://router.huggingface.co/v1/chat/completions',
        { Authorization: `Bearer ${hfToken}` },
        {
          model: 'Qwen/Qwen2.5-72B-Instruct',
          temperature: 0.15,
          max_tokens: 450,
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: userPayloadText },
          ],
        },
        4200
      )) as { choices?: Array<{ message?: { content?: string } }> };
      const txt = data?.choices?.[0]?.message?.content || '';
      const parsed = extractFirstJsonObject(txt);
      if (parsed) {
        return mergeLlmWithBaseline(parsed, baseline, 'Qwen 2.5 72B NLU (HF)', isReplacingPerson, norwegianText);
      }
    } catch {
      // Gå videre
    }
  }

  // 5. Gratis innebygd LLM (Pollinations OpenAI JSON-endepunkt – 0 kr, krever ingen nøkkel!)
  try {
    const data = (await fetchJsonPost(
      'https://text.pollinations.ai/openai',
      {},
      {
        model: 'openai',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userPayloadText },
        ],
      },
      8000
    )) as { choices?: Array<{ message?: { content?: string } }> };
    const txt = data?.choices?.[0]?.message?.content || '';
    const parsed = extractFirstJsonObject(txt);
    if (parsed) {
      return mergeLlmWithBaseline(parsed, baseline, 'Innebygd AI Språktolk (Gratis)', isReplacingPerson, norwegianText);
    }
  } catch {
    // Gå videre til full oversetter + semantisk motor
  }

  // 6. Garantert fallback: Full norsk->engelsk setningsoversetter + Semantisk regelmotor
  const cleanedNo = withEarlierChange(
    stripConversationalWrappers([priorityNote, rawPrompt].filter(Boolean).join(', ')),
    earlier
  );
  const { text: translatedEn, translated } = await translateNorwegianSubjectWithStatus(cleanedNo);
  const enriched = parseSemanticStudioIntent(rawPrompt, priorityNote, translatedEn);
  return {
    ...enriched,
    interpreterEngine: 'Norsk Semantisk Språkmotor + Oversetter',
    needsTranslation: !translated,
  };
}
