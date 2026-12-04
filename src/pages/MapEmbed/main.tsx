import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../../index.css";
import MapEmbed from "./MapEmbed";

createRoot(document.getElementById("embed-root")!).render(
  <StrictMode>
    <div className="fixed inset-0 -z-10 diagonal-bg" />
    <div className="fixed inset-0 overflow-hidden">
      <MapEmbed />
    </div>
    <div className="fixed inset-0 z-100 border-2 border-solid border-[#EA5C5C] pointer-events-none" />
  </StrictMode>,
);
