import React, { useState } from 'react';
import {
  ASPECT_RATIOS,
  LENSES,
  LIGHTING_PRESETS,
  QUALITY_TIERS,
} from '@agents/studio-graph/catalog';
import { StudioGraphExecutionResult, StudioGraphTraceNode } from '@agents/types';
import {
  ArrowRight,
  Cpu,
  Pencil,
  Play,
  RefreshCw,
} from 'lucide-react';
import { StudioFormState } from './StudioView';
import { GENRE_LABELS, LENS_LABELS, LIGHTING_LABELS, QUALITY_LABELS } from '../data/labels';
import { ProviderApiKeys } from '../types/studio';

interface AgentTraceViewProps {
  trace: StudioGraphExecutionResult;
  isGenerating: boolean;
  activeNodeId?: string;
  studioForm: StudioFormState;
  onPatchForm: (patch: Partial<StudioFormState>) => void;
  onRerun: () => void;
}

const CATEGORY_COLORS: Record<string, string> = {
  analysis: '#38BDF8',
  creative: '#818CF8',
  optics: '#C084FC',
  routing: '#34D399',
  synthesis: '#F59E0B',
  critic: '#FB7185',
};

const SPECIALIST_OPTIONS: Array<{ id: string; label: string }> = [
  { id: 'auto', label: 'AI Auto-Ruter (Anbefalt)' },
  { id: 'flux_photoreal', label: 'FLUX Pro / Schnell · Foto' },
  { id: 'flux_kontext_edit', label: 'FLUX.1 Kontext · Redigering' },
  { id: 'ideogram_text', label: 'Ideogram V3 · Tekst' },
  { id: 'recraft_vector', label: 'Recraft V3 · Logo' },
  { id: 'gpt_image', label: 'OpenAI GPT Image' },
  { id: 'imagen3', label: 'Google Imagen 3' },
];

function nodeStatus(
  node: StudioGraphTraceNode,
  isGenerating: boolean,
  activeNodeId?: string
): 'done' | 'active' | 'pending' {
  if (!isGenerating && node.status === 'completed') return 'done';
  if (isGenerating && node.nodeId === activeNodeId) return 'active';
  if (isGenerating) return 'pending';
  return 'done';
}

export const AgentTraceView: React.FC<AgentTraceViewProps> = ({
  trace,
  isGenerating,
  activeNodeId,
  studioForm,
  onPatchForm,
  onRerun,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);

  const editableNode =
    expandedId &&
    ['optics_engineer', 'cost_model_router', 'prompt_director'].includes(
      expandedId
    )
      ? trace.nodes.find((n) => n.nodeId === expandedId)
      : undefined;

  return (
    <div className="studio-surface rounded-2xl p-3.5 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Cpu className="w-4 h-4 text-indigo-300" />
          <span className="text-xs font-semibold text-zinc-200">
            AI-Agent Grafen (levende & styrbar)
          </span>
        </div>
        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          className={`px-2.5 py-1 rounded-lg text-[11px] border flex items-center gap-1 transition ${
            editing
              ? 'bg-indigo-500/25 border-indigo-400 text-white'
              : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.07] text-zinc-300'
          }`}
        >
          <Pencil className="w-3 h-3" />
          {editing ? 'Lås node-endringer' : 'Still inn noder'}
        </button>
      </div>

      {/* Horisontal node-strip */}
      <div className="flex items-stretch gap-1 overflow-x-auto pb-1">
        {trace.nodes.map((node, i) => {
          const status = nodeStatus(node, isGenerating, activeNodeId);
          const color = CATEGORY_COLORS[node.payload?.category as string] || '#818CF8';
          return (
            <React.Fragment key={node.nodeId}>
              <button
                type="button"
                onClick={() =>
                  setExpandedId((prev) =>
                    prev === node.nodeId ? null : node.nodeId
                  )
                }
                className={`min-w-[140px] flex-1 rounded-xl border p-2.5 text-left transition ${
                  expandedId === node.nodeId
                    ? 'border-indigo-400 bg-indigo-500/10'
                    : 'border-white/[0.07] hover:border-white/20 bg-[#0E1120]'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-mono text-zinc-500">
                    {i + 1}
                  </span>
                  <span
                    className={`w-2 h-2 rounded-full ${
                      status === 'active'
                        ? 'bg-amber-400 animate-pulse'
                        : status === 'done'
                        ? 'bg-emerald-400'
                        : 'bg-zinc-600'
                    }`}
                    style={{ boxShadow: `0 0 8px ${color}` }}
                  />
                </div>
                <p className="text-[11px] font-semibold text-zinc-100 leading-tight">
                  {node.name}
                </p>
                <p className="text-[9px] text-zinc-500 mt-0.5 leading-snug line-clamp-2">
                  {node.role}
                </p>
              </button>
              {i < trace.nodes.length - 1 && (
                <div className="flex items-center text-zinc-700">
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Detalj / redigering for valgt node */}
      {expandedId && (
        <div className="rounded-xl bg-[#090B11] border border-white/[0.07] p-3 space-y-2.5 animate-fadeIn">
          {(() => {
            const node = trace.nodes.find((n) => n.nodeId === expandedId);
            if (!node) return null;
            return (
              <>
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-white">{node.name}</p>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.06] text-zinc-400">
                    {node.durationMs} ms
                  </span>
                </div>
                <p className="text-[11px] text-zinc-300 leading-snug">
                  {node.summary}
                </p>
                <div className="flex flex-wrap gap-1">
                  {node.highlights.map((h, idx) => (
                    <span
                      key={idx}
                      className="text-[10px] px-2 py-0.5 rounded bg-white/[0.05] text-zinc-400"
                    >
                      {h}
                    </span>
                  ))}
                </div>

                {editing && editableNode && editableNode.nodeId === 'optics_engineer' && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <label className="text-[11px] text-zinc-400">
                      Linse
                      <select
                        value={studioForm.lens}
                        onChange={(e) =>
                          onPatchForm({ lens: e.target.value as StudioFormState['lens'] })
                        }
                        className="mt-1 w-full bg-[#10131D] border border-white/[0.08] rounded-lg px-2 py-1.5 text-xs text-zinc-200"
                      >
                        {(Object.keys(LENSES) as Array<keyof typeof LENSES>).map((l) => (
                          <option key={l} value={l}>
                            {LENS_LABELS[l] || LENSES[l].label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="text-[11px] text-zinc-400">
                      Lyssetting
                      <select
                        value={studioForm.lighting}
                        onChange={(e) =>
                          onPatchForm({
                            lighting: e.target.value as StudioFormState['lighting'],
                          })
                        }
                        className="mt-1 w-full bg-[#10131D] border border-white/[0.08] rounded-lg px-2 py-1.5 text-xs text-zinc-200"
                      >
                        {(Object.keys(LIGHTING_PRESETS) as Array<keyof typeof LIGHTING_PRESETS>).map(
                          (l) => (
                            <option key={l} value={l}>
                              {LIGHTING_LABELS[l] || LIGHTING_PRESETS[l].label}
                            </option>
                          )
                        )}
                      </select>
                    </label>
                  </div>
                )}

                {editing && editableNode && editableNode.nodeId === 'cost_model_router' && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <label className="text-[11px] text-zinc-400">
                      Kvalitetsnivå
                      <select
                        value={studioForm.qualityTier}
                        onChange={(e) =>
                          onPatchForm({
                            qualityTier: e.target.value as StudioFormState['qualityTier'],
                          })
                        }
                        className="mt-1 w-full bg-[#10131D] border border-white/[0.08] rounded-lg px-2 py-1.5 text-xs text-zinc-200"
                      >
                        {(Object.keys(QUALITY_TIERS) as Array<keyof typeof QUALITY_TIERS>).map(
                          (q) => (
                            <option key={q} value={q}>
                              {QUALITY_LABELS[q] || QUALITY_TIERS[q].label}
                            </option>
                          )
                        )}
                      </select>
                    </label>
                    <label className="text-[11px] text-zinc-400">
                      Spesialist-modell
                      <select
                        value={studioForm.specialistModel}
                        onChange={(e) =>
                          onPatchForm({
                            specialistModel: e.target.value as StudioFormState['specialistModel'],
                          })
                        }
                        className="mt-1 w-full bg-[#10131D] border border-white/[0.08] rounded-lg px-2 py-1.5 text-xs text-zinc-200"
                      >
                        {SPECIALIST_OPTIONS.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}

                {editing && editableNode && editableNode.nodeId === 'prompt_director' && (
                  <div className="pt-1">
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-zinc-400">Prompt-trofasthet</span>
                      <span className="font-mono text-zinc-300">
                        {studioForm.creativity.toFixed(1)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={9}
                      step={0.5}
                      value={studioForm.creativity}
                      onChange={(e) =>
                        onPatchForm({ creativity: Number(e.target.value) })
                      }
                      className="w-full studio-slider"
                    />
                  </div>
                )}
              </>
            );
          })()}

          {editing && (
            <button
              type="button"
              disabled={isGenerating}
              onClick={onRerun}
              className="w-full px-3 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-2"
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Genererer…
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" /> Kjør på nytt med node-endringer
                </>
              )}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
