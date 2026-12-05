/**
 * Platform integration: Capacitor/Android bridge, portrait lock,
 * visibilitychange/blur auto-pause hooks.
 * No game logic here — only platform adapters.
 */

import type { FixedLoop } from '../core';

/** Attempt to lock screen orientation to portrait (Capacitor + web fallback). */
export function lockPortrait(): void {
  // Capacitor native (if available)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cap: any = (globalThis as unknown as { Capacitor?: any }).Capacitor;
  if (cap?.Plugins?.ScreenOrientation) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    cap.Plugins.ScreenOrientation.lock({ orientation: 'portrait' }).catch(() => {
      // ignore; web fallback below
    });
  }

  // Web API fallback
  if (typeof screen !== 'undefined' && (screen as any).orientation?.lock) {
    (screen as any).orientation.lock('portrait').catch(() => {
      /* ignore */
    });
  }
}

/** Wire visibilitychange and blur to pause the simulation loop. */
export function wireAutoPause(loop: FixedLoop, onVisibilityChange: () => void): () => void {
  const handle = () => {
    if (document.hidden || document.visibilityState === 'hidden') {
      loop.setPaused(true);
      onVisibilityChange();
    } else {
      loop.setPaused(false);
    }
  };

  document.addEventListener('visibilitychange', handle);
  window.addEventListener('blur', () => {
    loop.setPaused(true);
    onVisibilityChange();
  });
  window.addEventListener('focus', () => loop.setPaused(false));

  return () => {
    document.removeEventListener('visibilitychange', handle);
    window.removeEventListener('blur', handle);
    window.removeEventListener('focus', () => loop.setPaused(false));
  };
}

/** Cap device pixel ratio for rendering. */
export function cappedPixelRatio(): number {
  return Math.min(
    typeof window !== 'undefined' && window.devicePixelRatio ? window.devicePixelRatio : 1,
    2
  );
}
