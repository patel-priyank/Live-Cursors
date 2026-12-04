import { useCallback, useLayoutEffect, useRef } from 'react';

import { usePerfectCursor } from '../hooks/usePerfectCursor';

// Another user's cursor, drawn in their color at `point` ([x, y] in viewport px).
const Cursor = ({ point, color }) => {
  const rCursor = useRef(null);

  /**
   * Position is written straight to the DOM on each animation frame rather
   * than through React state, so smoothing doesn't cause re-renders.
   * No inline transform in JSX either: React would reset it on re-render.
   */
  const animateCursor = useCallback(point => {
    const el = rCursor.current;
    if (!el) return;
    el.style.setProperty('transform', `translate(${point[0]}px, ${point[1]}px)`);
  }, []);

  const onPointMove = usePerfectCursor(animateCursor);

  /**
   * Feed each new server position into the smoother. The first point is
   * applied immediately, so the cursor never flashes at (0, 0).
   */
  useLayoutEffect(() => onPointMove(point), [onPointMove, point]);

  return (
    <svg
      ref={rCursor}
      className="cursor"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 35 35"
      fill="none"
      fillRule="evenodd"
      aria-hidden="true"
    >
      <g fill="rgba(0,0,0,.2)" transform="translate(1,1)">
        <path d="m12 24.4219v-16.015l11.591 11.619h-6.781l-.411.124z" />
        <path d="m21.0845 25.0962-3.605 1.535-4.682-11.089 3.686-1.553z" />
      </g>
      <g fill="white">
        <path d="m12 24.4219v-16.015l11.591 11.619h-6.781l-.411.124z" />
        <path d="m21.0845 25.0962-3.605 1.535-4.682-11.089 3.686-1.553z" />
      </g>
      <g fill={color}>
        <path d="m19.751 24.4155-1.844.774-3.1-7.374 1.841-.775z" />
        <path d="m13 10.814v11.188l2.969-2.866.428-.139h4.768z" />
      </g>
    </svg>
  );
};

export default Cursor;
