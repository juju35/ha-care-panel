// Mock data for the tests and the screenshots: a flat of five rooms on a quiet afternoon, then an alert. Neutral names.
export const NOW = Date.parse("2026-10-29T14:00:00+01:00");
const at = (hour, day = 0) => new Date(Date.parse(`2026-10-29T${hour}:00+01:00`) - day * 864e5).toISOString();

const list = [
  ["binary_sensor.bedroom_motion", "off", "Bedroom motion"],
  ["binary_sensor.bathroom_motion", "off", "Bathroom motion"],
  ["binary_sensor.kitchen_motion", "off", "Kitchen motion"],
  ["binary_sensor.living_motion", "off", "Living room motion"],
  ["binary_sensor.hall_motion", "off", "Hall motion"],
  ["binary_sensor.front_door", "off", "Front door"],
  ["binary_sensor.kitchen_smoke", "off", "Kitchen smoke detector"],
  ["binary_sensor.bathroom_fall", "off", "Bathroom fall sensor"],
  ["input_button.bracelet", "2026-10-20T08:00:00+00:00", "Bracelet"],
  ["binary_sensor.pill_box", "off", "Pill box"],
  ["assist_satellite.living_room", "idle", "Living room speaker"],
  ["sensor.bedroom_temperature", "19.1", "Bedroom temperature", "°C"],
  ["sensor.kitchen_temperature", "20.4", "Kitchen temperature", "°C"],
  ["sensor.living_temperature", "20.8", "Living room temperature", "°C"],
];
const make = (tasks, revision) => ({
  ...Object.fromEntries(list.map(([id, state, name, unit]) => [id, { entity_id: id, state, last_updated: at("13:52"), attributes: { friendly_name: name, ...(unit ? { unit_of_measurement: unit } : {}) } }])),
  "sensor.care_panel_attention": { entity_id: "sensor.care_panel_attention", state: String(tasks.length), last_updated: at("13:52"), attributes: { tasks, alerts: tasks.filter((t) => t.level === "alert").length, badge: true, revision } },
});
export const states = make([], 1);

const room = (id, name, type, temperature = null, doors = []) => ({ id, name, type, motion: [`binary_sensor.${id}_motion`], doors, temperature });
const contacts = [
  { id: "anna", name: "Anna", group: "neighbour", phone: "+44 20 7946 0101", notify: "mobile_app_anna" },
  { id: "tom", name: "Tom", group: "family", phone: "+44 20 7946 0102", notify: "mobile_app_tom" },
  { id: "lea", name: "Lea", group: "family", phone: "", notify: "mobile_app_lea" },
];
const doses = [
  { id: "am", name: "Morning tablets", time: "08:30", entity: "binary_sensor.pill_box" },
  { id: "pm", name: "Evening tablets", time: "19:30", entity: "binary_sensor.pill_box" },
];
// Movements of each hour on a usual day, varied a little from day to day
const HOURS = [0, 0, 1, 0, 0, 0, 1, 9, 14, 11, 6, 7, 15, 9, 5, 6, 8, 10, 13, 11, 6, 5, 2, 0];
const days = Array.from({ length: 15 }, (_, i) => {
  const n = 14 - i;
  const hours = HOURS.map((v, h) => (n === 0 && h > 13 ? 0 : v ? Math.max(1, v + (((h * 7 + i * 5) % 5) - 2)) : 0));
  if (n === 3) [hours[1], hours[3], hours[4]] = [4, 5, 3];
  return { d: at("12:00", n).slice(0, 10), first: `07:${String(28 + ((i * 7) % 15)).padStart(2, "0")}`, hours, night: n === 3 ? 4 : i % 3 ? 1 : 0, outs: i % 3 ? 1 : 0 };
});
const event = (hour, kind, values = {}, day = 0) => ({ at: at(hour, day), kind, ...values });
export const inventory = {
  rooms: [room("bedroom", "Bedroom", "bedroom", "sensor.bedroom_temperature"), room("bathroom", "Bathroom", "bathroom"), room("kitchen", "Kitchen", "kitchen", "sensor.kitchen_temperature"), room("living", "Living room", "living", "sensor.living_temperature"), room("hall", "Hall", "hall", null, ["binary_sensor.front_door"])],
  roles: { front_door: "binary_sensor.front_door", speaker: "assist_satellite.living_room", tts: null, falls: ["binary_sensor.bathroom_fall"], sos: ["input_button.bracelet"], smoke: ["binary_sensor.kitchen_smoke"], batteries: [] },
  status: "ok",
  last: at("13:52"),
  room: "kitchen",
  seen: { bedroom: at("07:45"), bathroom: at("13:12"), kitchen: at("13:52"), living: at("13:41"), hall: at("11:05") },
  outside: null,
  due: at("15:52"),
  paused_until: null,
  episode: null,
  ladder: [{ step: "speaker", after: 0 }, { step: "neighbour", after: 10 }, { step: "family", after: 25 }],
  days,
  usual: { days: 14, up: 455, hours: HOURS },
  taken: Object.fromEntries(days.map((d, i) => [d.d, { am: "08:3" + (i % 9), ...(i < 14 && i !== 11 ? { pm: "19:4" + (i % 9) } : {}) }])),
  events: [
    event("16:10", "quiet", {}, 6), event("16:10", "asked", { step: "speaker" }, 6), event("16:14", "moved", {}, 6),
    event("07:42", "up"), event("08:31", "dose_taken", { name: "Morning tablets" }), event("10:15", "out"), event("11:05", "back", { since: at("10:15") }),
  ],
  settings: { name: "Grandma's home", phone: "+44 20 7946 0100", admin_only: true, illustration_theme: "auto", badge: true, limit: 2, out_limit: 4, night_from: "22:30", night_to: "07:30", wait_first: 10, wait_family: 15, message: "", contacts, doses, dose_late: 60 },
  sensor: "sensor.care_panel_attention",
  phones: ["mobile_app_anna", "mobile_app_lea", "mobile_app_tom"],
};
export const alertStates = make([{ key: "episode", kind: "quiet", level: "alert", name: "" }], 2);
export const alertInventory = {
  ...inventory,
  status: "alert",
  last: at("11:50"),
  room: "living",
  seen: { bedroom: at("07:45"), bathroom: at("11:20"), kitchen: at("11:38"), living: at("11:50"), hall: at("11:05") },
  due: at("13:50"),
  episode: {
    id: "a1", kind: "quiet", at: at("13:50"), since: at("11:50"), again: 0, going: null,
    steps: [{ step: "speaker", at: at("13:50"), done: "ok" }, { step: "neighbour", at: at("14:00"), done: "ok" }, { step: "family", at: at("14:15"), done: null }],
  },
  events: [...inventory.events, event("13:50", "quiet"), event("13:50", "asked", { step: "speaker" }), event("14:00", "asked", { step: "neighbour" })],
};

/** What the integration's commands answer. */
export const mockWS = (msg, inv = inventory) => {
  if (msg.type === "care_panel/inventory") return inv;
  if (msg.type === "care_panel/update_settings") return { settings: { ...inv.settings, ...Object.fromEntries(Object.entries(msg).filter(([k]) => !["type", "id"].includes(k))) } };
  return null;
};
