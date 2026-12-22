"""The sensors: what needs someone, what the watch says, and the last movement."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from homeassistant.components.sensor import SensorDeviceClass, SensorEntity, SensorStateClass
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.device_registry import DeviceEntryType, DeviceInfo
from homeassistant.helpers.entity_platform import AddConfigEntryEntitiesCallback

from .const import CONF_BADGE, DOMAIN, STATUSES
from .manager import CarePanelManager, settings_of


async def async_setup_entry(
    hass: HomeAssistant, entry: ConfigEntry, async_add_entities: AddConfigEntryEntitiesCallback
) -> None:
    """Add the sensors."""
    manager = entry.runtime_data
    async_add_entities([AttentionSensor(manager), StatusSensor(manager), LastMovementSensor(manager)])


class _Sensor(SensorEntity):
    _attr_should_poll = False
    _attr_has_entity_name = True

    def __init__(self, manager: CarePanelManager) -> None:
        self._manager = manager
        self._attr_unique_id = f"{manager.entry.entry_id}_{self._attr_translation_key}"
        self._attr_device_info = DeviceInfo(
            identifiers={(DOMAIN, manager.entry.entry_id)}, name="Care Panel", entry_type=DeviceEntryType.SERVICE
        )

    async def async_added_to_hass(self) -> None:
        self.async_on_remove(self._manager.async_listen(self.async_write_ha_state))


class AttentionSensor(_Sensor):
    """The number of things to see to; ``tasks`` holds them, ``alerts`` counts the urgent ones."""

    _attr_translation_key = "attention"
    _attr_state_class = SensorStateClass.MEASUREMENT
    _unrecorded_attributes = frozenset({"tasks", "revision"})

    async def async_added_to_hass(self) -> None:
        self._manager.sensor_id = self.entity_id
        await super().async_added_to_hass()

    @property
    def native_value(self) -> int:
        return len(self._manager.tasks)

    @property
    def extra_state_attributes(self) -> dict[str, Any]:
        tasks = self._manager.tasks
        return {
            "alerts": sum(t["level"] == "alert" for t in tasks),
            "tasks": tasks,
            # Read by the sidebar's badge, which loads on every page
            "badge": settings_of(self._manager.entry)[CONF_BADGE],
            # The panel asks for the inventory again when it changes
            "revision": self._manager.revision,
        }


class StatusSensor(_Sensor):
    """All is well, night, out, paused, no sensor answers, or an alert."""

    _attr_translation_key = "status"
    _attr_device_class = SensorDeviceClass.ENUM
    _attr_options = STATUSES

    @property
    def native_value(self) -> str:
        return self._manager.status


class LastMovementSensor(_Sensor):
    """When the last movement was seen."""

    _attr_translation_key = "last_movement"
    _attr_device_class = SensorDeviceClass.TIMESTAMP

    @property
    def native_value(self) -> datetime:
        return self._manager.last
