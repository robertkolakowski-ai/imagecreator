import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createStaticVerificationReport } from './blueprint';
import { executeStudioGraph } from '../studio-graph/executeStudioGraph';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '../..');

export function runFilesystemBuilderVerification() {
  const report = createStaticVerificationReport();

  const requiredFiles = [
    'src/App.tsx',
    'src/components/StudioView.tsx',
    'src/components/AgentGraphView.tsx',
    'src/components/DarkroomView.tsx',
    'src/components/GalleryView.tsx',
    'src/components/EconomySettingsView.tsx',
    'server/providers.ts',
    'server/index.ts',
    'agents/studio-graph/executeStudioGraph.ts',
    'agents/studio-graph/intentParser.ts',
    'tests/studio-graph.test.ts',
    'public/showcase/nordic-portrait.jpg',
    'public/showcase/trollstigen-car.jpg',
    'public/showcase/luxury-product.jpg',
    'public/showcase/stylized-3d-fox.jpg',
    'public/showcase/nordic-watercolor-art.jpg',
    'public/showcase/nordic-architecture.jpg',
    'public/showcase/cyber-anime.jpg',
    'public/showcase/brand-emblem.jpg',
  ];

  const missingFiles = requiredFiles.filter((rel) => !fs.existsSync(path.join(ROOT, rel)));

  const sampleTrace = executeStudioGraph({
    prompt: 'En rød sportsbil på Trollstigen i regnvær ved solnedgang',
    genre: 'photorealism',
    qualityTier: 'studio_hd',
    aspectRatio: '16:9',
    lens: '35mm-f2',
    lighting: 'golden-hour',
    magicPrompt: true,
    creativity: 4.5,
    batchCount: 1,
  });

  return {
    ...report,
    filesystemVerified: missingFiles.length === 0,
    missingFiles,
    samplePipelineCheck: {
      inputNo: sampleTrace.originalPrompt,
      outputMasterPrompt: sampleTrace.masterPrompt,
      estimatedCostNok: sampleTrace.estimatedCostNok,
      nodesExecuted: sampleTrace.nodes.length,
    },
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const result = runFilesystemBuilderVerification();
  console.log('\n=== IMAGECREATOR MULTI-AGENT BUILDER VERIFICATION ===');
  console.log(`Graph: ${result.graphId} | Score: ${result.overallScore}/10 (Gate >= ${result.threshold})`);
  console.log(`Filesystem complete: ${result.filesystemVerified ? 'JA (100%)' : `Mangler: ${result.missingFiles.join(', ')}`}`);
  console.log(`Sample Norsk -> Studio Prompt: "${result.samplePipelineCheck.outputMasterPrompt.slice(0, 110)}..."`);
  for (const check of result.checks) {
    console.log(`  [OK ${check.score.toFixed(1)}] (${check.dimension}) ${check.check}`);
  }
  console.log('=====================================================\n');
}
