import { useEffect, useRef } from "react";

interface TouchGestureConfig {
  onZoom?: (scale: number) => void;
  onRotate?: (angle: number) => void;
  onPan?: (x: number, y: number) => void;
  onDoubleTap?: () => void;
}

interface GestureState {
  initialDistance: number;
  initialAngle: number;
  initialX: number;
  initialY: number;
  lastX: number;
  lastY: number;
  scale: number;
  rotate: number;
  panX: number;
  panY: number;
}

export function useTouchGestures(element: React.RefObject<HTMLElement>, config: TouchGestureConfig) {
  const stateRef = useRef<GestureState>({
    initialDistance: 0,
    initialAngle: 0,
    initialX: 0,
    initialY: 0,
    lastX: 0,
    lastY: 0,
    scale: 1,
    rotate: 0,
    panX: 0,
    panY: 0,
  });

  const lastTapRef = useRef<number>(0);

  useEffect(() => {
    const el = element.current;
    if (!el) return;

    const getDistance = (touches: TouchList): number => {
      if (touches.length < 2) return 0;
      const dx = touches[0].clientX - touches[1].clientX;
      const dy = touches[0].clientY - touches[1].clientY;
      return Math.sqrt(dx * dx + dy * dy);
    };

    const getAngle = (touches: TouchList): number => {
      if (touches.length < 2) return 0;
      const dx = touches[1].clientX - touches[0].clientX;
      const dy = touches[1].clientY - touches[0].clientY;
      return Math.atan2(dy, dx) * (180 / Math.PI);
    };

    const handleTouchStart = (e: TouchEvent) => {
      const state = stateRef.current;

      if (e.touches.length === 1) {
        // Single touch - pan
        state.initialX = e.touches[0].clientX;
        state.initialY = e.touches[0].clientY;
        state.lastX = state.initialX;
        state.lastY = state.initialY;

        // Double tap detection
        const now = Date.now();
        if (now - lastTapRef.current < 300) {
          config.onDoubleTap?.();
        }
        lastTapRef.current = now;
      } else if (e.touches.length === 2) {
        // Two-finger - pinch zoom + rotate
        state.initialDistance = getDistance(e.touches);
        state.initialAngle = getAngle(e.touches);
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        // Pan
        const state = stateRef.current;
        const deltaX = e.touches[0].clientX - state.lastX;
        const deltaY = e.touches[0].clientY - state.lastY;

        state.panX += deltaX;
        state.panY += deltaY;
        state.lastX = e.touches[0].clientX;
        state.lastY = e.touches[0].clientY;

        config.onPan?.(state.panX, state.panY);
      } else if (e.touches.length === 2) {
        // Pinch zoom + rotate
        const state = stateRef.current;
        const currentDistance = getDistance(e.touches);
        const currentAngle = getAngle(e.touches);

        if (state.initialDistance > 0) {
          // Zoom: scale by ratio of distances
          const scale = currentDistance / state.initialDistance;
          state.scale = Math.max(0.5, Math.min(3, scale));
          config.onZoom?.(state.scale);
        }

        if (state.initialDistance > 0) {
          // Rotate: angle difference
          const angleDiff = currentAngle - state.initialAngle;
          state.rotate = angleDiff;
          config.onRotate?.(state.rotate);
        }
      }
    };

    const handleTouchEnd = () => {
      const state = stateRef.current;
      // Reset two-finger gestures but keep pan
      if (state.initialDistance > 0) {
        state.initialDistance = 0;
        state.initialAngle = 0;
        state.scale = 1;
        state.rotate = 0;
      }
    };

    el.addEventListener("touchstart", handleTouchStart, { passive: true });
    el.addEventListener("touchmove", handleTouchMove, { passive: true });
    el.addEventListener("touchend", handleTouchEnd, { passive: true });

    return () => {
      el.removeEventListener("touchstart", handleTouchStart);
      el.removeEventListener("touchmove", handleTouchMove);
      el.removeEventListener("touchend", handleTouchEnd);
    };
  }, [element, config]);

  return stateRef.current;
}
