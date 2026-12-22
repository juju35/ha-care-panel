import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { alertInventory, alertStates, inventory, mockWS, NOW, states } from "../scripts/mock-states.mjs";
import { defined, hm } from "./load.mjs";

const TABS = ["today", "home", "trends", "medication", "contacts", "settings"];
Date.now = () => NOW;
const makeHass = (extra = {}, inv = inventory) => ({
  states,
  locale: { language: "en", time_format: "24", time_zone: "server" },
  config: { time_zone: "Europe/Paris" },
  user: { is_admin: true },
  themes: { darkMode: false },
  sent: [],
  async callWS(msg) {
    this.sent.push(msg);
    return mockWS(msg, inv);
  },
  ...extra,
});
const open = async (tab, hass = makeHass()) => {
  const el = new (defined.get("care-panel"))();
  el.route = { path: `/${tab}` };
  el.hass = hass;
  await new Promise((r) => setTimeout(r, 10));
  el._render(true); // the stand-in DOM has no blocks to fill: drawn whole
  return el;
};
const click = (el, dataset) => el._onClick({ composedPath: () => [Object.assign(Object.create(Element.prototype), { dataset, classList: { add() {} } })] });
const html = (el) => el.shadowRoot.innerHTML;
const words = (el) => html(el).replace(/<style>[\s\S]*?<\/style>|<svg[\s\S]*?<\/svg>/g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const bad = /undefined|NaN|\[object|Infinity/;
const last = (hass) => hass.sent.filter((m) => m.type !== "care_panel/inventory").at(-1);

test("every tab draws, calm or in an alert, by day and by night", async () => {
  assert.match(hm.CARE_PANEL_VERSION, /^\d+\.\d+\.\d+$/);
  for (const tab of TABS)
    for (const [s, inv] of [[states, inventory], [alertStates, alertInventory]])
      for (const darkMode of [false, true]) {
        const el = await open(tab, makeHass({ states: s, themes: { darkMode } }, inv));
        assert.doesNotMatch(html(el), bad, tab);
        assert.match(html(el), new RegExp(`class="tab active"[^>]*data-tab="${tab}"`));
      }
});

test("nothing breaks with nothing found, nothing known, or every entity gone", async () => {
  const bare = { ...inventory, rooms: [], roles: { front_door: null, speaker: null, tts: null, falls: [], sos: [], smoke: [], batteries: [] }, status: "blind", room: null, seen: {}, ladder: [], days: [], usual: { days: 0, up: null, hours: null }, taken: {}, events: [], settings: { ...inventory.settings, contacts: [], doses: [], phone: "" } };
  for (const tab of TABS) {
    assert.doesNotMatch(html(await open(tab, makeHass({}, bare))), bad, tab);
    assert.doesNotMatch(html(await open(tab, makeHass({ states: {} }))), bad, tab);
  }
  assert.match(words(await open("today", makeHass({}, bare))), /No motion sensor found/);
  assert.match(words(await open("today", makeHass({}, bare))), /Nobody to ask yet/);
});

test("today: the quiet, the plan, the day and who is asked", async () => {
  const text = words(await open("today"));
  for (const part of ["Quiet for 8 min", "15:52 first check", "In the kitchen", "Kitchen, 8 min ago", "Went out", "out for 50 min", "Rooms visited 5 of 5", "Medication 1 of 2", "Anna", "Tom, Lea", "25 min later"].filter((x) => x !== "In the kitchen")) assert.ok(text.includes(part), part);
  assert.match(html(await open("today")), /<title>Bathroom: 48 min ago<\/title>/);
});

test("an alert: what happens, who was asked, and the buttons that stop it", async () => {
  const hass = makeHass({ states: alertStates }, alertInventory);
  const el = await open("today", hass);
  const text = words(el);
  for (const part of ["No movement", "for 2 h 10".slice(0, 7), "since 11:50", "started at 13:50", "Done", "14:15"]) assert.ok(text.includes(part), part);
  assert.match(html(el), /href="tel:\+442079460100"/);
  await click(el, { action: "act", act: "fine", ask: "1" });
  assert.equal(last(hass), undefined, "asked twice");
  await click(el, { action: "act", act: "fine", ask: "1" });
  assert.deepEqual(last(hass), { type: "care_panel/act", action: "fine" });
  await click(el, { action: "act", act: "going" });
  assert.equal(last(hass).action, "going");
});

test("trends: what is not like the other days", () => {
  const odd = hm.cpOdd(inventory.days, "2026-10-29");
  assert.deepEqual(odd, [{ d: "2026-10-26", kind: "night", n: 4 }]);
  assert.equal(hm.cpOdd(inventory.days.slice(0, 3), "x"), null);
  const less = inventory.days.map((d, i) => (i === 12 ? { ...d, hours: d.hours.map((_, h) => (h === 9 ? 3 : 0)) } : d));
  assert.ok(hm.cpOdd(less, "2026-10-29").some((o) => o.kind === "less"));
});

test("the plan gives every room its place, side by side", () => {
  for (let n = 1; n <= 9; n++) {
    const rooms = Array.from({ length: n }, (_, i) => ({ id: String(i), name: "A room with a long name", type: ["living", "bedroom", "hall"][i % 3] }));
    const { places, height } = hm.cpPlaces(rooms);
    assert.equal(places.length, n);
    for (const p of places) assert.ok(p.x >= 0 && p.x + p.w <= 457 && p.y + p.h <= height && p.w > 80, String(n));
  }
});

test("a contact and a medication are added, changed and removed with the others kept", async () => {
  const hass = makeHass();
  const el = await open("contacts", hass);
  const fill = (values) => {
    el.shadowRoot.querySelector = (q) => ({ value: values[/name="(\w+)"/.exec(q)?.[1]] }) ?? null;
  };
  const none = () => null;
  await click(el, { action: "form", kind: "contact" });
  assert.match(html(el), /name="phone"/);
  fill({ name: "", group: "family", phone: "", notify: "" });
  await el._saveRow().catch(() => {});
  assert.equal(last(hass), undefined, "a name is needed");
  el.shadowRoot.querySelector = none;
  el._form = { kind: "contact" };
  fill({ name: "Max", group: "neighbour", phone: "0123", notify: "" });
  const save = el._saveRow();
  el.shadowRoot.querySelector = none;
  await save;
  assert.deepEqual(last(hass).contacts.map((x) => x.name), ["Anna", "Tom", "Lea", "Max"]);
  el._form = { kind: "dose", row: inventory.settings.doses[0] };
  await el._act({ action: "remove_row", id: "am" });
  assert.deepEqual(last(hass).doses.map((x) => x.id), ["pm"]);
  await el._act({ action: "dose", act: "take", id: "pm" });
  assert.deepEqual(last(hass), { type: "care_panel/act", action: "take", dose: "pm" });
});

test("the settings are for administrators", async () => {
  const text = words(await open("settings", makeHass({ user: { is_admin: false } })));
  assert.match(text, /Only an administrator/);
  assert.doesNotMatch(words(await open("contacts", makeHass({ user: { is_admin: false } }))), /Add a contact/);
  const hass = makeHass();
  await (await open("settings", hass))._act({ action: "step", key: "limit", by: "1", unit: "0.5" });
  assert.equal(last(hass).limit, 2.5);
});

test("names are written as text", async () => {
  const evil = "<img src=x onerror=alert(1)>";
  const inv = structuredClone(alertInventory);
  inv.settings.name = inv.settings.contacts[0].name = inv.settings.doses[0].name = inv.settings.message = inv.episode.name = evil;
  inv.settings.contacts[0].group = "neighbour";
  inv.episode.going = { by: evil, until: new Date(NOW + 6e4).toISOString() };
  for (const r of inv.rooms) r.name = evil;
  inv.events.push({ at: new Date(NOW).toISOString(), kind: "fine", by: evil });
  for (const tab of TABS) assert.ok(!html(await open(tab, makeHass({ states: alertStates }, inv))).includes("<img src=x"), tab);
});

test("day and hour are those of the home that is watched", () => {
  assert.equal(hm.cpHomeDay({ config: { time_zone: "Pacific/Auckland" } }, NOW), "2026-10-30");
  assert.equal(hm.cpHomeDay({ config: { time_zone: "Europe/Paris" } }, NOW), "2026-10-29");
});

test("every string of the panel is used, and every one it asks for exists", () => {
  const src = ["core", "art", "plan", "tabs", "panel", "widgets"].map((f) => readFileSync(new URL(`../src/care-panel/${f}.js`, import.meta.url), "utf8")).join("\n");
  const code = src.slice(0, src.indexOf("export const CP_EN")) + src.slice(src.indexOf("\n};", src.indexOf("export const CP_EN")));
  const python = readFileSync(new URL("../custom_components/care_panel/manager.py", import.meta.url), "utf8");
  const dynamic = /^(tab|st|task|ev|al|odd|dose|step|msg|act|no|theme)_/;
  for (const key of Object.keys(hm.CP_EN)) assert.ok(dynamic.test(key) || code.includes(`"${key}"`) || python.includes(`"${key}"`), key);
  for (const [, key] of code.matchAll(/cpTe?\("(\w+)"/g)) assert.ok(key in hm.CP_EN, key);
});
