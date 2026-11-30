import { useCount, type CountStore } from "./countStore";

function ClubCount({ store, cap }: { store: CountStore; cap: number }) {
  const count = useCount(store, (c) => Math.min(c, cap));
  const finished = cap > 0 && count >= cap;

  return (
    <span className={`inline-block ${finished ? "club-count-pulse" : ""}`}>
      {count}
    </span>
  );
}

export default ClubCount;
