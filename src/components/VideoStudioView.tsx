import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  Film,
  ImagePlus,
  Loader2,
  Play,
  Sparkles,
} from 'lucide-react';
import {
  AtmosphereParticleEffect,
  generateStudioVideo,
  VIDEO_MOTION_PRESETS,
  VideoEngineChoice,
  VideoMotionPresetId,
} from '../services/videoEngine';
import { ProviderApiKeys, StudioImageItem } from '../types/studio';

interface VideoStudioViewProps {
  items: StudioImageItem[];
  selectedItem: StudioImageItem;
  onSelectItem: (item: StudioImageItem) => void;
  apiKeys: ProviderApiKeys;
  onRecordCostNok: (nok: number) => void;
  externalMotionPrompt?: string | null;
}

export const VideoStudioView: React.FC<VideoStudioViewProps> = ({
  items,
  selectedItem,
  onSelectItem,
  apiKeys,
  onRecordCostNok,
  externalMotionPrompt,
}) => {
  const [customImageUrl, setCustomImageUrl] = useState<string | null>(null);
  const [motionPresetId, setMotionPresetId] =
    useState<VideoMotionPresetId>('dolly_in');
  const [motionPromptNo, setMotionPromptNo] = useState<string>(
    VIDEO_MOTION_PRESETS[0].aiMotionPromptNo
  );

  useEffect(() => {
    if (externalMotionPrompt && externalMotionPrompt.trim()) {
      setMotionPromptNo(externalMotionPrompt);
    }
  }, [externalMotionPrompt]);
  const [atmosphere, setAtmosphere] =
    useState<AtmosphereParticleEffect>('none');
  const [engine, setEngine] = useState<VideoEngineChoice>('cinema_free');
  const [isRendering, setIsRendering] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [videoOutput, setVideoOutput] = useState<{
    url: string;
    provider: string;
    costNok: number;
    ext: 'mp4' | 'webm';
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const uploadRef = useRef<HTMLInputElement>(null);

  const activeSourceUrl = customImageUrl || selectedItem.imageUrl;
  const hasFalKey = Boolean(apiKeys.falKey.trim());

  const handleUploadStartFrame = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => setCustomImageUrl(String(reader.result || ''));
    reader.readAsDataURL(f);
  };

  const handleSelectMotion = (id: VideoMotionPresetId) => {
    setMotionPresetId(id);
    const found = VIDEO_MOTION_PRESETS.find((m) => m.id === id);
    if (found) setMotionPromptNo(found.aiMotionPromptNo);
  };

  const handleRunVideo = async () => {
    if (isRendering) return;
    setIsRendering(true);
    setErrorMsg(null);
    setStatusMsg('Starter videoproduksjon...');
    try {
      const res = await generateStudioVideo({
        sourceImageUrl: activeSourceUrl,
        motionPresetId,
        customMotionPromptNo: motionPromptNo,
        atmosphere,
        engine,
        apiKeys,
        onStatus: (m) => setStatusMsg(m),
      });
      setVideoOutput({
        url: res.videoUrl,
        provider: res.providerUsed,
        costNok: res.costNok,
        ext: res.extension,
      });
      if (res.costNok > 0) {
        onRecordCostNok(res.costNok);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Kunne ikke generere video akkurat nå.'
      );
    } finally {
      setIsRendering(false);
      setStatusMsg('');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-6 flex flex-col gap-6 lg:grid lg:grid-cols-[400px_minmax(0,1fr)]">
      {/* VENSTRE: Videomotor, Kamerabevegelse & Atmosfære */}
      <div className="space-y-4 max-lg:order-2">
        <div className="rounded-2xl bg-[#0D101A] border border-white/[0.08] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Film className="w-4 h-4 text-indigo-400" />
              1. Velg Videomotor & Pris
            </span>
          </div>

          <div className="space-y-2">
            {[
              {
                id: 'cinema_free' as VideoEngineChoice,
                title: 'Studio Kino-Kameramotor HD',
                badge: '0,00 kr · Øyeblikkelig',
                desc: 'Myk 30fps kameraglidning (Dolly/Pan/Zoom) + partikler rett i nettleseren. Ingen kø!',
              },
              {
                id: 'ltx_free' as VideoEngineChoice,
                title: 'LTX-Video AI (HuggingFace ZeroGPU)',
                badge: '0,00 kr · Gratis AI',
                desc: 'Ekte generativ AI-bevegelse (faller automatisk tilbake til Kino-motor ved full kø).',
              },
              {
                id: 'ltx_fal' as VideoEngineChoice,
                title: 'fal.ai · LTX-Video Hurtig',
                badge: '~1,60 kr / 5 sek',
                desc: hasFalKey
                  ? 'Rask sky-generert AI-video med din FAL_KEY.'
                  : 'Krever FAL_KEY i Økonomi & Motorer (bruker gratis-motor hvis tom).',
              },
              {
                id: 'kling_fal' as VideoEngineChoice,
                title: 'fal.ai · Kling 2.6 Pro (Flaggskip)',
                badge: '~3,80 kr / 5 sek',
                desc: 'Verdens beste på levende ansikter, naturlig blunking, smil og vind i klær/hår.',
              },
            ].map((opt) => {
              const active = engine === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setEngine(opt.id)}
                  className={`w-full p-2.5 rounded-xl border text-left transition ${
                    active
                      ? 'bg-indigo-500/20 border-indigo-400/50 text-white'
                      : 'bg-[#090B11] border-white/[0.06] text-zinc-300 hover:border-white/15'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold">{opt.title}</span>
                    <span
                      className={`text-[11px] font-mono px-1.5 py-0.5 rounded ${
                        opt.id.includes('free')
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-indigo-500/20 text-indigo-200'
                      }`}
                    >
                      {opt.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-1 leading-snug">
                    {opt.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Kamerabevegelse */}
        <div className="rounded-2xl bg-[#0D101A] border border-white/[0.08] p-4 space-y-3">
          <span className="text-xs font-semibold text-white block">
            2. Kamerabevegelse & Regi
          </span>

          <div className="grid grid-cols-1 gap-1.5">
            {VIDEO_MOTION_PRESETS.map((mp) => {
              const active = motionPresetId === mp.id;
              return (
                <button
                  key={mp.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSelectMotion(mp.id)}
                  className={`p-2 rounded-xl border text-left transition ${
                    active
                      ? 'bg-indigo-500/20 border-indigo-400/45 text-white'
                      : 'bg-[#090B11] border-white/[0.06] text-zinc-300 hover:border-white/15'
                  }`}
                >
                  <div className="text-xs font-medium">{mp.label}</div>
                  <div className="text-[11px] text-zinc-400">{mp.subtitle}</div>
                </button>
              );
            })}
          </div>

          <div>
            <label htmlFor="video-motion-prompt" className="block text-[11px] text-zinc-400 mb-1">
              Bevegelsesbeskrivelse på norsk (for AI-videomotorer)
            </label>
            <textarea
              id="video-motion-prompt"
              rows={2}
              value={motionPromptNo}
              onChange={(e) => setMotionPromptNo(e.target.value)}
              className="w-full bg-[#090B11] border border-white/[0.08] rounded-xl p-2.5 text-xs text-zinc-100 resize-none"
            />
          </div>

          {/* Atmosfære-effekter */}
          <div>
            <label id="video-atmosphere-label" className="block text-[11px] text-zinc-400 mb-1.5">
              Valgfri nordisk atmosfære (for Kino-Kameramotoren)
            </label>
            <div role="group" aria-labelledby="video-atmosphere-label" className="grid grid-cols-4 gap-1.5">
              {[
                { id: 'none', label: 'Ingen' },
                { id: 'light_dust', label: 'Lysstøv' },
                { id: 'snow', label: 'Snø' },
                { id: 'rain', label: 'Regn' },
              ].map((at) => (
                <button
                  key={at.id}
                  type="button"
                  aria-pressed={atmosphere === at.id}
                  onClick={() =>
                    setAtmosphere(at.id as AtmosphereParticleEffect)
                  }
                  className={`py-1.5 rounded-lg text-[11px] border transition ${
                    atmosphere === at.id
                      ? 'bg-indigo-500/25 border-indigo-400 text-white'
                      : 'bg-[#090B11] border-white/[0.07] text-zinc-400'
                  }`}
                >
                  {at.label}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleRunVideo}
            disabled={isRendering}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-400 hover:to-violet-500 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/25 transition"
          >
            {isRendering ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{statusMsg || 'Produserer video...'}</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>Lag 5 sek Video nå</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* HØYRE: Videospiller / Startbilde & Filmrull-velger.
          På mobil (contents) ligger forhåndsvisningen øverst og er klistret mens kontrollene scroller under. */}
      <div className="space-y-5 max-lg:contents">
        <div className="rounded-2xl bg-[#0D101A] border border-white/[0.08] p-3 lg:p-5 space-y-3 lg:space-y-4 max-lg:order-1 max-lg:sticky max-lg:top-14 max-lg:z-30 max-lg:shadow-[0_12px_24px_-8px_rgba(0,0,0,0.8)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                <span>
                  {videoOutput ? 'Ferdig generert video (Loop)' : 'Startbilde (Start-Frame)'}
                </span>
              </h2>
              <p className="text-xs text-zinc-400 max-lg:hidden">
                {videoOutput
                  ? `Produsert med ${videoOutput.provider}`
                  : 'Velg et bilde fra filmrullen under eller last opp eget startbilde'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={uploadRef}
                type="file"
                aria-label="Last opp eget startbilde"
                accept="image/*"
                onChange={handleUploadStartFrame}
                className="hidden"
              />
              <button
                onClick={() => uploadRef.current?.click()}
                className="px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs text-zinc-200 flex items-center gap-1.5"
              >
                <ImagePlus className="w-3.5 h-3.5 text-indigo-400" />
                <span>Last opp startbilde</span>
              </button>

              {videoOutput && (
                <a
                  href={videoOutput.url}
                  download={`imagecreator-video-${Date.now()}.${videoOutput.ext}`}
                  className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Last ned .{videoOutput.ext}</span>
                </a>
              )}
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-950/70 border border-rose-500/40 text-xs text-rose-200">
              {errorMsg}
            </div>
          )}

          <div className="relative rounded-2xl overflow-hidden bg-[#07090F] border border-white/10 min-h-0 lg:min-h-[340px] flex items-center justify-center">
            {videoOutput ? (
              <video
                key={videoOutput.url}
                src={videoOutput.url}
                controls
                autoPlay
                loop
                playsInline
                className="max-h-[26vh] lg:max-h-[58vh] w-full object-contain"
              />
            ) : (
              <img
                src={activeSourceUrl}
                alt="Startbilde for video"
                className="max-h-[26vh] lg:max-h-[58vh] w-full object-contain"
              />
            )}

            {isRendering && (
              <div className="absolute inset-0 bg-black/75 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
                <Loader2 className="w-8 h-8 text-indigo-400 animate-spin mb-3" />
                <p className="text-sm font-medium text-white">{statusMsg}</p>
              </div>
            )}
          </div>

          {videoOutput && (
            <div className="flex items-center justify-between text-xs text-emerald-300 bg-emerald-950/40 border border-emerald-500/25 px-3.5 py-2 rounded-xl">
              <span className="flex items-center gap-1.5">
                <Check className="w-4 h-4" />
                Video klar! Du kan spille den av i loop eller laste den rett ned.
              </span>
              <button
                onClick={() => setVideoOutput(null)}
                className="text-zinc-300 hover:text-white underline"
              >
                Vis startbildet igjen
              </button>
            </div>
          )}
        </div>

        {/* Hurtigvelger fra eksisterende Studio-bilder */}
        <div className="rounded-2xl bg-[#0D101A] border border-white/[0.08] p-4 space-y-2.5 max-lg:order-3">
          <span className="text-xs font-semibold text-zinc-300 block">
            Velg startbilde fra Studio-filmrullen:
          </span>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {items.slice(0, 12).map((it) => {
              const selected = !customImageUrl && it.id === selectedItem.id;
              return (
                <button
                  key={it.id}
                  type="button"
                  aria-label={`Velg startbilde: ${it.title}`}
                  aria-pressed={selected}
                  onClick={() => {
                    setCustomImageUrl(null);
                    setVideoOutput(null);
                    onSelectItem(it);
                  }}
                  className={`aspect-video rounded-lg overflow-hidden border transition ${
                    selected
                      ? 'border-indigo-400 ring-2 ring-indigo-500/40'
                      : 'border-white/10 hover:border-white/30'
                  }`}
                >
                  <img
                    src={it.imageUrl}
                    alt={it.title}
                    className="w-full h-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
