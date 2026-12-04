import { useSyncExternalStore } from "react";

const TICK_MS = 100;

//club count is outside React state so a tick doesn't re-render the map
export function createCountStore() {
  let count = 0;
  const listeners = new Set<() => void>();

  return {
    get: () => count,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    run: (target: number) => {
      const timer = setInterval(() => {
        if (count >= target) {
          clearInterval(timer);
          return;
        }
        count += 1;
        listeners.forEach((listener) => listener());
      }, TICK_MS);
      return () => clearInterval(timer);
    },
  };
}

export type CountStore = ReturnType<typeof createCountStore>;

// return a primitive so unchanged results can b skipped
export function useCount<T extends number | boolean>(
  store: CountStore,
  select: (count: number) => T
) {
  return useSyncExternalStore(store.subscribe, () => select(store.get()));
}
