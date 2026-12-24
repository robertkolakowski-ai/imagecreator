import { build } from 'esbuild';
import fs from 'fs';
import path from 'path';

const entries = [
  { in: 'server/vercel/health.ts', out: 'api/health.js' },
  { in: 'server/vercel/graphs.ts', out: 'api/graphs.js' },
  { in: 'server/vercel/plan.ts', out: 'api/agent-graph/plan.js' },
  { in: 'server/vercel/generate.ts', out: 'api/generate.js' },
  { in: 'server/vercel/remove-bg.ts', out: 'api/remove-bg.js' },
  { in: 'server/vercel/video.ts', out: 'api/video.js' },
  { in: 'server/vercel/critic.ts', out: 'api/critic.js' },
  { in: 'server/vercel/upscale.ts', out: 'api/upscale.js' },
];

for (const entry of entries) {
  fs.mkdirSync(path.dirname(entry.out), { recursive: true });
  await build({
    entryPoints: [entry.in],
    outfile: entry.out,
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node20',
    external: ['@gradio/client'],
    banner: {
      js: '// Auto-bundled ESM Serverless Function for Vercel (zero relative .ts imports)',
    },
  });
  console.log(`Bundled ${entry.in} -> ${entry.out}`);
}
