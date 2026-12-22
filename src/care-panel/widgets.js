// ── The pieces every tab is made of ──
import { cpEsc, cpTe } from "./core.js";
import { CP_PATHS } from "./icons.js";

export const cpIcon = (name, size = 20) => `<svg class="i" width="${size}" height="${size}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${CP_PATHS[name]}"/></svg>`;
/** A round tinted icon. */
export const cpDot = (name, tone, size = 36) => `<span class="ico t-${tone}" style="width:${size}px;height:${size}px">${cpIcon(name, Math.round(size * 0.55))}</span>`;
/** An outlined button; `data` becomes its data-* attributes, the action read by the panel. */
export const cpBtn = (label, icon, data, { on = false, wide = true } = {}) =>
  `<button class="btn${on ? " on" : ""}${wide ? "" : " round"}"${on ? ' aria-pressed="true"' : ""}${Object.entries(data).map(([k, v]) => ` data-${k}="${cpEsc(typeof v === "object" ? JSON.stringify(v) : v)}"`).join("")}${wide ? "" : ` aria-label="${cpEsc(label)}" title="${cpEsc(label)}"`}>${icon ? cpIcon(icon, 16) : ""}${wide ? cpEsc(label) : ""}</button>`;
export const cpCard = (title, note, body, cls = "") => `<div class="card ${cls}">${title ? `<h2 class="h"><b>${cpEsc(title)}</b>${note ? `<span>${note}</span>` : ""}</h2>` : ""}${body}</div>`;
/** A line of a card: icon, name, state, what ends it. */
export const cpRow = (icon, tone, name, sub, end = "") => `<div class="row">${icon ? cpDot(icon, tone, 32) : ""}<div class="g"><div class="n">${cpEsc(name)}</div>${sub ? `<div class="s t-${tone}">${sub}</div>` : ""}</div>${end}</div>`;
export const cpRows = (rows) => `<div class="rows">${rows.filter(Boolean).join("")}</div>`;
/** A figure: its label, its value and its unit. */
export const cpFig = (label, value, tone = "") => `<div class="fig"><span>${cpEsc(label)}</span><b${tone ? ` class="t-${tone}"` : ""}>${cpEsc(value)}</b></div>`;
export const cpFigs = (figs) => {
  const list = figs.filter(Boolean);
  return list.length ? `<div class="figs">${list.join("")}</div>` : "";
};
export const cpStepper = (value, data, less, more) => `<span class="step">${cpBtn(less, "minus", { ...data, by: -1 }, { wide: false })}<b>${cpEsc(value)}</b>${cpBtn(more, "plus", { ...data, by: 1 }, { wide: false })}</span>`;
export const cpSwitch = (on, label, data) => `<button class="sw${on ? " on" : ""}" role="switch" aria-checked="${!!on}" aria-label="${cpEsc(label)}"${Object.entries(data).map(([k, v]) => ` data-${k}="${cpEsc(typeof v === "object" ? JSON.stringify(v) : v)}"`).join("")}><i></i></button>`;
export const cpEmpty = (key) => `<p class="empty">${cpTe(key)}</p>`;

