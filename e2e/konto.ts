import type { Page, Route } from '@playwright/test';

/** Adressen appen bygges med i innloggingstestene. Den finnes ikke. */
export const ACCOUNT_URL = 'https://konto.test';

const USER = {
  id: '11111111-1111-4111-8111-111111111111',
  aud: 'authenticated',
  role: 'authenticated',
  email: 'kari@example.com',
  app_metadata: { provider: 'google' },
  user_metadata: { full_name: 'Kari Nordmann' },
  created_at: '2026-01-01T00:00:00Z',
};

const base64url = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');

interface Row { id: string; kind: string; data: Record<string, unknown>; blobs: string[]; updated_at: string }

/** Etterligner kontotjenesten (Supabase): Google-innlogging, godkjenning og lagring av biblioteket. */
export class AccountService {
  approved = true;
  rows: Row[] = [];
  files = new Set<string>();
  signedOut = false;

  async install(page: Page) {
    await page.route(`${ACCOUNT_URL}/**`, (route) => this.answer(route));
    await page.route('**/api/keys', (route) => route.fulfill({ json: { ok: true, keys: {} } }));
  }

  private async answer(route: Route) {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    const headers = {
      'access-control-allow-origin': '*',
      'access-control-allow-headers': '*, authorization',
      'access-control-allow-methods': '*',
    };
    const reply = (json: unknown, status = 200) => route.fulfill({ status, headers, json });
    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers });

    switch (url.pathname) {
      case '/auth/v1/authorize': {
        const back = new URL(url.searchParams.get('redirect_to')!);
        back.searchParams.set('code', 'engangskode');
        return route.fulfill({ status: 302, headers: { location: back.href } });
      }
      case '/auth/v1/token': {
        const expires = Math.floor(Date.now() / 1000) + 3600;
        const token = [{ alg: 'HS256', typ: 'JWT' }, { sub: USER.id, exp: expires, role: USER.role }].map(base64url).join('.');
        return reply({ access_token: `${token}.c2ln`, token_type: 'bearer', expires_in: 3600, expires_at: expires, refresh_token: 'ny', user: USER });
      }
      case '/auth/v1/user':
        return reply(USER);
      case '/auth/v1/logout':
        this.signedOut = true;
        return route.fulfill({ status: 204, headers });
      case '/rest/v1/rpc/is_approved_member':
        return reply(this.approved);
      case '/rest/v1/library_entries':
        return this.library(method, url, request.postDataJSON(), reply);
    }
    if (url.pathname.startsWith('/storage/v1/object/') && method === 'POST') {
      const path = url.pathname.split('/object/')[1];
      this.files.add(path);
      return reply({ Key: path, Id: path });
    }
    return reply({ message: `Ikke etterlignet: ${method} ${url.pathname}` }, 501);
  }

  private library(method: string, url: URL, body: Omit<Row, 'updated_at'>, reply: (json: unknown, status?: number) => Promise<void>) {
    if (method === 'POST') {
      const row = { ...body, updated_at: new Date().toISOString() };
      this.rows = [...this.rows.filter((r) => r.id !== row.id || r.kind !== row.kind), row];
      return reply({ updated_at: row.updated_at }, 201);
    }
    if (method === 'GET') {
      const kind = url.searchParams.get('kind')?.replace('eq.', '');
      const after = url.searchParams.get('id')?.replace('gt.', '') ?? '';
      return reply(
        this.rows
          .filter((r) => r.kind === kind && r.id > after)
          .sort((a, b) => (a.id < b.id ? -1 : 1))
          .map(({ id, updated_at }) => ({ id, updated_at }))
      );
    }
    return reply({ message: `Ikke etterlignet: ${method} library_entries` }, 501);
  }
}
