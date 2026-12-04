// same pattern as zoomStore
import type { MapMode } from "./MapModeToggle";

const STORAGE_KEY = "mapMode";

//storage can be blocked (private windows)
export function loadSavedMode(): MapMode {
    try {
        return localStorage.getItem(STORAGE_KEY) === "usa" ? "usa" : "world";
    } catch {
        return "world";
    }
}

export function saveMode(v: MapMode) {
    try {
        localStorage.setItem(STORAGE_KEY, v);
    } catch {
        // not being able to save is fine
    }
}

let mapMode: MapMode = loadSavedMode();
let listeners: ((v: MapMode) => void)[] = [];

export function setMapMode(v: MapMode) {
    mapMode = v;
    listeners.forEach(fn => fn(v));
}

export function subscribeMapMode(fn: (v: MapMode) => void) {
    listeners.push(fn);
    fn(mapMode);

    return () => {
        listeners = listeners.filter(l => l !== fn);
    };
}
