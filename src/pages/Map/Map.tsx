import { ComposableMap } from "react-simple-maps";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSchools } from "./Locations";
import MapStates from "./MapStates";
import MapWorld, { UsCountLabel } from "./MapWorld";
import MapModeToggle, { type MapMode } from "./MapModeToggle";
import SchoolMarkers from "./SchoolMarkers";
import MapTooltip from "./MapTooltip";
import type { RevealRule, SchoolMarker, TooltipState, ZoomParams } from "./types";
import { createCountStore } from "./countStore";
import ClubCount from "./ClubCount";
import { setZoomK } from "./zoomStore";
import { loadSavedMode, saveMode, setMapMode } from "./modeStore";
import { MapDirectory } from "./MapDirectory";
import "./Map.css";

const DEFAULT_VIEWBOX = { x: 0, y: 0, width: 800, height: 600 };

const MAP_VIEWS = {
  // geoAlbersUsa can only project US coordinates (it includes Alaska/Hawaii insets)
  usa: { projection: "geoAlbersUsa" as const, projectionConfig: {}, viewBox: "0 120 800 400" },
  world: {
    projection: "geoEqualEarth" as const,
    projectionConfig: { scale: 215, rotate: [-10, 0, 0] as [number, number, number], center: [0, 14] as [number, number] },
    viewBox: "0 100 800 400",
  },
};

const FADE_MS = 250;
// how many US pins before just the number
// IMPORTANT IMPORTANT
const WORLD_US_PIN_LIMIT = 106;

const isUSClub = (club: SchoolMarker) => club.region?.trim() !== "Other";

function Map() {
  const rawLocations = useSchools();

  const [loaded, setLoaded] = useState(false);
  const [tooltip, setTooltip] = useState<TooltipState>({
    location: null,
    show: false,
  });

  // targetMode is what the toggle shows; mode is what's on screen. They differ while fading out.
  const [targetMode, setTargetMode] = useState<MapMode>(loadSavedMode);
  const [mode, setMode] = useState<MapMode>(targetMode);
  const isSwitching = targetMode !== mode;
  const [showNoLink, setShowNoLink] = useState(false);
  const [zoomStage, setZoomStage] = useState(0);
  const [activeState, setActiveState] = useState<string | null>(null);
  const [directoryHovered, setDirectoryHovered] = useState<SchoolMarker | null>(null);

  const wrapperRef = useRef<HTMLDivElement>(null);

  const [zoomParams, setZoomParams] = useState({
    x: 0,
    y: 0,
    k: 1,
    cx: DEFAULT_VIEWBOX.width / 2, // <-- Track the SVG center X
  });

  const [isAnimating, setIsAnimating] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() =>
    window.matchMedia("(min-width: 768px)").matches
  );
  
  useEffect(() => {
    const timer = setTimeout(() => setLoaded(true), 300);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const handleChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    mq.addEventListener("change", handleChange);
    return () => mq.removeEventListener("change", handleChange);
  }, []);

  const locations = useMemo<SchoolMarker[]>(
    () =>
      rawLocations
        .filter((row) => row.Status?.trim() === "In The Discord")
        .map((row, index) => ({
          id: index,
          name: row["Club Name"]?.trim() || `${row.School} Game Dev Club`,
          description: row.School,
          coordinates: row.coordinates,
          link: row["Club Link"],
          region: row.Region
        }))
        .filter((l) => l.coordinates[0] !== 0 || l.coordinates[1] !== 0),
    [rawLocations]
  );

  const usLocations = useMemo(() => locations.filter(isUSClub), [locations]);
  const internationalLocations = useMemo(
    () => locations.filter((l) => !isUSClub(l)),
    [locations]
  );

  // EPIC COUNTING ANIMATION
  const [countStore] = useState(createCountStore);

  useEffect(() => {
    if (!loaded) return;
    return countStore.run(locations.length);
  }, [countStore, loaded, locations.length]);

  const worldUsPinCount = Math.min(WORLD_US_PIN_LIMIT, usLocations.length);

  // international pins come after the US so they appear last
  const worldMarkers = useMemo(
    () => [...usLocations.slice(0, WORLD_US_PIN_LIMIT), ...internationalLocations],
    [usLocations, internationalLocations]
  );

  const getRevealRule = useCallback(
    (index: number): RevealRule => {
      // in USA view, each pin is tied to its place in the count
      if (mode === "usa") return { showAt: index + 1, hideAt: Infinity };

      if (index < worldUsPinCount) {
        const fallsBack = usLocations.length > WORLD_US_PIN_LIMIT;
        return {
          showAt: index + 1,
          hideAt: fallsBack ? WORLD_US_PIN_LIMIT + 1 : Infinity,
        };
      }

      const intlIndex = index - worldUsPinCount;
      return { showAt: usLocations.length + intlIndex + 1, hideAt: Infinity };
    },
    [mode, worldUsPinCount, usLocations.length]
  );

  const handleTransitionEnd = useCallback(
    (e: React.TransitionEvent<HTMLDivElement>) => {
      if (e.target !== e.currentTarget) return;
      if (e.propertyName !== "transform") return;
      setIsAnimating(false);
    },
    []
  );

  const zoomTo = useCallback((target: ZoomParams["viewBox"]) => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const intrinsicWidth = wrapper.clientWidth;
    const intrinsicHeight = wrapper.clientHeight;

    const k = DEFAULT_VIEWBOX.width / target.width;

    const centerX = target.x + target.width / 2;
    const centerY = target.y + target.height / 2;

    const cxPx = (centerX / DEFAULT_VIEWBOX.width) * intrinsicWidth;
    const cyPx = (centerY / DEFAULT_VIEWBOX.height) * intrinsicHeight;

    const tx = intrinsicWidth / 2 - cxPx * k;
    const ty = intrinsicHeight / 2 - cyPx * k;

    setIsAnimating(true);

    setZoomParams({
      x: tx,
      y: ty,
      k: k,
      cx: centerX, // <-- Update visible center X
    });
  }, []);

  useEffect(() => {
    setZoomK(zoomParams.k);
  }, [zoomParams.k]);

  const resetZoom = () => {
    sessionStorage.setItem("skipMapLoad", "true");
    setActiveState(null);
    setZoomStage(0);
    setZoomParams({
      x: 0,
      y: 0,
      k: 1,
      cx: DEFAULT_VIEWBOX.width / 2,
    });
  };

  useEffect(() => {
    if (!isSwitching) return;
    const swapTimer = setTimeout(() => {
      setMode(targetMode);
      setActiveState(null);
      setZoomStage(0);
      setIsAnimating(false);
      setZoomParams({ x: 0, y: 0, k: 1, cx: DEFAULT_VIEWBOX.width / 2 });
      setTooltip({ location: null, show: false });
      setDirectoryHovered(null);
    }, FADE_MS);
    return () => clearTimeout(swapTimer);
  }, [isSwitching, targetMode]);

  useEffect(() => {
    setMapMode(mode);
  }, [mode]);

  // remember the last chosen
  useEffect(() => {
    saveMode(targetMode);
  }, [targetMode]);

  const showUSA = useCallback(() => setTargetMode("usa"), []);

  const view = MAP_VIEWS[mode];
  // ah mobile
  const projectionConfig =
    mode === "world" && !isDesktop
      ? { ...view.projectionConfig, scale: 165 }
      : view.projectionConfig;

  return (
    <div>
      <MapModeToggle mode={targetMode} onChange={setTargetMode} />
      <div className="mt-0 md:mt-[calc(5rem-10vh)] h-[50vh] relative w-screen overflow-visible rounded-xl flex items-center justify-center flex-row">
        <div className="w-[90vw] md:w-[50vw] max-w-6xl aspect-[4/3] relative overflow-visible rounded-xl ml-auto mr-auto">
          <div
            className={`absolute inset-0 transition-opacity ease-in-out motion-reduce:transition-none ${
              isSwitching ? "opacity-0 pointer-events-none" : "opacity-100"
            }`}
            style={{ transitionDuration: `${FADE_MS}ms` }}
          >
            <h1 className="text-2xl font-bold text-black drop-shadow font-cascadia block text-center absolute left-1/2 -translate-x-1/2 z-10 pointer-events-none bottom-full w-full md:whitespace-nowrap md:bottom-auto md:top-0 md:mb-0">
              GDCC's Club Count {mode === "usa" ? "in the US" : "Worldwide"}:{" "}
              <ClubCount
                store={countStore}
                cap={mode === "usa" ? usLocations.length : locations.length}
              />
            </h1>
            {/* keyed by mode so switching views starts fresh, without animating the old zoom */}
            <div
              key={mode}
              ref={wrapperRef}
              className="absolute inset-0 w-full h-full"
              onTransitionEnd={handleTransitionEnd}
              style={{
                transform: `translate3d(${zoomParams.x}px, ${zoomParams.y}px, 0) scale3d(${zoomParams.k}, ${zoomParams.k}, 1)`,
                transition: "transform 800ms cubic-bezier(0.22, 1, 0.36, 1)",
                transformOrigin: "0 0",
                willChange: isAnimating ? "transform" : "auto",
              }}
            >
              <ComposableMap
                projection={view.projection}
                projectionConfig={projectionConfig}
                viewBox={view.viewBox}
                className="w-full h-full overflow-visible"
                onClick={() => {
                  if (activeState === null) return;
                  resetZoom();
                }}
              >
                {mode === "world" ? (
                  <>
                    <MapWorld onSelectUS={showUSA} />
                    <UsCountLabel
                      store={countStore}
                      usTotal={usLocations.length}
                      pinLimit={WORLD_US_PIN_LIMIT}
                    />
                  </>
                ) : (
                  <MapStates
                    activeState={activeState}
                    setActiveState={setActiveState}
                    zoomStage={zoomStage}
                    setZoomStage={setZoomStage}
                    zoomTo={zoomTo}
                    resetZoom={resetZoom}
                  />
                )}

                <SchoolMarkers
                  locations={mode === "usa" ? usLocations : worldMarkers}
                  countStore={countStore}
                  getRevealRule={getRevealRule}
                  // the US preview pins let clicks through to the country underneath
                  passiveCount={mode === "world" ? worldUsPinCount : 0}
                  zoom={zoomParams.k}
                  setTooltip={setTooltip}
                  setShowNoLink={setShowNoLink}
                  directoryHovered={directoryHovered}
                />

                {/* Pass cx down to the tooltip */}
                <MapTooltip
                  tooltip={tooltip}
                  zoom={zoomParams.k}
                  cx={zoomParams.cx}
                />
              </ComposableMap>
            </div>
          </div>
        </div>
        {
          isDesktop && (
            < div
              className="
            overflow-y-auto max-h-[40vh] map-club-list-scroll right-0 max-w-[40vh]
            ml-auto
            w-[50vw]
          "
            >
              <MapDirectory locations={locations} setHovered={setDirectoryHovered} />
            </div>)
        }
        {!isDesktop && (
          <div
            className="
            md:hidden fixed z-40 overflow-y-auto max-h-50 map-club-list-scroll
            bottom-[calc(4.75rem+env(safe-area-inset-bottom))]
            left-[calc(1.5rem+env(safe-area-inset-left))]
            right-[calc(1.5rem+env(safe-area-inset-right))]
          "
          >
            <MapDirectory locations={locations} setHovered={setDirectoryHovered} />
          </div>
        )}
        <div
          className={`
          fixed top-8 left-1/2 -translate-x-1/2 z-50
          bg-[var(--blackberry)] text-white px-4 py-2
          rounded-full shadow-lg pointer-events-none
          transition-all duration-300 font-cascadia
          ${showNoLink ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-2"}
        `}
        >
          No link yet
        </div>
      </div>
    </div>
  );
}

export default Map;