import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { themeFromUrl } from "./demos";
import { markStageLayers } from "./gallery/stage";

// Each theme compiles its own Tailwind stylesheet, so only the chosen theme's CSS loads (pick one with ?theme=). The
// shell is Porcelain in every theme; a theme with its own look adds it scoped to the preview stages (gallery/stage.ts).
const theme = themeFromUrl();
const stage = async () => {
  if (theme.id === "glass") await import("virtual:kiln-stage/glass.css");
};

void theme
  .stylesheet()
  .then(stage)
  .then(() => {
    if (theme.id !== "porcelain") markStageLayers();
    createRoot(document.getElementById("root")!).render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  });
