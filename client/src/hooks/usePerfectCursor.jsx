import { useCallback, useLayoutEffect, useState } from 'react';

import { PerfectCursor } from 'perfect-cursors';

/**
 * Wraps perfect-cursors, which smooths throttled position updates into a
 * spline animation. `cb` is called on every animation frame with [x, y].
 * Returns a function that queues the next point.
 */
export const usePerfectCursor = cb => {
  // One PerfectCursor instance per component, created lazily.
  const [pc] = useState(() => new PerfectCursor(cb));

  /**
   * dispose() only clears a pending timer, so the instance stays reusable
   * after StrictMode's mount/unmount/mount cycle.
   */
  useLayoutEffect(() => () => pc.dispose(), [pc]);

  return useCallback(point => pc.addPoint(point), [pc]);
};
