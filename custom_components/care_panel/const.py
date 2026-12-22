"""Constants for the Care Panel integration."""

DOMAIN = "care_panel"
VERSION = "1.0.0"

# Files served by the integration, and the sidebar panel (its own path, so the frontend's panel route never shadows
# the files)
URL_BASE = f"/{DOMAIN}"
PANEL_URL = f"{URL_BASE}/care-panel.js"
BADGE_URL = f"{URL_BASE}/care-panel-badge.js"
I18N_URL = f"{URL_BASE}/i18n"
PANEL_PATH = "care"
PANEL_TITLE = "Care"
PANEL_ICON = "mdi:home-heart"

# What the watch says: all is well; the night; nobody home; paused; its sensors do not answer; an alert goes on
OK, NIGHT, OUT, PAUSED, BLIND, ALERT = "ok", "night", "out", "paused", "blind", "alert"
STATUSES = [OK, NIGHT, OUT, PAUSED, BLIND, ALERT]
# Why an alert begins. A movement ends the first two; the others wait for someone to answer
QUIET, AWAY, FALL, SOS, SMOKE = "quiet", "away", "fall", "sos", "smoke"
CALM = (QUIET, AWAY)

NEIGHBOUR, FAMILY = "neighbour", "family"
GROUPS = (NEIGHBOUR, FAMILY)

CONF_AREAS = "areas"

# Settings edited in the panel's Settings tab
CONF_NAME = "name"
CONF_PHONE = "phone"
CONF_ADMIN_ONLY = "admin_only"
CONF_ILLUSTRATION_THEME = "illustration_theme"
CONF_BADGE = "badge"
CONF_LIMIT = "limit"
CONF_OUT_LIMIT = "out_limit"
CONF_NIGHT_FROM = "night_from"
CONF_NIGHT_TO = "night_to"
CONF_WAIT_FIRST = "wait_first"
CONF_WAIT_FAMILY = "wait_family"
CONF_MESSAGE = "message"
CONF_CONTACTS = "contacts"
CONF_DOSES = "doses"
CONF_DOSE_LATE = "dose_late"
THEMES = ("auto", "day", "night")
DEFAULTS = {
    CONF_NAME: PANEL_TITLE,
    CONF_PHONE: "",
    # Who moves when is private: the panel is for administrators until the setting says otherwise
    CONF_ADMIN_ONLY: True,
    CONF_ILLUSTRATION_THEME: "auto",
    CONF_BADGE: True,
    CONF_LIMIT: 2,
    CONF_OUT_LIMIT: 4,
    CONF_NIGHT_FROM: "22:30",
    CONF_NIGHT_TO: "07:30",
    CONF_WAIT_FIRST: 10,
    CONF_WAIT_FAMILY: 15,
    CONF_MESSAGE: "",
    CONF_CONTACTS: [],
    CONF_DOSES: [],
    CONF_DOSE_LATE: 60,
}
