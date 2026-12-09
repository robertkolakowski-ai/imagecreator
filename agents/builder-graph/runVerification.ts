import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createStaticVerificationReport, buildVerificationReport } from './blueprint';
import { GENRES, QUALITY_TIERS } from '../studio-graph/catalog';
import { executeStudioGraph } from '../studio-graph/executeStudioGraph';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// Finn prosjektroten ved å gå oppover til package.json (virker både fra kilde og fra bundlet dist-server/).
function findRoot(start: string): string {
  let dir = start;
  for (let i = 0; i < 6; i++) {
    if (fs.existsSync(path.join(dir, 'package.json'))) return dir;
    dir = path.dirname(dir);
  }
  return path.resolve(start, '../..');
}
const ROOT = findRoot(__dirname);

export function runFilesystemBuilderVerification() {
  const staticReport = createStaticVerificationReport();
  const read = (rel: string): string => {
    try {
      return fs.readFileSync(path.join(ROOT, rel), 'utf8');
    } catch {
      return '';
    }
  };
  const has = (rel: string, needle: RegExp | string) =>
    typeof needle === 'string' ? read(rel).includes(needle) : needle.test(read(rel));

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

  // I produksjons-container (Docker) finnes ikke kildefilene; da kan filsjekkene ikke kjøres.
  const sourcesAvailable = fs.existsSync(path.join(ROOT, 'src'));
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

  // Ekte sjekker (filsystem + faktisk kjøring) overstyrer de statiske påstandene.
  const views = ['Studio', 'AgentGraph', 'Darkroom', 'Gallery', 'EconomySettings'];
  const tiers = Object.values(QUALITY_TIERS).map((t) => t.costNok);
  const real: Record<string, { passed: boolean; evidence: string }> = {
    c1: {
      passed: has('tailwind.config.js', /#07080C/i) && has('src/index.css', /#07080C/i),
      evidence: 'Søker etter #07080C i tailwind.config.js og src/index.css.',
    },
    c2: {
      passed: has('tailwind.config.js', 'JetBrains Mono') && has('tailwind.config.js', 'Inter'),
      evidence: 'Søker etter Inter og JetBrains Mono i tailwind.config.js.',
    },
    c3: {
      passed: views.every((v) => fs.existsSync(path.join(ROOT, `src/components/${v}View.tsx`))),
      evidence: `Sjekker at ${views.length} visningskomponenter finnes i src/components.`,
    },
    c4: {
      passed: has('src/components/DarkroomView.tsx', /canvas/i),
      evidence: 'Sjekker at DarkroomView.tsx bruker Canvas.',
    },
    c5: {
      passed: sampleTrace.nodes.length >= 6 && Boolean(sampleTrace.masterPrompt),
      evidence: `Kjørte studio-grafen: ${sampleTrace.nodes.length} noder utført.`,
    },
    c6: {
      passed: Object.keys(GENRES).length >= 9,
      evidence: `${Object.keys(GENRES).length} sjangre i katalogen.`,
    },
    c7: {
      passed: [0, 0.04, 0.38, 0.42].every((n) => tiers.includes(n)),
      evidence: `Kvalitetsnivåer i katalogen (NOK): ${tiers.join(', ')}.`,
    },
    c8: {
      passed:
        has('server/providers.ts', /fal/i) &&
        has('server/providers.ts', /together/i) &&
        has('server/providers.ts', /openai/i) &&
        has('server/providers.ts', /gemini/i),
      evidence: 'Sjekker at server/providers.ts har adaptere for fal, Together, OpenAI og Gemini.',
    },
  };
  const report = buildVerificationReport(
    staticReport.checks.map(({ score: _score, ...c }) => ({
      ...c,
      ...(real[c.id] ?? { passed: false, evidence: 'Ingen sjekk implementert.' }),
    }))
  );

  return {
    ...staticReport,
    ...report,
    sourcesAvailable,
    filesystemVerified: sourcesAvailable && missingFiles.length === 0,
    missingFiles,
    samplePipelineCheck: {
      inputNo: sampleTrace.originalPrompt,
      outputMasterPrompt: sampleTrace.masterPrompt,
      estimatedCostNok: sampleTrace.estimatedCostNok,
      nodesExecuted: sampleTrace.nodes.length,
    },
  };
}

if (process.argv[1] && /runVerification\.[cm]?[jt]s$/.test(process.argv[1])) {
  const result = runFilesystemBuilderVerification();
  console.log('\n=== IMAGECREATOR MULTI-AGENT BUILDER VERIFICATION ===');
  const passedCount = result.checks.filter((c) => c.passed).length;
  console.log(`Graph: ${result.graphId} | Sjekker bestått: ${passedCount}/${result.checks.length}`);
  console.log(
    `Filsystem komplett: ${result.filesystemVerified ? 'JA' : `Mangler: ${result.missingFiles.join(', ')}`}`
  );
  console.log(
    `Sample Norsk -> Studio Prompt: "${result.samplePipelineCheck.outputMasterPrompt.slice(0, 110)}..."`
  );
  for (const check of result.checks) {
    console.log(`  [${check.passed ? 'OK' : 'FEIL'}] (${check.dimension}) ${check.check}`);
  }
  if (!result.filesystemVerified || !result.passedGate) process.exitCode = 1;
  console.log('=====================================================\n');
}
