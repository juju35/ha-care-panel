// ── The tabs ──
import { cpClock, cpDay, cpDays, cpDegrees, cpEsc, cpFmt, cpCelsius, cpHomeDay, cpMinutes, cpPair, cpT, cpTe, cpTime, cpValid, cpWhen } from "./core.js";
import { cpPlanSvg } from "./plan.js";
import { cpBtn, cpCard, cpDot, cpEmpty, cpFig, cpFigs, cpRow, cpRows, cpStepper, cpSwitch } from "./widgets.js";

const CP_ROOM_ICON = { bedroom: "bed", bathroom: "bath", kitchen: "kitchen", living: "sofa", hall: "hall", other: "room" };
export const CP_KINDS = { quiet: "clock", away: "walk", fall: "fall", sos: "sos", smoke: "smokeAlert" };
// Kind of an event -> its icon and its colour
const CP_EVENT = {
  up: ["sunrise", "warn"], out: ["walk", "cold"], back: ["back", "good"], dose_taken: ["medication", "violet"], dose_late: ["medication", "warn"],
  quiet: ["clock", "bad"], away: ["walk", "bad"], fall: ["fall", "bad"], sos: ["sos", "bad"], smoke: ["smokeAlert", "bad"],
  asked: ["bell", "info"], failed: ["alert", "bad"], again: ["bell", "warn"], going: ["car", "info"], fine: ["check", "good"], moved: ["motion", "good"],
  paused: ["pause", "idle"], resumed: ["play", "good"], blind: ["motionOff", "bad"], seeing: ["motion", "good"], test: ["bell", "idle"],
};
const CP_TASK = { quiet: "clock", away: "walk", fall: "fall", sos: "sos", smoke: "smokeAlert", no_motion: "motionOff", blind: "motionOff", no_contact: "contacts", dose: "medication", silent: "motionOff", battery: "battery" };
const CP_STEP = { speaker: "speaker", neighbour: "neighbour", family: "family" };

const cpAgo = (c, at) => {
  const minutes = Math.max(0, (c.now - Date.parse(at)) / 60000);
  return minutes < 60 ? cpT("ago", { t: cpMinutes(minutes) }) : cpWhen(c.hass, at, c.now);
};
const cpNames = (c, group) => c.settings.contacts.filter((x) => x.group === group).map((x) => x.name);
const cpSay = (e) => cpT(`ev_${e.kind}${e.by && ["fine", "going"].includes(e.kind) ? "_by" : ""}`, { name: e.name || "", by: e.by || "", step: e.step ? cpT(e.step === "speaker" ? "who_speaker" : `step_${e.step}`) : "" });
const cpEventRow = (c, e, when) => {
  const [icon, tone] = CP_EVENT[e.kind] || ["clock", "idle"];
  const sub = e.kind === "back" && e.since ? cpT("was_out", { t: cpMinutes((Date.parse(e.at) - Date.parse(e.since)) / 60000) }) : !["fine", "going"].includes(e.kind) && e.by ? e.by : "";
  return `<div class="row">${cpDot(icon, tone, 32)}<div class="g"><div class="n">${cpEsc(cpSay(e))}</div>${sub ? `<div class="s">${cpEsc(sub)}</div>` : ""}</div><b>${cpEsc(when)}</b></div>`;
};
const cpIsToday = (c, at) => cpHomeDay(c.hass, at) === c.today;

// ── Today ──
const cpQuiet = (c) => {
  const { inv, settings } = c;
  const from = Date.parse(inv.outside || inv.last);
  const minutes = (c.now - from) / 60000;
  const due = Date.parse(inv.due);
  const pct = due > from ? ((c.now - from) / (due - from)) * 100 : 100;
  const label = inv.outside ? "out_for" : "quiet_for";
  return `<div class="top"><div><span class="muted">${cpTe(label)}</span><div class="huge t-${inv.outside ? "cold" : "good"}">${cpEsc(cpMinutes(minutes))}</div></div><div class="end"><b>${cpEsc(cpTime(c.hass, due))}</b><span class="muted">${cpTe("first_check")}</span></div></div>
    <span class="track"><i class="t-${inv.outside ? "cold" : "good"}" style="width:${Math.max(1, Math.min(100, pct)).toFixed(0)}%"></i></span>
    <p class="muted note">${cpEsc(inv.status === "night" ? cpT("night_note", { t: settings.night_to }) : inv.outside ? cpT("out_note", { t: cpMinutes(settings.out_limit * 60) }) : cpT("quiet_note", { t: cpMinutes(settings.limit * 60) }))}</p>`;
};

const cpAlert = (c) => {
  const e = c.inv.episode;
  const since = e.since || e.at;
  const going = e.going && Date.parse(e.going.until) > c.now ? `<p class="going t-info">${cpTe("going_now", { by: e.going.by || cpT("someone") })}</p>` : "";
  return `<div class="card alert" role="alert"><div class="top"><div class="hd">${cpDot(CP_KINDS[e.kind], "bad", 44)}<div><b class="big">${cpTe(`al_${e.kind}`, { name: e.name || "" })}</b><span class="muted">${cpEsc(["quiet", "away"].includes(e.kind) ? cpT("al_since", { t: cpMinutes((c.now - Date.parse(since)) / 60000), at: cpTime(c.hass, since) }) : cpWhen(c.hass, e.at, c.now))}</span></div></div></div>${going}
    <div class="acts">${c.settings.phone ? `<a class="btn" href="tel:${cpEsc(c.settings.phone.replace(/[^+\d]/g, ""))}">${cpDot("phone", "good", 22)}${cpTe("call")}</a>` : ""}${cpBtn(cpT("act_fine"), "check", { action: "act", act: "fine", ask: 1 })}${cpBtn(cpT("act_going"), "car", { action: "act", act: "going" })}</div></div>`;
};

const cpLadder = (c) => {
  const { episode, ladder } = c.inv;
  const steps = episode ? episode.steps : ladder;
  if (!steps.length) return `<p class="empty">${cpTe("ladder_none")}</p>${cpBtn(cpT("tab_contacts"), "contacts", { goto: "contacts" })}`;
  let next = false;
  return `<div class="tasks">${steps
    .map((s) => {
      const who = s.step === "speaker" ? cpT("asks_aloud") : cpNames(c, s.step).join(", ");
      let end;
      if (!episode) end = `<span class="muted">${cpEsc(s.after ? cpT("after", { t: cpMinutes(s.after) }) : cpT("at_once"))}</span>`;
      else if (s.done) end = `<span class="tag t-${s.done === "ok" ? "good" : "bad"}">${cpTe(s.done === "ok" ? "done" : "not_reached")}</span>`;
      else {
        end = `<span class="tag t-${next ? "idle" : "info"}">${cpEsc(cpTime(c.hass, s.at))}</span>`;
        next = true;
      }
      return `<div class="task">${cpDot(CP_STEP[s.step], episode && s.done === "ok" ? "good" : "info", 34)}<div class="g"><div class="n">${cpTe(`step_${s.step}`)}</div><div class="s">${cpEsc(who)}</div></div>${end}</div>`;
    })
    .join("")}</div>`;
};

const cpTasks = (c) => {
  const list = c.tasks.filter((t) => t.key !== "episode");
  if (!list.length) return "";
  return cpCard(cpT("attention"), "", `<div class="tasks">${list.map((t) => `<div class="task">${cpDot(CP_TASK[t.kind] || "alert", t.level === "alert" ? "bad" : "warn", 34)}<div class="g"><div class="n">${cpTe(`task_${t.kind}`, { name: t.name, n: t.n, time: cpClock(c.hass, t.at) })}</div></div>${t.kind === "no_contact" ? cpBtn(cpT("add"), "plus", { goto: "contacts" }) : t.kind === "dose" ? cpBtn(cpT("mark_taken"), "check", { action: "dose", act: "take", id: t.key.slice(5) }) : ""}</div>`).join("")}</div>`);
};

const cpPlan = (c) => {
  const { rooms, seen, room, outside, episode } = c.inv;
  if (!rooms.length) return cpEmpty("no_rooms");
  return cpPlanSvg(rooms, room, {
    alert: !!episode,
    outside,
    seen: (r) => (seen[r.id] ? cpAgo(c, seen[r.id]) : cpT("never")),
    fresh: (r) => (seen[r.id] ? Math.max(0, 1 - (c.now - Date.parse(seen[r.id])) / 144e5) : 0),
  });
};

const cpDoses = (c) => {
  const taken = c.inv.taken[c.today] || {};
  const minutes = cpNowMinutes(c);
  return [...c.settings.doses]
    .sort((a, b) => a.time.localeCompare(b.time))
    .map((d) => {
      const at = Number(d.time.slice(0, 2)) * 60 + Number(d.time.slice(3));
      return { ...d, at: taken[d.id], state: taken[d.id] ? "taken" : minutes < at ? "coming" : minutes >= at + c.settings.dose_late ? "late" : "due" };
    });
};
/** The minutes since midnight, in the hours the panel shows. */
const cpNowMinutes = (c) => {
  const [h, m] = c.nowTime.split(":").map(Number);
  return h * 60 + m;
};

export const cpTodayTab = (c, b) => {
  const { inv, hass } = c;
  const events = inv.events.filter((e) => cpIsToday(c, e.at)).reverse();
  const day = inv.days.at(-1);
  const doses = cpDoses(c);
  const taken = doses.filter((d) => d.state === "taken").length;
  const seen = inv.rooms.filter((r) => inv.seen[r.id] && cpIsToday(c, inv.seen[r.id])).length;
  const here = inv.rooms.find((r) => r.id === inv.room);
  const temperature = here?.temperature ? cpCelsius(hass, here.temperature) : null;
  const state = inv.episode ? cpAlert(c) : inv.status === "paused" ? cpCard("", "", `<div class="top"><div class="hd">${cpDot("pause", "idle", 44)}<div><b class="big">${cpTe("paused")}</b><span class="muted">${cpTe("paused_until", { t: cpWhen(hass, inv.paused_until, c.now) })}</span></div></div></div><div class="acts">${cpBtn(cpT("resume"), "play", { action: "act", act: "resume" })}</div>`) : inv.status === "blind" ? cpCard("", "", `<div class="hd">${cpDot("motionOff", "bad", 44)}<div><b class="big">${cpTe(inv.rooms.length ? "task_blind" : "task_no_motion")}</b></div></div>`) : `<div class="card">${cpQuiet(c)}</div>`;
  const usual = inv.usual.up ? cpT("usual_up", { t: cpClock(hass, `${Math.floor(inv.usual.up / 60)}:${inv.usual.up % 60}`) }) : "";
  const figs = cpFigs([
    inv.rooms.length ? cpFig(cpT("rooms_seen"), cpT("n_of", { n: seen, total: inv.rooms.length })) : "",
    inv.roles.front_door && day ? cpFig(cpT("outings"), cpFmt(hass, day.outs)) : "",
    doses.length ? cpFig(cpT("tab_medication"), cpT("n_of", { n: taken, total: doses.length }), doses.some((d) => d.state === "late") ? "warn" : "") : "",
    temperature === null ? "" : cpFig(here.name, cpDegrees(hass, temperature)),
  ]);
  const ladder = cpCard(cpT(inv.episode ? "ladder_now" : "ladder"), inv.episode ? cpTe("began", { t: cpTime(hass, inv.episode.at) }) : "", cpLadder(c));
  const log = cpCard(cpT("her_day"), cpEsc(usual), events.length ? cpRows(events.slice(0, 12).map((e) => cpEventRow(c, e, cpTime(hass, e.at)))) : cpEmpty("no_events"));
  const plan = cpCard(cpT("last_movement"), cpTe("no_camera"), cpPlan(c));
  return `<div class="split${inv.episode ? " now" : ""}"><div class="col">${b("state", state)}${b("tasks", cpTasks(c))}${b("plan", plan)}${b("figs", figs)}</div><div class="col">${inv.episode ? b("ladder", ladder) : ""}${b("log", log)}${inv.episode ? "" : b("ladder", ladder)}</div></div>`;
};

// ── Home ──
export const cpHomeTab = (c, b) => {
  const { hass, inv } = c;
  const { roles } = inv;
  const st = (id) => hass.states[id];
  const nameOf = (id) => st(id)?.attributes?.friendly_name || id;
  const more = (id) => cpBtn(cpT("details"), "trends", { action: "more", entity: id }, { wide: false });
  const line = (id, icons, tones, words) => {
    if (!cpValid(st(id))) return cpRow(icons[0], "warn", nameOf(id), cpTe("no_answer"), more(id));
    const on = st(id).state === "on";
    return cpRow(icons[on ? 1 : 0], tones[on ? 1 : 0], nameOf(id), cpTe(words[on ? 1 : 0]), more(id));
  };
  const rooms = inv.rooms.map((r) => {
    const silent = r.motion.every((id) => !cpValid(st(id)));
    const t = r.temperature ? cpCelsius(hass, r.temperature) : null;
    const says = silent ? cpT("no_answer") : inv.seen[r.id] ? cpAgo(c, inv.seen[r.id]) : cpT("never");
    return `<div class="row">${cpDot(CP_ROOM_ICON[r.type] || "room", silent ? "warn" : r.id === inv.room && !inv.outside ? "good" : "idle", 36)}<div class="g"><div class="n">${cpEsc(r.name)}</div><div class="s${silent ? " t-warn" : ""}">${cpEsc(says)}</div></div>${t === null ? "" : `<b>${cpEsc(cpDegrees(hass, t))}</b>`}${more(r.motion[0])}</div>`;
  });
  const doors = [...new Set([roles.front_door, ...inv.rooms.flatMap((r) => r.doors)])].filter(Boolean);
  const safety = [
    ...doors.map((id) => line(id, ["door", "doorOpen"], ["good", "warn"], ["closed", "opened"])),
    ...roles.smoke.map((id) => line(id, ["smoke", "smokeAlert"], ["good", "bad"], ["nothing", "detected"])),
    ...roles.falls.map((id) => line(id, ["fall", "fall"], ["good", "bad"], ["nothing", "detected"])),
    ...roles.sos.map((id) => cpRow("sos", st(id)?.state === "unavailable" || !st(id) ? "warn" : "good", nameOf(id), cpTe(st(id)?.state === "unavailable" || !st(id) ? "no_answer" : "ready"), more(id))),
    roles.speaker ? cpRow("speaker", cpValid(st(roles.speaker)) ? "good" : "warn", nameOf(roles.speaker), cpTe(cpValid(st(roles.speaker)) ? "ready" : "no_answer"), more(roles.speaker)) : "",
  ];
  return `<div class="split even"><div class="col">${b("rooms", cpCard(cpT("rooms"), cpTe("no_camera"), rooms.length ? cpRows(rooms) : cpEmpty("no_rooms")))}</div><div class="col">${b("safety", cpCard(cpT("safety"), "", (safety.some(Boolean) ? cpRows(safety) : cpEmpty("no_safety")) + (roles.front_door ? "" : `<p class="muted note">${cpTe("no_front_door")}</p>`)))}</div></div>`;
};

// ── Trends ──
const cpDate = (d) => new Date(`${d}T12:00:00`);
const cpHeat = (c, days) => {
  const top = Math.max(1, ...days.flatMap((d) => d.hours));
  const rows = days
    .map((d, j) => {
      const today = d.d === c.today;
      const cells = d.hours.map((v, h) => {
        const coming = today && h > Number(c.nowTime.slice(0, 2));
        return `<rect x="${44 + h * 18.5}" y="${3 + j * 23}" width="16" height="18" rx="3" fill="${v ? "var(--cp-good)" : "var(--cp-line)"}" fill-opacity="${coming ? 0.35 : v ? (0.22 + 0.78 * Math.sqrt(v / top)).toFixed(2) : 1}"><title>${cpEsc(`${cpDay(c.hass, cpDate(d.d), { weekday: "long" })} ${cpClock(c.hass, `${h}:00`)}: ${cpT("moves", { n: v })}`)}</title></rect>`;
      });
      return `<text x="0" y="${16 + j * 23}"${today ? ' class="on"' : ""}>${cpEsc(cpDay(c.hass, cpDate(d.d), { weekday: "short" }))}</text>${cells.join("")}`;
    })
    .join("");
  const y = 3 + days.length * 23 + 14;
  return `<svg class="heat" viewBox="0 0 488 ${y + 4}" role="img" aria-label="${cpTe("by_hour")}">${rows}${[0, 6, 12, 18].map((h) => `<text x="${44 + h * 18.5}" y="${y}">${cpEsc(cpClock(c.hass, `${h}:00`))}</text>`).join("")}</svg>`;
};
const cpMean = (list) => (list.length ? list.reduce((a, x) => a + x, 0) / list.length : 0);
/** What is not like the other days: a night up more often, a day with far fewer movements. */
export const cpOdd = (days, today) => {
  const past = days.filter((d) => d.d !== today && d.hours.some(Boolean));
  if (past.length < 5) return null;
  const sum = (d) => d.hours.reduce((a, x) => a + x, 0);
  const [night, total] = [cpMean(past.map((d) => d.night)), cpMean(past.map(sum))];
  return past.slice(-7).flatMap((d) => [...(d.night >= 2 && d.night >= night + 1.5 ? [{ d: d.d, kind: "night", n: d.night }] : []), ...(sum(d) < total * 0.5 ? [{ d: d.d, kind: "less" }] : [])]);
};
export const cpTrendsTab = (c, b) => {
  const { inv, hass, settings } = c;
  const days = inv.days;
  const week = days.slice(-7);
  const before = days.slice(-14, -7);
  const odd = cpOdd(days, c.today);
  const long = (d) => cpDay(hass, cpDate(d), { weekday: "long", day: "numeric", month: "long" });
  const remarks = odd === null ? cpEmpty("learning") : odd.length ? cpRows(odd.map((o) => cpRow(o.kind === "night" ? "sleepOff" : "trends", "warn", cpT(`odd_${o.kind}`, { n: o.n }), cpEsc(long(o.d))))) : cpRows([cpRow("check", "good", cpT("as_usual"), cpTe("compared", { n: inv.usual.days }))]);
  const outs = (list) => list.reduce((a, d) => a + d.outs, 0);
  const due = week.filter((d) => d.d !== c.today).length * settings.doses.length;
  const ids = new Set(settings.doses.map((d) => d.id));
  const got = week.filter((d) => d.d !== c.today).reduce((a, d) => a + Object.keys(inv.taken[d.d] || {}).filter((id) => ids.has(id)).length, 0);
  const figs = cpFigs([
    inv.usual.up ? cpFig(cpT("wakes"), cpClock(hass, `${Math.floor(inv.usual.up / 60)}:${inv.usual.up % 60}`)) : "",
    inv.roles.front_door ? cpFig(cpT("outings_week"), before.length === 7 ? cpT("n_before", { n: outs(week), before: outs(before) }) : cpFmt(hass, outs(week))) : "",
    due ? cpFig(cpT("tab_medication"), cpT("n_of", { n: got, total: due }), got < due ? "warn" : "") : "",
    cpFig(cpT("nights_up"), cpFmt(hass, cpMean(week.map((d) => d.night)))),
  ]);
  const alerts = inv.events.filter((e) => CP_KINDS[e.kind] || ["going", "fine", "moved", "blind", "failed", "asked", "again"].includes(e.kind)).reverse();
  return `<div class="split even"><div class="col">${b("heat", cpCard(cpT("by_hour"), cpTe("last_days", { n: week.length }), cpHeat(c, week)))}${b("tfigs", figs)}</div><div class="col">${b("odd", cpCard(cpT("remarks"), "", remarks))}${b("alerts", cpCard(cpT("alerts"), "", alerts.length ? cpRows(alerts.slice(0, 20).map((e) => cpEventRow(c, e, cpWhen(hass, e.at, c.now)))) : cpEmpty("no_alerts")))}</div></div>`;
};

// ── Medication ──
const cpField = (label, name, value, attrs = "") => `<label>${cpTe(label)}<input name="${name}" value="${cpEsc(value ?? "")}" ${attrs}></label>`;
const cpFormEnd = (row) => `<div class="acts">${cpBtn(cpT("save"), "check", { action: "save_row" })}${cpBtn(cpT("cancel"), "", { action: "form" })}${row ? cpBtn(cpT("delete"), "delete", { action: "remove_row", id: row.id, ask: 1 }) : ""}</div>`;
const CP_SEEN_BY = ["binary_sensor", "input_boolean", "input_button", "button", "event"];
const cpDoseForm = (c) => {
  const { row, error, draft } = c.form;
  const v = row || draft;
  const list = Object.keys(c.hass.states).filter((id) => CP_SEEN_BY.includes(id.split(".")[0])).sort();
  return `<div class="form">${cpField("name", "name", v?.name, 'maxlength="60"')}${cpField("hour", "time", v?.time || "08:00", 'type="time"')}${cpField("seen_by", "entity", v?.entity, 'list="cp-entities" autocomplete="off"')}<datalist id="cp-entities">${list.map((id) => `<option value="${cpEsc(id)}">${cpEsc(c.hass.states[id].attributes?.friendly_name || "")}</option>`).join("")}</datalist><p class="muted">${cpTe("seen_by_text")}</p>${error ? `<p class="t-bad">${cpTe("bad_form")}</p>` : ""}${cpFormEnd(row)}</div>`;
};
export const cpMedicationTab = (c, b) => {
  const { hass, inv, settings, form, admin } = c;
  const doses = cpDoses(c);
  const tone = { taken: "good", due: "info", late: "warn", coming: "idle" };
  const rows = doses.map((d) => `<div class="row">${cpDot("medication", tone[d.state], 36)}<div class="g"><div class="n">${cpEsc(d.name)}</div><div class="s t-${tone[d.state]}">${cpEsc(d.state === "taken" ? cpT("taken_at", { t: cpClock(hass, d.at) }) : cpT(`dose_${d.state}`))}</div></div><b>${cpEsc(cpClock(hass, d.time))}</b>${d.state === "taken" ? cpBtn(cpT("undo"), "undo", { action: "dose", act: "untake", id: d.id }, { wide: false }) : cpBtn(cpT("mark_taken"), "check", { action: "dose", act: "take", id: d.id }, { wide: false })}${admin ? cpBtn(cpT("change"), "edit", { action: "form", kind: "dose", id: d.id }, { wide: false }) : ""}</div>`);
  const days = inv.days.slice(-7);
  const grid = doses.length ? `<div class="grid7" style="--n:${days.length}"><span></span>${days.map((d) => `<b>${cpEsc(cpDay(hass, cpDate(d.d), { weekday: "short" }))}</b>`).join("")}${doses.map((d) => `<span class="nm">${cpEsc(d.name)}</span>${days.map((x) => {
    const at = inv.taken[x.d]?.[d.id];
    const open = x.d === c.today && d.state !== "late";
    return at ? `<i class="t-good" title="${cpEsc(cpClock(hass, at))}">✓</i>` : `<i class="t-${open ? "idle" : "warn"}" title="${cpTe(open ? "dose_coming" : "not_taken")}">${open ? "·" : "–"}</i>`;
  }).join("")}`).join("")}</div>` : cpEmpty("no_doses");
  const today = (rows.length ? cpRows(rows) : cpEmpty("no_doses")) + (form?.kind === "dose" ? cpDoseForm(c) : admin ? `<div class="acts">${cpBtn(cpT("add_dose"), "plus", { action: "form", kind: "dose" })}</div>` : "");
  return `<div class="split even">${b("doses", cpCard(cpT("today"), cpEsc(cpPair(hass, cpT("late_after"), cpMinutes(settings.dose_late))), today))}${b("grid", cpCard(cpT("last_days", { n: days.length }), "", grid))}</div>`;
};

// ── Contacts ──
const cpContactForm = (c) => {
  const { row, error, draft } = c.form;
  const v = row || draft;
  const opt = (v, label, on) => `<option value="${cpEsc(v)}"${on ? " selected" : ""}>${cpEsc(label)}</option>`;
  return `<div class="form">${cpField("name", "name", v?.name, 'maxlength="60"')}<label>${cpTe("group")}<select name="group">${["neighbour", "family"].map((g) => opt(g, cpT(`step_${g}`), (v?.group || "family") === g)).join("")}</select></label>${cpField("phone", "phone", v?.phone, 'type="tel"')}<label>${cpTe("told_on")}<select name="notify">${opt("", cpT("not_told"), !v?.notify)}${[...new Set([...(c.inv.phones || []), ...(v?.notify ? [v.notify] : [])])].map((p) => opt(p, p.replace(/^mobile_app_/, "").replaceAll("_", " "), v?.notify === p)).join("")}</select></label>${error ? `<p class="t-bad">${cpTe("bad_form")}</p>` : ""}${cpFormEnd(row)}</div>`;
};
export const cpContactsTab = (c, b) => {
  const { settings, form, admin } = c;
  const card = (group) => {
    const rows = settings.contacts.filter((x) => x.group === group).map((x) => `<div class="row">${cpDot(CP_STEP[group], x.notify ? "good" : "warn", 36)}<div class="g"><div class="n">${cpEsc(x.name)}</div><div class="s${x.notify ? "" : " t-warn"}">${cpEsc(x.notify ? cpT("told_by_phone") : cpT("not_told"))}</div></div>${x.phone ? `<a class="btn round" href="tel:${cpEsc(x.phone.replace(/[^+\d]/g, ""))}" aria-label="${cpTe("call")}" title="${cpEsc(x.phone)}">${cpDot("phone", "good", 24)}</a>` : ""}${admin ? cpBtn(cpT("change"), "edit", { action: "form", kind: "contact", id: x.id }, { wide: false }) : ""}</div>`);
    return cpCard(cpT(`step_${group}`), "", rows.length ? cpRows(rows) : cpEmpty(`no_${group}`));
  };
  const add = form?.kind === "contact" ? cpCard(cpT(form.row ? "change" : "add_contact"), "", cpContactForm(c)) : admin ? `<div class="acts first">${cpBtn(cpT("add_contact"), "plus", { action: "form", kind: "contact" })}${settings.contacts.some((x) => x.notify) ? cpBtn(cpT("test"), "bell", { action: "act", act: "test", ask: 1 }) : ""}</div>` : "";
  return `<div class="split even"><div class="col">${b("neighbour", card("neighbour"))}${b("family", card("family"))}${b("contact_form", add)}</div><div class="col">${b("ladder", cpCard(cpT("ladder"), "", `${cpLadder(c)}<p class="muted note">${cpTe("ladder_text")}</p>`))}${b("not_alarm", cpCard(cpT("limits"), "", `<p class="muted">${cpTe("limits_text")}</p>`))}</div></div>`;
};

// ── Settings ──
export const cpSettingsTab = (c, b) => {
  const { settings: s, inv, admin, hass } = c;
  if (!admin) return b("admin", cpCard("", "", cpEmpty("set_admin_only")));
  const step = (label, key, unit, value, sub = "") => `<div class="row set"><div class="g"><div class="n">${cpTe(label)}</div>${sub ? `<div class="s">${cpTe(sub)}</div>` : ""}</div>${cpStepper(value, { action: "step", key, unit }, cpT("less"), cpT("more"))}</div>`;
  const flag = (label, key) => `<div class="row"><div class="g"><div class="n">${cpTe(label)}</div></div>${cpSwitch(s[key], cpT(label), { action: "flag", key })}</div>`;
  const text = (label, key, attrs) => `<label class="field">${cpTe(label)}<input data-setting="${key}" value="${cpEsc(s[key])}" ${attrs}></label>`;
  const watch = [
    step("set_limit", "limit", 0.5, cpMinutes(s.limit * 60), "set_limit_text"),
    step("set_out", "out_limit", 1, cpMinutes(s.out_limit * 60)),
    `<div class="row set"><div class="g"><div class="n">${cpTe("set_night")}</div><div class="s">${cpTe("set_night_text")}</div></div><span class="step"><input type="time" data-setting="night_from" value="${cpEsc(s.night_from)}" aria-label="${cpTe("from")}"><input type="time" data-setting="night_to" value="${cpEsc(s.night_to)}" aria-label="${cpTe("to")}"></span></div>`,
  ];
  const asks = [
    step("set_first", "wait_first", 1, cpMinutes(s.wait_first)),
    step("set_family", "wait_family", 5, cpMinutes(s.wait_family)),
    step("set_dose", "dose_late", 10, cpMinutes(s.dose_late)),
  ];
  const paused = inv.paused_until ? `<p class="muted">${cpTe("paused_until", { t: cpWhen(hass, inv.paused_until, c.now) })}</p><div class="acts">${cpBtn(cpT("resume"), "play", { action: "act", act: "resume" })}</div>` : `<p class="muted">${cpTe("pause_text")}</p><div class="acts">${[1, 7, 14].map((d) => cpBtn(cpDays(c.hass, d), "pause", { action: "act", act: "pause", hours: d * 24, ask: 1 })).join("")}</div>`;
  const panel = `${text("name", "name", 'maxlength="60"')}${text("her_phone", "phone", 'type="tel"')}<div class="rows">${flag("set_badge", "badge")}${flag("set_admin", "admin_only")}</div><div class="sub"><b>${cpTe("set_picture")}</b></div><div class="acts first">${["auto", "day", "night"].map((t) => cpBtn(cpT(`theme_${t}`), "", { action: "theme", value: t }, { on: s.illustration_theme === t })).join("")}</div>${cpBtn(cpT("set_entities"), "motion", { action: "options" })}`;
  return `<div class="split even"><div class="col">${b("watch", cpCard(cpT("set_watch"), "", cpRows(watch)))}${b("asks", cpCard(cpT("ladder"), "", `${cpRows(asks)}${text("set_message", "message", `maxlength="300" placeholder="${cpTe("msg_speaker")}"`)}`))}</div><div class="col">${b("pause", cpCard(cpT("set_pause"), "", paused))}${b("panel", cpCard(cpT("set_panel"), "", panel))}</div></div>`;
};
