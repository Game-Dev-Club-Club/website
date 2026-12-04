import { useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { subscribeZoom } from "./pages/Map/zoomStore";
import { loadSavedMode, subscribeMapMode } from "./pages/Map/modeStore";
import type { MapMode } from "./pages/Map/MapModeToggle";
import "./pages/Map/Map.css";

export default function GlobalHUD() {
  const location = useLocation();
  const isMap = location.pathname === "/map";
  const isContact = location.pathname === "/contact-us";

  const [zoomK, setZoomK] = useState(1);
  const [mapMode, setMapMode] = useState<MapMode>(loadSavedMode);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    return subscribeMapMode(setMapMode);
  }, []);

  useEffect(() => {
    return subscribeZoom(setZoomK);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 768px)");
    setIsMobile(mq.matches);
    const handleChange = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener("change", handleChange);
    return () => mq.removeEventListener("change", handleChange);
  }, []);

  if (isContact) {
    return (
      <div
        className="
          fixed top-[calc(1.5rem+env(safe-area-inset-top))] right-[calc(1.5rem+env(safe-area-inset-right))] z-50
          text-right
          pointer-events-none
        "
      >
        <h1 className="text-2xl font-bold text-black drop-shadow font-hiruko">
          Get In Touch
        </h1>

        {!isMobile && (
          <p className="text-sm text-black/80 max-w-xs font-cascadia">
            Click the sun to send us a message, or click a planet to jump to that platform.
          </p>
        )}

        {isMobile && (
          <p className="text-xs retro-pixel-text text-black/80 max-w-40 font-cascadia">
            Tap an icon to visit us, or send a message below.
          </p>
        )}
      </div>
    );
  }

  if (!isMap) return null;

  return (
    <div
      className={`
        fixed
        top-[calc(1.5rem+env(safe-area-inset-top))]
        right-0
        bottom-[calc(4.75rem+env(safe-area-inset-bottom))]
        z-50
        flex flex-col items-stretch gap-2
        w-full max-w-xs
        text-right
        transition-all duration-500 ease-out
        pointer-events-none
        ${zoomK !== 1
          ? "opacity-0 translate-y-2"
          : "opacity-100 translate-y-0"
        }
      `}
    >
      <div className="shrink-0 pr-[calc(1.5rem+env(safe-area-inset-right))]">
        <h1 className="text-2xl font-bold text-black drop-shadow font-hiruko">
          Game Dev Clubs
        </h1>

        {!isMobile && (
          <>
            <p className="text-sm text-black/80 max-w-xs font-cascadia">
              Hover over pins for info about a game dev club. Click to visit their site!
            </p>

            <p className="text-sm text-black/80 max-w-xs font-cascadia">
              {mapMode === "usa"
                ? "Click a state to zoom in, and click again to zoom out."
                : "Click the US to see its clubs."}
            </p>
          </>
        )}

        {isMobile && (
          <p className="text-xs retro-pixel-text text-black/80 max-w-40 font-cascadia ml-auto">
            Tap a pin for info, tap again to visit.{" "}
            {mapMode === "usa" ? "Tap a state to zoom." : "Tap the US to see its clubs."}
          </p>
        )}
      </div>
    </div>
  );
}