import { memo, type ComponentProps } from "react";
import { Geographies, Geography, Marker } from "react-simple-maps";
import { useCount, type CountStore } from "./countStore";

import worldTopology from "world-atlas/countries-110m.json";

const US_COUNTRY_ID = "840";
// who cares about antarctica hahaha
const ANTARCTICA_ID = "010";

const US_LABEL_COORDS: [number, number] = [-98.5, 39];

const BASE_CLASS = "stroke-[var(--blackberry-faded)] stroke-[0.5] outline-none";

interface Props {
  onSelectUS?: () => void;
}

function MapWorld({ onSelectUS }: Props) {
  return (
    <Geographies
      geography={worldTopology as unknown as ComponentProps<typeof Geographies>["geography"]}
    >
      {({ geographies }) =>
        geographies
          .filter((geo) => String(geo.id) !== ANTARCTICA_ID)
          .map((geo) => {
            const isUS = String(geo.id) === US_COUNTRY_ID;
            return (
              <Geography
                key={geo.rsmKey}
                geography={geo}
                vectorEffect="non-scaling-stroke"
                onClick={isUS ? onSelectUS : undefined}
                tabIndex={-1}
                className={`${BASE_CLASS} ${
                  !isUS
                    ? "fill-gray-200 pointer-events-none"
                    : onSelectUS
                      ? "clickable cursor-pointer fill-gray-300 hover:fill-gray-400"
                      : "fill-gray-300 pointer-events-none"
                }`}
              />
            );
          })
      }
    </Geographies>
  );
}

// this is separate from MapWorld so the count-up doesnt constantly re-render every country
export function UsCountLabel({
  store,
  usTotal,
  pinLimit,
}: {
  store: CountStore;
  usTotal: number;
  pinLimit: number;
}) {
  const count = useCount(store, (c) => Math.min(c, usTotal));
  // takes over from the preview pins once the count passes them
  const visible = usTotal > pinLimit && count > pinLimit;

  return (
    <Marker coordinates={US_LABEL_COORDS} style={{ pointerEvents: "none" }}>
      <text
        textAnchor="middle"
        dominantBaseline="central"
        className={`font-cascadia font-bold fill-black text-[28px] pointer-events-none transition-opacity duration-500 ${
          visible ? "opacity-100" : "opacity-0"
        }`}
      >
        {count}
      </text>
    </Marker>
  );
}

export default memo(MapWorld);
