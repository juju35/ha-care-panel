"""Finds what the watch reads: the rooms and their motion sensors, the front door, the detectors, the batteries.

Everything comes from the registries and the device classes; an option ``role__<role>`` replaces what is found.
Never a camera: a camera is not looked for, and cannot be picked.
"""

from __future__ import annotations

import re
import unicodedata
from typing import Any

from homeassistant.core import HomeAssistant, State
from homeassistant.helpers import area_registry as ar
from homeassistant.helpers import device_registry as dr
from homeassistant.helpers import entity_registry as er

from .const import CONF_AREAS

MOTION = {"motion", "occupancy", "presence"}
DOORS = {"door", "opening", "garage_door"}
SMOKE = {"smoke", "gas", "carbon_monoxide"}

ROOMS = {
    "bedroom": r"bed ?room|chambre|schlafzimmer|dormitorio|camera da letto|slaapkamer|quarto|sypialnia|спаваћа|"
    r"dormitor|sovevaer|sovrum|спалня|спальня|спальн|haloszoba|spaln|loznice|gulamist|υπνοδωματ",
    "bathroom": r"bath|shower|toilet|wc|salle de bain|salle d.eau|badezimmer|bano|bagno|badkamer|casa de banho|"
    r"lazienk|купатил|baie|badevaer|badrum|баня|ванна|furdo|kupel|koupeln|kopalnic|vannas|μπανιο",
    "kitchen": r"kitchen|cuisine|kuche|cocina|cucina|keuken|cozinha|kuchni|кухи|bucatari|kokken|kok|кухн|konyha|"
    r"kuchyn|kuhinj|virtuve|κουζιν",
    "living": r"living|lounge|salon|sejour|wohnzimmer|soggiorno|woonkamer|sala|pokoj dzienny|дневн|sufragerie|stue|"
    r"vardagsrum|хол|гостин|вітальн|nappali|obyva|dnevn|viesistab|σαλονι",
    "hall": r"hall|entry|entrance|corridor|entree|couloir|flur|diele|pasillo|ingresso|gang|corredor|przedpokoj|"
    r"ходник|hol|entre|korridor|коридор|прихож|eloszoba|chodb|hodnik|gaiten|διαδρομ",
}
FRONT = (
    r"front|entrance|main door|entree|haustur|eingang|wohnungstur|puerta principal|ingresso|voordeur|entrada|"
    r"wejsci|улазн|intrare|hoveddor|ytterdorr|входн|вхідн|bejarat|vchod|vhodn|ieej|εισοδ"
)


def norm(text: str) -> str:
    """Lower case, without accents."""
    flat = unicodedata.normalize("NFD", text.lower())
    return (
        "".join(c for c in flat if not unicodedata.combining(c)).replace("ø", "o").replace("æ", "ae").replace("ł", "l")
    )


def _match(pattern: str, text: str) -> bool:
    return re.search(rf"\b(?:{norm(pattern)})", norm(text)) is not None


def room_type(name: str) -> str:
    """What a room is, from its name."""
    return next((kind for kind, words in ROOMS.items() if _match(words, name)), "other")


def async_inventory(hass: HomeAssistant, options: dict[str, Any]) -> dict[str, Any]:
    """The rooms with a sensor, and the entity of each role."""
    entities, devices, areas = er.async_get(hass), dr.async_get(hass), ar.async_get(hass)
    chosen = set(options.get(CONF_AREAS) or [])
    found: dict[str, list[tuple[State, str | None]]] = {"motion": [], "doors": [], "smoke": [], "batteries": []}
    temperature: dict[str, str] = {}

    def area_of(entity: str) -> str | None:
        entry = entities.async_get(entity)
        if entry is None:
            return None
        device = devices.async_get(entry.device_id) if entry.device_id else None
        return entry.area_id or (device.area_id if device else None)

    for state in sorted(hass.states.async_all(("binary_sensor", "sensor")), key=lambda s: s.entity_id):
        entry = entities.async_get(state.entity_id)
        if entry is None or entry.hidden_by:
            continue
        area = area_of(state.entity_id)
        if area is None or (chosen and area not in chosen):
            continue
        cls = state.attributes.get("device_class")
        if state.domain == "sensor":
            if cls == "battery":
                found["batteries"].append((state, area))
            elif cls == "temperature" and not entry.entity_category:
                temperature.setdefault(area, state.entity_id)
        elif entry.entity_category is None:
            for role, classes in (("motion", MOTION), ("doors", DOORS), ("smoke", SMOKE)):
                if cls in classes:
                    found[role].append((state, area))

    def picked(role: str) -> list[str] | None:
        value = options.get(f"role__{role}")
        return None if not value else value if isinstance(value, list) else [value]

    motion = picked("motion") or [s.entity_id for s, _ in found["motion"]]
    doors = [s.entity_id for s, _ in found["doors"]]
    front = picked("front_door") or [s.entity_id for s, _ in found["doors"] if _match(FRONT, s.name)][:1]
    # An outing is only seen with a sensor on the front door: a door of another room says nothing of it
    names = {a.id: a.name for a in areas.async_list_areas()}
    rooms: dict[str, dict[str, Any]] = {}
    for entity in motion:
        state = hass.states.get(entity)
        area = area_of(entity)
        name = names.get(area or "") or (state.name if state else entity)
        room = rooms.setdefault(
            area or entity,
            {
                "id": area or entity,
                "name": name,
                "type": room_type(name),
                "motion": [],
                "doors": [],
                "temperature": None,
            },
        )
        room["motion"].append(entity)
        room["temperature"] = temperature.get(area or "")
    for entity in {*doors, *front}:
        area = area_of(entity)
        if area in rooms:
            rooms[area]["doors"].append(entity)
    for room in rooms.values():
        room["doors"].sort()
    single = {role: (picked(role) or [None])[0] for role in ("speaker", "tts")}
    if single["speaker"] and single["tts"] is None:
        single["tts"] = next(iter(sorted(hass.states.async_entity_ids("tts"))), None)
    return {
        "rooms": list(rooms.values()),
        "roles": {
            "front_door": front[0] if front else None,
            **single,
            "falls": picked("falls") or [],
            "sos": picked("sos") or [],
            "smoke": picked("smoke") or [s.entity_id for s, _ in found["smoke"]],
            "batteries": picked("batteries") or [s.entity_id for s, _ in found["batteries"]],
        },
    }
