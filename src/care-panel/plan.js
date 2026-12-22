// ── The plan ──
// The rooms side by side, as large as what they are, each with its furniture and its last movement; the person where
// they were last seen. The rooms come from the areas: the plan is drawn, it is not the real one.
import { cpEsc, cpT } from "./core.js";
import { CP_PATHS } from "./icons.js";

const CP_SIZE = { living: 1.6, kitchen: 1.25, bedroom: 1.15, hall: 0.9, bathroom: 0.8, other: 1 };
const CP_ORDER = ["bedroom", "bathroom", "kitchen", "living", "other", "hall"];
const CP_COLOR = { bedroom: "violet", bathroom: "cold", kitchen: "good", living: "info", hall: "warn", other: "idle" };
const F = 'fill="var(--cp-card)" stroke="var(--cp-muted)" stroke-width="1.2"';

// Furniture against the foot of a room of w × h
const CP_FURNITURE = {
  bedroom: (_w, h) => `<rect x="12" y="${h - 56}" width="70" height="46" rx="4" ${F}/><rect x="16" y="${h - 51}" width="16" height="36" rx="4" ${F}/><path d="M44 ${h - 56}V${h - 10}" stroke="var(--cp-muted)"/>`,
  bathroom: (w, h) => `<rect x="${w - 48}" y="${h - 48}" width="38" height="38" rx="8" ${F}/><circle cx="20" cy="${h - 24}" r="8.500" ${F}/>`,
  kitchen: (w, h) => `<rect x="10" y="${h - 28}" width="${Math.min(110, w - 60)}" height="18" ${F}/><circle cx="24" cy="${h - 19}" r="4.500" ${F}/><circle cx="38" cy="${h - 19}" r="4.500" ${F}/><circle cx="${w - 26}" cy="${h - 30}" r="13" ${F}/>`,
  living: (w, h) => `<rect x="14" y="${h - 34}" width="92" height="22" rx="6" ${F}/><rect x="34" y="${h - 58}" width="50" height="15" rx="3" ${F}/><rect x="${Math.min(w - 44, 126)}" y="${h - 50}" width="30" height="30" rx="8" ${F}/>`,
  hall: (w, h) => `<rect x="${w - 70}" y="${h - 20}" width="56" height="9" ${F}/>`,
  other: (_w, h) => `<rect x="14" y="${h - 36}" width="44" height="24" rx="4" ${F}/>`,
};

/** The places of the rooms: rows of three at most, the width shared by their sizes. */
export const cpPlaces = (rooms, W = 460) => {
  const list = [...rooms].sort((a, b) => CP_ORDER.indexOf(a.type) - CP_ORDER.indexOf(b.type));
  const rows = Math.max(1, Math.ceil(list.length / 3));
  const out = [];
  for (let r = 0, at = 0; r < rows; r++) {
    const n = Math.ceil((list.length - at) / (rows - r));
    const row = list.slice(at, at + n);
    at += n;
    const total = row.reduce((a, x) => a + (CP_SIZE[x.type] || 1), 0);
    let x = 4;
    for (const room of row) {
      const w = ((W - 8) * (CP_SIZE[room.type] || 1)) / total;
      out.push({ room, x, y: 4 + r * 118, w, h: 118 });
      x += w;
    }
  }
  return { places: out, height: rows * 118 + 8 };
};

/** `seen(room)` gives its last movement in words, `fresh(room)` from 0 to 1. */
export const cpPlanSvg = (rooms, here, { alert, seen, fresh, outside }) => {
  const { places, height } = cpPlaces(rooms);
  const rects = places
    .map(({ room, x, y, w, h }) => {
      const c = `var(--cp-${CP_COLOR[room.type] || "idle"})`;
      const o = room.id === here && !outside ? 0.32 : 0.08 + 0.14 * fresh(room);
      const max = Math.max(4, Math.floor((w - 20) / 7));
      const name = room.name.length > max ? `${room.name.slice(0, max - 1)}…` : room.name;
      return `<g transform="translate(${x.toFixed(1)} ${y})"><title>${cpEsc(`${room.name}: ${seen(room)}`)}</title><rect width="${w.toFixed(1)}" height="${h}" fill="${c}" fill-opacity="${o.toFixed(2)}" stroke="var(--cp-muted)" stroke-width="2.500"/>${(CP_FURNITURE[room.type] || CP_FURNITURE.other)(w, h)}<text x="10" y="20" class="rn">${cpEsc(name)}</text><text x="10" y="35">${cpEsc(seen(room))}</text></g>`;
    })
    .join("");
  const spot = outside ? null : places.find((p) => p.room.id === here);
  const tone = `var(--cp-${alert ? "bad" : "good"})`;
  const [cx, cy] = spot ? [spot.x + spot.w - 24, spot.y + 52] : [0, 0];
  const who = spot
    ? `<circle class="cp-here" cx="${cx.toFixed(1)}" cy="${cy}" r="17" fill="${tone}" opacity=".22"/><circle cx="${cx.toFixed(1)}" cy="${cy}" r="12" fill="${tone}" stroke="var(--cp-card)" stroke-width="2.500"/><path d="${CP_PATHS.account}" fill="var(--cp-card)" transform="translate(${(cx - 8).toFixed(1)} ${cy - 8.5}) scale(.67)"/>`
    : "";
  return `<svg class="plan" viewBox="0 0 460 ${height}" role="img" aria-label="${cpEsc(cpT("plan"))}">${rects}${who}</svg>`;
};
