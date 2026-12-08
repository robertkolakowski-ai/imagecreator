import { SharedLinkData } from '../types/studio';

export function encodeShare(data: SharedLinkData): string {
  const json = JSON.stringify(data);
  if (typeof btoa === 'function') {
    return btoa(unescape(encodeURIComponent(json)));
  }
  return Buffer.from(json, 'utf-8').toString('base64');
}

export function decodeShare(encoded: string): SharedLinkData | null {
  try {
    const json =
      typeof atob === 'function'
        ? decodeURIComponent(escape(atob(encoded)))
        : Buffer.from(encoded, 'base64').toString('utf-8');
    const parsed = JSON.parse(json) as SharedLinkData;
    if (parsed && parsed.imageUrl && parsed.v === 1) return parsed;
    return null;
  } catch {
    return null;
  }
}

export function buildShareUrl(encoded: string): string {
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#s=${encoded}`;
}

export function buildShareCardHtml(data: SharedLinkData): string {
  return `<!doctype html><html lang="no"><head><meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(data.title)} · ImageCreator Pro Studio</title>
<style>
  body{margin:0;background:#07080C;color:#E5E7EB;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;padding:32px 16px}
  .card{max-width:760px;width:100%;background:#0F121B;border:1px solid rgba(255,255,255,.08);border-radius:18px;overflow:hidden;box-shadow:0 30px 80px -20px rgba(0,0,0,.7)}
  img{width:100%;display:block}
  .meta{padding:20px 24px}
  h1{font-size:18px;margin:0 0 8px}
  p{font-size:13px;line-height:1.6;color:#A1A1AA;margin:6px 0}
  .tag{display:inline-block;font-size:11px;font-family:ui-monospace,monospace;background:rgba(129,140,248,.15);color:#C7D2FE;padding:2px 8px;border-radius:999px;margin:2px 4px 2px 0}
  .foot{font-size:11px;color:#52525B;margin-top:18px}
</style></head>
<body>
  <div class="card">
    <img src="${data.imageUrl}" alt="${escapeHtml(data.title)}" />
    <div class="meta">
      <h1>${escapeHtml(data.title)}</h1>
      <p>${escapeHtml(data.promptNo)}</p>
      <div>
        <span class="tag">Sjanger: ${escapeHtml(String(data.genre))}</span>
        <span class="tag">Kvalitet: ${escapeHtml(String(data.qualityTier))}</span>
        <span class="tag">Modell: ${escapeHtml(data.modelLabel)}</span>
        <span class="tag">Seed: ${data.seed}</span>
      </div>
    </div>
  </div>
  <div class="foot">Laget med ImageCreator Pro Studio</div>
</body></html>`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
