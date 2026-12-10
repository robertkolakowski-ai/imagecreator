import React, { useEffect, useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { cameraErrorMessage, RoomCameraSession, scaledRoomPhotoSize } from '../services/roomCamera';

interface RoomCameraProps {
  onCapture: (photo: string) => void;
  onClose: () => void;
}

export function RoomCamera({ onCapture, onClose }: RoomCameraProps) {
  const session = useRef(new RoomCameraSession());
  const requestId = useRef(0);
  const video = useRef<HTMLVideoElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [pending, setPending] = useState(false);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => () => {
    requestId.current++;
    session.current.stop();
  }, []);

  useEffect(() => {
    const element = video.current;
    if (!element || !stream) return;
    element.srcObject = stream;
    const track = stream.getVideoTracks()[0];
    const handleEnded = () => { setReady(false); setError('Kameraet ble koblet fra. Lukk kameraet og prøv igjen.'); };
    track?.addEventListener('ended', handleEnded);
    return () => { track?.removeEventListener('ended', handleEnded); element.srcObject = null; };
  }, [stream]);

  async function start() {
    const id = ++requestId.current;
    setError(''); setReady(false); setPending(true);
    if (!navigator.mediaDevices?.getUserMedia) {
      setPending(false);
      setError('Kamera er ikke tilgjengelig her. Bruk HTTPS og en nettleser med kamerastøtte, eller last opp et bilde.');
      return;
    }
    try {
      const next = await session.current.start(navigator.mediaDevices);
      if (id === requestId.current && next) setStream(next);
    } catch (err) {
      if (id === requestId.current) setError(cameraErrorMessage(err));
    } finally {
      if (id === requestId.current) setPending(false);
    }
  }

  function close() {
    requestId.current++;
    session.current.stop();
    onClose();
  }

  function capture() {
    try {
      const element = video.current;
      if (!element || !ready) throw new Error('Kameraet er ikke klart ennå. Prøv igjen.');
      const size = scaledRoomPhotoSize(element.videoWidth, element.videoHeight);
      const canvas = document.createElement('canvas');
      canvas.width = size.width; canvas.height = size.height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Kunne ikke klargjøre bildet i nettleseren.');
      context.drawImage(element, 0, 0, size.width, size.height);
      const photo = canvas.toDataURL('image/jpeg', 0.88);
      requestId.current++;
      session.current.stop();
      onCapture(photo);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kunne ikke ta bildet. Prøv igjen.');
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-cyan-400/20 bg-[#090B11] p-3">
      <p className="text-xs text-zinc-300">Kameraet starter først når du gir tillatelse. Opptaket behandles lokalt og sendes først ved generering.</p>
      {stream && <video ref={video} autoPlay muted playsInline onLoadedData={() => setReady(true)} onError={() => setError('Kunne ikke vise kamerabildet. Prøv å åpne kameraet igjen.')} aria-label="Forhåndsvisning fra kamera" className="w-full max-h-80 rounded-lg bg-black object-contain" />}
      {error && <p role="alert" className="text-sm text-rose-300">{error}</p>}
      <div className="flex flex-wrap gap-2">
        {!stream && <button type="button" onClick={() => void start()} disabled={pending} className="inline-flex items-center gap-2 rounded-xl bg-cyan-700 px-3 py-2 text-sm text-white hover:bg-cyan-600 disabled:opacity-40"><Camera className="h-4 w-4" /> {pending ? 'Venter på kameratilgang …' : 'Start kamera'}</button>}
        {stream && <button type="button" onClick={capture} disabled={!ready} className="inline-flex items-center gap-2 rounded-xl bg-cyan-700 px-3 py-2 text-sm text-white hover:bg-cyan-600 disabled:opacity-40"><Camera className="h-4 w-4" /> Ta bilde</button>}
        <button type="button" onClick={close} className="rounded-xl bg-white/10 px-3 py-2 text-sm text-white hover:bg-white/15">Avbryt</button>
      </div>
    </div>
  );
}
