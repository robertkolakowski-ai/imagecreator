import React, { useState } from 'react';
import { Check, Copy, Wand2, X } from 'lucide-react';
import { StudioImageItem } from '../../types/studio';

interface PromptInspectorProps {
  item: StudioImageItem;
  onClose: () => void;
}

/** Viser AI-oppskriften (norsk + engelsk master-prompt) som ble sendt til modellen. */
export const PromptInspector: React.FC<PromptInspectorProps> = ({ item: selectedItem, onClose }) => {
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  return (
        <div className="max-w-4xl w-full mx-auto mb-3 studio-surface rounded-2xl p-4 space-y-3 animate-fadeIn">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Wand2 className="w-4 h-4 text-indigo-400" />
              <span className="text-xs font-semibold text-zinc-200">
                AI-oppskrift sendt til modellen:
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(selectedItem.masterPrompt);
                  setCopiedPrompt(true);
                  setTimeout(() => setCopiedPrompt(false), 1800);
                }}
                className="text-[11px] flex items-center gap-1 px-2 py-1 rounded bg-white/[0.06] hover:bg-white/[0.12] text-zinc-300 [@media(pointer:coarse)]:min-h-[44px]"
              >
                {copiedPrompt ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" /> Kopiert
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" /> Kopier engelsk prompt
                  </>
                )}
              </button>
              <button
                type="button"
                aria-label="Lukk promptinspektør" onClick={() => onClose()}
                className="p-1 text-zinc-400 hover:text-white [@media(pointer:coarse)]:min-h-[44px] [@media(pointer:coarse)]:min-w-[44px] [@media(pointer:coarse)]:inline-flex [@media(pointer:coarse)]:items-center [@media(pointer:coarse)]:justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="bg-[#090B11] rounded-xl p-3 border border-white/[0.06]">
              <span className="text-[11px] font-mono uppercase text-zinc-400 block mb-1">
                Din norske beskrivelse
              </span>
              <p className="text-zinc-200 leading-relaxed">
                {selectedItem.promptNo}
              </p>
            </div>
            <div className="bg-[#090B11] rounded-xl p-3 border border-indigo-500/20">
              <span className="text-[11px] font-mono uppercase text-indigo-300 block mb-1">
                Engelsk Master Prompt ({selectedItem.modelLabel})
              </span>
              <p className="text-zinc-300 font-mono text-[11px] leading-relaxed">
                {selectedItem.masterPrompt}
              </p>
            </div>
          </div>
        </div>
  );
};
