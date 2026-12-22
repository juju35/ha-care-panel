"""Config flow: the name and the rooms; the options change them and pick the entities of each role."""

from __future__ import annotations

from typing import Any

import voluptuous as vol
from homeassistant.config_entries import ConfigEntry, ConfigFlow, ConfigFlowResult, OptionsFlow
from homeassistant.core import callback
from homeassistant.helpers.selector import (
    AreaSelector,
    AreaSelectorConfig,
    EntitySelector,
    EntitySelectorConfig,
    TextSelector,
)

from .const import CONF_AREAS, CONF_NAME, DEFAULTS, DOMAIN

BINARY = ["binary_sensor", "input_boolean"]
# The entities of each step: option -> the domains it may be picked from, and whether several may be
STEPS: dict[str, dict[str, tuple[list[str], bool]]] = {
    "sensors": {
        "role__motion": (["binary_sensor"], True),
        "role__front_door": (["binary_sensor"], False),
        "role__falls": (BINARY, True),
        "role__sos": ([*BINARY, "button", "input_button", "event"], True),
        "role__smoke": (["binary_sensor"], True),
        "role__batteries": (["sensor"], True),
    },
    "speaker": {
        "role__speaker": (["assist_satellite", "media_player"], False),
        "role__tts": (["tts"], False),
    },
}


def _home_schema(options: dict[str, Any]) -> vol.Schema:
    return vol.Schema(
        {
            vol.Required(CONF_NAME, default=options[CONF_NAME]): TextSelector(),
            vol.Optional(CONF_AREAS, description={"suggested_value": options.get(CONF_AREAS)}): AreaSelector(
                AreaSelectorConfig(multiple=True)
            ),
        }
    )


class CarePanelConfigFlow(ConfigFlow, domain=DOMAIN):
    """Add the care panel to the sidebar."""

    VERSION = 1

    async def async_step_user(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        if user_input is None:
            return self.async_show_form(step_id="user", data_schema=_home_schema(DEFAULTS))
        return self.async_create_entry(title=user_input[CONF_NAME], data={}, options={**DEFAULTS, **user_input})

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        return CarePanelOptionsFlow()


class CarePanelOptionsFlow(OptionsFlow):
    """The rooms and the entities: an option left empty keeps what is found by itself."""

    async def async_step_init(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        return self.async_show_menu(step_id="init", menu_options=["home", *STEPS])

    async def async_step_home(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        options = {**DEFAULTS, **self.config_entry.options}
        if user_input is None:
            return self.async_show_form(step_id="home", data_schema=_home_schema(options))
        kept = {k: v for k, v in options.items() if k != CONF_AREAS}
        return self.async_create_entry(data={**kept, **user_input})

    def _step(self, step: str, user_input: dict[str, Any] | None) -> ConfigFlowResult:
        fields = STEPS[step]
        options = self.config_entry.options
        if user_input is not None:
            # A field emptied is not sent back: its option goes
            kept = {k: v for k, v in options.items() if k not in fields}
            return self.async_create_entry(data={**kept, **{k: v for k, v in user_input.items() if v}})
        schema = vol.Schema(
            {
                vol.Optional(key, description={"suggested_value": options.get(key)}): EntitySelector(
                    EntitySelectorConfig(domain=domains, multiple=multiple)
                )
                for key, (domains, multiple) in fields.items()
            }
        )
        return self.async_show_form(step_id=step, data_schema=schema)

    async def async_step_sensors(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        return self._step("sensors", user_input)

    async def async_step_speaker(self, user_input: dict[str, Any] | None = None) -> ConfigFlowResult:
        return self._step("speaker", user_input)
