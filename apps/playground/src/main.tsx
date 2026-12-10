import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { themeFromUrl } from "./demos";

// Each theme compiles its own Tailwind stylesheet, so only the chosen theme's CSS loads (pick one with ?theme=).
void themeFromUrl()
  .stylesheet()
  .then(() =>
    createRoot(document.getElementById("root")!).render(
      <StrictMode>
        <App />
      </StrictMode>,
    ),
  );
