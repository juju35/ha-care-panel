"""The rules, the watch from the last movement to the family, the outings, the medication, the commands, the flows."""

import asyncio
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

import pytest
from homeassistant.components import frontend
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import area_registry as ar
from homeassistant.helpers import entity_registry as er
from homeassistant.setup import async_setup_component
from homeassistant.util import dt as dt_util
from pytest_homeassistant_custom_component.common import MockConfigEntry, async_fire_time_changed, async_mock_service

from custom_components.care_panel.const import DEFAULTS, DOMAIN, PANEL_PATH
from custom_components.care_panel.diagnostics import async_get_config_entry_diagnostics
from custom_components.care_panel.discovery import async_inventory, room_type
from custom_components.care_panel.rules import dose_state, due, ladder, new_day, night_end, usual

PARIS = ZoneInfo("Europe/Paris")
ANNA = {"id": "anna", "name": "Anna", "group": "neighbour", "phone": "", "notify": "mobile_app_anna"}
TOM = {"id": "tom", "name": "Tom", "group": "family", "phone": "+33 1", "notify": "mobile_app_tom"}
NOON = datetime(2026, 12, 22, 12, 0, tzinfo=PARIS)


def _at(hour: int, minute: int = 0, day: int = 22) -> datetime:
    return datetime(2026, 12, day, hour, minute, tzinfo=PARIS)


@pytest.fixture(autouse=True)
async def home(hass: HomeAssistant, freezer):
    """A flat of three rooms, at noon in Paris."""
    hass.data[frontend.DATA_EXTRA_MODULE_URL] = frontend.UrlManager(lambda *_: None, [])
    await hass.config.async_set_time_zone("Europe/Paris")
    freezer.move_to(NOON)
    areas, registry = ar.async_get(hass), er.async_get(hass)
    ids = {name: areas.async_create(name).id for name in ("Kitchen", "Bedroom", "Hall")}
    for entity, cls, area in (
        ("binary_sensor.kitchen_motion", "motion", "Kitchen"),
        ("binary_sensor.bedroom_motion", "occupancy", "Bedroom"),
        ("binary_sensor.front_door", "door", "Hall"),
        ("binary_sensor.hall_smoke", "smoke", "Hall"),
        ("sensor.kitchen_temperature", "temperature", "Kitchen"),
        ("sensor.bedroom_battery", "battery", "Bedroom"),
    ):
        domain, name = entity.split(".")
        registry.async_get_or_create(domain, "test", name, suggested_object_id=name)
        registry.async_update_entity(entity, area_id=ids[area])
        value = {"temperature": "20.4", "battery": "80"}.get(cls, "off")
        hass.states.async_set(
            entity, value, {"device_class": cls, "friendly_name": name.replace("_", " ").capitalize()}
        )
    return ids


@pytest.fixture
def phones(hass: HomeAssistant):
    return {name: async_mock_service(hass, "notify", f"mobile_app_{name}") for name in ("anna", "tom")}


async def _setup(hass: HomeAssistant, **options) -> MockConfigEntry:
    entry = MockConfigEntry(domain=DOMAIN, options={**DEFAULTS, "contacts": [ANNA, TOM], **options})
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    return entry


async def _wait(hass: HomeAssistant, freezer, **delay) -> None:
    """Time goes by, half a minute at a time around the end."""
    freezer.tick(timedelta(**delay))
    async_fire_time_changed(hass)
    await hass.async_block_till_done()


async def _move(hass: HomeAssistant, entity: str = "binary_sensor.kitchen_motion") -> None:
    attributes = hass.states.get(entity).attributes
    hass.states.async_set(entity, "on", attributes)
    await hass.async_block_till_done()
    hass.states.async_set(entity, "off", attributes)
    await hass.async_block_till_done()


def _kinds(entry) -> list[str]:
    return [e["kind"] for e in entry.runtime_data.async_snapshot()["events"]]


# ── The rules ──
def test_the_night_does_not_count():
    s = DEFAULTS
    start = _at(0, 0, 1)
    assert due(_at(12), None, s, start) == _at(14)
    assert night_end(_at(23), s) == _at(7, 30, 23)
    assert night_end(_at(3), s) == _at(7, 30)
    assert night_end(_at(12), s) is None
    # The check would fall in the night: it waits for the morning, and its limit
    assert due(_at(21), None, s, start) == _at(9, 30, 23)
    assert due(_at(3), None, s, start) == _at(9, 30)
    # An outing has its own limit, by night too
    assert due(_at(12), _at(20), s, start) == _at(0, 0, 23)
    assert due(_at(12), None, s, _at(13, 55)) == _at(14, 10)
    # A nap in the afternoon, and no night at all
    assert night_end(_at(14), {**s, "night_from": "13:00", "night_to": "15:00"}) == _at(15)
    assert night_end(_at(3), {**s, "night_from": "00:00", "night_to": "00:00"}) is None


def test_the_ladder_leaves_out_who_cannot_be_asked():
    s = {**DEFAULTS, "contacts": [ANNA, TOM]}
    assert [(x["step"], x["after"]) for x in ladder("quiet", s, True)] == [
        ("speaker", 0),
        ("neighbour", 10),
        ("family", 25),
    ]
    assert [(x["step"], x["after"]) for x in ladder("quiet", s, False)] == [("neighbour", 0), ("family", 15)]
    assert [x["after"] for x in ladder("fall", s, True)] == [0, 0, 0]
    assert ladder("quiet", {**s, "contacts": [{**TOM, "notify": ""}]}, False) == []


def test_usual_and_doses():
    days = [
        {**new_day(f"2026-12-{d:02}"), "first": f"07:{d:02}", "hours": [0] * 7 + [4] + [0] * 16} for d in range(10, 16)
    ]
    known = usual([*days, new_day("2026-12-22")], "2026-12-22")
    assert (known["days"], known["up"], known["hours"][7]) == (6, 432, 4)
    assert usual(days[:3], "2026-12-22") == {"days": 3, "up": None, "hours": None}
    dose = {"id": "a", "time": "08:30"}
    states = [dose_state(dose, {}, _at(*at), 60) for at in ((8, 0), (8, 30), (9, 30))]
    assert states == ["coming", "due", "late"]
    assert dose_state(dose, {"a": "08:31"}, _at(12), 60) == "taken"


def test_room_types():
    names = ("Chambre d'amis", "Salle de bains", "Küche", "Гостиная", "Couloir", "Bureau", "Łazienka", "Kitchen")
    assert [room_type(n) for n in names] == [
        "bedroom",
        "bathroom",
        "kitchen",
        "living",
        "hall",
        "other",
        "bathroom",
        "kitchen",
    ]


# ── What is found ──
async def test_discovery(hass: HomeAssistant, home):
    found = async_inventory(hass, {})
    assert [r["name"] for r in found["rooms"]] == ["Bedroom", "Kitchen"]
    assert found["rooms"][1]["temperature"] == "sensor.kitchen_temperature"
    assert found["roles"]["front_door"] == "binary_sensor.front_door"
    assert found["roles"]["smoke"] == ["binary_sensor.hall_smoke"]
    only = async_inventory(hass, {"areas": [home["Bedroom"]]})
    assert [r["name"] for r in only["rooms"]] == ["Bedroom"]
    assert only["roles"]["front_door"] is None
    hass.states.async_set("binary_sensor.loose", "off", {"friendly_name": "Loose"})
    picked = async_inventory(hass, {"role__motion": ["binary_sensor.loose"]})
    assert [r["name"] for r in picked["rooms"]] == ["Loose"]


# ── The watch ──
async def test_quiet_asks_aloud_then_the_neighbours_then_the_family(hass: HomeAssistant, freezer, phones):
    hass.states.async_set("assist_satellite.kitchen", "idle")
    said = async_mock_service(hass, "assist_satellite", "announce")
    entry = await _setup(hass, role__speaker="assist_satellite.kitchen")
    await _move(hass)
    await _wait(hass, freezer, hours=1, minutes=59)
    assert not said and entry.runtime_data.status == "ok"
    await _wait(hass, freezer, minutes=1)
    assert len(said) == 1 and "all right" in said[0].data["message"]
    assert entry.runtime_data.status == "alert" and not phones["anna"]
    await _wait(hass, freezer, minutes=9)
    assert not phones["anna"]
    await _wait(hass, freezer, minutes=1)
    assert len(phones["anna"]) == 1 and not phones["tom"]
    message = phones["anna"][0].data
    assert message["message"] == "No movement since 12:00. Last seen: Kitchen. Can you check?"
    assert message["data"]["push"]["sound"]["critical"] == 1
    await _wait(hass, freezer, minutes=15)
    assert len(phones["tom"]) == 1
    # Nobody answers: told again, a few times and no more
    for _ in range(8):
        await _wait(hass, freezer, minutes=15)
    assert len(phones["tom"]) == len(phones["anna"]) == 5
    # A movement ends it, and those who were told are told
    await _move(hass)
    assert entry.runtime_data.status == "ok"
    assert "movement was seen" in phones["anna"][-1].data["message"]
    assert "movement was seen" in phones["tom"][-1].data["message"]


async def test_a_movement_after_the_speaker_bothers_nobody(hass: HomeAssistant, freezer, phones):
    hass.states.async_set("media_player.radio", "idle")
    hass.states.async_set("tts.home", "unknown")
    said = async_mock_service(hass, "tts", "speak")
    entry = await _setup(hass, role__speaker="media_player.radio", message="Hello Mum")
    await _move(hass)
    await _wait(hass, freezer, hours=2)
    assert said[0].data["message"] == "Hello Mum" and said[0].data["media_player_entity_id"] == "media_player.radio"
    await _move(hass, "binary_sensor.bedroom_motion")
    await _wait(hass, freezer, minutes=30)
    assert not phones["anna"] and not phones["tom"]
    assert _kinds(entry)[-3:] == ["quiet", "asked", "moved"]


async def test_a_speaker_that_fails_does_not_make_the_others_wait(hass: HomeAssistant, freezer, phones):
    hass.states.async_set("assist_satellite.kitchen", "unavailable")
    entry = await _setup(hass, role__speaker="assist_satellite.kitchen")
    await _wait(hass, freezer, hours=2)
    assert entry.runtime_data.async_snapshot()["episode"]["steps"][0]["done"] == "failed"
    assert len(phones["anna"]) == 1 and not phones["tom"]


async def test_a_phone_that_fails_is_said_and_the_family_is_told_at_once(hass: HomeAssistant, freezer, phones):
    async def broken(_):
        raise HomeAssistantError("gone")

    hass.services.async_register("notify", "mobile_app_anna", broken)
    entry = await _setup(hass)
    await _wait(hass, freezer, hours=2)
    assert len(phones["tom"]) == 1
    assert _kinds(entry)[-3:] == ["quiet", "failed", "asked"]


async def test_answers_from_a_phone(hass: HomeAssistant, freezer, phones):
    entry = await _setup(hass)
    await _wait(hass, freezer, hours=2)
    going, fine = (a["action"] for a in phones["anna"][0].data["data"]["actions"])
    hass.bus.async_fire("mobile_app_notification_action", {"action": going})
    await hass.async_block_till_done()
    await _wait(hass, freezer, minutes=30)
    assert not phones["tom"], "someone is on the way"
    assert entry.runtime_data.async_snapshot()["episode"]["going"]["by"] == "Anna"
    await _wait(hass, freezer, minutes=16)
    assert len(phones["tom"]) == 1, "no news from them: the family is told"
    hass.bus.async_fire("mobile_app_notification_action", {"action": "care_panel|fine|other|anna"})
    await hass.async_block_till_done()
    assert entry.runtime_data.status == "alert"
    hass.bus.async_fire("mobile_app_notification_action", {"action": fine})
    await hass.async_block_till_done()
    assert entry.runtime_data.status == "ok"
    assert "Anna says that all is well" in phones["tom"][-1].data["message"]
    await _wait(hass, freezer, hours=1, minutes=50)
    assert entry.runtime_data.status == "ok", "the count starts again"


async def test_a_fall_tells_everyone_and_a_movement_does_not_end_it(hass: HomeAssistant, freezer, phones):
    hass.states.async_set("binary_sensor.fall", "off", {"friendly_name": "Bathroom radar"})
    entry = await _setup(hass, role__falls=["binary_sensor.fall"], role__sos=["input_button.help"])
    hass.states.async_set("binary_sensor.fall", "on", {"friendly_name": "Bathroom radar"})
    await hass.async_block_till_done()
    assert "Fall detected: Bathroom radar." in phones["anna"][0].data["message"] and len(phones["tom"]) == 1
    await _move(hass)
    assert entry.runtime_data.status == "alert"
    await entry.runtime_data.async_act("fine", "Tom")
    assert entry.runtime_data.status == "ok"


async def test_a_call_for_help(hass: HomeAssistant, freezer, phones):
    hass.states.async_set("input_button.help", "unknown", {"friendly_name": "Bracelet"})
    entry = await _setup(hass, role__sos=["input_button.help"])
    # Pressed for the first time ever: the state was unknown
    hass.states.async_set("input_button.help", dt_util.utcnow().isoformat(), {"friendly_name": "Bracelet"})
    await hass.async_block_till_done()
    assert "Call for help: Bracelet." in phones["tom"][0].data["message"]
    await entry.runtime_data.async_act("fine", None)
    # Back after a restart of its integration: nobody pressed it
    hass.states.async_set("input_button.help", "unavailable")
    hass.states.async_set("input_button.help", "2026-12-22T10:00:00+00:00", {"friendly_name": "Bracelet"})
    await hass.async_block_till_done()
    assert entry.runtime_data.status == "ok"


async def test_smoke_over_a_long_quiet(hass: HomeAssistant, freezer, phones):
    entry = await _setup(hass)
    await _wait(hass, freezer, hours=2)
    hass.states.async_set("binary_sensor.hall_smoke", "on", hass.states.get("binary_sensor.hall_smoke").attributes)
    await hass.async_block_till_done()
    assert entry.runtime_data.async_snapshot()["episode"]["kind"] == "smoke"
    assert "Smoke or gas" in phones["tom"][-1].data["message"]


async def _go_out(hass: HomeAssistant, freezer) -> None:
    door = "binary_sensor.front_door"
    await _move(hass)
    await _wait(hass, freezer, seconds=20)
    await _move(hass, door)
    await _wait(hass, freezer, minutes=11)


async def test_an_outing_has_its_own_limit(hass: HomeAssistant, freezer, phones):
    entry = await _setup(hass)
    await _go_out(hass, freezer)
    assert entry.runtime_data.status == "out"
    await _wait(hass, freezer, hours=3)
    assert entry.runtime_data.status == "out" and not phones["anna"]
    await _move(hass, "binary_sensor.front_door")
    await _move(hass)
    assert entry.runtime_data.status == "ok"
    snapshot = entry.runtime_data.async_snapshot()
    assert snapshot["days"][-1]["outs"] == 1 and {"out", "back"} <= set(_kinds(entry))


async def test_out_for_too_long(hass: HomeAssistant, freezer, phones):
    entry = await _setup(hass)
    await _go_out(hass, freezer)
    await _wait(hass, freezer, hours=4)
    assert entry.runtime_data.async_snapshot()["episode"]["kind"] == "away"
    assert "Out since 12:00 and not back." in phones["anna"][0].data["message"]


async def test_a_visitor_who_leaves_does_not_hide_her(hass: HomeAssistant, freezer, phones):
    entry = await _setup(hass)
    await _move(hass, "binary_sensor.front_door")
    await _wait(hass, freezer, minutes=2)
    await _move(hass)
    await _wait(hass, freezer, minutes=30)
    assert entry.runtime_data.status == "ok"
    await _wait(hass, freezer, hours=2)
    assert entry.runtime_data.async_snapshot()["episode"]["kind"] == "quiet"


async def test_nobody_watches_when_no_sensor_answers(hass: HomeAssistant, freezer, phones):
    entry = await _setup(hass)
    for room in ("kitchen", "bedroom"):
        entity = f"binary_sensor.{room}_motion"
        hass.states.async_set(entity, "unavailable", hass.states.get(entity).attributes)
    await _wait(hass, freezer, seconds=30)
    assert entry.runtime_data.status == "blind"
    await _wait(hass, freezer, minutes=16)
    assert "nobody is watching" in phones["tom"][0].data["message"]
    await _wait(hass, freezer, hours=3)
    assert len(phones["tom"]) == 1 and entry.runtime_data.async_snapshot()["episode"] is None
    # Back: not a movement, and the count starts from there
    for room in ("kitchen", "bedroom"):
        entity = f"binary_sensor.{room}_motion"
        hass.states.async_set(entity, "off", hass.states.get(entity).attributes)
    await _wait(hass, freezer, seconds=30)
    assert entry.runtime_data.status == "ok" and "seeing" in _kinds(entry)


async def test_pause(hass: HomeAssistant, freezer, phones):
    entry = await _setup(hass)
    await entry.runtime_data.async_act("pause", "Tom", hours=24)
    await _wait(hass, freezer, hours=23)
    assert entry.runtime_data.status == "paused" and not phones["anna"]
    await _wait(hass, freezer, hours=1, minutes=1)
    assert entry.runtime_data.status == "ok" and "resumed" in _kinds(entry)
    await _wait(hass, freezer, hours=2)
    assert entry.runtime_data.status == "alert"


async def test_a_restart_goes_on_with_the_alert(hass: HomeAssistant, freezer, phones):
    entry = await _setup(hass)
    await _wait(hass, freezer, hours=2)
    before = entry.runtime_data.async_snapshot()["episode"]
    assert await hass.config_entries.async_reload(entry.entry_id)
    await hass.async_block_till_done()
    assert entry.runtime_data.async_snapshot()["episode"]["id"] == before["id"]
    await _wait(hass, freezer, minutes=15)
    assert len(phones["anna"]) == 1 and len(phones["tom"]) == 1


async def test_a_restart_does_not_forget_the_quiet(hass: HomeAssistant, freezer, phones):
    entry = await _setup(hass)
    await _wait(hass, freezer, hours=1, minutes=50)
    assert await hass.config_entries.async_reload(entry.entry_id)
    await _wait(hass, freezer, minutes=14)
    assert entry.runtime_data.status == "ok"
    await _wait(hass, freezer, minutes=1)
    assert entry.runtime_data.status == "alert"


async def test_the_day(hass: HomeAssistant, freezer):
    freezer.move_to(_at(2))
    entry = await _setup(hass)
    await _move(hass)
    await _wait(hass, freezer, minutes=3)
    await _move(hass)
    await _wait(hass, freezer, hours=1)
    await _move(hass)
    day = entry.runtime_data.async_snapshot()["days"][-1]
    assert (day["night"], day["first"], sum(day["hours"])) == (2, None, 3)
    freezer.move_to(_at(7, 5))
    await _move(hass)
    day = entry.runtime_data.async_snapshot()["days"][-1]
    assert day["first"] == "07:05" and _kinds(entry) == ["up"]


async def test_the_box_opened_tonight_is_not_for_this_morning(hass: HomeAssistant, freezer):
    freezer.move_to(_at(19, 25))
    hass.states.async_set("event.box", "2026-12-21T19:00:00")
    doses = [{"id": i, "name": i, "time": t, "entity": "event.box"} for i, t in (("am", "08:00"), ("pm", "19:30"))]
    entry = await _setup(hass, doses=doses)
    hass.states.async_set("event.box", "2026-12-22T19:25:00")
    await hass.async_block_till_done()
    assert entry.runtime_data.async_snapshot()["taken"]["2026-12-22"] == {"pm": "19:25"}


async def test_an_alert_that_ends_while_someone_is_being_told(hass: HomeAssistant, freezer, phones):
    told = []

    async def slow(call):
        told.append(call.data["message"])
        if len(told) == 1:
            hass.states.async_set("binary_sensor.kitchen_motion", "on", {"device_class": "motion"})
            await asyncio.sleep(0)

    hass.services.async_register("notify", "mobile_app_anna", slow)
    entry = await _setup(hass)
    await _wait(hass, freezer, hours=2)
    assert entry.runtime_data.status == "ok"
    assert told[-1] == "The alert is over."


async def test_medication(hass: HomeAssistant, freezer, phones):
    hass.states.async_set("binary_sensor.pill_box", "off")
    doses = [
        {"id": "noon", "name": "Noon", "time": "13:00", "entity": "binary_sensor.pill_box"},
        {"id": "tea", "name": "Tea time", "time": "16:00", "entity": "binary_sensor.pill_box"},
    ]
    entry = await _setup(hass, doses=doses)
    hass.states.async_set("binary_sensor.pill_box", "on")
    await hass.async_block_till_done()
    taken = entry.runtime_data.async_snapshot()["taken"]["2026-12-22"]
    assert taken == {"noon": "12:00"}
    await _wait(hass, freezer, hours=1)
    await _move(hass)
    await _wait(hass, freezer, hours=1, minutes=50)
    await _move(hass)
    await _wait(hass, freezer, hours=1, minutes=50)
    await _move(hass)
    await _wait(hass, freezer, minutes=21)
    assert [t["kind"] for t in entry.runtime_data.tasks] == ["dose"]
    late = [c for c in phones["tom"] if "Tea time, 16:00: not taken" in c.data["message"]]
    assert len(late) == 1
    await entry.runtime_data.async_act("take", "Tom", dose="tea")
    assert not entry.runtime_data.tasks
    await entry.runtime_data.async_act("untake", "Tom", dose="tea")
    assert entry.runtime_data.tasks


# ── The commands, the sensors, the flows ──
async def test_commands(hass: HomeAssistant, freezer, phones, hass_ws_client):
    entry = await _setup(hass)
    client = await hass_ws_client(hass)

    async def ask(**message):
        await client.send_json_auto_id(message)
        return await client.receive_json()

    answer = (await ask(type="care_panel/inventory"))["result"]
    assert answer["status"] == "ok" and answer["phones"] == ["mobile_app_anna", "mobile_app_tom"]
    assert answer["sensor"] == "sensor.care_panel_attention"
    assert (await ask(type="care_panel/act", action="test"))["success"]
    assert len(phones["anna"]) == len(phones["tom"]) == 1
    row = {"name": " Lea ", "group": "family", "notify": "mobile_app_tom"}
    saved = (await ask(type="care_panel/update_settings", limit=99, contacts=[row], admin_only=False))["result"][
        "settings"
    ]
    assert saved["limit"] == 12 and saved["contacts"][0]["name"] == "Lea" and saved["contacts"][0]["id"]
    assert not hass.data[frontend.DATA_PANELS][PANEL_PATH].require_admin
    for bad in (
        {"night_from": "25:00"},
        {"contacts": [{**row, "phone": "<b>"}]},
        {"doses": [{"name": "A", "time": "8"}]},
    ):
        assert not (await ask(type="care_panel/update_settings", **bad))["success"]
    assert (await async_get_config_entry_diagnostics(hass, entry))["settings"]["contacts"] == [
        {"group": "family", "notify": True}
    ]
    assert "Lea" not in str(await async_get_config_entry_diagnostics(hass, entry))


async def test_a_user_who_is_not_an_administrator(hass: HomeAssistant, hass_ws_client, hass_read_only_access_token):
    entry = await _setup(hass)
    client = await hass_ws_client(hass, hass_read_only_access_token)

    async def ask(**message):
        await client.send_json_auto_id(message)
        return await client.receive_json()

    for message in ({"type": "care_panel/inventory"}, {"type": "care_panel/act", "action": "fine"}):
        assert (await ask(**message))["error"]["code"] == "unauthorized"
    hass.config_entries.async_update_entry(entry, options={**entry.options, "admin_only": False})
    await hass.async_block_till_done()
    assert "phones" not in (await ask(type="care_panel/inventory"))["result"]
    assert not (await ask(type="care_panel/update_settings", limit=12))["success"]


async def test_sensors_and_unload(hass: HomeAssistant, freezer, phones):
    entry = await _setup(hass, contacts=[])
    assert hass.states.get("sensor.care_panel_status").state == "ok"
    attention = hass.states.get("sensor.care_panel_attention")
    assert attention.state == "1" and attention.attributes["tasks"][0]["kind"] == "no_contact"
    assert hass.states.get("sensor.care_panel_last_movement").state == "2026-12-22T11:00:00+00:00"
    assert await hass.config_entries.async_unload(entry.entry_id)
    assert PANEL_PATH not in hass.data[frontend.DATA_PANELS]
    assert await hass.config_entries.async_remove(entry.entry_id)


async def test_flows(hass: HomeAssistant, home):
    assert await async_setup_component(hass, "homeassistant", {})
    flow = await hass.config_entries.flow.async_init(DOMAIN, context={"source": "user"})
    done = await hass.config_entries.flow.async_configure(flow["flow_id"], {"name": "Mum", "areas": [home["Kitchen"]]})
    await hass.async_block_till_done()
    entry = done["result"]
    assert entry.title == "Mum" and [r["name"] for r in entry.runtime_data.inventory["rooms"]] == ["Kitchen"]
    for step, data in (
        ("home", {"name": "Mum"}),
        ("sensors", {"role__motion": ["binary_sensor.bedroom_motion"]}),
        ("speaker", {"role__speaker": "media_player.radio"}),
    ):
        flow = await hass.config_entries.options.async_init(entry.entry_id)
        await hass.config_entries.options.async_configure(flow["flow_id"], {"next_step_id": step})
        await hass.config_entries.options.async_configure(flow["flow_id"], data)
        await hass.async_block_till_done()
    assert [r["name"] for r in entry.runtime_data.inventory["rooms"]] == ["Bedroom"]
    assert entry.options["role__speaker"] == "media_player.radio" and "areas" not in entry.options
