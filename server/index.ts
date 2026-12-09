import { INTERIOR_BLUEPRINT, INTERIOR_WORK_PACKAGES } from '../agents/interior-graph/blueprint';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  STUDIO_RUNTIME_BLUEPRINT,
  executeStudioGraph,
} from '../agents/studio-graph/executeStudioGraph';
import { APP_BUILDER_BLUEPRINT } from '../agents/builder-graph/blueprint';
import { runFilesystemBuilderVerification } from '../agents/builder-graph/runVerification';
import { StudioGenerationRequest } from '../agents/types';
import {
  areServerKeysVisible,
  getPublicServerKeyConfig,
  isRequestPinAuthorized,
  isServerPinConfigured,
} from './auth';
import { getServerBudgetStatus } from './budget';
import { checkPinAttemptOnlyAsync, checkPostRequestAsync, getClientIp } from './rateLimit';
import { securityHeadersMiddleware } from './securityHeaders';
import { ROUTE_VALIDATORS } from './validation';
import { executeServerImageSynthesis, ServerGenerateInput } from './providers';
import {
  executeBackgroundRemoval,
  executeImageToVideo,
  executeVisionPhotoCritic,
  RemoveBgInput,
  VideoGenerateInput,
  VisionCriticInput,
} from './studioTools';
import { interpretStudioInstructionServer } from './intentInterpreter';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const port = Number(process.env.PORT || 5173);
  const isProd = process.env.NODE_ENV === 'production';

  // Sikkerhetshoder (CSP, nosniff, Referrer-Policy, X-Frame-Options, Permissions-Policy, HSTS i prod).
  app.use(securityHeadersMiddleware({ production: isProd, dev: !isProd }));

  // Bak reverse proxy (Docker/VPS) kommer klient-IP via X-Forwarded-For; vi leser første hopp selv.
  app.use(express.json({ limit: '25mb' }));

  // Ugyldig JSON / for stor kropp: norsk 400/413 i stedet for Expresss HTML-feilside.
  app.use(
    (err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
      if (!err) return next();
      const status = (err as { status?: number }).status === 413 ? 413 : 400;
      res.status(status).json({
        ok: false,
        errorMessage:
          status === 413
            ? 'Forespørselen er for stor.'
            : 'Ugyldig forespørsel: kunne ikke tolke JSON.',
      });
    }
  );

  // Rate limiting for alle POST /api/*-ruter (per IP; Upstash hvis konfigurert, ellers minnet)
  // + grense for gale PIN-forsøk.
  app.use('/api', async (req, res, next) => {
    if (req.method !== 'POST') return next();
    const body = (req.body || {}) as { accessPin?: unknown };
    const pinHeader = req.headers['x-studio-pin'] || req.headers['x-studio-access-code'];
    const pin =
      (typeof body.accessPin === 'string' && body.accessPin) ||
      (Array.isArray(pinHeader) ? pinHeader[0] : pinHeader);
    const verdict = await checkPostRequestAsync(
      getClientIp(req.headers, req.socket.remoteAddress),
      pin
    );
    if (verdict.ok === false) {
      res.setHeader('Retry-After', String(verdict.retryAfterSec));
      res.status(429).json({ ok: false, code: 'rate_limited', errorMessage: verdict.errorMessage });
      return;
    }
    next();
  });

  // Inputvalidering for alle POST-ruter (delt modul med Vercel-handlerne).
  app.use('/api', (req, res, next) => {
    if (req.method !== 'POST') return next();
    const validate = ROUTE_VALIDATORS[req.baseUrl + req.path];
    const errorMessage = validate ? validate(req.body ?? {}) : null;
    if (errorMessage) {
      res.status(400).json({ ok: false, code: 'validation', errorMessage });
      return;
    }
    next();
  });

  app.get('/api/health', async (req, res) => {
    const pinHeader = req.headers['x-studio-pin'] || req.headers['x-studio-access-code'];
    const pinStr = Array.isArray(pinHeader) ? pinHeader[0] : pinHeader;
    const limited = await checkPinAttemptOnlyAsync(
      getClientIp(req.headers, req.socket.remoteAddress),
      pinStr
    );
    if (limited.ok === false) {
      res.setHeader('Retry-After', String(limited.retryAfterSec));
      res.status(429).json({ ok: false, code: 'rate_limited', errorMessage: limited.errorMessage });
      return;
    }
    const authorized = isRequestPinAuthorized(pinStr);
    const pinProtected = isServerPinConfigured();
    res.json({
      status: 'ok',
      service: 'ImageCreator Pro Studio',
      studioGraphVersion: STUDIO_RUNTIME_BLUEPRINT.version,
      builderGraphVersion: APP_BUILDER_BLUEPRINT.version,
      agentGraphs: ['app-builder-graph', 'studio-runtime-graph'],
      pinProtected,
      pinAuthorized: authorized,
      // Backward-compat alias (older frontend builds looked for pinValid)
      pinValid: authorized,
      serverKeysConfigured: getPublicServerKeyConfig(pinStr),
      serverKeysVisible: areServerKeysVisible(pinStr),
      // Dagsbudsjett for serverens betalte nøkler (limitNok 0 = avskrudd). Kun for PIN-godkjente klienter.
      ...(authorized ? { serverBudget: await getServerBudgetStatus() } : {}),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/graphs', (_req, res) => {
    res.json({
      studioGraph: STUDIO_RUNTIME_BLUEPRINT,
      builderGraph: APP_BUILDER_BLUEPRINT,
      interiorGraph: INTERIOR_BLUEPRINT,
      interiorWorkPackages: INTERIOR_WORK_PACKAGES,
      verification: runFilesystemBuilderVerification(),
      // Backward-compat alias
      runtimeGraph: STUDIO_RUNTIME_BLUEPRINT,
    });
  });

  app.post('/api/agent-graph/plan', async (req, res) => {
    try {
      const payload = req.body as StudioGenerationRequest & {
        accessPin?: string;
        apiKeys?: {
          openaiKey?: string;
          geminiKey?: string;
          togetherKey?: string;
          hfToken?: string;
        };
      };
      const rawPrompt = String(payload.prompt || '');
      const priorityNote = payload.userPriorityInstruction
        ? String(payload.userPriorityInstruction)
        : '';
      const isImageEdit = Boolean(
        payload.hasReferenceImage ||
        payload.referenceImageDataUrl ||
        payload.specialistModel === 'flux_kontext_edit'
      );

      const parsedIntent = await interpretStudioInstructionServer({
        rawPrompt,
        userPriorityInstruction: priorityNote,
        isImageEdit,
        genre: payload.genre || 'photorealism',
        accessPin: payload.accessPin,
        apiKeys: payload.apiKeys,
      });

      const result = executeStudioGraph(
        {
          prompt: rawPrompt,
          userPriorityInstruction: priorityNote,
          negativePrompt: payload.negativePrompt ? String(payload.negativePrompt) : '',
          genre: payload.genre || 'photorealism',
          qualityTier: payload.qualityTier || 'free',
          aspectRatio: payload.aspectRatio || '16:9',
          lens: payload.lens || 'auto',
          lighting: payload.lighting || 'auto',
          magicPrompt: payload.magicPrompt ?? true,
          seed: payload.seed ?? null,
          creativity: Number(payload.creativity || 4.5),
          batchCount: Number(payload.batchCount || 1),
          preferredProvider: payload.preferredProvider || 'builtin_free',
          specialistModel: payload.specialistModel || 'auto',
          hasReferenceImage: isImageEdit,
        },
        parsedIntent.englishVisualDirective,
        parsedIntent
      );
      res.json(result);
    } catch (error) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Kunne ikke kjøre Agent Graph',
      });
    }
  });

  app.post('/api/generate', async (req, res) => {
    try {
      const body = req.body as ServerGenerateInput;
      const output = await executeServerImageSynthesis({
        masterPrompt: String(body.masterPrompt || ''),
        negativePrompt: String(body.negativePrompt || ''),
        width: Number(body.width || 1024),
        height: Number(body.height || 1024),
        seed: Number(body.seed || 123456),
        qualityTier: body.qualityTier || 'free',
        selectedModelId: body.selectedModelId,
        referenceImageDataUrl: body.referenceImageDataUrl || null,
        activeProvider: body.activeProvider,
        accessPin: body.accessPin,
        apiKeys: body.apiKeys || {},
      });
      res.json(output);
    } catch (error) {
      res.status(200).json({
        ok: false,
        allowBrowserFallback: true,
        attempts: [],
        actualCostNok: 0,
        actualCostOre: 0,
        errorMessage:
          error instanceof Error ? error.message : 'Uventet serverfeil under bildegenerering',
      });
    }
  });

  app.post('/api/remove-bg', async (req, res) => {
    try {
      const body = req.body as RemoveBgInput;
      const out = await executeBackgroundRemoval(body);
      res.json(out);
    } catch (error) {
      res.json({
        ok: false,
        allowBrowserFallback: true,
        errorMessage: error instanceof Error ? error.message : 'Feil ved bakgrunnsfjerning',
      });
    }
  });

  app.post('/api/video', async (req, res) => {
    try {
      const body = req.body as VideoGenerateInput;
      const out = await executeImageToVideo(body);
      res.json(out);
    } catch (error) {
      res.json({
        ok: false,
        allowBrowserFallback: true,
        translatedMotionPrompt: 'subtle cinematic camera motion',
        errorMessage: error instanceof Error ? error.message : 'Feil ved videogenerering',
      });
    }
  });

  app.post('/api/critic', async (req, res) => {
    try {
      const body = req.body as VisionCriticInput;
      const out = await executeVisionPhotoCritic(body);
      res.json(out);
    } catch {
      res.json({ ok: false, usedVisionLlm: false });
    }
  });

  if (!isProd) {
    // Dynamisk import: vite trengs kun i dev, så produksjonsbundelen er uavhengig av den.
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      root: ROOT,
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: {
          server: httpServer,
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(ROOT, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`[ImageCreator Studio] Server kjører på http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Feil ved oppstart av server:', err);
  process.exit(1);
});
