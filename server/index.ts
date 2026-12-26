import { executePhotoRestore, type PhotoRestoreInput } from './photoRestore';
import { INTERIOR_BLUEPRINT, INTERIOR_WORK_PACKAGES } from '../agents/interior-graph/blueprint';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  STUDIO_RUNTIME_BLUEPRINT,
  executeStudioGraph,
} from '../agents/studio-graph/executeStudioGraph';
import { isImageModelId } from '../agents/studio-graph/imageModels';
import { APP_BUILDER_BLUEPRINT } from '../agents/builder-graph/blueprint';
import { runFilesystemBuilderVerification } from '../agents/builder-graph/runVerification';
import { StudioGenerationRequest } from '../agents/types';
import {
  getPublicServerKeyConfig,
  isRequestPinAuthorized,
  isServerPinConfigured,
} from './auth';
import { handleAccountKeys, KeyError, runWithAccountKeys, withAccountKeys } from './accountKeys';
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
import { interpretStudioInstructionServer } from './intentInterpreter';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const port = Number(process.env.PORT || 5173);
  const isProd = process.env.NODE_ENV === 'production';

  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (req, res) => {
    const pinHeader =
      req.headers['x-studio-pin'] || req.headers['x-studio-access-code'];
    const pinStr = Array.isArray(pinHeader) ? pinHeader[0] : pinHeader;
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
      serverKeysConfigured: getPublicServerKeyConfig(authorized),
      serverKeysVisible: !pinProtected || authorized,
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
      const payload = (await withAccountKeys(req.headers, req.body)) as StudioGenerationRequest & {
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
          imageModel: isImageModelId(payload.imageModel) ? payload.imageModel : 'auto',
          imageModelVariant: payload.imageModelVariant,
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
        accessPin: body.accessPin,
        apiKeys: body.apiKeys || {},
      }, generatePriceOre(body), executeServerImageSynthesis);
      res.json(output);
    } catch (error) {
      res.status(200).json({
        ok: false,
        allowBrowserFallback: true,
        attempts: [],
        actualCostNok: 0,
        actualCostOre: 0,
        keyProblem: error instanceof KeyError,
        errorMessage:
          error instanceof Error ? error.message : 'Uventet serverfeil under bildegenerering',
      });
    }
  });

  app.post('/api/remove-bg', async (req, res) => {
    try {
      const body = req.body as RemoveBgInput;
      const out = await runWithAccountKeys(req.headers, body, removeBgPriceOre(), executeBackgroundRemoval);
      res.json(out);
    } catch (error) {
      res.json({
        ok: false,
        allowBrowserFallback: true,
        errorMessage: error instanceof Error ? error.message : 'Feil ved bakgrunnsfjerning',
      });
    }
  });

  app.post('/api/restore', async (req, res) => {
    try {
      res.json(await runWithAccountKeys(req.headers, req.body as PhotoRestoreInput, restorePriceOre(req.body), executePhotoRestore));
    } catch (error) {
      res.json({
        ok: false,
        errorMessage: error instanceof Error ? error.message : 'Bildet ble ikke reparert. Prøv igjen.',
      });
    }
  });

  app.post('/api/video', async (req, res) => {
    try {
      const body = req.body as VideoGenerateInput;
      const out = await runWithAccountKeys(req.headers, body, videoPriceOre(body), executeImageToVideo);
      res.json(out);
    } catch (error) {
      res.json({
        ok: false,
        allowBrowserFallback: true,
        translatedMotionPrompt: 'subtle cinematic camera motion',
        keyProblem: error instanceof KeyError,
        errorMessage: error instanceof Error ? error.message : 'Feil ved videogenerering',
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
      const out = await executeVisionPhotoCritic(body);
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
