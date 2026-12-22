"""Diagnostics: what was found and the settings (no name, no phone number, no hour of a movement)."""

from __future__ import annotations

from typing import Any

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant

from .const import CONF_CONTACTS, CONF_DOSES, CONF_MESSAGE, CONF_NAME, CONF_PHONE, VERSION
from .manager import settings_of


async def async_get_config_entry_diagnostics(hass: HomeAssistant, entry: ConfigEntry) -> dict[str, Any]:
    """The inventory of the entry."""
    manager = entry.runtime_data
    settings = settings_of(entry)
    contacts = settings[CONF_CONTACTS]
    snapshot = manager.async_snapshot()
    return {
        "version": VERSION,
        "settings": {
            **{k: v for k, v in settings.items() if k not in (CONF_NAME, CONF_PHONE, CONF_MESSAGE)},
            CONF_CONTACTS: [{"group": c["group"], "notify": bool(c.get("notify"))} for c in contacts],
            CONF_DOSES: len(settings[CONF_DOSES]),
        },
        "rooms": [{k: v for k, v in r.items() if k not in ("id", "name")} for r in manager.inventory["rooms"]],
        "roles": manager.inventory["roles"],
        "status": manager.status,
        "ladder": snapshot["ladder"],
        "tasks": [{"kind": t["kind"], "level": t["level"]} for t in manager.tasks],
        "days": len(snapshot["days"]),
        "events": len(snapshot["events"]),
    }
