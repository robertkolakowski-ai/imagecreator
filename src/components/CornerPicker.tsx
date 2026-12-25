import React, { useRef } from 'react';
import { isUsableFrame, type Corners } from '../services/photoRestore/straighten';

const NAMES = ['øverst til venstre', 'øverst til høyre', 'nederst til høyre', 'nederst til venstre'];

/** Bildet med fire håndtak som dras til hjørnene av papiret. */
export const CornerPicker: React.FC<{
  src: string;
  corners: Corners;
  onChange: (next: Corners) => void;
}> = ({ src, corners, onChange }) => {
  const frameRef = useRef<HTMLDivElement>(null);

  const move = (index: number, x: number, y: number) => {
    const next = corners.map((c, i) =>
      i === index ? { x: Math.min(1, Math.max(0, x)), y: Math.min(1, Math.max(0, y)) } : c
    ) as Corners;
    if (isUsableFrame(next)) onChange(next);
  };

  const outline = corners.map((c) => `${c.x * 100},${c.y * 100}`).join(' ');
  return (
    <div className="flex justify-center rounded-2xl bg-[#10131D] p-6">
      <div ref={frameRef} className="relative select-none">
        <img src={src} alt="Bildet som skal restaureres" draggable={false} className="block max-h-[60vh] w-auto max-w-full" />
        <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full">
          <path d={`M0 0H100V100H0Z M${outline.split(' ').join(' L')}Z`} fillRule="evenodd" fill="rgba(7,8,12,.6)" />
          <polygon points={outline} fill="none" stroke="#A5B4FC" strokeWidth={2} vectorEffect="non-scaling-stroke" />
        </svg>
        {corners.map((corner, i) => (
          <button
            key={NAMES[i]}
            type="button"
            aria-label={`Hjørnet ${NAMES[i]}. Flytt med piltastene`}
            style={{ left: `${corner.x * 100}%`, top: `${corner.y * 100}%` }}
            className="absolute flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 touch-none items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
            onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
            onPointerMove={(e) => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
              const box = frameRef.current!.getBoundingClientRect();
              move(i, (e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height);
            }}
            onKeyDown={(e) => {
              const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
              if (!step) return;
              e.preventDefault();
              move(i, corner.x + step[0] * 0.005, corner.y + step[1] * 0.005);
            }}
          >
            <span className="h-6 w-6 rounded-full border-2 border-white bg-indigo-600/80" />
          </button>
        ))}
      </div>
    </div>
  );
};
