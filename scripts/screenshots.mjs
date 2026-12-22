// Renders the sidebar panel with mock data (scripts/mock-states.mjs) and saves the README screenshots.
// Usage: npm run screenshots (CHROMIUM_PATH=/path/to/chrome to use an installed browser)
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { alertInventory, alertStates, inventory, mockWS, NOW, states } from "./mock-states.mjs";
import { writeIfChanged } from "./screenshot-write.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const frontend = `${root}custom_components/care_panel/frontend/`;
// The panel is an ES module served from a fake origin whose /care_panel/ files come from the repository.
const ORIGIN = "http://ha.test";

const THEMES = {
  light: {
    "--primary-background-color": "#eef1f5",
    "--secondary-background-color": "#ececec",
    "--card-background-color": "#ffffff",
    "--primary-text-color": "#1f2328",
    "--secondary-text-color": "#5b6470",
    "--divider-color": "rgba(0,0,0,.12)",
  },
  dark: {
    "--primary-background-color": "#111111",
    "--secondary-background-color": "#282828",
    "--card-background-color": "#1c1c1c",
    "--primary-text-color": "#e1e1e1",
    "--secondary-text-color": "#a0a6b2",
    "--divider-color": "rgba(225,225,225,.14)",
  },
};

// Every capture, light and dark: each tab at a desktop width, an alert, and both on a phone
const TABS = ["panel-today", "panel-home", "panel-trends", "panel-medication", "panel-contacts", "panel-settings"];
const SCENES = { calm: [states, inventory], alert: [alertStates, alertInventory] };
export const shots = [
  ...TABS.map((file) => ({ file, tab: file.slice(6), width: 1280 })),
  { file: "panel-alert", tab: "today", width: 1280, scene: "alert" },
  { file: "panel-phone", tab: "today", width: 390 },
  { file: "panel-phone-alert", tab: "today", width: 390, scene: "alert" },
].flatMap((s) => [
  { ...s, theme: "light" },
  { ...s, file: `${s.file}-dark`, theme: "dark" },
]);

// The animations: the top bar calm and in an alert, and the halo of the last movement on the plan
const GIF_MS = 3000;
const GIF_FPS = 15;
export const gifs = [
  { file: "banner-calm", tab: "today", width: 1280, part: ".banner" },
  { file: "banner-alert", tab: "today", width: 1280, scene: "alert", part: ".banner" },
  { file: "plan-here", tab: "today", width: 1280, part: '[data-b="plan"]' },
].flatMap((s) => [
  { ...s, theme: "light" },
  { ...s, file: `${s.file}-dark`, theme: "dark" },
]);

const pageHtml = (theme, width) => `<!doctype html><html><head><meta charset="utf-8">
<style>
  :root { --primary-color: #03a9f4; ${Object.entries(THEMES[theme])
    .map(([k, v]) => `${k}:${v};`)
    .join("")} }
  body { margin: 0; background: var(--primary-background-color); color: var(--primary-text-color);
         font-family: Roboto, "Segoe UI", Helvetica, Arial, sans-serif; width: ${width}px; }
</style></head><body><div id="root"></div></body></html>`;

// --disable-partial-raster: a repaint redraws whole tiles. With partial raster, only the changed area of a tile is
// redrawn over its previous content, so anti-aliased edges depended on the frames drawn before (CI timing).
const browser = await chromium.launch({ args: ["--disable-partial-raster"], ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });

async function open(s) {
  const page = await browser.newPage({ timezoneId: "Europe/Paris", deviceScaleFactor: 2, viewport: { width: s.width, height: 900 } });
  await page.clock.setFixedTime(NOW);
  page.on("pageerror", (err) => console.error(`${s.file}: ${err.message}`));
  await page.route(`${ORIGIN}/**`, (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.startsWith("/care_panel/") && path.endsWith(".js"))
      return route.fulfill({ contentType: "text/javascript", body: readFileSync(`${frontend}${path.slice("/care_panel/".length)}`, "utf8") });
    if (path.startsWith("/care_panel/i18n/")) return route.fulfill({ status: 404, body: "" });
    return route.fulfill({ contentType: "text/html", body: pageHtml(s.theme, s.width) });
  });
  await page.goto(`${ORIGIN}/`);
  await page.addScriptTag({ url: "/care_panel/care-panel.js", type: "module" });
  const [scene, inv] = SCENES[s.scene || "calm"];
  await page.exposeFunction("mockWS", (msg) => mockWS(msg, inv));
  await page.evaluate(
    async ({ s, states }) => {
      const hass = {
        states,
        language: "en",
        locale: { language: "en", time_format: "24", first_weekday: "monday" },
        user: { is_admin: true },
        config: { time_zone: "Europe/Paris" },
        themes: { darkMode: s.theme === "dark" },
        callWS: (msg) => window.mockWS(msg),
        callService: async () => {},
      };
      await customElements.whenDefined("care-panel");
      const el = document.createElement("care-panel");
      el.panel = { url_path: "care", config: { version: "test" } };
      el.route = { path: `/${s.tab}` };
      el.hass = hass;
      document.getElementById("root").appendChild(el);
    },
    { s, states: scene },
  );
  await page.waitForTimeout(800);
  // The SVG animations stopped on one picture (animations: "disabled" only covers the CSS ones)
  await page.evaluate(() => {
    for (const svg of document.querySelector("care-panel").shadowRoot.querySelectorAll("svg")) {
      svg.pauseAnimations();
      svg.setCurrentTime(1);
    }
  });
  return page;
}

const only = process.argv.slice(2);
const out = process.env.SHOTS_DIR || `${root}screenshots/`;
for (const s of shots.filter((x) => !only.length || only.includes(x.file))) {
  const page = await open(s);
  const box = await page.locator("#root").boundingBox();
  const png = await page.screenshot({ fullPage: true, clip: { x: 0, y: 0, width: s.width, height: Math.ceil(box.height) }, animations: "disabled" });
  // Rewritten only when the pixels change: an identical picture never shows up as a modified file.
  const written = writeIfChanged(`${out}${s.file}.png`, png);
  console.log(`screenshots/${s.file}.png${written ? "" : " (unchanged)"}`);
  await page.close();
}

// Each CSS animation goes through whole cycles of its own in GIF_MS, set frame by frame (never the clock): it loops
// without a jump, and every run gives the same frames.
const frame = (page, part) =>
  page.evaluate(
    ({ part, ms }) => {
      for (const a of document.querySelector("care-panel").shadowRoot.getAnimations()) {
        a.pause();
        const d = a.effect.getComputedTiming().duration;
        a.currentTime = part * Math.max(1, Math.round(ms / d)) * d;
      }
    },
    { part, ms: GIF_MS },
  );

for (const s of gifs.filter((x) => !only.length || only.includes(x.file))) {
  const page = await open(s);
  const clip = await page.locator(`care-panel ${s.part}`).first().boundingBox();
  const dir = mkdtempSync(join(tmpdir(), "care-"));
  const frames = Math.round((GIF_MS / 1000) * GIF_FPS);
  for (let i = 0; i < frames; i++) {
    await frame(page, i / frames);
    writeFileSync(join(dir, `${String(i).padStart(3, "0")}.png`), await page.screenshot({ clip, animations: "allow" }));
  }
  const gif = join(dir, "out.gif");
  const filter = `scale=${Math.min(1200, Math.round(clip.width * 2))}:-1:flags=lanczos,split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=none`;
  execFileSync("ffmpeg", ["-loglevel", "error", "-framerate", String(GIF_FPS), "-i", join(dir, "%03d.png"), "-vf", filter, "-fflags", "+bitexact", "-flags:v", "+bitexact", "-loop", "0", gif]);
  const written = writeIfChanged(`${out}${s.file}.gif`, readFileSync(gif));
  console.log(`screenshots/${s.file}.gif${written ? "" : " (unchanged)"}`);
  rmSync(dir, { recursive: true, force: true });
  await page.close();
}

await browser.close();
