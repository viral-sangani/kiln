import "./styles/site.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { followLinks } from "./gallery/navigate";
import { movedTo } from "./gallery/route";
import { markStageLayers } from "./gallery/stage";

// Links from before the site had real pages ("/?theme=glass#/charts/line-chart") go to the page's address first.
const moved = movedTo(location);
if (moved) history.replaceState(null, "", moved);

markStageLayers();
followLinks();
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
