/*
 * Care Panel for Home Assistant
 * https://github.com/juju35/ha-care-panel
 *
 * A sidebar panel to watch over someone who lives alone, without a camera: the last movement on the plan of the home,
 * the day, who is asked when it stays quiet, the trends and the medication. The integration keeps the watch and answers
 * care_panel/inventory; the panel draws it with the states of Home Assistant.
 * English is built in; the other languages are loaded on demand from /care_panel/i18n/<lang>.json.
 */

export const CARE_PANEL_VERSION = "1.0.0";
export const CP_TABS = ["today", "home", "trends", "medication", "contacts", "settings"];
export const CP_ACCENT = "#7c5a8d";

// English strings; the other languages are in custom_components/care_panel/frontend/i18n/*.json (same keys).
export const CP_EN = {
  tab_today: "Today",
  tab_home: "Home",
  tab_trends: "Trends",
  tab_medication: "Medication",
  tab_contacts: "Contacts",
  tab_settings: "Settings",
  refresh: "Refresh",
  failed: "That did not work. Check the logs of Home Assistant.",
  confirm: "Confirm?",
  st_ok: "All is well",
  st_night: "Night",
  st_out: "Out",
  st_paused: "Paused",
  st_blind: "No sensor answers",
  st_alert: "Alert",
  in_room: "{room}, {t}",
  out_since: "Out since {t}",
  attention: "To see to",
  task_quiet: "No movement for too long",
  task_away: "Out for too long",
  task_fall: "Fall detected: {name}",
  task_sos: "Call for help: {name}",
  task_smoke: "Smoke or gas: {name}",
  task_no_motion: "No motion sensor found. Give each one an area, or pick them in the options.",
  task_blind: "No motion sensor answers: nobody is watching",
  task_no_contact: "Nobody is told when something is wrong",
  task_dose: "{name}, {time}: not taken",
  task_silent: "Sensors that do not answer: {name}",
  task_battery: "{name}: battery at {n} %",
  add: "Add",
  quiet_for: "Quiet for",
  out_for: "Out for",
  first_check: "first check",
  quiet_note: "A check starts after {t} without a movement. The night does not count.",
  night_note: "It is night: the count starts again at {t}.",
  out_note: "The front door opened and nothing moved since. A check starts after {t}.",
  ago: "{t} ago",
  never: "not seen yet",
  plan: "Plan of the home with the last movement in each room",
  last_movement: "Last movement",
  no_camera: "no camera",
  no_rooms: "No motion sensor found. Give each one an area, or pick them in the options.",
  rooms_seen: "Rooms visited",
  outings: "Outings",
  n_of: "{n} of {total}",
  her_day: "The day",
  usual_up: "usually up at {t}",
  no_events: "Nothing yet today.",
  ladder: "If it stays quiet",
  ladder_now: "What is happening",
  ladder_none: "Nobody to ask yet. Add a contact, or pick a speaker in the options.",
  ladder_text: "Movement stops the alert. A fall, a call for help or smoke tells everyone at once, and only a person can stop it.",
  began: "started at {t}",
  at_once: "at once",
  after: "{t} later",
  done: "Done",
  not_reached: "Not reached",
  who_speaker: "Speaker",
  step_speaker: "The speaker asks",
  step_neighbour: "Neighbours",
  step_family: "Family",
  asks_aloud: "Aloud, in the home",
  al_quiet: "No movement",
  al_away: "Not back yet",
  al_fall: "Fall detected: {name}",
  al_sos: "Call for help: {name}",
  al_smoke: "Smoke or gas: {name}",
  al_since: "for {t}, since {at}",
  going_now: "{by} is on the way",
  someone: "Someone",
  call: "Call",
  act_fine: "All is well",
  act_going: "I am going",
  paused: "The watch is paused",
  paused_until: "Until {t}",
  resume: "Resume",
  ev_up: "Up",
  ev_out: "Went out",
  ev_back: "Came back",
  was_out: "out for {t}",
  ev_dose_taken: "{name}: taken",
  ev_dose_late: "{name}: not taken in time",
  ev_quiet: "No movement for too long",
  ev_away: "Out for too long",
  ev_fall: "Fall detected: {name}",
  ev_sos: "Call for help: {name}",
  ev_smoke: "Smoke or gas: {name}",
  ev_asked: "Asked: {step}",
  ev_failed: "Could not be reached: {step}",
  ev_again: "Everyone was told again",
  ev_going: "Someone is on the way",
  ev_going_by: "{by} is on the way",
  ev_fine: "All is well",
  ev_fine_by: "{by}: all is well",
  ev_moved: "A movement ended the alert",
  ev_paused: "Watch paused",
  ev_resumed: "Watch resumed",
  ev_blind: "No motion sensor answered",
  ev_seeing: "The motion sensors answer again",
  ev_test: "Test message sent",
  rooms: "Rooms",
  safety: "Doors and safety",
  details: "Details",
  no_answer: "No answer",
  closed: "Closed",
  opened: "Open",
  nothing: "Nothing detected",
  detected: "Detected",
  ready: "Ready",
  no_safety: "No door, detector or button found.",
  no_front_door: "Without a sensor on the front door, an outing looks like a long quiet. Pick it in the options.",
  by_hour: "Movements by hour",
  moves: "movements: {n}",
  last_days: "Last {n} days",
  remarks: "What is different",
  learning: "Not enough days yet to say what is usual.",
  odd_night: "Up {n} times in the night",
  odd_less: "Much less movement than usual",
  as_usual: "The days look like the others",
  compared: "compared over {n} days",
  wakes: "Usually up at",
  outings_week: "Outings in 7 days",
  n_before: "{n} ({before} the week before)",
  nights_up: "Times up per night",
  alerts: "Alerts",
  no_alerts: "No alert.",
  today: "Today",
  late_after: "late after",
  taken_at: "Taken at {t}",
  dose_due: "To take now",
  dose_late: "Not taken",
  dose_coming: "Later today",
  not_taken: "Not taken",
  mark_taken: "Taken",
  undo: "Undo",
  change: "Change",
  no_doses: "No medication yet.",
  add_dose: "Add a time",
  name: "Name",
  hour: "Time",
  seen_by: "Sensor or button that says it is taken (optional)",
  seen_by_text: "The door of a pill box, a button… Without one, tick it here.",
  bad_form: "A name is missing, or a field is not valid.",
  save: "Save",
  cancel: "Cancel",
  delete: "Delete",
  group: "Who is it?",
  phone: "Phone number",
  told_on: "Told on this phone",
  not_told: "Not told by Home Assistant",
  told_by_phone: "Told by Home Assistant",
  no_neighbour: "No neighbour yet. They are the closest: they are asked first.",
  no_family: "No one from the family yet.",
  add_contact: "Add a contact",
  test: "Send a test",
  limits: "What this is not",
  limits_text: "This panel is a help between people who know each other. It is not a medical alarm nor a monitored service: it needs power, the internet and a phone nearby. Talk about it with the person who lives there.",
  set_admin_only: "Only an administrator can change the settings.",
  set_watch: "The watch",
  set_limit: "Longest quiet by day",
  set_limit_text: "without a movement in any room",
  set_out: "Longest outing",
  set_night: "Night",
  set_night_text: "quiet is normal",
  from: "From",
  to: "To",
  set_first: "The speaker waits for an answer",
  set_family: "Then the family is told after",
  set_dose: "A medication is late after",
  set_message: "What the speaker says",
  set_pause: "Pause the watch",
  pause_text: "For a stay away or in hospital. A fall, a call for help or smoke still tells everyone.",
  set_panel: "The panel",
  her_phone: "Phone number of the home",
  set_badge: "Count in the sidebar",
  set_admin: "Administrators only",
  set_picture: "Picture",
  set_entities: "Rooms and sensors",
  theme_auto: "Like the theme",
  theme_day: "Day",
  theme_night: "Night",
  less: "Less",
  more: "More",
  msg_quiet: "No movement since {time}. Last seen: {room}.",
  msg_away: "Out since {time} and not back.",
  msg_fall: "Fall detected: {name}.",
  msg_sos: "Call for help: {name}.",
  msg_smoke: "Smoke or gas: {name}.",
  msg_ask: "Can you check?",
  msg_speaker: "Hello! Is everything all right? Please walk around a little, so that I know you are well.",
  msg_over: "The alert is over.",
  msg_moved: "A movement was seen.",
  msg_fine_by: "{by} says that all is well.",
  msg_test: "Test: this is where you are told when something is wrong.",
};

/** HTML-escaped text, for every value written into the panel. */
export const cpEsc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// The language strings, English until the user's language is loaded
let CP_STRINGS = CP_EN;
const CP_LOADED = new Map();
export const cpLang = (hass) => String(hass?.locale?.language || hass?.language || "en");
/** Loads the strings of the user's language (once), falling back on English for missing keys. */
export const cpLoadStrings = async (hass) => {
  const lang = cpLang(hass);
  const base = lang === "sr-Latn" ? lang : lang.split("-")[0];
  if (base === "en") {
    CP_STRINGS = CP_EN;
    return;
  }
  if (!CP_LOADED.has(base)) {
    const file = fetch(`/care_panel/i18n/${base}.json?v=${CARE_PANEL_VERSION}`).then((r) => (r.ok ? r.json() : {}));
    CP_LOADED.set(
      base,
      file.catch(() => {
        CP_LOADED.delete(base); // asked again next time
        return {};
      }),
    );
  }
  CP_STRINGS = { ...CP_EN, ...(await CP_LOADED.get(base)) };
};
/** A string of the current language, its {placeholders} filled. */
export const cpT = (key, vars = {}) =>
  String(CP_STRINGS[key] ?? CP_EN[key] ?? key).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k] ?? "") : m));
/** "Label: value", with French's space before the colon. */
export const cpPair = (hass, label, value) => `${label}${cpLang(hass).startsWith("fr") ? "\u00a0" : ""}: ${value}`;
/** A string escaped for HTML. */
export const cpTe = (key, vars) => cpEsc(cpT(key, vars));

// ── States ──
const CP_NONE = new Set(["unknown", "unavailable", "", undefined, null]);
export const cpValid = (s) => !!s && !CP_NONE.has(s.state);
const cpUnit = (s) => String(s?.attributes?.unit_of_measurement ?? "").trim();
/** The temperature of a sensor, in °C. */
export const cpCelsius = (hass, id) => {
  const s = hass.states[id];
  const v = cpValid(s) ? Number(s.state) : Number.NaN;
  if (!Number.isFinite(v)) return null;
  return cpUnit(s) === "°F" ? ((v - 32) * 5) / 9 : v;
};
const cpFahrenheit = (hass) => hass.config?.unit_system?.temperature === "°F";
/** A temperature given in °C, in the unit of this Home Assistant. */
export const cpDegrees = (hass, c, digits = 1) => (c === null || c === undefined ? "–" : `${cpFmt(hass, cpFahrenheit(hass) ? (c * 9) / 5 + 32 : c, digits)} ${cpFahrenheit(hass) ? "°F" : "°C"}`);

// ── Numbers and dates, in the user's language ──
const CP_INTL = new Map();
/** The formats, made once per language and options: making one costs far more than using it. */
const cpIntl = (Kind, lang, opts) => {
  const key = `${Kind.name}|${lang}|${JSON.stringify(opts)}`;
  if (!CP_INTL.has(key)) CP_INTL.set(key, new Kind(lang, opts));
  return CP_INTL.get(key);
};
export const cpFmt = (hass, v, digits = 1) => (v === null || v === undefined ? "–" : cpIntl(Intl.NumberFormat, cpLang(hass), { maximumFractionDigits: digits }).format(v));
// The hours are those of the home when the profile says so, else the browser's
const cpZone = (hass) => (hass?.locale?.time_zone === "server" ? hass?.config?.time_zone : undefined);
export const cpTime = (hass, t) => {
  const d = new Date(t);
  if (Number.isNaN(d.getTime())) return "–";
  const f = hass?.locale?.time_format;
  const hour12 = f === "12" ? true : f === "24" ? false : undefined;
  return cpIntl(Intl.DateTimeFormat, cpLang(hass), { hour: hour12 ? "numeric" : "2-digit", minute: "2-digit", hour12, timeZone: cpZone(hass) }).format(d);
};
export const cpDay = (hass, t, opts = { weekday: "long" }) => cpIntl(Intl.DateTimeFormat, cpLang(hass), { ...opts, timeZone: cpZone(hass) }).format(new Date(t));
/** A length of time from minutes: "1 h 10" or "45 min". */
export const cpMinutes = (m) => {
  const v = Math.max(0, Math.round(m));
  return v >= 60 ? `${Math.floor(v / 60)} h${v % 60 ? ` ${String(v % 60).padStart(2, "0")}` : ""}` : `${v} min`;
};
const cpMidnight = (now) => new Date(now).setHours(0, 0, 0, 0);
/** A moment near today: "today at 14:00", "Friday at 18:30", "3 Jan at 17:00". */
export const cpWhen = (hass, t, now) => {
  const days = Math.round((cpMidnight(t) - cpMidnight(now)) / 864e5);
  const day =
    Math.abs(days) < 2
      ? cpIntl(Intl.RelativeTimeFormat, cpLang(hass), { numeric: "auto" }).format(days, "day")
      : cpDay(hass, t, days > 0 && days < 7 ? { weekday: "long" } : { weekday: "short", day: "numeric", month: "short" });
  return `${day} ${cpTime(hass, t)}`;
};
/** "7 days" in the user's language. */
export const cpDays = (hass, n) => cpIntl(Intl.NumberFormat, cpLang(hass), { style: "unit", unit: "day", unitDisplay: "long" }).format(n);
/** An hour of the day ("07:30"), written as the user reads it. */
export const cpClock = (hass, hour) => {
  if (!hour) return "";
  const [h, m] = String(hour).split(":").map(Number);
  const f = hass?.locale?.time_format;
  const hour12 = f === "12" ? true : f === "24" ? false : undefined;
  return cpIntl(Intl.DateTimeFormat, cpLang(hass), { hour: hour12 ? "numeric" : "2-digit", minute: "2-digit", hour12 }).format(new Date(2026, 0, 15, h, m));
};
/** The day ("2026-12-22") and the hour ("14:05") at the home that is watched, wherever the panel is opened. */
export const cpHomeDay = (hass, t) => cpIntl(Intl.DateTimeFormat, "en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: hass?.config?.time_zone }).format(new Date(t));
export const cpHomeHour = (hass, t) => cpIntl(Intl.DateTimeFormat, "en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: hass?.config?.time_zone }).format(new Date(t));
