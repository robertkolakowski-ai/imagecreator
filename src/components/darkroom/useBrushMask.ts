import { useRef, useState } from 'react';

/** Penselmaske-lerret oppå bildet (Inpaint): tegning, viskelær og størrelsessynkronisering. */
export function useBrushMask() {
  const maskCanvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [isPainting, setIsPainting] = useState(false);
  const [brushSize, setBrushSize] = useState(44);
  const [eraserMode, setEraserMode] = useState(false);
  const [hasMaskStrokes, setHasMaskStrokes] = useState(false);

  // Synkroniser maske-canvas med bildets piksler
  const syncMaskCanvasSize = () => {
    const c = maskCanvasRef.current;
    const img = imgRef.current;
    if (!c || !img || !img.naturalWidth) return;
    if (c.width !== img.naturalWidth || c.height !== img.naturalHeight) {
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
    }
  };

  const clearMaskCanvas = () => {
    const c = maskCanvasRef.current;
    if (c) {
      const ctx = c.getContext('2d');
      ctx?.clearRect(0, 0, c.width, c.height);
    }
    setHasMaskStrokes(false);
  };

  const paintAtClientCoords = (clientX: number, clientY: number) => {
    const c = maskCanvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const scaleX = c.width / rect.width;
    const scaleY = c.height / rect.height;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;
    const radius = (brushSize / 2) * scaleX;

    const ctx = c.getContext('2d');
    if (!ctx) return;

    ctx.save();
    if (eraserMode) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,1)';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(139, 92, 246, 0.72)';
    }
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    setHasMaskStrokes(true);
  };

  const canvasHandlers = {
    onMouseDown: (e: React.MouseEvent) => {
      syncMaskCanvasSize();
      setIsPainting(true);
      paintAtClientCoords(e.clientX, e.clientY);
    },
    onMouseMove: (e: React.MouseEvent) => {
      if (isPainting) paintAtClientCoords(e.clientX, e.clientY);
    },
    onMouseUp: () => setIsPainting(false),
    onMouseLeave: () => setIsPainting(false),
    onTouchStart: (e: React.TouchEvent) => {
      syncMaskCanvasSize();
      setIsPainting(true);
      const t = e.touches[0];
      if (t) paintAtClientCoords(t.clientX, t.clientY);
    },
    onTouchMove: (e: React.TouchEvent) => {
      if (!isPainting) return;
      const t = e.touches[0];
      if (t) paintAtClientCoords(t.clientX, t.clientY);
    },
    onTouchEnd: () => setIsPainting(false),
  };

  return {
    maskCanvasRef,
    imgRef,
    brushSize,
    setBrushSize,
    eraserMode,
    setEraserMode,
    hasMaskStrokes,
    syncMaskCanvasSize,
    clearMaskCanvas,
    canvasHandlers,
  };
}

export type BrushMask = ReturnType<typeof useBrushMask>;
