# ha-care-panel

<!-- ha-marketplace:exclude-start -->
[![Marketplace](https://img.shields.io/badge/Marketplace-Custom-41BDF5.svg)](https://www.home-assistant.io/integrations/marketplace/)
[![HACS Validation](https://github.com/juju35/ha-care-panel/actions/workflows/hacs.yml/badge.svg)](https://github.com/juju35/ha-care-panel/actions/workflows/hacs.yml)
[![Validate](https://github.com/juju35/ha-care-panel/actions/workflows/validate.yml/badge.svg)](https://github.com/juju35/ha-care-panel/actions/workflows/validate.yml)
[![Lint](https://github.com/juju35/ha-care-panel/actions/workflows/lint.yml/badge.svg)](https://github.com/juju35/ha-care-panel/actions/workflows/lint.yml)
[![Release](https://img.shields.io/github/v/release/juju35/ha-care-panel)](https://github.com/juju35/ha-care-panel/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/juju35/ha-care-panel/blob/main/LICENSE)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/julienstep9)
<!-- ha-marketplace:exclude-end -->

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/custom_components/care_panel/brand/icon.png" alt="Care Panel" width="120"></p>

<p align="center">💛 <b>Free and open source.</b> Support my work with a coffee or a <a href="https://github.com/juju35/ha-care-panel">star on GitHub ⭐</a><br>
<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="36"></a></p>

<p align="center">
  <a href="https://csa-iot.org/all-solutions/matter/"><img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/images/matter.png" alt="Matter" height="48"></a>&nbsp;&nbsp;
  <a href="https://www.home-assistant.io/integrations/zha/"><img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/images/zha.png" alt="ZHA" height="48"></a>&nbsp;&nbsp;
  <a href="https://www.zigbee2mqtt.io"><img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/images/zigbee2mqtt.png" alt="Zigbee2MQTT" height="48"></a>&nbsp;&nbsp;
  <a href="https://www.z-wave.com"><img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/images/zwave_js.png" alt="Z-Wave" height="48"></a>&nbsp;&nbsp;
  <a href="https://www.philips-hue.com"><img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/images/hue.png" alt="Philips Hue" height="48"></a>&nbsp;&nbsp;
  <a href="https://esphome.io"><img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/images/esphome.png" alt="ESPHome" height="48"></a>&nbsp;&nbsp;
  <a href="https://www.shelly.com"><img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/images/shelly.png" alt="Shelly" height="48"></a>&nbsp;&nbsp;
  <a href="https://www.sonos.com"><img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/images/sonos.png" alt="Sonos" height="48"></a>
</p>

Home Assistant integration that adds a panel to the sidebar to **watch over someone who lives alone, without a camera**: the last movement on the plan of the home, the day as it goes, who is asked when it stays quiet for too long, the outings, the medication and what changes over the weeks. It uses the motion and door sensors you already have, and stays in your Home Assistant.

> [!IMPORTANT]
> This is a help between people who know each other. **It is not a medical alarm nor a monitored service**: it depends on power, the internet, sensors and a phone nearby. Set it up with the person who lives there, and with their agreement.

[![Open your Home Assistant instance and open a repository inside the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-care-panel&category=integration)

| A quiet afternoon | No movement for too long |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/screenshots/panel-today.png" alt="Today tab" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/screenshots/panel-alert.png" alt="Today tab during an alert" width="400"> |

## Features

### Today

- **Quiet for**: the time since the last movement, and when a check would start
- **The plan**: the rooms side by side, with their furniture and the last movement in each, and where the person was last seen. It is drawn from your areas, it is not the real plan
- **The day**: up, outings and their length, medication
- **If it stays quiet**: who is asked, in which order and when

### When it stays quiet for too long

After 2 hours without a movement by day (yours to change):

1. **The speaker asks**, in the home, whether everything is all right
2. 10 minutes later without a movement, the **neighbours** get a notification
3. 15 minutes later, the **family** does

- **A movement stops everything**, and those who were told are told that too
- The notification has two buttons: **I am going** holds the next steps for 45 minutes, **All is well** ends the alert. On a phone with the Home Assistant app it sounds even in silent mode, once the app is allowed to
- A step that cannot be done (speaker offline, phone not reached) is written down and the next people are asked at once. Nobody answers: everyone is told again every 15 minutes, four times
- **A fall sensor, a call button or a smoke detector** tells everyone at once, and only a person can end it

### Home, Trends, Medication, Contacts

- Every room, door and detector, and those that do not answer
- Movements by hour over 7 days, the usual hour of getting up, outings, times up in the night, and the days that are not like the others (from 5 days on)
- Medication times, ticked by a sensor (the lid of a pill box, a button) or in the panel; the family is told once when one is missed
- Contacts with their phone number to call, and a test message

### What it knows, and what it does not

- **At night** (22:30 to 07:30) quiet is normal: a check that would fall in it waits for 2 hours after its end. A fall in the night without a fall sensor or a call button is only noticed in the morning
- **Out**: the front door opened, is closed, and nothing moved inside for 10 minutes. An outing has its own limit, 4 hours. If a visitor leaves and the person then stays still, this looks the same: the check comes after 4 hours instead of 2. A movement in the home ends it
- **A pet** moves too: use sensors that ignore it
- **No motion sensor answers** for 15 minutes: the family is told that nobody is watching
- **A restart** of Home Assistant keeps the count and the alert going on; the first check waits for 15 minutes

### What it tells you

Counted on the panel's sidebar item, red for what is urgent:

| Alert | When | Who is told |
|---|---|---|
| No movement, out for too long | Past its limit | The speaker, then the neighbours, then the family |
| Fall, call for help, smoke or gas | At once | Everyone |
| Nobody is watching | No motion sensor has answered for 15 minutes | The family |
| Medication not taken | Past its delay | The family, once |
| Sensor that does not answer, battery at 15 % or less, no motion sensor, nobody to tell | As long as it lasts | Only shown in the panel |

### On a phone

The tabs become icons, and during an alert what is happening comes right under it. The panel opens in the Home Assistant app like any page of the sidebar; the header folds as you scroll.

## Supported integrations

The panel is not tied to a brand: it works with any integration providing these entities.

| For | Entities |
|---|---|
| Movements | Motion, occupancy and presence [`binary_sensor`](https://www.home-assistant.io/integrations/binary_sensor/), with an area ([ZHA](https://www.home-assistant.io/integrations/zha/), [Matter](https://www.home-assistant.io/integrations/matter/), [Hue](https://www.home-assistant.io/integrations/hue/)…) |
| Outings | A door `binary_sensor` on the front door |
| Asking aloud | [`assist_satellite`](https://www.home-assistant.io/integrations/assist_satellite/), or a [`media_player`](https://www.home-assistant.io/integrations/media_player/) with [text to speech](https://www.home-assistant.io/integrations/tts/) |
| Falls and calls for help | A `binary_sensor` of a fall sensor; a `binary_sensor`, a [`button`](https://www.home-assistant.io/integrations/button/) or an [`event`](https://www.home-assistant.io/integrations/event/) of a call button |
| Safety | Smoke, gas and carbon monoxide `binary_sensor`, battery [`sensor`](https://www.home-assistant.io/integrations/sensor/) |
| Medication | A `binary_sensor`, a `button` or an `event` that says a dose is taken |
| Telling people | [Mobile App](https://www.home-assistant.io/integrations/mobile_app/), or any other [`notify`](https://www.home-assistant.io/integrations/notify/) action (without the buttons) |

Among them:

| | Integration | What it brings |
|:---:|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/images/matter.png" alt="Matter" width="16"> | [Matter](https://www.home-assistant.io/integrations/matter/) (built in) | Motion, occupancy, door and smoke sensors, buttons |
| <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/images/zha.png" alt="ZHA" width="16"> | [ZHA](https://www.home-assistant.io/integrations/zha/) (built in) | Motion, occupancy, door and smoke sensors, buttons |
| <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/images/zigbee2mqtt.png" alt="Zigbee2MQTT" width="16"> | [Zigbee2MQTT](https://www.zigbee2mqtt.io) | Motion, occupancy, door and smoke sensors, buttons |
| <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/images/zwave_js.png" alt="Z-Wave" width="16"> | [Z-Wave](https://www.home-assistant.io/integrations/zwave_js/) (built in) | Motion, door and smoke sensors |
| <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/images/hue.png" alt="Philips Hue" width="16"> | [Philips Hue](https://www.home-assistant.io/integrations/hue/) (built in) | Motion sensors and buttons |
| <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/images/esphome.png" alt="ESPHome" width="16"> | [ESPHome](https://www.home-assistant.io/integrations/esphome/) (built in) | Presence radars, buttons and voice assistants you make yourself |
| <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/images/shelly.png" alt="Shelly" width="16"> | [Shelly](https://www.home-assistant.io/integrations/shelly/) (built in) | Motion, door and smoke sensors, buttons |
| <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/images/sonos.png" alt="Sonos" width="16"> | [Sonos](https://www.home-assistant.io/integrations/sonos/) (built in) | A speaker for the question asked aloud |

## Prerequisites

Home Assistant 2026.11 or later, and at least one motion sensor with an area. The more rooms have one, the fewer false alerts.

## Installation

<!-- ha-marketplace:exclude-start -->
### Via the Marketplace (recommended)

Click the button below to add the repository directly:

[![Add to the Marketplace](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-care-panel&category=integration)

Then click **Install** and restart Home Assistant.

Or manually:

1. Open **Settings → Marketplace → Add from link** (top right; this needs a GitHub account connected)
2. Add `https://github.com/juju35/ha-care-panel` — Type: **Integration**
3. Open **Care Panel** and click **Install**, then restart Home Assistant
<!-- ha-marketplace:exclude-end -->

Then **Settings → Devices & services → Add integration → Care Panel**: choose the rooms to watch (none: every room with a motion sensor), and its entry appears in the sidebar. The integration serves the panel itself; nothing to add under `/local/community/` or in the dashboard resources.

<!-- ha-marketplace:exclude-start -->
### Manual

1. Download `care_panel.zip` from the [latest release](https://github.com/juju35/ha-care-panel/releases/latest)
2. Extract it to `/config/custom_components/care_panel/`
3. Restart Home Assistant and add the **Care Panel** integration
<!-- ha-marketplace:exclude-end -->

## Configuration

1. Give each motion sensor an **area**: it is a room of the plan, and its name gives its furniture
2. Open **Settings → Devices & services → Care Panel → Configure** to pick the speaker, the fall sensors and the call buttons: they are never guessed. The rest is found from the device classes and the names, and can be picked there too. A camera is never used
3. In the panel, add the **contacts**, then **send a test**. Until someone can be told, the panel says so

### Options

All optional, under **Configure**. A field left empty keeps what the panel finds.

| Option | Found by itself | Description |
|---|:---:|---|
| Name, rooms | ✅ | The rooms to watch; none: every room with a motion sensor |
| Motion sensors | ✅ | Those that count as a movement in the home |
| Front door sensor | ✅ | Tells the outings |
| Fall sensors | — | Tell everyone at once |
| Call buttons | — | Tell everyone at once |
| Smoke detectors | ✅ | Smoke, gas and carbon monoxide |
| Batteries | ✅ | Those of the sensors watched |
| Speaker | — | The voice assistant or the media player that asks aloud |
| Voice (text to speech) | ✅ | Needed by a media player only |

### Settings

The panel's **Settings** tab, for administrators:

| Setting | Default | What it does |
|---|---|---|
| Longest quiet by day | 2 h | Without a movement in any room, the check starts |
| Longest outing | 4 h | The same, once out |
| Night | 22:30 to 07:30 | The hours when quiet is normal |
| The speaker waits for an answer | 10 min | Before the neighbours are told |
| Then the family is told after | 15 min | |
| A medication is late after | 60 min | |
| What the speaker says | a short question | In your own words |
| Pause the watch | | 1, 7 or 14 days, for a stay elsewhere; a fall, a call for help or smoke still tells everyone |
| Name, phone number of the home | Care | The title of the panel, and its **Call** button |
| Count in the sidebar | on | The number of things to see to, red with an alert |
| Administrators only | **on** | The panel says who moves when: turn it off to open it to every user of this Home Assistant |
| Picture | follows the theme | Always day, or always night |

### Sensors

| Entity | What it says |
|---|---|
| `sensor.care_panel_status` | `ok`, `night`, `out`, `paused`, `blind` (no motion sensor answers) or `alert` |
| `sensor.care_panel_last_movement` | When the last movement was seen |
| `sensor.care_panel_attention` | How many things there are to see to; `alerts` counts the urgent ones, `tasks` lists them |

The end of their entity IDs follows the language of Home Assistant when the integration is added.

```yaml
automation:
  - alias: "Light the way for those who come to help"
    triggers:
      - trigger: state
        entity_id: sensor.care_panel_status
        to: "alert"
    actions:
      - action: light.turn_on
        target:
          area_id: hall
```

### Diagnostics

To report a problem, download the diagnostics from **Settings → Devices & services → Care Panel → ⋮ → Download diagnostics** and attach them to the issue. They hold no name, no phone number and no hour of a movement.

## Screenshots

The panel of the sidebar, at `/care`.

### Today, and an alert

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/screenshots/panel-today.png" alt="Today tab" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/screenshots/panel-today-dark.png" alt="Today tab, dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/screenshots/panel-alert.png" alt="Today tab during an alert" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/screenshots/panel-alert-dark.png" alt="Today tab during an alert, dark" width="400"> |

### Home and trends

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/screenshots/panel-home.png" alt="Home tab" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/screenshots/panel-home-dark.png" alt="Home tab, dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/screenshots/panel-trends.png" alt="Trends tab" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/screenshots/panel-trends-dark.png" alt="Trends tab, dark" width="400"> |

### Medication, contacts and settings

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/screenshots/panel-medication.png" alt="Medication tab" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/screenshots/panel-medication-dark.png" alt="Medication tab, dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/screenshots/panel-contacts.png" alt="Contacts tab" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/screenshots/panel-contacts-dark.png" alt="Contacts tab, dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/screenshots/panel-settings.png" alt="Settings tab" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/screenshots/panel-settings-dark.png" alt="Settings tab, dark" width="400"> |

### On a phone

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/screenshots/panel-phone.png" alt="Today tab on a phone" width="240"> | <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/screenshots/panel-phone-dark.png" alt="Today tab on a phone, dark" width="240"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/screenshots/panel-phone-alert.png" alt="An alert on a phone" width="240"> | <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/screenshots/panel-phone-alert-dark.png" alt="An alert on a phone, dark" width="240"> |

### Animations

**Top bar**: the fire burns and the tea steams when all is well; during an alert the telephone rings. **Plan**: a halo beats around the last place where someone moved. All still when the system asks for reduced motion.

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/screenshots/banner-calm.gif" alt="Top bar, all is well" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/screenshots/banner-calm-dark.gif" alt="Top bar, all is well, dark" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/screenshots/banner-alert.gif" alt="Top bar during an alert" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/screenshots/banner-alert-dark.gif" alt="Top bar during an alert, dark" width="400"> |

| Light | Dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/screenshots/plan-here.gif" alt="The last movement on the plan" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-care-panel/main/screenshots/plan-here-dark.gif" alt="The last movement on the plan, dark" width="400"> |

## How it works

The integration follows the motion and door sensors as they change, and reads its rules every 30 seconds. A sensor that comes back from a silence is not a movement. Movements are only counted: what is kept, in Home Assistant's own storage, is the last movement of each room, 35 days of movements by hour, the last 300 events and the medication taken. Nothing leaves your Home Assistant but the notifications you ask for, and removing the integration deletes it all.

The panel asks the integration for this over a WebSocket command, which refuses anyone who is not an administrator while that setting is on.

To debug:

```yaml
logger:
  logs:
    custom_components.care_panel: debug
```

## Development

```bash
npm ci
npm run build          # assembles src/ into custom_components/care_panel/frontend/
npm test               # node --test test/*.test.mjs
npm run screenshots    # renders screenshots/ with the mock data of scripts/mock-states.mjs
pip install -r requirements_test.txt && pytest
```

The panel is made of ES modules in `src/care-panel/` (the drawings in `art.js` and `plan.js`), the sidebar's badge in `src/care-panel-badge/`; both are assembled at build time and not committed. The Screenshots workflow renders the captures on the pull requests.

### Releasing

1. Set the version in `custom_components/care_panel/manifest.json`, `custom_components/care_panel/const.py`, `src/care-panel/core.js` (`CARE_PANEL_VERSION`), `package.json` and `package-lock.json`, and add its section to `CHANGELOG.md`
2. Merge to `main`, then run the Release workflow by hand (`gh workflow run release.yml`): it builds `care_panel.zip`, tags and publishes it

## Translations

The panel, its options and its notifications follow the language of Home Assistant.

| Language | Code |
|---|---|
| Français | `fr` |
| English | `en` |
| Deutsch | `de` |
| Español | `es` |
| Српски | `sr` |
| Srpski (latinica) | `sr-Latn` |
| Italiano | `it` |
| Nederlands | `nl` |
| Português (Portugal) | `pt` |
| Polski | `pl` |
| Română | `ro` |
| Dansk | `da` |
| Svenska | `sv` |
| Български | `bg` |
| Русский | `ru` |
| Українська | `uk` |
| Magyar | `hu` |
| Slovenčina | `sk` |
| Čeština | `cs` |
| Slovenščina | `sl` |
| Latviešu | `lv` |
| Ελληνικά | `el` |

Regional variants fall back to the base language (`it-IT` → `it`, `nl-BE` → `nl`); Brazilian Portuguese (`pt-BR`) uses the European Portuguese translation.

Contributions for additional languages are welcome!

## License

[MIT](https://github.com/juju35/ha-care-panel/blob/main/LICENSE)

## Support

If you find this project useful, you can support its development:

<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="50"></a>
