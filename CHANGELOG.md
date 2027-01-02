# Changelog

## 1.0.1 - 2027-01-02

### Performance
- The JavaScript files of the release are minified: they are about a quarter smaller, so dashboards download and read them faster. Nothing else changes.
- The panel opens faster the first time after an update, away from home above all: Home Assistant now sends the files of the integration compressed, 40 KB instead of 120 KB

## 1.0.0 - 2026-12-22

### Features
- **Care panel** in the sidebar, to watch over someone who lives alone, without a camera: how long it has been quiet, the last movement on the plan of the home, and the day as it goes.
- **When it stays quiet for too long** (2 hours by day, yours to change): the speaker asks in the home, then the neighbours are told, then the family. A movement ends it; the notification has *I am going* and *All is well*.
- **A fall sensor, a call button or a smoke detector** tells everyone at once.
- **Outings**, seen from the front door, with their own limit; nights, and a pause for a stay elsewhere.
- **Trends**: movements by hour, usual hour of getting up, times up in the night, and the days that are not like the others.
- **Medication**: the times of the day, ticked by a sensor or in the panel, and the family told of a missed one.
- For administrators by default, count in the sidebar, three sensors for your automations, light and dark pictures, 22 languages.
