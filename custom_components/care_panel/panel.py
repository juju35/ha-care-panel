"""Sidebar panel and its WebSocket commands.

- ``care_panel/inventory``: the rooms, the roles, the alert, the days, the events and the settings;
- ``care_panel/act``: she is fine, I am going, pause, a dose taken, a test message;
- ``care_panel/update_settings``: the settings of the Settings tab (administrators only).

The panel says who moves when: while the "administrators only" setting is on (the default), the commands refuse
everyone else too, not only the sidebar.
"""

from __future__ import annotations

from typing import Any
from uuid import uuid4

import voluptuous as vol
from homeassistant.components import frontend, panel_custom, websocket_api
from homeassistant.config_entries import ConfigEntry, ConfigEntryState
from homeassistant.core import HomeAssistant, callback

from .const import (
    CONF_ADMIN_ONLY,
    CONF_BADGE,
    CONF_CONTACTS,
    CONF_DOSE_LATE,
    CONF_DOSES,
    CONF_ILLUSTRATION_THEME,
    CONF_LIMIT,
    CONF_MESSAGE,
    CONF_NAME,
    CONF_NIGHT_FROM,
    CONF_NIGHT_TO,
    CONF_OUT_LIMIT,
    CONF_PHONE,
    CONF_WAIT_FAMILY,
    CONF_WAIT_FIRST,
    DEFAULTS,
    DOMAIN,
    GROUPS,
    PANEL_ICON,
    PANEL_PATH,
    PANEL_TITLE,
    PANEL_URL,
    THEMES,
    VERSION,
)
from .manager import CarePanelManager, settings_of

PHONE = vol.All(str, vol.Match(r"^([+\d][\d .()/-]{0,30})?$"))
HOUR = vol.All(str, vol.Match(r"^([01]\d|2[0-3]):[0-5]\d$"))
NAME = vol.All(str, vol.Strip, vol.Length(min=1, max=60))
ID = vol.All(str, vol.Match(r"^\w{1,32}$"))


def _new_id(row: dict[str, Any]) -> dict[str, Any]:
    return {**row, "id": row.get("id") or uuid4().hex[:8]}


CONTACT = vol.All(
    {
        vol.Optional("id"): ID,
        vol.Required("name"): NAME,
        vol.Required("group"): vol.In(GROUPS),
        vol.Optional("phone", default=""): PHONE,
        vol.Optional("notify", default=""): vol.All(str, vol.Match(r"^\w*$")),
    },
    _new_id,
)
DOSE = vol.All(
    {
        vol.Optional("id"): ID,
        vol.Required("name"): NAME,
        vol.Required("time"): HOUR,
        vol.Optional("entity", default=""): vol.All(str, vol.Match(r"^(\w+\.\w+)?$")),
    },
    _new_id,
)


def _manager(hass: HomeAssistant) -> CarePanelManager | None:
    entries = hass.config_entries.async_entries(DOMAIN)
    return entries[0].runtime_data if entries and entries[0].state is ConfigEntryState.LOADED else None


async def async_register_panel(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Add the panel to the sidebar, for administrators unless the setting opens it to everyone."""
    if PANEL_PATH in hass.data.get(frontend.DATA_PANELS, {}):
        frontend.async_remove_panel(hass, PANEL_PATH)
    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANEL_PATH,
        webcomponent_name="care-panel",
        sidebar_title=settings_of(entry)[CONF_NAME] or PANEL_TITLE,
        sidebar_icon=PANEL_ICON,
        module_url=f"{PANEL_URL}?v={VERSION}",
        require_admin=settings_of(entry)[CONF_ADMIN_ONLY],
        config={"version": VERSION},
    )


@callback
def async_register_commands(hass: HomeAssistant) -> None:
    """The panel's WebSocket commands."""
    for command in (_ws_inventory, _ws_act, _ws_update_settings):
        websocket_api.async_register_command(hass, command)


def _open(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> CarePanelManager | None:
    """The manager, for a user who may see the panel; the answer is sent otherwise."""
    manager = _manager(hass)
    if manager is None:
        connection.send_error(msg["id"], "not_found", "Care Panel is not set up")
        return None
    if settings_of(manager.entry)[CONF_ADMIN_ONLY] and not connection.user.is_admin:
        connection.send_error(msg["id"], websocket_api.ERR_UNAUTHORIZED, "For administrators only")
        return None
    return manager


@websocket_api.websocket_command({vol.Required("type"): f"{DOMAIN}/inventory"})
@callback
def _ws_inventory(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    if (manager := _open(hass, connection, msg)) is None:
        return
    answer: dict[str, Any] = {
        **manager.async_snapshot(),
        "settings": settings_of(manager.entry),
        "sensor": manager.sensor_id,
    }
    if connection.user.is_admin:
        services = hass.services.async_services_for_domain("notify")
        answer["phones"] = sorted(s for s in services if s not in ("send_message", "persistent_notification"))
    connection.send_result(msg["id"], answer)


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/act",
        vol.Required("action"): vol.In(("fine", "going", "pause", "resume", "take", "untake", "test")),
        vol.Optional("hours", default=24): vol.All(vol.Coerce(float), vol.Range(min=1, max=24 * 30)),
        vol.Optional("dose"): ID,
    }
)
@websocket_api.async_response
async def _ws_act(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    if (manager := _open(hass, connection, msg)) is None:
        return
    await manager.async_act(msg["action"], connection.user.name, hours=msg["hours"], dose=msg.get("dose"))
    connection.send_result(msg["id"])


def _between(low: float, high: float) -> vol.All:
    """A number kept between both ends: pressing + at the end changes nothing."""
    return vol.All(vol.Coerce(float), vol.Clamp(min=low, max=high))


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/update_settings",
        vol.Optional(CONF_NAME): NAME,
        vol.Optional(CONF_PHONE): PHONE,
        vol.Optional(CONF_ADMIN_ONLY): bool,
        vol.Optional(CONF_BADGE): bool,
        vol.Optional(CONF_ILLUSTRATION_THEME): vol.In(THEMES),
        vol.Optional(CONF_LIMIT): _between(0.5, 12),
        vol.Optional(CONF_OUT_LIMIT): _between(1, 24),
        vol.Optional(CONF_NIGHT_FROM): HOUR,
        vol.Optional(CONF_NIGHT_TO): HOUR,
        vol.Optional(CONF_WAIT_FIRST): _between(2, 60),
        vol.Optional(CONF_WAIT_FAMILY): _between(2, 120),
        vol.Optional(CONF_MESSAGE): vol.All(str, vol.Length(max=300)),
        vol.Optional(CONF_CONTACTS): vol.All([CONTACT], vol.Length(max=20)),
        vol.Optional(CONF_DOSES): vol.All([DOSE], vol.Length(max=20)),
        vol.Optional(CONF_DOSE_LATE): _between(10, 240),
    }
)
@websocket_api.require_admin
@websocket_api.async_response
async def _ws_update_settings(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict) -> None:
    if (manager := _open(hass, connection, msg)) is None:
        return
    entry = manager.entry
    changes = {key: msg[key] for key in DEFAULTS if key in msg}
    hass.config_entries.async_update_entry(entry, options={**entry.options, **changes})
    if CONF_ADMIN_ONLY in changes or CONF_NAME in changes:
        await async_register_panel(hass, entry)
    connection.send_result(msg["id"], {"settings": settings_of(entry)})
