// Entry point: the modules in their order. scripts/build-frontend.mjs (scripts/bundle.mjs) concatenates them in this
// order into the single module the integration serves.
import "./core.js";
import "./icons.js";
import "./ink.js";
import "./art.js";
import "./plan.js";
import "./fold.js";
import "./widgets.js";
import "./tabs.js";
import "./styles.js";
import "./panel.js";
// The assembled module's own exports (the other `export`s only join the modules)
export { CARE_PANEL_VERSION, CP_EN, cpClock, cpHomeDay, cpMinutes, cpWhen } from "./core.js";
export { cpPlaces } from "./plan.js";
export { cpOdd } from "./tabs.js";
export { CarePanel } from "./panel.js";
