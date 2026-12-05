import type { IncomingMessage, ServerResponse } from 'http';

export type NodeReq = IncomingMessage & {
  body?: unknown;
  method?: string;
};

export type NodeRes = ServerResponse & {
  status?: (code: number) => NodeRes;
  json?: (body: unknown) => void;
};

export async function readJsonBody<T = Record<string, unknown>>(
  req: NodeReq
): Promise<Partial<T>> {
  if (req.body && typeof req.body === 'object') {
    return req.body as Partial<T>;
  }
  if (typeof req.body === 'string' && req.body.trim().length > 0) {
    return JSON.parse(req.body) as Partial<T>;
  }

  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as Partial<T>;
}

export function sendJson(res: NodeRes, statusCode: number, payload: unknown): void {
  const jsonStr = JSON.stringify(payload);
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(jsonStr);
}
