"""The watch: the last movement, the outings, the alerts and who was asked, the medication, and what each day was like.

What must survive a restart is stored: a restart in the middle of an alert goes on with it, and never begins the count
of the quiet again. A message that cannot be sent is said and the next people are asked at once.
"""

from __future__ import annotations

import asyncio
import json
import logging
from collections.abc import Callable
from datetime import datetime, timedelta
from pathlib import Path
from typing import Any
from uuid import uuid4

import voluptuous as vol
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EVENT_HOMEASSISTANT_STARTED, STATE_UNAVAILABLE, STATE_UNKNOWN
from homeassistant.core import CoreState, Event, HomeAssistant, State, callback
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import area_registry as ar
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.debounce import Debouncer
from homeassistant.helpers.event import async_track_state_change_event, async_track_time_interval
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .const import (
    ALERT,
    AWAY,
    BLIND,
    CALM,
    CONF_CONTACTS,
    CONF_DOSE_LATE,
    CONF_DOSES,
    CONF_MESSAGE,
    CONF_NAME,
    DEFAULTS,
    DOMAIN,
    FALL,
    FAMILY,
    NIGHT,
    OK,
    OUT,
    PANEL_PATH,
    PAUSED,
    QUIET,
    SMOKE,
    SOS,
)
from .discovery import async_inventory
from .rules import dose_state, due, hour, is_up, ladder, new_day, night_end, tasks, usual

_LOGGER = logging.getLogger(__name__)
INTERVAL = timedelta(seconds=30)
EVENTS_KEPT = 300
DAYS_KEPT = 35
# Out: the front door moved, and no sensor saw anyone for this long after it closed
OUT_AFTER = timedelta(minutes=10)
# The movement of someone on the way out may be seen a little after the door
LEAVING = timedelta(seconds=45)
# Someone said they are on their way: the next people wait this long
GOING = timedelta(minutes=45)
# Nobody answers: everyone is told again, this often and this many times
AGAIN = timedelta(minutes=15)
AGAIN_TIMES = 4
# Every motion sensor silent for this long: the family is told that nobody watches
BLIND_AFTER = timedelta(minutes=15)
# Two movements of the night closer than this are the same time up
SAME_TIME_UP = timedelta(minutes=10)
LOW_BATTERY = 15
# A dose is taken when its sensor moves within this long before its hour
DOSE_BEFORE = timedelta(hours=2)
SILENT = (STATE_UNAVAILABLE, STATE_UNKNOWN)
URGENT = {"falls": FALL, "sos": SOS, "smoke": SMOKE}
ACTION = "care_panel"
PROBLEMS = (HomeAssistantError, ValueError, vol.Invalid)


def settings_of(entry: ConfigEntry) -> dict[str, Any]:
    """The settings, defaults filled in."""
    return {key: entry.options.get(key, default) for key, default in DEFAULTS.items()}


def _texts(language: str) -> dict[str, str]:
    """The panel's strings, for the messages: the language's over the English ones."""
    base = Path(__file__).parent / "frontend" / "i18n"
    out: dict[str, str] = {}
    for name in ("en", language.split("-")[0], language):
        path = base / f"{name}.json"
        if path.is_file():
            out.update(json.loads(path.read_text(encoding="utf-8")))
    return out


def _moment(value: str | None) -> datetime | None:
    return dt_util.parse_datetime(value) if value else None


class CarePanelManager:
    """What is known of the home, and the alert that goes on."""

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry) -> None:
        self.hass = hass
        self.entry = entry
        self.inventory: dict[str, Any] = {"rooms": [], "roles": {}}
        self.tasks: list[dict[str, Any]] = []
        self.status = OK
        self.sensor_id: str | None = None
        self.revision = 0
        self._shown = ""
        self._started = dt_util.now()
        self._store: Store[dict[str, Any]] = Store(hass, 1, f"{DOMAIN}.{entry.entry_id}")
        self._data: dict[str, Any] = {
            "last": None,
            "room": None,
            "rooms": {},
            "door_at": None,
            "outside": None,
            "episode": None,
            "paused_until": None,
            "blind_since": None,
            "blind_told": False,
            "days": [],
            "night_seen": None,
            "taken": {},
            "late_told": [],
            "events": [],
        }
        self._words: dict[str, str] = {}
        self._listeners: list[Callable[[], None]] = []
        self._untrack: Callable[[], None] | None = None
        self._lock = asyncio.Lock()
        self._scan = Debouncer(hass, _LOGGER, cooldown=10, immediate=False, function=self.async_rescan)

    # ── Start and stop ──
    async def async_start(self) -> None:
        """Read what is stored, find the sensors, and follow them."""
        self._data |= await self._store.async_load() or {}
        self._words = await self.hass.async_add_executor_job(_texts, self.hass.config.language)
        if self._data["last"] is None:
            self._data["last"] = dt_util.utcnow().isoformat()
        await self.async_rescan()
        on_unload = self.entry.async_on_unload
        on_unload(async_track_time_interval(self.hass, self._tick, INTERVAL))
        on_unload(self.hass.bus.async_listen("mobile_app_notification_action", self._answered))
        for event in (
            er.EVENT_ENTITY_REGISTRY_UPDATED,
            dr.EVENT_DEVICE_REGISTRY_UPDATED,
            ar.EVENT_AREA_REGISTRY_UPDATED,
        ):
            on_unload(self.hass.bus.async_listen(event, self._rescan_soon))
        if self.hass.state is not CoreState.running:
            # The integrations loaded after this one bring their entities; the grace after a start counts from there
            on_unload(self.hass.bus.async_listen(EVENT_HOMEASSISTANT_STARTED, self._all_started))
        on_unload(self._stop)

    @callback
    def _stop(self) -> None:
        self._scan.async_shutdown()
        if self._untrack:
            self._untrack()

    async def async_flush(self) -> None:
        """Write what waits to be written: read again after a reload, and not written after a removal."""
        await self._store.async_save(self._data)

    @callback
    def _rescan_soon(self, _: Event) -> None:
        self._scan.async_schedule_call()

    @callback
    def _all_started(self, _: Event) -> None:
        self._started = dt_util.now()
        self._scan.async_schedule_call()

    async def _tick(self, _: datetime) -> None:
        await self.async_evaluate()

    async def async_rescan(self) -> None:
        """Find the sensors again, and follow their states."""
        self.inventory = async_inventory(self.hass, dict(self.entry.options))
        roles = self.inventory["roles"]
        watched = {e for room in self.inventory["rooms"] for e in (*room["motion"], *room["doors"])}
        watched |= {roles["front_door"], *roles["falls"], *roles["sos"], *roles["smoke"]}
        watched |= {d["entity"] for d in settings_of(self.entry)[CONF_DOSES] if d.get("entity")}
        watched.discard(None)
        if self._untrack:
            self._untrack()
        self._untrack = async_track_state_change_event(self.hass, watched, self._changed)
        await self.async_evaluate()

    # ── What is known ──
    @property
    def last(self) -> datetime:
        """The last sign of life."""
        return _moment(self._data["last"]) or dt_util.utcnow()

    @property
    def room(self) -> str | None:
        """The room of the last movement."""
        return next((r["name"] for r in self.inventory["rooms"] if r["id"] == self._data["room"]), None)

    def _motion(self) -> list[str]:
        return [e for room in self.inventory["rooms"] for e in room["motion"]]

    def _is_silent(self, entity: str) -> bool:
        state = self.hass.states.get(entity)
        return state is None or state.state in SILENT

    def _due(self, settings: dict[str, Any]) -> datetime:
        outside = _moment(self._data["outside"])
        local = dt_util.as_local
        return due(local(self.last), local(outside) if outside else None, settings, self._started)

    @callback
    def async_snapshot(self) -> dict[str, Any]:
        """What the panel shows beside the states."""
        settings = settings_of(self.entry)
        today = dt_util.now().date().isoformat()
        data = self._data
        return {
            **self.inventory,
            "status": self.status,
            "last": data["last"],
            "room": data["room"],
            "seen": data["rooms"],
            "outside": data["outside"],
            "due": self._due(settings).isoformat(),
            "paused_until": data["paused_until"],
            "episode": data["episode"],
            "ladder": ladder(QUIET, settings, bool(self.inventory["roles"]["speaker"])),
            "days": data["days"],
            "usual": usual(data["days"], today),
            "taken": data["taken"],
            "events": data["events"],
        }

    # ── The log and the days ──
    def _log(self, kind: str, at: datetime | None = None, **values: Any) -> None:
        event = {"at": (at or dt_util.utcnow()).isoformat(), "kind": kind, **values}
        self._data["events"] = [*self._data["events"], event][-EVENTS_KEPT:]
        self._save()

    def _save(self) -> None:
        self._store.async_delay_save(lambda: self._data, 5)

    def _day(self, now: datetime) -> dict[str, Any]:
        """Today's counts (local moment)."""
        day = now.date().isoformat()
        if not self._data["days"] or self._data["days"][-1]["d"] != day:
            self._data["days"] = [*self._data["days"], new_day(day)][-DAYS_KEPT:]
            kept = {d["d"] for d in self._data["days"]}
            self._data["taken"] = {d: v for d, v in self._data["taken"].items() if d in kept}
            self._data["late_told"] = []
        return self._data["days"][-1]

    # ── What the sensors say ──
    @callback
    def _changed(self, event: Event) -> None:
        old, new = event.data["old_state"], event.data["new_state"]
        if old is None or new is None or old.state == new.state or new.state in SILENT:
            return
        # A sensor back from a silence only says that it is back; a button and an event hold the time they were pressed
        entity, back = new.entity_id, old.state in SILENT
        roles = self.inventory["roles"]
        for role, kind in URGENT.items():
            if entity in roles[role]:
                pressed = new.domain in ("button", "input_button", "event")
                if (pressed and not (back and old.state == STATE_UNAVAILABLE)) or (not pressed and new.state == "on"):
                    self._urgent(kind, new)
        if back:
            return
        room = next((r for r in self.inventory["rooms"] if entity in (*r["motion"], *r["doors"])), None)
        if room or entity == roles["front_door"]:
            self._moved(new, room)
        self._dose_seen(new)
        self.entry.async_create_task(self.hass, self.async_evaluate())

    @callback
    def _urgent(self, kind: str, state: State) -> None:
        """A fall, a call for help or smoke: over an alert for a long quiet, never twice for the same."""
        episode = self._data["episode"]
        if episode and episode["kind"] == kind:
            return
        if episode and episode["kind"] not in CALM:
            self._log(kind, name=state.name)
            return
        self._begin(kind, name=state.name)
        self.entry.async_create_task(self.hass, self.async_evaluate())

    @callback
    def _moved(self, state: State, room: dict[str, Any] | None) -> None:
        """Someone moved: a sensor of a room, or a door."""
        data, now = self._data, dt_util.now()
        at = dt_util.utcnow().isoformat()
        front = state.entity_id == self.inventory["roles"]["front_door"]
        door = front or bool(room and state.entity_id in room["doors"])
        data["last"] = at
        if room:
            data["room"] = room["id"]
            data["rooms"][room["id"]] = at
        if front:
            data["door_at"] = at
        # A sensor that goes quiet again ends a movement: it tells she is there, it is not another one. While she is
        # out, only the door or a new movement says she is back.
        rising = state.state == "on"
        if data["outside"] and (rising or front):
            self._log("back", since=data["outside"])
            data["outside"] = None
        if not door and rising:
            data["door_at"] = data["door_at"] if self._leaving(now) else None
            self._count(now)
        self._over("moved")
        self._save()

    def _leaving(self, now: datetime) -> bool:
        door = _moment(self._data["door_at"])
        return door is not None and now - door <= LEAVING

    def _count(self, now: datetime) -> None:
        settings, day = settings_of(self.entry), self._day(now)
        day["hours"][now.hour] += 1
        if is_up(now, settings):
            if day["first"] is None:
                day["first"] = now.strftime("%H:%M")
                self._log("up")
            return
        seen = _moment(self._data["night_seen"])
        if seen is None or now - seen > SAME_TIME_UP:
            day["night"] += 1
        self._data["night_seen"] = now.isoformat()

    @callback
    def _dose_seen(self, state: State) -> None:
        """The pill box was opened, or its button pressed."""
        if state.state == "off":
            return
        now = dt_util.now()
        taken = self._data["taken"].get(now.date().isoformat(), {})

        def away(dose: dict[str, Any]) -> timedelta:
            return datetime.combine(now.date(), hour(dose["time"]), now.tzinfo) - now

        doses = [d for d in settings_of(self.entry)[CONF_DOSES] if d.get("entity") == state.entity_id]
        due_now = [d for d in doses if d["id"] not in taken and away(d) <= DOSE_BEFORE]
        if due_now:
            # One opening, one dose: the closest in time (a missed one of this morning is not tonight's)
            self._take(min(due_now, key=lambda d: abs(away(d))), now)

    def _take(self, dose: dict[str, Any], now: datetime, by: str | None = None) -> None:
        self._day(now)
        self._data["taken"].setdefault(now.date().isoformat(), {})[dose["id"]] = now.strftime("%H:%M")
        self._log("dose_taken", name=dose["name"], **({"by": by} if by else {}))

    # ── The alert ──
    def _begin(self, kind: str, **values: Any) -> None:
        settings, now = settings_of(self.entry), dt_util.utcnow()
        steps = ladder(kind, settings, bool(self.inventory["roles"]["speaker"]))
        self._data["episode"] = {
            "id": uuid4().hex[:8],
            "kind": kind,
            "at": now.isoformat(),
            "since": self._data["outside"] if kind == AWAY else self._data["last"],
            "steps": [
                {"step": s["step"], "at": (now + timedelta(minutes=s["after"])).isoformat(), "done": None}
                for s in steps
            ],
            "again": 0,
            "going": None,
            **values,
        }
        self._log(kind, **values)

    @callback
    def _over(self, why: str, by: str | None = None) -> None:
        """An alert ends: those who were told are told so too. A movement does not end a fall or a call for help."""
        episode = self._data["episode"]
        if episode is None or (why == "moved" and episode["kind"] not in CALM):
            return
        self._data["episode"] = None
        self._log(why, **({"by": by} if by else {}))
        told = {s["step"] for s in episode["steps"] if s["done"] == "ok" and s["step"] != "speaker"}
        if told:
            text = self._say("msg_fine_by", by=by) if by else self._say("msg_moved")
            self.entry.async_create_task(self.hass, self._async_tell(told, self._say("msg_over"), text, episode["id"]))

    @callback
    def _answered(self, event: Event) -> None:
        """A button of a message was pressed on a phone."""
        parts = str(event.data.get("action") or "").split("|")
        episode = self._data["episode"]
        if len(parts) != 4 or parts[0] != ACTION or episode is None or parts[2] != episode["id"]:
            return
        contacts = settings_of(self.entry)[CONF_CONTACTS]
        by = next((c["name"] for c in contacts if c["id"] == parts[3]), None)
        self._answer(parts[1], by)
        self.entry.async_create_task(self.hass, self.async_evaluate())

    @callback
    def _answer(self, answer: str, by: str | None) -> None:
        episode = self._data["episode"]
        if episode is None:
            return
        if answer == "fine":
            # Seen or called: the quiet counts again from now
            self._data["last"] = dt_util.utcnow().isoformat()
            if self._data["outside"]:
                self._data["outside"] = self._data["last"]
            self._over("fine", by)
        elif answer == "going":
            until = dt_util.utcnow() + GOING
            episode["going"] = {"by": by, "until": until.isoformat()}
            self._log("going", **({"by": by} if by else {}))

    async def _async_follow(self, now: datetime) -> None:
        """Ask who is due; when nobody answers, tell everyone again a few times."""
        episode = self._data["episode"]
        if episode is None:
            return
        going = episode["going"] and _moment(episode["going"]["until"])
        if going and now < going:
            return
        for step in episode["steps"]:
            if self._data["episode"] is not episode:
                return  # answered meanwhile
            if step["done"] or _moment(step["at"]) > now:
                continue
            ok = await self._async_ask(step["step"], episode)
            step["done"] = "ok" if ok else "failed"
            if self._data["episode"] is not episode:
                # It ended while they were being told: they are told that too
                if ok and step["step"] != "speaker":
                    await self._async_tell({step["step"]}, self._say("msg_over"), "", episode["id"])
                return
            self._log("asked" if ok else "failed", step=step["step"])
            if not ok and episode["kind"] in CALM:
                # Nobody was reached: the next ones do not wait for an answer that cannot come
                later = next((s for s in episode["steps"] if not s["done"]), None)
                if later:
                    later["at"] = now.isoformat()
        if self._data["episode"] is not episode or any(not s["done"] for s in episode["steps"]):
            return
        people = {s["step"] for s in episode["steps"] if s["step"] != "speaker"}
        after = max([_moment(s["at"]) for s in episode["steps"]] + ([going] if going else []), default=now)
        if people and episode["again"] < AGAIN_TIMES and now >= after + AGAIN * (1 + episode["again"]):  # type: ignore[operator]
            episode["again"] += 1
            await self._async_alert(people, episode)
            self._log("again")

    async def _async_ask(self, step: str, episode: dict[str, Any]) -> bool:
        if step == "speaker":
            return await self._async_speak(settings_of(self.entry)[CONF_MESSAGE] or self._say("msg_speaker"))
        return await self._async_alert({step}, episode)

    async def _async_speak(self, text: str) -> bool:
        roles = self.inventory["roles"]
        speaker = roles["speaker"]
        if not speaker or self._is_silent(speaker):
            return False
        try:
            if speaker.startswith("assist_satellite."):
                await self._async_call("assist_satellite.announce", {"entity_id": speaker, "message": text})
            elif roles["tts"]:
                data = {"entity_id": roles["tts"], "media_player_entity_id": speaker, "message": text}
                await self._async_call("tts.speak", data)
            else:
                return False
        except PROBLEMS as err:
            _LOGGER.warning("The speaker could not ask: %s", err)
            return False
        return True

    async def _async_call(self, service: str, data: dict[str, Any]) -> None:
        domain, name = service.split(".")
        async with asyncio.timeout(60):
            await self.hass.services.async_call(domain, name, data, blocking=True)

    # ── The messages ──
    def _say(self, key: str, **values: Any) -> str:
        text = self._words.get(key, key)
        for name, value in values.items():
            text = text.replace(f"{{{name}}}", str(value))
        return text

    def _why(self, episode: dict[str, Any]) -> str:
        """The alert in a sentence."""
        kind = episode["kind"]
        since = _moment(episode["since"]) or dt_util.utcnow()
        at = dt_util.as_local(since).strftime("%H:%M")
        return self._say(f"msg_{kind}", time=at, room=self.room or "–", name=episode.get("name") or "")

    async def _async_alert(self, groups: set[str], episode: dict[str, Any]) -> bool:
        return await self._async_tell(groups, self._why(episode), self._say("msg_ask"), episode["id"], alert=True)

    async def _async_tell(self, groups: set[str], what: str, text: str, tag: str, *, alert: bool = False) -> bool:
        """A message to the phones of these groups; True when one at least got it."""
        settings = settings_of(self.entry)
        reached = False
        for contact in settings[CONF_CONTACTS]:
            if contact["group"] not in groups or not contact.get("notify"):
                continue
            data: dict[str, Any] = {"tag": f"{ACTION}_{tag}", "url": f"/{PANEL_PATH}", "clickAction": f"/{PANEL_PATH}"}
            if alert:
                # Heard even in silent mode
                data |= {
                    "ttl": 0,
                    "priority": "high",
                    "channel": "alarm_stream",
                    "push": {"sound": {"name": "default", "critical": 1, "volume": 1.0}},
                    "actions": [
                        {"action": f"{ACTION}|{answer}|{tag}|{contact['id']}", "title": self._say(f"act_{answer}")}
                        for answer in ("going", "fine")
                    ],
                }
            title = settings[CONF_NAME]
            try:
                await self._async_call(
                    f"notify.{contact['notify']}", {"title": title, "message": f"{what} {text}".strip(), "data": data}
                )
                reached = True
            except (*PROBLEMS, TimeoutError) as err:
                _LOGGER.warning("%s could not be told: %s", contact["notify"], err)
        return reached

    # ── The rules ──
    async def async_evaluate(self) -> None:
        """Read the rules again; tell the panel, the sensors and the phones what changed."""
        async with self._lock:
            await self._async_evaluate()

    async def _async_evaluate(self) -> None:
        data, settings = self._data, settings_of(self.entry)
        now = dt_util.now()
        self._day(now)
        motion = self._motion()
        blind = bool(motion) and all(self._is_silent(e) for e in motion)
        paused = _moment(data["paused_until"])
        if paused and now >= paused:
            data["paused_until"] = paused = None
            data["last"] = dt_util.utcnow().isoformat()
            self._log("resumed")
        self._look_outside(now)
        await self._async_blind(blind, bool(paused), now)
        if motion and not blind and not paused and data["episode"] is None and now >= self._due(settings):
            self._begin(AWAY if data["outside"] else QUIET)
        await self._async_follow(dt_util.utcnow())
        late = await self._async_doses(now, settings, bool(paused))
        self.tasks = tasks(
            settings,
            episode=data["episode"],
            blind=blind,
            has_motion=bool(motion),
            silent=[self._name(e) for e in (*motion, *self.inventory["roles"]["smoke"]) if self._is_silent(e)],
            batteries=self._low_batteries(),
            late=late,
            reachable=any(c.get("notify") for c in settings[CONF_CONTACTS]),
        )
        self.status = (
            ALERT
            if data["episode"]
            else PAUSED
            if paused
            else BLIND
            if blind or not motion
            else OUT
            if data["outside"]
            else NIGHT
            if night_end(now, settings)
            else OK
        )
        self._update()

    def _look_outside(self, now: datetime) -> None:
        """She went out: the front door moved, is closed, and nothing moved inside since."""
        data = self._data
        door = _moment(data["door_at"])
        front = self.inventory["roles"]["front_door"]
        if data["outside"] or door is None or front is None or now - door < OUT_AFTER:
            return
        inside = any((s := self.hass.states.get(e)) and s.state == "on" for e in self._motion())
        shut = (state := self.hass.states.get(front)) and state.state == "off"
        if inside or not shut:
            return
        data["door_at"] = None
        data["outside"] = door.isoformat()
        self._day(now)["outs"] += 1
        self._log("out", at=door)

    async def _async_blind(self, blind: bool, paused: bool, now: datetime) -> None:
        """No motion sensor answers: nobody watches, and that is said."""
        data = self._data
        if not blind:
            if data["blind_told"]:
                self._log("seeing")
            if data["blind_since"]:
                # What happened meanwhile is not known: the quiet counts from now
                data["last"] = dt_util.utcnow().isoformat()
            data["blind_since"], data["blind_told"] = None, False
            return
        data["blind_since"] = data["blind_since"] or now.isoformat()
        waited = now - max(_moment(data["blind_since"]), self._started)  # type: ignore[type-var]
        if not data["blind_told"] and not paused and waited >= BLIND_AFTER:
            data["blind_told"] = True
            self._log("blind")
            await self._async_tell({FAMILY}, self._say("task_blind"), "", "blind")

    async def _async_doses(self, now: datetime, settings: dict[str, Any], paused: bool) -> list[dict[str, Any]]:
        """The doses that are late; the family is told once of each."""
        if paused:
            return []
        taken = self._data["taken"].get(now.date().isoformat(), {})
        late = [d for d in settings[CONF_DOSES] if dose_state(d, taken, now, settings[CONF_DOSE_LATE]) == "late"]
        for dose in late:
            if dose["id"] not in self._data["late_told"]:
                self._data["late_told"] = [*self._data["late_told"], dose["id"]]
                self._log("dose_late", name=dose["name"])
                text = self._say("task_dose", name=dose["name"], time=dose["time"])
                await self._async_tell({FAMILY}, text, "", f"dose_{dose['id']}")
        return late

    def _name(self, entity: str) -> str:
        state = self.hass.states.get(entity)
        return state.name if state else entity

    def _low_batteries(self) -> list[tuple[str, int]]:
        out = []
        for entity in self.inventory["roles"]["batteries"]:
            state = self.hass.states.get(entity)
            try:
                value = float(state.state) if state else 100
            except ValueError:
                continue
            if value <= LOW_BATTERY:
                out.append((self._name(entity), round(value)))
        return out

    # ── What the user asks for ──
    async def async_act(self, action: str, by: str | None, *, hours: float = 24, dose: str | None = None) -> None:
        """A button of the panel."""
        async with self._lock:
            now = dt_util.now()
            if action in ("fine", "going"):
                self._answer(action, by)
            elif action == "pause":
                self._data["paused_until"] = (now + timedelta(hours=hours)).isoformat()
                if (episode := self._data["episode"]) and episode["kind"] in CALM:
                    self._over("fine", by)
                self._log("paused", until=self._data["paused_until"], **({"by": by} if by else {}))
            elif action == "resume" and self._data["paused_until"]:
                self._data |= {"paused_until": None, "last": dt_util.utcnow().isoformat()}
                self._log("resumed", **({"by": by} if by else {}))
            elif action in ("take", "untake"):
                self._mark(action == "take", dose, now, by)
            elif action == "test":
                self._log("test", **({"by": by} if by else {}))
                await self._async_tell({"neighbour", FAMILY}, self._say("msg_test"), "", "test")
            self._save()
            await self._async_evaluate()

    def _mark(self, on: bool, dose: str | None, now: datetime, by: str | None) -> None:
        """A dose ticked in the panel, or ticked by mistake."""
        found = next((d for d in settings_of(self.entry)[CONF_DOSES] if d["id"] == dose), None)
        taken = self._data["taken"].get(now.date().isoformat(), {})
        if found and on and dose not in taken:
            self._take(found, now, by)
        elif not on:
            taken.pop(dose, None)

    async def async_options_updated(self) -> None:
        """The rooms, a role or a setting changed."""
        await self.async_rescan()

    # ── Those who follow ──
    @callback
    def async_listen(self, update: Callable[[], None]) -> Callable[[], None]:
        """Call ``update`` when something changed."""
        self._listeners.append(update)
        return lambda: self._listeners.remove(update)

    @callback
    def _update(self) -> None:
        shown = json.dumps([self.status, self.tasks, self.async_snapshot(), settings_of(self.entry)], default=str)
        if shown == self._shown:
            return
        self._shown = shown
        self.revision += 1
        for update in self._listeners:
            update()
