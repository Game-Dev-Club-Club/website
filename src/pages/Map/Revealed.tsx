import { useState, type ReactNode } from "react";
import { useCount, type CountStore } from "./countStore";
import type { RevealRule } from "./types";

interface Props {
  store: CountStore;
  rule: RevealRule;
  // animate is false for anything already counted when it first rendered
  children: (visible: boolean, animate: boolean) => ReactNode;
}

function Revealed({ store, rule, children }: Props) {
  const visible = useCount(
    store,
    (count) => count >= rule.showAt && count < rule.hideAt
  );
  const [visibleAtMount] = useState(visible);
  return children(visible, visible && !visibleAtMount);
}

export default Revealed;
