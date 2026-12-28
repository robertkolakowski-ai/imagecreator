// Auto-bundled ESM Serverless Function for Vercel (zero relative .ts imports)

// server/accountKeys.ts
import { createCipheriv, createDecipheriv, createHash as createHash2, randomBytes } from "crypto";

// agents/accountKeys.ts
var ACCOUNT_KEY_FIELDS = ["falKey", "togetherKey", "openaiKey", "geminiKey"];
var MARK = "konto:";
var savedKeyMark = (hint) => MARK + hint;
var isSavedKey = (value) => typeof value === "string" && value.startsWith(MARK);
var SHARED_KEY = `${MARK}*delt`;

// server/auth.ts
import { createHash, timingSafeEqual } from "crypto";
function accountServer() {
  const url = process.env.VITE_SUPABASE_URL?.trim().replace(/\/+$/, "");
  const publicKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  return url && publicKey ? { url, publicKey } : null;
}
var bearer = (headers) => headers.authorization?.startsWith("Bearer ") ? headers.authorization : null;
function isServerPinConfigured() {
  return Boolean(process.env.STUDIO_ACCESS_CODE?.trim());
}
var digest = (text) => createHash("sha256").update(text).digest();
var isPinCorrect = (pin) => isServerPinConfigured() && typeof pin === "string" && timingSafeEqual(digest(pin.trim()), digest(process.env.STUDIO_ACCESS_CODE.trim()));
function pinFromHeaders(headers) {
  const raw = headers["x-studio-pin"] || headers["x-studio-access-code"];
  return Array.isArray(raw) ? raw[0] : raw;
}

// server/accountKeys.ts
function getConfig() {
  const secret = process.env.API_KEY_ENCRYPTION_SECRET?.trim();
  const server = accountServer();
  if (!secret || secret.length < 32 || !server) return null;
  return { cipherKey: createHash2("sha256").update(secret).digest(), ...server };
}
var aad = (userId, field) => Buffer.from(`${userId}:${field}`);
function encryptKey(cipherKey, userId, field, value) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", cipherKey, iv).setAAD(aad(userId, field));
  const data = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return `v1.${Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64")}`;
}
function userIdFrom(authorization) {
  try {
    const payload = JSON.parse(Buffer.from(authorization.split(".")[1], "base64url").toString("utf8"));
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}
var table = (config, authorization, query, init) => rest(config, authorization, `user_api_keys?${query}`, init);
var rpc = (config, authorization, name, args) => rest(config, authorization, `rpc/${name}`, { method: "POST", body: JSON.stringify(args) });
async function rest(config, authorization, path, init = {}) {
  const res = await fetch(`${config.url}/rest/v1/${path}`, {
    method: init.method ?? "GET",
    headers: {
      apikey: config.publicKey,
      Authorization: authorization,
      "Content-Type": "application/json",
      ...init.prefer ? { Prefer: init.prefer } : {}
    },
    body: init.body,
    signal: AbortSignal.timeout(8e3)
  });
  if (!res.ok) throw new Error(`N\xF8kkellageret svarte ${res.status}`);
  return res;
}
async function canBorrowKey(config, authorization) {
  try {
    const status = await (await rpc(config, authorization, "shared_key_status", {})).json();
    return Boolean(status && !status.isOwner && status.enabled && status.hasKey);
  } catch {
    return false;
  }
}
async function handleAccountKeys(method, headers, body) {
  const fail = (status, errorMessage) => ({ status, body: { ok: false, errorMessage } });
  if (method !== "GET" && method !== "POST") return fail(405, "Kun GET og POST st\xF8ttes");
  const config = getConfig();
  if (!config) return fail(503, "N\xF8kkellagring p\xE5 konto er ikke satt opp.");
  const authorization = bearer(headers);
  const userId = authorization && userIdFrom(authorization);
  if (!authorization || !userId) return fail(401, "Du m\xE5 v\xE6re innlogget.");
  try {
    if (method === "POST") {
      const rows = [];
      const removed = [];
      for (const field of ACCOUNT_KEY_FIELDS) {
        const value = body.keys?.[field];
        if (typeof value !== "string" || isSavedKey(value)) continue;
        const key = value.trim();
        if (key.length > 1e3) return fail(400, "N\xF8kkelen er for lang.");
        if (!key) removed.push(field);
        else {
          rows.push({
            user_id: userId,
            provider: field,
            ciphertext: encryptKey(config.cipherKey, userId, field, key),
            hint: key.length >= 12 ? key.slice(-4) : ""
          });
        }
      }
      if (rows.length) {
        await table(config, authorization, "on_conflict=user_id,provider", {
          method: "POST",
          body: JSON.stringify(rows),
          prefer: "resolution=merge-duplicates,return=minimal"
        });
      }
      if (removed.length) {
        await table(config, authorization, `user_id=eq.${encodeURIComponent(userId)}&provider=in.(${removed.join(",")})`, { method: "DELETE" });
      }
    }
    const res = await table(config, authorization, "select=provider,hint");
    const keys = {};
    for (const row of await res.json()) keys[row.provider] = savedKeyMark(row.hint);
    if (!keys.falKey && await canBorrowKey(config, authorization)) keys.falKey = SHARED_KEY;
    return { status: 200, body: { ok: true, keys } };
  } catch (error) {
    console.error("N\xF8kkellager:", error instanceof Error ? error.message : error);
    return fail(502, "Fikk ikke kontakt med kontoen din.");
  }
}

// server/validation.ts
var MAX_TEXT_CHARS = 2e4;
var MAX_IMAGE_CHARS = 12e6;
var MAX_DIMENSION = 8192;
var MAX_DEPTH = 5;
var MAX_ITEMS = 200;
var isImageField = (name) => /image|photo|mask/i.test(name);
function check(value, name, depth) {
  if (typeof value === "string") {
    const max = isImageField(name) ? MAX_IMAGE_CHARS : MAX_TEXT_CHARS;
    return value.length > max ? `\xAB${name}\xBB er for stort.` : null;
  }
  if (typeof value === "number") return Number.isFinite(value) ? null : `\xAB${name}\xBB m\xE5 v\xE6re et tall.`;
  if (value === null || typeof value !== "object") return null;
  if (depth >= MAX_DEPTH) return "Foresp\xF8rselen er for dypt nestet.";
  const entries = Array.isArray(value) ? value.map((item) => [name, item]) : Object.entries(value);
  if (entries.length > MAX_ITEMS) return `\xAB${name}\xBB har for mange deler.`;
  for (const [key, item] of entries) {
    const problem = check(item, key, depth + 1);
    if (problem) return problem;
  }
  return null;
}
function validateRequestBody(body) {
  if (body === void 0 || body === null) return null;
  if (typeof body !== "object" || Array.isArray(body)) return "Ugyldig foresp\xF8rsel.";
  const problem = check(body, "foresp\xF8rselen", 0);
  if (problem) return problem;
  for (const side of ["width", "height"]) {
    const raw = body[side];
    if (raw === void 0 || raw === null || raw === "") continue;
    const size = Number(raw);
    if (!Number.isFinite(size) || size < 1 || size > MAX_DIMENSION) return "Ugyldig bildest\xF8rrelse.";
  }
  return null;
}

// server/kvStore.ts
var UPSTASH_TIMEOUT_MS = 800;
function getUpstashConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim().replace(/\/+$/, "");
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;
  return { url, token };
}
function upstashConfigured() {
  return getUpstashConfig() !== null;
}
var warned = false;
function warnUpstashOnce(err) {
  if (warned) return;
  warned = true;
  const msg = err instanceof Error ? err.message : String(err);
  console.warn(
    `[kvStore] Upstash utilgjengelig (${msg}). Faller tilbake til minnebasert lagring (best effort).`
  );
}
async function upstashPipeline(commands, timeoutMs = UPSTASH_TIMEOUT_MS) {
  const cfg = getUpstashConfig();
  if (!cfg) throw new Error("Upstash er ikke konfigurert");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${cfg.url}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(commands),
      signal: controller.signal
    });
    if (!res.ok) throw new Error(`Upstash HTTP ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data) || data.length !== commands.length) {
      throw new Error("Uventet svar fra Upstash");
    }
    for (const item of data) {
      if (item && typeof item.error === "string") throw new Error(`Upstash: ${item.error}`);
    }
    return data.map((item) => item?.result);
  } finally {
    clearTimeout(timer);
  }
}
async function upstashIncrWindow(key, windowMs) {
  const [count, , pttl] = await upstashPipeline([
    ["INCR", key],
    ["PEXPIRE", key, windowMs, "NX"],
    ["PTTL", key]
  ]);
  let ttlMs = Number(pttl);
  if (!Number.isFinite(ttlMs) || ttlMs < 0) {
    await upstashPipeline([["PEXPIRE", key, windowMs]]);
    ttlMs = windowMs;
  }
  return { count: Number(count), ttlMs };
}
async function upstashPeekWindow(key) {
  const [value, pttl] = await upstashPipeline([
    ["GET", key],
    ["PTTL", key]
  ]);
  const ttl = Number(pttl);
  return { count: Number(value) || 0, ttlMs: Number.isFinite(ttl) && ttl > 0 ? ttl : 0 };
}

// server/rateLimit.ts
function createWindowLimiter(opts) {
  const { max, windowMs } = opts;
  const maxKeys = opts.maxKeys ?? 1e4;
  const hits = /* @__PURE__ */ new Map();
  let lastPrune = 0;
  function prune(now) {
    if (now - lastPrune < Math.min(windowMs, 6e4) && hits.size < maxKeys) return;
    lastPrune = now;
    for (const [key, stamps] of hits) {
      const fresh = stamps.filter((t) => now - t < windowMs);
      if (fresh.length === 0) hits.delete(key);
      else hits.set(key, fresh);
    }
    while (hits.size >= maxKeys) {
      const oldest = hits.keys().next().value;
      if (oldest === void 0) break;
      hits.delete(oldest);
    }
  }
  function state(key, now) {
    const stamps = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (stamps.length >= max) {
      const retryAfterSec = Math.max(1, Math.ceil((stamps[0] + windowMs - now) / 1e3));
      return { stamps, result: { ok: false, retryAfterSec } };
    }
    return { stamps, result: { ok: true } };
  }
  return {
    hit(key, now = Date.now()) {
      prune(now);
      const { stamps, result } = state(key, now);
      if (!result.ok) {
        hits.set(key, stamps);
        return result;
      }
      stamps.push(now);
      hits.set(key, stamps);
      return result;
    },
    peek(key, now = Date.now()) {
      return state(key, now).result;
    },
    size: () => hits.size
  };
}
function envInt(name, fallback) {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
}
var POST_MAX = envInt("RATE_LIMIT_POST_PER_MIN", 60);
var POST_WINDOW_MS = 6e4;
var PIN_MAX = envInt("RATE_LIMIT_PIN_FAILS", 8);
var PIN_WINDOW_MS = 10 * 6e4;
var postLimiter = createWindowLimiter({ max: POST_MAX, windowMs: POST_WINDOW_MS });
var pinFailLimiter = createWindowLimiter({ max: PIN_MAX, windowMs: PIN_WINDOW_MS });
function getClientIp(headers, socketAddress) {
  const one = (value) => (Array.isArray(value) ? value[0] : value)?.trim();
  if (process.env.VERCEL) {
    const real = one(headers?.["x-real-ip"]) || one(headers?.["x-forwarded-for"])?.split(",")[0]?.trim();
    if (real) return real;
  } else if (process.env.TRUST_PROXY === "true") {
    const last = one(headers?.["x-forwarded-for"])?.split(",").pop()?.trim();
    if (last) return last;
  }
  return socketAddress || "unknown";
}
var RATE_LIMIT_MESSAGE = "Du har sendt mange foresp\xF8rsler p\xE5 kort tid. Vent litt og pr\xF8v igjen.";
var PIN_LIMIT_MESSAGE = "For mange fors\xF8k med feil kode. Vent litt og pr\xF8v igjen.";
function checkPostRequest(ip, pin) {
  const pinBlocked = pinFailLimiter.peek(ip);
  if (!pinBlocked.ok) {
    return { ...pinBlocked, errorMessage: PIN_LIMIT_MESSAGE };
  }
  const general = postLimiter.hit(ip);
  if (!general.ok) return { ...general, errorMessage: RATE_LIMIT_MESSAGE };
  if (pin && pin.trim() && isServerPinConfigured() && !isPinCorrect(pin)) {
    pinFailLimiter.hit(ip);
  }
  return { ok: true };
}
function retryAfter(ttlMs, fallbackMs) {
  return Math.max(1, Math.ceil((ttlMs > 0 ? ttlMs : fallbackMs) / 1e3));
}
function pinIsWrong(pin) {
  return Boolean(pin && pin.trim() && isServerPinConfigured() && !isPinCorrect(pin));
}
async function checkPostRequestAsync(ip, pin) {
  if (!upstashConfigured()) return checkPostRequest(ip, pin);
  try {
    const pinState = await upstashPeekWindow(`imagecreator:rl:pin:${ip}`);
    if (pinState.count >= PIN_MAX) {
      return {
        ok: false,
        retryAfterSec: retryAfter(pinState.ttlMs, PIN_WINDOW_MS),
        errorMessage: PIN_LIMIT_MESSAGE
      };
    }
    const general = await upstashIncrWindow(`imagecreator:rl:post:${ip}`, POST_WINDOW_MS);
    if (general.count > POST_MAX) {
      return {
        ok: false,
        retryAfterSec: retryAfter(general.ttlMs, POST_WINDOW_MS),
        errorMessage: RATE_LIMIT_MESSAGE
      };
    }
    if (pinIsWrong(pin)) await upstashIncrWindow(`imagecreator:rl:pin:${ip}`, PIN_WINDOW_MS);
    return { ok: true };
  } catch (err) {
    warnUpstashOnce(err);
    return checkPostRequest(ip, pin);
  }
}
async function guardPost(headers, socketAddress, body) {
  const sentPin = body?.accessPin;
  const pin = typeof sentPin === "string" && sentPin ? sentPin : pinFromHeaders(headers);
  const verdict = await checkPostRequestAsync(getClientIp(headers, socketAddress), pin);
  if (verdict.ok === false) {
    return {
      status: 429,
      retryAfterSec: verdict.retryAfterSec,
      body: { ok: false, code: "rate_limited", allowBrowserFallback: false, errorMessage: verdict.errorMessage, error: verdict.errorMessage }
    };
  }
  const problem = validateRequestBody(body);
  if (problem) {
    return { status: 400, body: { ok: false, code: "validation", allowBrowserFallback: false, errorMessage: problem, error: problem } };
  }
  return null;
}

// server/vercel/httpUtil.ts
var MAX_BODY_BYTES = 8 * 1024 * 1024;
async function readJsonBody(req) {
  if (req.body && typeof req.body === "object") {
    return req.body;
  }
  if (typeof req.body === "string" && req.body.trim().length > 0) {
    if (Buffer.byteLength(req.body, "utf8") > MAX_BODY_BYTES) {
      throw new Error("Request body er for stor.");
    }
    return JSON.parse(req.body);
  }
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
    total += buf.byteLength;
    if (total > MAX_BODY_BYTES) {
      throw new Error("Request body er for stor.");
    }
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  return JSON.parse(raw);
}
function sendJson(res, statusCode, payload) {
  const jsonStr = JSON.stringify(payload);
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(jsonStr);
}
async function rejectPost(req, res) {
  let body;
  try {
    body = await readJsonBody(req);
    req.body = body;
  } catch {
    sendJson(res, 400, { ok: false, code: "validation", errorMessage: "Ugyldig foresp\xF8rsel." });
    return true;
  }
  const rejection = await guardPost(req.headers, req.socket?.remoteAddress, body);
  if (!rejection) return false;
  if (rejection.retryAfterSec) res.setHeader("Retry-After", String(rejection.retryAfterSec));
  sendJson(res, rejection.status, rejection.body);
  return true;
}

// server/vercel/keys.ts
async function handler(req, res) {
  if (req.method === "POST" && await rejectPost(req, res)) return;
  try {
    const body = req.method === "POST" ? await readJsonBody(req) : {};
    const reply = await handleAccountKeys(req.method, req.headers, body);
    sendJson(res, reply.status, reply.body);
  } catch {
    sendJson(res, 400, { ok: false, errorMessage: "Ugyldig foresp\xF8rsel" });
  }
}
export {
  handler as default
};
