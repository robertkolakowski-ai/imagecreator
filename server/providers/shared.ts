import { QualityTierId } from '../../agents/types';

export interface ServerGenerateInput {
  masterPrompt: string;
  negativePrompt: string;
  width: number;
  height: number;
  seed: number;
  qualityTier: QualityTierId;
  selectedModelId?: string;
  referenceImageDataUrl?: string | null;
  activeProvider?: string;
  accessPin?: string;
  apiKeys?: {
    falKey?: string;
    hfToken?: string;
    togetherKey?: string;
    openaiKey?: string;
    geminiKey?: string;
  };
}

export interface ProviderAttempt {
  provider: string;
  ok: boolean;
  ms: number;
  error?: string;
}

export interface ServerGenerateOutput {
  ok: boolean;
  sandboxRestricted?: boolean;
  allowBrowserFallback?: boolean;
  imageUrl?: string;
  providerUsed?: string;
  paidUsed?: boolean;
  actualCostNok?: number;
  actualCostOre?: number;
  attempts: ProviderAttempt[];
  errorMessage?: string;
}

export function detectImageMimeFromBuffer(buf: Buffer, headerContentType?: string | null): string | null {
  if (buf.byteLength < 1024) return null;

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return 'image/png';
  }
  // WEBP: "RIFF"...."WEBP"
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return 'image/webp';
  }

  // Avvis HTML/JSON-feilsider selv om status var 200
  const headStr = buf.subarray(0, 32).toString('utf8').trimStart();
  if (headStr.startsWith('<') || headStr.startsWith('{') || headStr.startsWith('[')) {
    return null;
  }

  if (headerContentType && headerContentType.toLowerCase().startsWith('image/')) {
    return headerContentType.split(';')[0].trim();
  }

  return null;
}

export async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs = 30000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) ImageCreatorStudio/1.2',
        ...(init.headers || {}),
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchImageAsDataUrl(
  url: string,
  headers: Record<string, string> = {},
  timeoutMs = 32000
): Promise<string> {
  const res = await fetchWithTimeout(
    url,
    {
      method: 'GET',
      headers: {
        Accept: 'image/webp,image/png,image/jpeg,image/*;q=0.9,*/*;q=0.5',
        ...headers,
      },
    },
    timeoutMs
  );

  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fra bilde-URL`);
  }

  const arr = await res.arrayBuffer();
  const buf = Buffer.from(arr);
  const mime = detectImageMimeFromBuffer(buf, res.headers.get('content-type'));
  if (!mime) {
    throw new Error('Mottok ikke gyldige bildedata (HTML/tekst avvist)');
  }

  return `data:${mime};base64,${buf.toString('base64')}`;
}

export function clampDim32(v: number): number {
  const clamped = Math.max(512, Math.min(1536, v));
  return Math.round(clamped / 32) * 32;
}
