import { useEffect, useState } from "react";
import type { CountStore } from "../Map/countStore";

const PAUSE_MS = 400;
const ZOOM_MS = 2500;

interface View {
  cx: number;
  cy: number;
  width: number;
}

const WORLD_VIEW: View = { cx: 405, cy: 330, width: 1090 };
const US_VIEW: View = { cx: 88, cy: 208, width: 250 };
const HEIGHT_PER_WIDTH = 520 / 1090;

const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

function getCamera(progress: number) {
  const width = US_VIEW.width * Math.pow(WORLD_VIEW.width / US_VIEW.width, progress);
  const pan = (width - US_VIEW.width) / (WORLD_VIEW.width - US_VIEW.width);
  const cx = US_VIEW.cx + (WORLD_VIEW.cx - US_VIEW.cx) * pan;
  const cy = US_VIEW.cy + (WORLD_VIEW.cy - US_VIEW.cy) * pan;
  const height = width * HEIGHT_PER_WIDTH;

  return {
    viewBox: `${cx - width / 2} ${cy - height / 2} ${width} ${height}`,
    pinScale: width / WORLD_VIEW.width,
    centerX: cx,
  };
}

export function useZoomIntro(
  store: CountStore,
  loaded: boolean,
  usTotal: number,
  total: number
) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!loaded || total === 0) return;

    let frame = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopCount = store.run(usTotal);
    let usCounted = false;

    const zoomOut = () => {
      let start: number | undefined;
      const step = (now: number) => {
        start ??= now;
        const t = Math.min((now - start) / ZOOM_MS, 1);
        setProgress(easeInOut(t));
        if (t < 1) {
          frame = requestAnimationFrame(step);
        } else {
          timer = setTimeout(() => {
            stopCount = store.run(total);
          }, PAUSE_MS);
        }
      };
      frame = requestAnimationFrame(step);
    };

    const checkCount = () => {
      if (usCounted || store.get() < usTotal) return;
      usCounted = true;
      unsubscribe();
      timer = setTimeout(zoomOut, PAUSE_MS);
    };

    const unsubscribe = store.subscribe(checkCount);
    checkCount();

    return () => {
      unsubscribe();
      stopCount();
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [store, loaded, usTotal, total]);

  return getCamera(progress);
}
