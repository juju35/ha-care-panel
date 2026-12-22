// ── The panel ──
import { CARE_PANEL_VERSION, CP_ACCENT, CP_TABS, cpEsc, cpHomeDay, cpHomeHour, cpLang, cpLoadStrings, cpMinutes, cpT, cpTe, cpTime, cpWhen } from "./core.js";
import { CP_PATHS } from "./icons.js";
import { cpBannerSvg } from "./art.js";
import { cpFold } from "./fold.js";
import { CP_CSS } from "./styles.js";
import { cpContactsTab, cpHomeTab, cpMedicationTab, cpSettingsTab, cpTodayTab, cpTrendsTab } from "./tabs.js";
import { cpIcon } from "./widgets.js";

const CP_TAB_ICONS = Object.fromEntries(CP_TABS.map((t) => [t, CP_PATHS[t === "settings" ? "cog" : t]]));
const CP_DRAW = { today: cpTodayTab, home: cpHomeTab, trends: cpTrendsTab, medication: cpMedicationTab, contacts: cpContactsTab, settings: cpSettingsTab };
const CP_TONE = { ok: "good", night: "info", out: "cold", paused: "idle", blind: "bad", alert: "bad" };
const CP_MINUTE = 60000;

export class CarePanel extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._tab = "today";
    this._inv = null;
    this._form = null; // the contact or the medication being written
    this._armed = "";
    this._toast = "";
    this._blocks = new Map(); // block -> what it holds, so that only what changed is drawn again
    // Back on the page: what changed meanwhile is asked again
    this._seen = () => {
      if (!document.hidden) this._inventory().then((ok) => ok && this._render());
    };
    this.shadowRoot.addEventListener("click", (ev) => this._onClick(ev));
    this.shadowRoot.addEventListener("change", (ev) => this._onChange(ev));
  }

  set hass(hass) {
    const first = !this._hass;
    const lang = first ? "" : cpLang(this._hass);
    const back = this._hass?.connected === false && hass.connected;
    this._hass = hass;
    if (back) this._seen();
    this.classList?.toggle("dark", !!hass.themes?.darkMode);
    if (first) this._start();
    else if (lang !== cpLang(hass)) cpLoadStrings(hass).then(() => this._render(true));
    else if (this._inv) {
      const revision = hass.states[this._inv.sensor]?.attributes?.revision;
      if (revision !== this._revision) {
        this._revision = revision;
        this._inventory().then((ok) => ok && this._render());
      }
      if (this._signature() !== this._sig) this._render();
    }
    const menu = this.shadowRoot.querySelector("ha-menu-button");
    if (menu) menu.hass = hass;
  }
  get hass() {
    return this._hass;
  }
  set narrow(v) {
    this._narrow = v;
    const menu = this.shadowRoot.querySelector("ha-menu-button");
    if (menu) menu.narrow = v;
  }
  set route(r) {
    const tab = String(r?.path || "").replace(/^\//, "").split("/")[0];
    if (!CP_TABS.includes(tab) || tab === this._tab) return;
    this._tab = tab;
    if (this._inv) this._render();
  }
  set panel(p) {
    this._panel = p;
  }
  connectedCallback() {
    // Home Assistant paints the custom panel's wrapper with the page color: transparent, so that the background a
    // theme sets (ha-panel-background) shows behind the panel
    const wrapper = this.parentElement;
    if (wrapper?.localName === "ha-panel-custom") wrapper.style.backgroundColor = "transparent";
    document.addEventListener("visibilitychange", this._seen);
    this._minute = setInterval(() => document.hidden || this._render(), CP_MINUTE);
    if (this._inv) this._render(true);
  }
  disconnectedCallback() {
    document.removeEventListener("visibilitychange", this._seen);
    clearInterval(this._minute);
    clearTimeout(this._armTimer);
    this._fold?.detach();
    this._fold = null;
  }

  async _start() {
    await cpLoadStrings(this._hass);
    if (await this._inventory()) this._render(true);
  }
  async _inventory() {
    try {
      const { states } = this._hass; // as asked: a change on the way is asked again
      this._inv = await this._hass.callWS({ type: "care_panel/inventory" });
      this._revision = states[this._inv.sensor]?.attributes?.revision;
      return true;
    } catch (_e) {
      if (!this._inv && this._hass) this.shadowRoot.innerHTML = `<style>${CP_CSS}</style><main><div class="card empty">${cpTe("failed")}</div></main>`;
      return false;
    }
  }

  // ── Drawing ──
  _night() {
    const t = this._inv.settings.illustration_theme;
    return t === "night" || (t !== "day" && !!this._hass.themes?.darkMode);
  }
  /** Everything the tabs read. */
  _context() {
    const hass = this._hass;
    const now = Date.now();
    return {
      hass,
      inv: this._inv,
      settings: this._inv.settings,
      tasks: hass.states[this._inv.sensor]?.attributes?.tasks || [],
      admin: !!hass.user?.is_admin,
      form: this._form,
      today: cpHomeDay(hass, now),
      nowTime: cpHomeHour(hass, now),
      now,
    };
  }
  /** The states the panel shows: it is drawn again only when one of them changes. */
  _signature() {
    const h = this._hass;
    if (this._idsFor !== this._inv) {
      const { roles, rooms, sensor } = this._inv;
      const ids = [sensor, ...Object.values(roles).flat(), ...rooms.flatMap((r) => [r.temperature, ...r.motion, ...r.doors])];
      this._ids = [...new Set(ids)].filter((id) => id && h.states[id]);
      this._idsFor = this._inv;
    }
    return `${h.themes?.darkMode}|${this._ids.map((id) => h.states[id]?.last_updated ?? h.states[id]?.state).join()}`;
  }
  _render(full = false) {
    if (!this._inv || !this._hass) return;
    // A field being filled is not drawn again under the user's fingers
    const field = this.shadowRoot.activeElement;
    if (!full && ["input", "select"].includes(field?.localName)) return;
    this._sig = this._signature();
    const c = this._context();
    const tab = this._tab;
    const night = this._night();
    const { status, episode, outside, last, room, rooms } = c.inv;
    const blocks = new Map();
    const b = (id, html) => {
      blocks.set(id, html);
      return `<div class="b" data-b="${id}"></div>`;
    };
    const n = c.tasks.length;
    const tone = CP_TONE[status] || "good";
    const says = episode ? cpT(`task_${episode.kind}`, { name: episode.name || "" }) : cpT(`st_${status}`);
    b("status", `<span class="pill t-${tone}" style="--c:var(--cp-${tone})">${cpEsc(says)}</span>`);
    const minutes = (c.now - Date.parse(last)) / CP_MINUTE;
    const seen = minutes < 60 ? cpT("ago", { t: cpMinutes(minutes) }) : cpWhen(c.hass, last, c.now);
    const where = rooms.find((r) => r.id === room)?.name;
    b("sub", `<span>${cpEsc(outside ? cpT("out_since", { t: cpTime(c.hass, outside) }) : where ? cpT("in_room", { room: where, t: seen }) : seen)}</span>`);
    b("scene", cpBannerSvg(night, !!episode));
    const body = CP_DRAW[tab](c, b);
    const counts = { today: n || "" };
    const nav = CP_TABS.map((t) => `<button class="tab${t === tab ? " active" : ""}" role="tab" aria-selected="${t === tab}" data-tab="${t}" title="${cpTe(`tab_${t}`)}"><svg class="i ti" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${CP_TAB_ICONS[t]}"/></svg><span class="tl">${cpTe(`tab_${t}`)}</span>${counts[t] ? `<span class="cnt">${cpEsc(counts[t])}</span>` : ""}</button>`).join("");
    const layout = `<style>${CP_CSS}</style><div class="banner${night ? " night" : ""}"><div class="b" data-b="scene"></div>
      <div class="htext"><ha-menu-button></ha-menu-button><span class="hicon t-${tone}" style="--c:var(--cp-${tone})">${cpIcon(episode ? "alertHome" : "heart", 26)}</span><div class="tt"><div class="trow"><span class="n">${cpEsc(c.settings.name)}</span><div class="b" data-b="status"></div></div><div class="sub b" data-b="sub"></div></div></div>
      <div class="hbtns"><button class="hbtn" data-action="refresh" aria-label="${cpTe("refresh")}" title="${cpTe("refresh")}">${cpIcon("refresh")}</button></div></div>
      <nav class="tabs" role="tablist">${nav}</nav><main><div class="stack">${body}</div>${this._toast ? `<div class="toast" role="alert">${cpTe(this._toast)}</div>` : ""}</main>`;
    // The folded bar copies the status pill: drawn again with it
    const stale = !!this.hasAttribute?.("pf-folded") && this._blocks.get("status") !== blocks.get("status");
    if (full || stale || layout !== this._layout) this._drawAll(layout, blocks, tone);
    else for (const [id, html] of blocks) if (this._blocks.get(id) !== html) this._fill(id, html);
    this._blocks = blocks;
    this._arm();
  }
  _fill(id, html) {
    const el = this.shadowRoot.querySelector(`[data-b="${id}"]`);
    if (el) el.innerHTML = html;
  }
  _drawAll(layout, blocks, tone) {
    const folded = !!this.hasAttribute?.("pf-folded");
    this._fold?.detach();
    this._layout = layout;
    // Each block in its place at once: the page keeps its height, and its scroll
    this.shadowRoot.innerHTML = layout.replace(/(<div class="[^"]*\bb" data-b="([\w-]+)">)<\/div>/g, (m, open, id) => (blocks.has(id) ? `${open}${blocks.get(id)}</div>` : m));
    const menu = this.shadowRoot.querySelector("ha-menu-button");
    if (menu) {
      menu.hass = this._hass;
      menu.narrow = this._narrow;
    }
    // On a phone, the active tab may be past the edge
    const nav = this.shadowRoot.querySelector(".tabs");
    const active = nav?.querySelector(".active");
    if (active) nav.scrollLeft = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
    this._fold = cpFold(this, {
      top: ".banner",
      tabs: ".tabs",
      tab: ".tab",
      key: (x) => x.dataset.tab,
      icons: CP_TAB_ICONS,
      name: ".tt .n",
      sub: ".tt .sub",
      icon: ".hicon",
      status: ".tt .pill",
      acts: ".hbtns > .hbtn",
      statusColor: () => `var(--cp-${tone})`,
      accent: "var(--cp-accent)",
      menu: () => ({ hass: this._hass, narrow: this._narrow }),
      folded,
    });
  }

  // ── Actions ──
  /** A button that asks once more shows it until it is pressed again, or for four seconds. */
  _arm() {
    if (!this._armed) return;
    for (const el of this.shadowRoot.querySelectorAll?.("[data-ask]") || []) {
      if (this._askKey(el.dataset) !== this._armed) continue;
      el.classList.add("arm");
      el.textContent = cpT("confirm");
    }
  }
  _askKey(d) {
    return `${d.action}|${d.act || ""}|${d.id || d.hours || ""}`;
  }
  _disarm() {
    clearTimeout(this._armTimer);
    this._armed = "";
  }
  /** A field of the settings: saved as soon as it is given. */
  async _onChange(ev) {
    const el = ev.composedPath()[0];
    const key = el.dataset?.setting;
    if (!key) return;
    el.blur();
    const value = el.value.trim();
    if (!value && ["name", "night_from", "night_to"].includes(key)) return this._render(true);
    try {
      await this._save({ [key]: value });
    } catch (_e) {
      this._toast = "failed";
      this._render(true);
    }
  }
  async _onClick(ev) {
    const el = ev.composedPath().find((n) => n instanceof Element && (n.dataset?.tab || n.dataset?.goto || n.dataset?.action || n.localName === "a"));
    if (!el || el.disabled || el.localName === "a") return;
    const d = el.dataset;
    const tab = d.tab || d.goto;
    if (tab) {
      this._disarm();
      this._form = null;
      this._tab = tab;
      history.replaceState(null, "", `/${this._panel?.url_path || "care"}/${tab}`);
      this._render();
      return;
    }
    if (d.ask) {
      const key = this._askKey(d);
      if (this._armed !== key) {
        this._disarm();
        this._armed = key;
        this._armTimer = setTimeout(() => {
          this._disarm();
          this._render(true);
        }, 4000);
        this._arm();
        return;
      }
      this._disarm();
      this._render(true); // the button says what it does again
    }
    try {
      await this._act(d, el);
      if (this._toast) {
        this._toast = "";
        this._render(true);
      }
    } catch (_e) {
      this._toast = "failed";
      this._render(true);
    }
  }
  async _act(d, el) {
    const s = this._inv.settings;
    switch (d.action) {
      case "refresh":
        el.classList.add("spin");
        await this._inventory();
        this._render(true);
        return;
      case "more":
        this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: d.entity }, bubbles: true, composed: true }));
        return;
      case "act":
        await this._hass.callWS({ type: "care_panel/act", action: d.act, ...(d.hours ? { hours: Number(d.hours) } : {}) });
        return this._reload();
      case "dose":
        await this._hass.callWS({ type: "care_panel/act", action: d.act, dose: d.id });
        return this._reload();
      case "form":
        this._form = d.kind ? { kind: d.kind, row: s[d.kind === "dose" ? "doses" : "contacts"].find((x) => x.id === d.id) } : null;
        this._render(true);
        return;
      case "save_row":
        return this._saveRow();
      case "remove_row": {
        const key = this._form.kind === "dose" ? "doses" : "contacts";
        this._form = null;
        return this._save({ [key]: s[key].filter((x) => x.id !== d.id) });
      }
      case "options":
        history.pushState(null, "", "/config/integrations/integration/care_panel");
        window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
        return;
      case "theme":
        return this._save({ illustration_theme: d.value });
      case "flag":
        return this._save({ [d.key]: !s[d.key] });
      case "step":
        return this._save({ [d.key]: Math.round((s[d.key] + Number(d.by) * Number(d.unit)) * 10) / 10 });
      default:
    }
  }
  async _reload() {
    if (await this._inventory()) this._render(true);
  }
  /** A contact or a medication, written in the form: the others are sent with it. */
  async _saveRow() {
    const { kind, row } = this._form;
    const [key, fields] = kind === "dose" ? ["doses", ["name", "time", "entity"]] : ["contacts", ["name", "group", "phone", "notify"]];
    const written = Object.fromEntries(fields.map((f) => [f, (this.shadowRoot.querySelector(`.form [name="${f}"]`)?.value || "").trim()]));
    const bad = !written.name || (kind === "dose" ? !/^\d\d:\d\d$/.test(written.time) || (written.entity && !this._hass.states[written.entity]) : written.phone && !/^[+\d][\d .()/-]{0,30}$/.test(written.phone));
    if (bad) {
      this._form = { ...this._form, row: row ? { ...row, ...written } : undefined, error: true };
      if (!row) this._form.draft = written; // what was typed stays
      this._render(true);
      return;
    }
    const list = this._inv.settings[key];
    this._form = null;
    await this._save({ [key]: row ? list.map((x) => (x.id === row.id ? { ...x, ...written } : x)) : [...list, written] });
  }
  async _save(changes) {
    const { settings } = await this._hass.callWS({ type: "care_panel/update_settings", ...changes });
    this._inv = { ...this._inv, settings };
    await this._reload();
  }
}
if (!customElements.get("care-panel")) customElements.define("care-panel", CarePanel);
console.info(`%c CARE-PANEL %c v${CARE_PANEL_VERSION} `, `color:#fff;background:${CP_ACCENT};font-weight:700`, "");
