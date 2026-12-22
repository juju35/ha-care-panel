# Care Panel, for agents

- `discovery.py`: registries and states → `{"rooms": [{"id", "name", "type", "motion", "doors", "temperature"}], "roles"}`. An option `role__<role>` overrides a role. Never a camera.
- `rules.py`: plain functions. `due()` → when a check starts; `ladder()` → who is asked and after how long; `usual()`; `tasks()` → `{"key", "kind", "level", …values}`, alerts first. No text.
- `manager.py`: the last movement, the outings, the alert (`episode`), the messages, the medication, the days, the stored data.
- `panel.py`: `care_panel/inventory`, `act`, `update_settings` (administrators). Every command goes through `_open`.
- A movement ends the kinds of `CALM` only. A step that fails never makes the next people wait.
- A new task kind needs `task_<kind>` in `CP_EN` and in every `frontend/i18n/*.json`, and its icon in `CP_TASK` (`tabs.js`); a new event kind needs `ev_<kind>` and `CP_EVENT`.
- A new option needs its label in `translations/*.json` (`tests/test_translations.py`).
