import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  STUDIO_RUNTIME_BLUEPRINT,
  executeStudioGraph,
} from '../agents/studio-graph/executeStudioGraph';
import { APP_BUILDER_BLUEPRINT } from '../agents/builder-graph/blueprint';
import { runFilesystemBuilderVerification } from '../agents/builder-graph/runVerification';
import { StudioGenerationRequest } from '../agents/types';
import { executeServerImageSynthesis, ServerGenerateInput } from './providers';
import { translateNorwegianSubjectServer } from './translate';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const port = Number(process.env.PORT || 5173);
  const isProd = process.env.NODE_ENV === 'production';

  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'ImageCreator Pro Studio',
      studioGraphVersion: STUDIO_RUNTIME_BLUEPRINT.version,
      builderGraphVersion: APP_BUILDER_BLUEPRINT.version,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/graphs', (_req, res) => {
    res.json({
      studioGraph: STUDIO_RUNTIME_BLUEPRINT,
      builderGraph: APP_BUILDER_BLUEPRINT,
      verification: runFilesystemBuilderVerification(),
    });
  });

  app.post('/api/agent-graph/plan', async (req, res) => {
    try {
      const payload = req.body as StudioGenerationRequest;
      const rawPrompt = String(payload.prompt || '');
      const translatedSubject = await translateNorwegianSubjectServer(rawPrompt);

      const result = executeStudioGraph(
        {
          prompt: rawPrompt,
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
          hasReferenceImage: Boolean(payload.hasReferenceImage || payload.referenceImageDataUrl),
        },
        translatedSubject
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
        apiKeys: body.apiKeys || {},
      });
      res.json(output);
    } catch (error) {
      res.status(500).json({
        ok: false,
        attempts: [],
        errorMessage:
          error instanceof Error ? error.message : 'Uventet serverfeil under bildegenerering',
      });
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
