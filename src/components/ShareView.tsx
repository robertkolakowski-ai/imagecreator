import React, { useEffect } from 'react';
import { Copy, Download, X } from 'lucide-react';
import { SharedLinkData } from '../types/studio';
import { buildShareCardHtml, buildShareUrl, encodeShare } from '../services/share';

interface ShareViewProps {
  data: SharedLinkData;
  mode: 'out' | 'in';
  onClose: () => void;
}

export const ShareView: React.FC<ShareViewProps> = ({ data, mode, onClose }) => {
  const [copied, setCopied] = React.useState(false);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  const handleCopyLink = async () => {
    const url = buildShareUrl(encodeShare(data));
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignorer
    }
  };

  const handleDownloadCard = () => {
    const html = buildShareCardHtml(data);
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `imagecreator-del-${(data.seed || 'bilde')}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-xl flex items-center justify-center p-4">
      <div className="studio-surface rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-white">
            {mode === 'out' ? 'Del dette bildet' : 'Delt bilde'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-xl overflow-hidden border border-white/[0.08] bg-[#0B0D14]">
          <img
            src={data.imageUrl}
            alt={data.title}
            className="w-full max-h-[55vh] object-contain"
          />
        </div>

        <div className="space-y-1.5">
          <p className="text-sm font-medium text-zinc-100">{data.title}</p>
          <p className="text-xs text-zinc-400">{data.promptNo}</p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300">
              {data.modelLabel}
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/[0.06] text-zinc-400">
              Seed #{data.seed}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={handleCopyLink}
            className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-2"
          >
            <Copy className="w-3.5 h-3.5" />
            {copied ? 'Lenke kopiert!' : 'Kopier delbar lenke'}
          </button>
          <button
            type="button"
            onClick={handleDownloadCard}
            className="px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 text-xs flex items-center gap-2"
          >
            <Download className="w-3.5 h-3.5" />
            Last ned HTML-kort
          </button>
        </div>

        {mode === 'in' && (
          <p className="text-[11px] text-zinc-500">
            Dette er et delt bilde fra ImageCreator Pro Studio. Logg inn i appen for å
            redigere det videre.
          </p>
        )}
      </div>
    </div>
  );
};
