import { executePhotoRestore, type PhotoRestoreInput } from './photoRestore';
import { INTERIOR_BLUEPRINT, INTERIOR_WORK_PACKAGES } from '../agents/interior-graph/blueprint';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { STUDIO_RUNTIME_BLUEPRINT } from '../agents/studio-graph/executeStudioGraph';
import { APP_BUILDER_BLUEPRINT } from '../agents/builder-graph/blueprint';
import { runFilesystemBuilderVerification } from '../agents/builder-graph/runVerification';
import { describeServerKeys, mayUseServerKeys, pinFromHeaders } from './auth';
import { checkPinAttemptOnlyAsync, getClientIp, guardPost } from './rateLimit';
import { securityHeadersMiddleware } from './securityHeaders';
import { handleAccountKeys, KeyError, publicErrorMessage, runWithAccountKeys, withAccountKeys } from './accountKeys';
import { generatePriceOre, removeBgPriceOre, restorePriceOre, videoPriceOre } from './jobPrices';
import { executeServerImageSynthesis, ServerGenerateInput } from './providers';
import {
  executeBackgroundRemoval,
  executeImageToVideo,
  executeVisionPhotoCritic,
  RemoveBgInput,
  VideoGenerateInput,
  VisionCriticInput,
} from './studioTools';
import { planStudioRequest, type PlanRequestPayload } from './planStudio';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const port = Number(process.env.PORT || 5173);
  const isProd = process.env.NODE_ENV === 'production';

  app.disable('x-powered-by');
  app.use(securityHeadersMiddleware({ production: isProd }));
  app.use(express.json({ limit: '25mb' }));

  app.post('/api/*', async (req, res, next) => {
    const rejection = await guardPost(req.headers, req.socket.remoteAddress, req.body);
    if (!rejection) return next();
    if (rejection.retryAfterSec) res.set('Retry-After', String(rejection.retryAfterSec));
    res.status(rejection.status).set('Cache-Control', 'no-store').json(rejection.body);
  });

  app.get('/api/health', async (req, res) => {
    const guessing = await checkPinAttemptOnlyAsync(
      getClientIp(req.headers, req.socket.remoteAddress),
      pinFromHeaders(req.headers)
    );
    if (guessing.ok === false) {
      res.status(429).set('Retry-After', String(guessing.retryAfterSec)).json({ ok: false, code: 'rate_limited', errorMessage: guessing.errorMessage });
      return;
    }
    res.json({
      status: 'ok',
      service: 'ImageCreator Pro Studio',
      studioGraphVersion: STUDIO_RUNTIME_BLUEPRINT.version,
      builderGraphVersion: APP_BUILDER_BLUEPRINT.version,
      agentGraphs: ['app-builder-graph', 'studio-runtime-graph'],
      ...(await describeServerKeys(req.headers)),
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
      res.json(await planStudioRequest(req.headers, req.body as PlanRequestPayload));
    } catch (error) {
      res.status(400).json({
        error: error instanceof Error ? error.message : 'Kunne ikke kjøre Agent Graph',
      });
    }
  });

  app.post('/api/generate', async (req, res) => {
    try {
      const body = req.body as ServerGenerateInput;
      const useServerKeys = await mayUseServerKeys(req.headers, req.body.accessPin);
      const output = await runWithAccountKeys(req.headers, {
        masterPrompt: String(body.masterPrompt || ''),
        negativePrompt: String(body.negativePrompt || ''),
        width: Number(body.width || 1024),
        height: Number(body.height || 1024),
        seed: Number(body.seed || 123456),
        qualityTier: body.qualityTier || 'free',
        selectedModelId: body.selectedModelId,
        imageModel: body.imageModel,
        catalogModel: body.catalogModel,
        aspectRatio: body.aspectRatio,
        referenceImageDataUrl: body.referenceImageDataUrl || null,
        activeProvider: body.activeProvider,
        apiKeys: body.apiKeys || {},
      }, generatePriceOre(body), (ready) => executeServerImageSynthesis(ready, useServerKeys));
      res.json(output);
    } catch (error) {
      res.status(200).json({
        ok: false,
        allowBrowserFallback: true,
        attempts: [],
        actualCostNok: 0,
        actualCostOre: 0,
        keyProblem: error instanceof KeyError,
        errorMessage: publicErrorMessage(error, 'Bildet ble ikke laget. Prøv igjen.'),
      });
    }
  });

  app.post('/api/remove-bg', async (req, res) => {
    try {
      const body = req.body as RemoveBgInput;
      const useServerKeys = await mayUseServerKeys(req.headers, req.body.accessPin);
      const out = await runWithAccountKeys(req.headers, body, removeBgPriceOre(), (ready) => executeBackgroundRemoval(ready, useServerKeys));
      res.json(out);
    } catch (error) {
      res.json({
        ok: false,
        allowBrowserFallback: true,
        errorMessage: publicErrorMessage(error, 'Bakgrunnen ble ikke fjernet. Prøv igjen.'),
      });
    }
  });

  app.post('/api/restore', async (req, res) => {
    try {
      const useServerKeys = await mayUseServerKeys(req.headers, req.body.accessPin);
      res.json(await runWithAccountKeys(req.headers, req.body as PhotoRestoreInput, restorePriceOre(req.body), (ready) => executePhotoRestore(ready, useServerKeys)));
    } catch (error) {
      res.json({
        ok: false,
        errorMessage: publicErrorMessage(error, 'Bildet ble ikke reparert. Prøv igjen.'),
      });
    }
  });

  app.post('/api/video', async (req, res) => {
    try {
      const body = req.body as VideoGenerateInput;
      const useServerKeys = await mayUseServerKeys(req.headers, req.body.accessPin);
      const out = await runWithAccountKeys(req.headers, body, videoPriceOre(body), (ready) => executeImageToVideo(ready, useServerKeys));
      res.json(out);
    } catch (error) {
      res.json({
        ok: false,
        allowBrowserFallback: true,
        translatedMotionPrompt: 'subtle cinematic camera motion',
        keyProblem: error instanceof KeyError,
        errorMessage: publicErrorMessage(error, 'Videoen ble ikke laget. Prøv igjen.'),
      });
    }
  });

  app.all('/api/keys', async (req, res) => {
    const reply = await handleAccountKeys(req.method, req.headers, req.body ?? {});
    res.status(reply.status).set('Cache-Control', 'no-store').json(reply.body);
  });

  app.post('/api/critic', async (req, res) => {
    try {
      const body = (await withAccountKeys(req.headers, req.body)) as VisionCriticInput;
      const out = await executeVisionPhotoCritic(body, await mayUseServerKeys(req.headers, req.body.accessPin));
      res.json(out);
    } catch {
      res.json({ ok: false, usedVisionLlm: false });
    }
  });

  if (!isProd) {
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
