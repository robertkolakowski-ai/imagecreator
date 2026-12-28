// Auto-bundled ESM Serverless Function for Vercel (zero relative .ts imports)

// server/accountKeys.ts
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";

// agents/accountKeys.ts
var ACCOUNT_KEY_FIELDS = ["falKey", "togetherKey", "openaiKey", "geminiKey"];
var MARK = "konto:";
var savedKeyMark = (hint) => MARK + hint;
var isSavedKey = (value) => typeof value === "string" && value.startsWith(MARK);
var SHARED_KEY = `${MARK}*delt`;

// server/auth.ts
function accountServer() {
  const url = process.env.VITE_SUPABASE_URL?.trim().replace(/\/+$/, "");
  const publicKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  return url && publicKey ? { url, publicKey } : null;
}
var bearer = (headers) => headers.authorization?.startsWith("Bearer ") ? headers.authorization : null;

// server/accountKeys.ts
function getConfig() {
  const secret = process.env.API_KEY_ENCRYPTION_SECRET?.trim();
  const server = accountServer();
  if (!secret || secret.length < 32 || !server) return null;
  return { cipherKey: createHash("sha256").update(secret).digest(), ...server };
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

// server/vercel/keys.ts
async function handler(req, res) {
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
