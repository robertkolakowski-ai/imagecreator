import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  ImagePlus,
  Loader2,
  Play,
  Sparkles,
} from 'lucide-react';
import { withPrice } from './ImageModelPicker';
import { ModelDropdown, StepHeading } from './ModelDropdown';
import { ErrorNotice } from './JobStatus';
import { errorText } from '../services/errors';
import { saveMedia } from '../services/saveImage';
import {
  AtmosphereParticleEffect,
  generateStudioVideo,
  VIDEO_MODELS,
  VIDEO_MOTION_PRESETS,
  VideoEngineChoice,
  videoPriceLabel,
  VideoMotionPresetId,
} from '../services/videoEngine';
import { ProviderApiKeys, StudioImageItem } from '../types/studio';

interface VideoStudioViewProps {
  items: StudioImageItem[];
  selectedItem: StudioImageItem;
  onSelectItem: (item: StudioImageItem) => void;
  apiKeys: ProviderApiKeys;
  hasFalKey: boolean;
  onAddKey: () => void;
  onRecordCostNok: (nok: number) => void;
  externalMotionPrompt?: string | null;
}

export const VideoStudioView: React.FC<VideoStudioViewProps> = ({
  items,
  selectedItem,
  onSelectItem,
  apiKeys,
  hasFalKey,
  onAddKey,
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

  const resultRef = useRef<HTMLDivElement>(null);
  const uploadRef = useRef<HTMLInputElement>(null);

  const activeSourceUrl = customImageUrl || selectedItem.imageUrl;
  const videoModel = VIDEO_MODELS.find((m) => m.id === engine)!;
  const needsKey = videoModel.costNok > 0 && !hasFalKey;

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
    if (isRendering || needsKey) return;
    setIsRendering(true);
    if (window.matchMedia('(max-width: 1023px)').matches) resultRef.current?.scrollIntoView({ block: 'start' });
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
      setErrorMsg(errorText(err, 'Videoen ble ikke laget. Prøv igjen.'));
    } finally {
      setIsRendering(false);
      setStatusMsg('');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-6 grid grid-cols-1 lg:grid-cols-[400px_minmax(0,1fr)] gap-6">
      {/* VENSTRE: Videomotor, Kamerabevegelse & Atmosfære */}
      <div className="space-y-4">
        {/* 2. Kamerabevegelse */}
        <div className="rounded-2xl bg-[#0D101A] border border-white/[0.08] p-4 space-y-3">
          <h3 className="text-base font-semibold text-white">
            <StepHeading step={1}>Hvordan skal kameraet bevege seg?</StepHeading>
          </h3>

          <div className="grid grid-cols-1 gap-1.5">
            {VIDEO_MOTION_PRESETS.map((mp) => {
              const active = motionPresetId === mp.id;
              return (
                <button
                  key={mp.id}
                  onClick={() => handleSelectMotion(mp.id)}
                  className={`p-2 rounded-xl border text-left transition ${
                    active
                      ? 'bg-indigo-500/20 border-indigo-400/45 text-white'
                      : 'bg-[#090B11] border-white/[0.06] text-zinc-300 hover:border-white/15'
                  }`}
                >
                  <div className="text-xs font-medium">{mp.label}</div>
                  <div className="text-2xs text-zinc-400">{mp.subtitle}</div>
                </button>
              );
            })}
          </div>

          <div>
            <label className="block text-2xs text-zinc-400 mb-1">
              Beskriv bevegelsen (brukes av AI-video)
            </label>
            <textarea
              aria-label="Beskriv bevegelsen"
              rows={2}
              value={motionPromptNo}
              onChange={(e) => setMotionPromptNo(e.target.value)}
              className="w-full bg-[#090B11] border border-white/[0.08] rounded-xl p-2.5 text-xs text-zinc-100 resize-none"
            />
          </div>

          {/* Atmosfære-effekter */}
          <div>
            <label className="block text-2xs text-zinc-400 mb-1.5">
              Vær i bildet (brukes av gratisvideoen)
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { id: 'none', label: 'Ingen' },
                { id: 'light_dust', label: 'Lysstøv' },
                { id: 'snow', label: 'Snø' },
                { id: 'rain', label: 'Regn' },
              ].map((at) => (
                <button
                  key={at.id}
                  onClick={() =>
                    setAtmosphere(at.id as AtmosphereParticleEffect)
                  }
                  className={`py-1.5 rounded-lg text-2xs border transition ${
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

          <div className="space-y-2 border-t border-white/[0.06] pt-3">
            <h3 className="text-base font-semibold text-white">
              <StepHeading step={2}>Velg modell</StepHeading>
            </h3>
            <ModelDropdown
              value={engine}
              hasFalKey={hasFalKey}
              options={VIDEO_MODELS.map((m) => ({
                id: m.id,
                name: m.name,
                text: m.chooseWhen,
                price: videoPriceLabel(m.costNok),
                viaFal: m.costNok > 0,
              }))}
              priceText={videoPriceLabel(videoModel.costNok)}
              onSelect={setEngine}
            />
            {needsKey && (
              <div role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-amber-200">
                <span>{videoModel.name}: Trenger en nøkkel fra fal.ai.</span>
                <button type="button" onClick={onAddKey} className="underline underline-offset-2 hover:text-white">
                  Legg inn nøkkel
                </button>
                <button
                  type="button"
                  onClick={() => setEngine('ltx_free')}
                  className="underline underline-offset-2 hover:text-white"
                >
                  Bruk gratis
                </button>
              </div>
            )}
          </div>

          <button
            onClick={handleRunVideo}
            disabled={isRendering || needsKey}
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
                <span>{withPrice('Lag video', videoPriceLabel(videoModel.costNok))}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* HØYRE: Videospiller / Startbilde & Filmrull-velger */}
      <div ref={resultRef} className="max-lg:order-first scroll-mt-20 space-y-5">
        <div className="rounded-2xl bg-[#0D101A] border border-white/[0.08] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                <span>
                  {videoOutput ? 'Videoen din' : 'Bildet som skal bevege seg'}
                </span>
              </h2>
              <p className="text-xs text-zinc-400">
                {videoOutput
                  ? `Produsert med ${videoOutput.provider}`
                  : 'Velg et bilde under, eller last opp ditt eget'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={uploadRef}
                type="file"
                accept="image/*"
                onChange={handleUploadStartFrame}
                className="hidden"
              />
              <button
                onClick={() => uploadRef.current?.click()}
                className="px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs text-zinc-200 flex items-center gap-1.5"
              >
                <ImagePlus className="w-3.5 h-3.5 text-indigo-400" />
                <span>Last opp bilde</span>
              </button>

              {videoOutput && (
                <a
                  href={videoOutput.url}
                  download={`imagecreator-video.${videoOutput.ext}`}
                  onClick={(e) => {
                    e.preventDefault();
                    void saveMedia(videoOutput.url, `imagecreator-video-${Date.now()}.${videoOutput.ext}`);
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Lagre</span>
                </a>
              )}
            </div>
          </div>

          {errorMsg && (
            <ErrorNotice message={errorMsg} onRetry={() => void handleRunVideo()} onClose={() => setErrorMsg(null)} />
          )}

          <div className="relative rounded-2xl overflow-hidden bg-[#07090F] border border-white/10 min-h-[200px] lg:min-h-[340px] flex items-center justify-center">
            {videoOutput ? (
              <video
                key={videoOutput.url}
                src={videoOutput.url}
                controls
                autoPlay
                loop
                playsInline
                className="max-h-[58vh] w-full object-contain"
              />
            ) : (
              <img
                src={activeSourceUrl}
                alt="Startbilde for video"
                className="max-h-[58vh] w-full object-contain"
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
                Videoen er klar.
              </span>
              <button
                onClick={() => setVideoOutput(null)}
                className="text-zinc-300 hover:text-white underline"
              >
                Vis bildet igjen
              </button>
            </div>
          )}
        </div>

        {/* Hurtigvelger fra eksisterende Studio-bilder */}
        <div className="rounded-2xl bg-[#0D101A] border border-white/[0.08] p-4 space-y-2.5">
          <span className="text-xs font-semibold text-zinc-300 block">
            Velg et bilde du har
          </span>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {items.slice(0, 12).map((it) => {
              const selected = !customImageUrl && it.id === selectedItem.id;
              return (
                <button
                  key={it.id}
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
