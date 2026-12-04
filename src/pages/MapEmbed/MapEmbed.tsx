// Stripped down copy of ../Map/Map.tsx for embedding on other pages.
// world map, markers and club count only
import { ComposableMap } from "react-simple-maps";
import { useCallback, useEffect, useMemo, useState, type CSSProperties } from "react";
import { useSchools } from "../Map/Locations";
import MapWorld, { UsCountLabel } from "../Map/MapWorld";
import SchoolMarkers from "../Map/SchoolMarkers";
import MapTooltip from "../Map/MapTooltip";
import ClubCount from "../Map/ClubCount";
import { createCountStore } from "../Map/countStore";
import type { RevealRule, SchoolMarker, TooltipState } from "../Map/types";
import "../Map/Map.css";
import { useZoomIntro } from "./useZoomIntro";
import DiscordButton from "./DiscordButton";

const PROJECTION_CONFIG = {
  scale: 215,
  rotate: [-10, 0, 0] as [number, number, number],
  center: [0, 14] as [number, number],
};

// how many US pins before just the number
// keep in sync with ../Map/Map.tsx
const WORLD_US_PIN_LIMIT = 200;

const isUSClub = (club: SchoolMarker) => club.region?.trim() !== "Other";

function MapEmbed() {
  const rawLocations = useSchools();

  const [loaded, setLoaded] = useState(false);
  const [tooltip, setTooltip] = useState<TooltipState>({
    location: null,
    show: false,
  });
  const [showNoLink, setShowNoLink] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setLoaded(true), 300);
    return () => clearTimeout(timer);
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

  const camera = useZoomIntro(
    countStore,
    loaded,
    usLocations.length,
    locations.length
  );

  const worldUsPinCount = Math.min(WORLD_US_PIN_LIMIT, usLocations.length);

  // international pins come after the US so they appear last
  const markers = useMemo(
    () => [...usLocations.slice(0, WORLD_US_PIN_LIMIT), ...internationalLocations],
    [usLocations, internationalLocations]
  );

  const getRevealRule = useCallback(
    (index: number): RevealRule => {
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
    [worldUsPinCount, usLocations.length]
  );

  return (
    <div className="relative flex flex-col w-full h-full">
      <div className="flex items-center justify-center p-2">
        <h1 className="m-0 text-center text-[clamp(1rem,3.5vw,2rem)] font-bold text-black drop-shadow font-cascadia pointer-events-none">
          <img
            src="/logo/GDCCLOGO_Strawberry_WithText.png"
            alt="GDCC's"
            className="inline-block align-middle mr-2 size-[clamp(3.5rem,11vw,6rem)]"
          />
          <span className="align-middle">
            Club Count Worldwide:{" "}
            <ClubCount store={countStore} cap={locations.length} />
          </span>
        </h1>
      </div>

      <div
        className="relative flex-1 min-h-0 overflow-hidden [&_.rsm-marker>*]:[scale:var(--pin-scale)]"
        style={{ "--pin-scale": camera.pinScale } as CSSProperties}
      >
        <ComposableMap
          projection="geoEqualEarth"
          projectionConfig={PROJECTION_CONFIG}
          viewBox={camera.viewBox}
          className="absolute inset-0 w-full h-full overflow-visible"
        >
          <MapWorld />
          <UsCountLabel
            store={countStore}
            usTotal={usLocations.length}
            pinLimit={WORLD_US_PIN_LIMIT}
          />

          <SchoolMarkers
            locations={markers}
            countStore={countStore}
            getRevealRule={getRevealRule}
            // no USA view to click through to, so every pin is hoverable
            passiveCount={0}
            zoom={1}
            setTooltip={setTooltip}
            setShowNoLink={setShowNoLink}
            directoryHovered={null}
          />

          <MapTooltip tooltip={tooltip} zoom={1} cx={camera.centerX} />
        </ComposableMap>
      </div>

      <DiscordButton />

      <div
        className={`
          fixed bottom-24 left-1/2 -translate-x-1/2 z-50
          bg-[var(--blackberry)] text-white px-4 py-2
          rounded-full shadow-lg pointer-events-none
          transition-all duration-300 font-cascadia
          ${showNoLink ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"}
        `}
      >
        No link yet
      </div>
    </div>
  );
}

export default MapEmbed;
