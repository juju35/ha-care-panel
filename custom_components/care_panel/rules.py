"""The rules of the watch: plain functions, without a sentence (the panel and the notifications write them)."""

from __future__ import annotations

from datetime import datetime, time, timedelta
from statistics import median
from typing import Any

from .const import (
    CALM,
    CONF_CONTACTS,
    CONF_LIMIT,
    CONF_NIGHT_FROM,
    CONF_NIGHT_TO,
    CONF_OUT_LIMIT,
    CONF_WAIT_FAMILY,
    CONF_WAIT_FIRST,
    FAMILY,
    NEIGHBOUR,
)

# Home Assistant was off: nothing is known of that time, so a first check waits at least this long
AFTER_START = timedelta(minutes=15)
# She gets up at most this long before the end of the night
EARLY_UP = timedelta(minutes=60)
# Days needed before saying what is usual
ENOUGH = 5


def hour(value: str) -> time:
    """An hour of the settings: "07:30"."""
    hours, minutes = value.split(":")[:2]
    return time(int(hours), int(minutes))


def night_end(at: datetime, settings: dict[str, Any]) -> datetime | None:
    """The end of the night this local moment is in; None by day."""
    start, end = hour(settings[CONF_NIGHT_FROM]), hour(settings[CONF_NIGHT_TO])
    now = at.time().replace(tzinfo=None)
    if start == end:
        return None
    inside = start <= now < end if start < end else now >= start or now < end
    if not inside:
        return None
    day = at.date() + timedelta(days=1 if start > end and now >= start else 0)
    return datetime.combine(day, end, at.tzinfo)


def due(last: datetime, outside: datetime | None, settings: dict[str, Any], started: datetime) -> datetime:
    """When the quiet has lasted too long (local moments).

    The night does not count: a check that would fall in it waits for the limit after its end. An outing has its own
    limit, by night too.
    """
    if outside:
        at = outside + timedelta(hours=settings[CONF_OUT_LIMIT])
    else:
        limit = timedelta(hours=settings[CONF_LIMIT])
        at = (night_end(last, settings) or last) + limit
        if end := night_end(at, settings):
            at = end + limit
    return max(at, started + AFTER_START)


def ladder(kind: str, settings: dict[str, Any], speaker: bool) -> list[dict[str, Any]]:
    """Who is asked, and after how many minutes: the speaker at home, the neighbours, the family.

    A step with nobody to ask is left out and the next one takes its place. A fall, a call for help or smoke asks
    everyone at once.
    """
    first, family = settings[CONF_WAIT_FIRST], settings[CONF_WAIT_FAMILY]
    groups = {c["group"] for c in settings[CONF_CONTACTS] if c.get("notify")}
    steps = [
        *([("speaker", first)] if speaker else []),
        *([(NEIGHBOUR, family)] if NEIGHBOUR in groups else []),
        *([(FAMILY, 0)] if FAMILY in groups else []),
    ]
    out, after = [], 0
    for step, wait in steps:
        out.append({"step": step, "after": after})
        after += wait if kind in CALM else 0
    return out


def new_day(day: str) -> dict[str, Any]:
    """What is kept of a day: no more than counts."""
    return {"d": day, "first": None, "hours": [0] * 24, "night": 0, "outs": 0}


def is_up(at: datetime, settings: dict[str, Any]) -> bool:
    """A movement at this local moment may be the first of the day, not one of the night."""
    end = night_end(at, settings)
    return end is None or end - at <= EARLY_UP


def usual(days: list[dict[str, Any]], today: str) -> dict[str, Any]:
    """What the days before say: when she gets up (minutes after midnight), and the movements of each hour."""
    known = [d for d in days if d["d"] != today and any(d["hours"])]
    ups = [int(d["first"][:2]) * 60 + int(d["first"][3:5]) for d in known if d["first"]]
    enough = len(known) >= ENOUGH
    return {
        "days": len(known),
        "up": round(median(ups)) if len(ups) >= ENOUGH else None,
        "hours": [round(median(d["hours"][h] for d in known), 1) for h in range(24)] if enough else None,
    }


def dose_state(dose: dict[str, Any], taken: dict[str, str], now: datetime, late: float) -> str:
    """Taken, to come, due now or late (local moment)."""
    if dose["id"] in taken:
        return "taken"
    at = datetime.combine(now.date(), hour(dose["time"]), now.tzinfo)
    if now < at:
        return "coming"
    return "late" if now >= at + timedelta(minutes=late) else "due"


def tasks(
    settings: dict[str, Any],
    *,
    episode: dict[str, Any] | None,
    blind: bool,
    has_motion: bool,
    silent: list[str],
    batteries: list[tuple[str, int]],
    late: list[dict[str, Any]],
    reachable: bool,
) -> list[dict[str, Any]]:
    """What needs someone, alerts first."""
    out: list[dict[str, Any]] = []
    if episode:
        out.append({"key": "episode", "kind": episode["kind"], "level": "alert", "name": episode.get("name") or ""})
    if not has_motion:
        out.append({"key": "no_motion", "kind": "no_motion", "level": "warn"})
    elif blind:
        out.append({"key": "blind", "kind": "blind", "level": "alert"})
    if not reachable:
        out.append({"key": "no_contact", "kind": "no_contact", "level": "warn"})
    out += [
        {"key": f"dose:{d['id']}", "kind": "dose", "level": "warn", "name": d["name"], "at": d["time"]} for d in late
    ]
    if silent and not blind:
        out.append({"key": "silent", "kind": "silent", "level": "warn", "n": len(silent), "name": ", ".join(silent)})
    out += [{"key": f"battery:{n}", "kind": "battery", "level": "warn", "name": n, "n": v} for n, v in batteries]
    return out
