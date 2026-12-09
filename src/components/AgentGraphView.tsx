import { INTERIOR_BLUEPRINT, INTERIOR_WORK_PACKAGES } from '@agents/interior-graph/blueprint';
import React, { useMemo, useState } from 'react';
import {
  APP_BUILDER_BLUEPRINT,
  createStaticVerificationReport,
} from '@agents/builder-graph/blueprint';
import {
  STUDIO_RUNTIME_BLUEPRINT,
  executeStudioGraph,
} from '@agents/studio-graph/executeStudioGraph';
import { AgentNodeSpec } from '@agents/types';
import {
  Activity,
  CheckCircle2,
  Cpu,
  GitBranch,
  Layers,
  Play,
  ShieldCheck,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { StudioImageItem } from '../types/studio';

interface AgentGraphViewProps {
  selectedItem: StudioImageItem;
  onSendPromptToStudio: (prompt: string) => void;
}

const NODE_WIDTH = 224;
const NODE_HEIGHT = 112;

const CATEGORY_COLORS: Record<AgentNodeSpec['category'], string> = {
  analysis: '#38BDF8',
  creative: '#818CF8',
  optics: '#C084FC',
  routing: '#34D399',
  synthesis: '#F59E0B',
  critic: '#FB7185',
  architecture: '#60A5FA',
  ui: '#A78BFA',
};

export const AgentGraphView: React.FC<AgentGraphViewProps> = ({
  selectedItem,
  onSendPromptToStudio,
}) => {
  const [graphMode, setGraphMode] = useState<'studio' | 'builder' | 'interior'>('studio');
  const [selectedNodeId, setSelectedNodeId] = useState<string>('prompt_director');
  const [sandboxPrompt, setSandboxPrompt] = useState(selectedItem.promptNo);

  const liveTrace = useMemo(() => {
    return executeStudioGraph({
      prompt: sandboxPrompt,
      genre: selectedItem.genre,
      qualityTier: selectedItem.qualityTier,
      aspectRatio: selectedItem.aspectRatio,
      lens: selectedItem.lens,
      lighting: selectedItem.lighting,
      magicPrompt: true,
      seed: selectedItem.seed,
      creativity: 4.5,
      batchCount: 1,
    });
  }, [sandboxPrompt, selectedItem]);

  const verificationReport = useMemo(() => createStaticVerificationReport(), []);
  // Tåler at tallscore mangler: status utledes fra `passed` (evt. score >= terskel)
  type LooseCheck = { passed?: boolean; score?: number };
  const checkPassed = (c: LooseCheck): boolean =>
    typeof c.passed === 'boolean' ? c.passed : typeof c.score === 'number' ? c.score >= 5 : false;
  const looseChecks = verificationReport.checks as LooseCheck[];
  const passedCount = looseChecks.filter(checkPassed).length;
  const reportPassed = looseChecks.length > 0 && passedCount === looseChecks.length;

  const activeBlueprint =
    graphMode === 'studio'
      ? STUDIO_RUNTIME_BLUEPRINT
      : graphMode === 'builder'
        ? APP_BUILDER_BLUEPRINT
        : INTERIOR_BLUEPRINT;

  const activeNode =
    activeBlueprint.nodes.find((n) => n.id === selectedNodeId) ?? activeBlueprint.nodes[0];

  const matchingTraceNode =
    graphMode === 'studio' ? liveTrace.nodes.find((t) => t.nodeId === activeNode.id) : null;

  const handleModeSwitch = (mode: 'studio' | 'builder' | 'interior') => {
    setGraphMode(mode);
    setSelectedNodeId(
      mode === 'studio'
        ? STUDIO_RUNTIME_BLUEPRINT.nodes[1].id
        : mode === 'builder'
          ? APP_BUILDER_BLUEPRINT.nodes[5].id
          : INTERIOR_BLUEPRINT.nodes[0].id
    );
  };

  return (
    <div className="max-w-[1440px] mx-auto p-4 lg:p-6 space-y-6">
      {/* Toppseksjon med modusvelger */}
      <div className="studio-surface rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-indigo-300 mb-1">
            <GitBranch className="w-3.5 h-3.5" />
            <span>MULTI-AGENT DAG ARKITEKTUR · v{activeBlueprint.version}</span>
          </div>
          <h1 className="text-xl font-semibold text-white tracking-tight">
            {activeBlueprint.title}
          </h1>
          <p className="text-xs text-zinc-400 mt-1 max-w-3xl">{activeBlueprint.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 bg-[#090B11] p-1.5 rounded-xl border border-white/[0.08] self-start">
          <button
            onClick={() => handleModeSwitch('studio')}
            aria-pressed={graphMode === 'studio'}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-2 transition ${
              graphMode === 'studio'
                ? 'bg-indigo-500/25 text-white ring-1 ring-indigo-400/40'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>1. Runtime Bilde-Agentgraf</span>
          </button>
          <button
            onClick={() => handleModeSwitch('builder')}
            aria-pressed={graphMode === 'builder'}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-2 transition ${
              graphMode === 'builder'
                ? 'bg-emerald-500/20 text-white ring-1 ring-emerald-400/40'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-emerald-400" />
            <span>2. App-Bygger Agentgraf (kvalitetssjekk)</span>
          </button>
          <button
            type="button"
            onClick={() => handleModeSwitch('interior')}
            aria-pressed={graphMode === 'interior'}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-2 transition ${graphMode === 'interior' ? 'bg-cyan-500/20 text-white ring-1 ring-cyan-400/40' : 'text-zinc-400 hover:text-zinc-200'}`}
          >
            <GitBranch className="w-3.5 h-3.5 text-cyan-400" /> Interiør · arbeidsplan
          </button>
        </div>
      </div>

      {graphMode === 'interior' && (
        <div className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 text-sm text-amber-100">
          Dette er en plan for videre utvikling, ikke en automatisk kjørende agentgraf. «Delvis»
          betyr at noe finnes fra før; ingen oppgave eller kvalitetsport er automatisk fullført.
        </div>
      )}

      {/* Sanntids Norsk Sandkasse for Runtime-grafen */}
      {graphMode === 'studio' && (
        <div className="studio-surface rounded-2xl p-4 flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-medium text-zinc-300 shrink-0">
            <Activity className="w-4 h-4 text-emerald-400" />
            <span>Test Agent-ruting i sanntid:</span>
          </div>
          <input
            type="text"
            value={sandboxPrompt}
            aria-label="Norsk bilde-idé for sanntids agent-ruting"
            onChange={(e) => setSandboxPrompt(e.target.value)}
            placeholder="Skriv en norsk bilde-idé og se hvordan alle 6 noder prosesserer den..."
            className="flex-1 bg-[#090B11] border border-white/[0.09] rounded-xl px-3.5 py-2 text-xs text-zinc-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400 focus:border-indigo-400"
          />
          <button
            onClick={() => onSendPromptToStudio(sandboxPrompt)}
            className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium flex items-center justify-center gap-1.5 shrink-0 transition"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Kjør i Studio</span>
          </button>
        </div>
      )}

      {/* Hovedrutenett: Interaktivt SVG/Node-lerret + Detaljinspektør */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_400px] gap-6">
        {/* Interaktivt Visuelt DAG-lerret */}
        <div className="studio-surface rounded-2xl p-4 overflow-x-auto studio-dot-grid">
          <div className="flex items-center justify-between mb-3 px-1">
            <span className="text-[11px] font-mono text-zinc-400">
              Klikk på en agent-node for å inspisere systeminstruks, inn-/utdata og telemetri
            </span>
            <div className="flex items-center gap-3 text-[11px] font-mono text-zinc-400">
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-indigo-400" /> Dataflyt (DAG)
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-amber-400" /> Kritiker-loop
              </span>
            </div>
          </div>

          <div className="relative min-w-[1140px] h-[400px] select-none">
            {/* SVG Bezier-kanter mellom noder */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none"
              viewBox="0 0 1140 400"
            >
              <defs>
                <marker
                  id="arrow-primary"
                  markerWidth="8"
                  markerHeight="8"
                  refX="7"
                  refY="4"
                  orient="auto"
                >
                  <path d="M0,0 L8,4 L0,8 Z" fill="rgba(129, 140, 248, 0.75)" />
                </marker>
                <marker
                  id="arrow-loop"
                  markerWidth="8"
                  markerHeight="8"
                  refX="7"
                  refY="4"
                  orient="auto"
                >
                  <path d="M0,0 L8,4 L0,8 Z" fill="rgba(251, 191, 36, 0.8)" />
                </marker>
              </defs>

              {activeBlueprint.edges.map((edge) => {
                const fromNode = activeBlueprint.nodes.find((n) => n.id === edge.from);
                const toNode = activeBlueprint.nodes.find((n) => n.id === edge.to);
                if (!fromNode || !toNode) return null;

                const isLoop = Boolean(edge.conditional);
                const x1 = isLoop
                  ? fromNode.position.x + NODE_WIDTH * 0.5
                  : fromNode.position.x + NODE_WIDTH;
                const y1 = isLoop
                  ? fromNode.position.y + NODE_HEIGHT
                  : fromNode.position.y + NODE_HEIGHT * 0.5;

                const x2 = isLoop ? toNode.position.x + NODE_WIDTH * 0.5 : toNode.position.x;
                const y2 = isLoop
                  ? toNode.position.y + NODE_HEIGHT
                  : toNode.position.y + NODE_HEIGHT * 0.5;

                const d = isLoop
                  ? `M ${x1} ${y1} C ${x1} ${Math.max(y1, y2) + 52}, ${x2} ${Math.max(y1, y2) + 52}, ${x2} ${y2}`
                  : `M ${x1} ${y1} C ${(x1 + x2) / 2} ${y1}, ${(x1 + x2) / 2} ${y2}, ${x2} ${y2}`;

                return (
                  <g key={edge.id}>
                    <path
                      d={d}
                      fill="none"
                      stroke={isLoop ? 'rgba(251, 191, 36, 0.48)' : 'rgba(129, 140, 248, 0.45)'}
                      strokeWidth={isLoop ? 1.6 : 2}
                      className="edge-animated"
                      markerEnd={isLoop ? 'url(#arrow-loop)' : 'url(#arrow-primary)'}
                    />
                    {edge.label && (
                      <text
                        x={(x1 + x2) / 2}
                        y={isLoop ? Math.max(y1, y2) + 46 : (y1 + y2) / 2 - 8}
                        textAnchor="middle"
                        fill={isLoop ? '#FCD34D' : '#94A3B8'}
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {edge.label}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>

            {/* Interaktive Agent-noder */}
            {activeBlueprint.nodes.map((node) => {
              const isSelected = node.id === activeNode.id;
              const accent = CATEGORY_COLORS[node.category];
              const traceNode =
                graphMode === 'studio' ? liveTrace.nodes.find((t) => t.nodeId === node.id) : null;

              return (
                <button
                  key={node.id}
                  onClick={() => setSelectedNodeId(node.id)}
                  aria-pressed={isSelected}
                  style={{
                    left: `${node.position.x}px`,
                    top: `${node.position.y}px`,
                    width: `${NODE_WIDTH}px`,
                    height: `${NODE_HEIGHT}px`,
                  }}
                  className={`absolute rounded-2xl p-3 text-left transition-all flex flex-col justify-between ${
                    isSelected
                      ? 'bg-[#161B2B] ring-2 ring-indigo-400 shadow-[0_0_30px_-5px_rgba(99,102,241,0.45)] scale-[1.02]'
                      : 'bg-[#10131E]/95 border border-white/[0.09] hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded"
                      style={{
                        backgroundColor: `${accent}22`,
                        color: accent,
                      }}
                    >
                      AGENT 0{node.order}
                    </span>
                    <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
                      {graphMode !== 'interior' && <CheckCircle2 className="w-3 h-3" />}
                      {graphMode === 'interior'
                        ? INTERIOR_WORK_PACKAGES[node.id]?.status === 'delvis'
                          ? 'Delvis'
                          : 'Planlagt'
                        : traceNode
                          ? `${traceNode.durationMs}ms`
                          : 'Verifisert'}
                    </span>
                  </div>

                  <div>
                    <div className="text-xs font-semibold text-white leading-snug line-clamp-1">
                      {node.name}
                    </div>
                    <div className="text-[11px] text-zinc-400 line-clamp-2 mt-0.5 leading-snug">
                      {traceNode ? traceNode.summary : node.role}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Høyre panel: Valgt Agent-Node Inspektør */}
        <div className="studio-surface rounded-2xl p-5 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-wider text-indigo-300">
                  Node 0{activeNode.order} · {activeNode.id}
                </span>
                <h2 className="text-base font-semibold text-white mt-0.5">{activeNode.name}</h2>
                <p className="text-xs text-zinc-400">{activeNode.role}</p>
              </div>
              <Cpu className="w-5 h-5 text-indigo-400 shrink-0" />
            </div>

            <p className="text-xs text-zinc-300 leading-relaxed bg-[#0A0C13] p-3 rounded-xl border border-white/[0.06]">
              {activeNode.description}
            </p>

            <div>
              <span className="text-[11px] font-mono uppercase text-zinc-400 block mb-1.5">
                System-direktiv (Agent Kontrakt)
              </span>
              <div className="bg-[#090B11] rounded-xl p-2.5 border border-indigo-500/20 font-mono text-[11px] text-indigo-200 leading-relaxed">
                {activeNode.systemDirective}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="bg-[#0A0C13] p-2.5 rounded-xl border border-white/[0.06]">
                <span className="text-[11px] font-mono uppercase text-zinc-400 block mb-1">
                  Inndata (Inputs)
                </span>
                <ul className="space-y-1 text-[11px] text-zinc-300">
                  {activeNode.inputs.map((inp) => (
                    <li key={inp}>• {inp}</li>
                  ))}
                </ul>
              </div>
              <div className="bg-[#0A0C13] p-2.5 rounded-xl border border-white/[0.06]">
                <span className="text-[11px] font-mono uppercase text-zinc-400 block mb-1">
                  Utdata (Outputs)
                </span>
                <ul className="space-y-1 text-[11px] text-emerald-300">
                  {activeNode.outputs.map((out) => (
                    <li key={out}>→ {out}</li>
                  ))}
                </ul>
              </div>
            </div>

            {graphMode === 'interior' && INTERIOR_WORK_PACKAGES[activeNode.id] && (
              <div className="space-y-3 text-xs">
                <div>
                  <h3 className="mb-1 font-semibold text-cyan-200">Arbeidsoppgaver</h3>
                  <ul className="space-y-1 text-zinc-300">
                    {INTERIOR_WORK_PACKAGES[activeNode.id].tasks.map((task) => (
                      <li key={task}>• {task}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="mb-1 font-semibold text-amber-200">Ferdig når</h3>
                  <ul className="space-y-1 text-zinc-300">
                    {INTERIOR_WORK_PACKAGES[activeNode.id].acceptance.map((item) => (
                      <li key={item}>• {item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {matchingTraceNode && (
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase text-zinc-400 mb-1.5">
                  <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Live Kjørings-telemetri (JSON)</span>
                </div>

                <pre
                  // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- rullbart område må være fokuserbart for tastaturbrukere (axe: scrollable-region-focusable)
                  tabIndex={0}
                  aria-label="Teknisk detaljvisning (JSON)"
                  className="bg-[#07080C] rounded-xl p-3 border border-white/[0.07] text-[11px] font-mono text-zinc-300 overflow-x-auto max-h-44"
                >
                  {JSON.stringify(matchingTraceNode.payload, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* App-Bygger Kritiker-matrise når Builder-modus er valgt (eller alltid synlig nederst) */}
      {graphMode !== 'interior' && (
        <div className="studio-surface rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              <div>
                <h3 className="text-sm font-semibold text-white">
                  App-Bygger Kvalitetskritiker — Revisjonsrapport
                </h3>
                <p className="text-xs text-zinc-400">
                  Resultat fra iterativ kvalitets-loop på tvers av visuelt design, UI, AI-motor og
                  prismodell
                </p>
              </div>
            </div>
            <div
              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold ${
                reportPassed
                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                  : 'bg-rose-500/15 border-rose-500/30 text-rose-300'
              }`}
            >
              {reportPassed ? 'Bestått' : 'Feilet'} · {passedCount} av {looseChecks.length} sjekker
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {verificationReport.checks.map((chk) => (
              <div
                key={chk.id}
                className="studio-card rounded-xl p-3.5 flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-mono uppercase text-indigo-300">
                    {chk.dimension}
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      checkPassed(chk) ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {checkPassed(chk) ? 'Bestått' : 'Feilet'}
                  </span>
                </div>
                <p className="text-xs text-zinc-200 font-medium leading-snug">{chk.check}</p>
                <p className="text-[11px] text-zinc-400 leading-snug">{chk.evidence}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
