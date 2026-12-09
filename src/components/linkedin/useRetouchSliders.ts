import { useEffect, useState } from 'react';
import { applyPortraitSkinRetouch } from '../../services/portraitRetouch';

/** Sanntids portrett-retusj: fire uavhengige spaker + debounced canvas-rendering av resultatet. */
export function useRetouchSliders(rawUrl: string) {
  const [skinRetouchPct, setSkinRetouchPct] = useState(0);
  const [underEyePct, setUnderEyePct] = useState(0);
  const [skinGlowWarmth, setSkinGlowWarmth] = useState(0);
  const [eyeClarityPct, setEyeClarityPct] = useState(0);
  const [retouchedUrl, setRetouchedUrl] = useState<string | null>(null);

  const hasLiveSliderAdjustment =
    skinRetouchPct > 2 ||
    underEyePct > 2 ||
    Math.abs(skinGlowWarmth) > 2 ||
    eyeClarityPct > 2;

  useEffect(() => {
    let cancelled = false;
    if (!hasLiveSliderAdjustment) {
      setRetouchedUrl(null);
      return;
    }
    const timer = setTimeout(() => {
      applyPortraitSkinRetouch(rawUrl, {
        wrinkleSmoothPct: skinRetouchPct,
        underEyeBrightenPct: underEyePct,
        skinGlowWarmth,
        eyeClarityPct,
      })
        .then((resUrl) => {
          if (!cancelled) setRetouchedUrl(resUrl);
        })
        .catch(() => {
          if (!cancelled) setRetouchedUrl(null);
        });
    }, 55);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [rawUrl, hasLiveSliderAdjustment, skinRetouchPct, underEyePct, skinGlowWarmth, eyeClarityPct]);

  const reset = () => {
    setSkinRetouchPct(0);
    setUnderEyePct(0);
    setSkinGlowWarmth(0);
    setEyeClarityPct(0);
  };

  const setAll = (skin: number, underEye: number, warmth: number, eye: number) => {
    setSkinRetouchPct(skin);
    setUnderEyePct(underEye);
    setSkinGlowWarmth(warmth);
    setEyeClarityPct(eye);
  };

  return {
    skinRetouchPct,
    setSkinRetouchPct,
    underEyePct,
    setUnderEyePct,
    skinGlowWarmth,
    setSkinGlowWarmth,
    eyeClarityPct,
    setEyeClarityPct,
    retouchedUrl,
    hasLiveSliderAdjustment,
    reset,
    setAll,
  };
}

export type RetouchSlidersState = ReturnType<typeof useRetouchSliders>;
