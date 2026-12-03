import {useCallback, useEffect, useRef, useState} from 'react';
import type {CameraRef} from 'react-native-vision-camera';

export type FlashMode = 'off' | 'on' | 'auto';
const NEXT: Record<FlashMode, FlashMode> = {off: 'auto', auto: 'on', on: 'off'};
/** Auto turns the torch on once the sensor needs this share of its max ISO. */
const AUTO_ISO_RATIO = 0.5;
const POLL_MS = 700;

/**
 * Torch control for the scanner. `auto` watches the camera's own ISO and
 * switches the torch on in dim light; it then stays on (the torch itself
 * lowers the ISO, so turning it off again would make it flicker).
 */
export function useTorch(cameraRef: {current: CameraRef | null}) {
  const [mode, setMode] = useState<FlashMode>('off');
  const lit = useRef(false);

  const apply = useCallback(
    async (on: boolean) => {
      const c = cameraRef.current?.controller;
      if (!c || lit.current === on) {
        return;
      }
      try {
        await c.setTorchMode(on ? 'on' : 'off');
        lit.current = on;
      } catch {
        // Torch unavailable right now (e.g. camera still starting).
      }
    },
    [cameraRef],
  );

  useEffect(() => {
    if (mode !== 'auto') {
      apply(mode === 'on');
      return;
    }
    apply(false);
    const id = setInterval(() => {
      const c = cameraRef.current?.controller;
      if (c && c.maxISO > 0 && c.iso >= c.maxISO * AUTO_ISO_RATIO) {
        apply(true);
        clearInterval(id);
      }
    }, POLL_MS);
    return () => clearInterval(id);
  }, [mode, apply, cameraRef]);

  const cycle = useCallback(() => setMode(m => NEXT[m]), []);
  return {mode, cycle};
}
