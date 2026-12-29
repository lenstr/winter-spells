class_name YearArchive
extends RefCounted

## Transfer accepts snapshots from Godot, a single original player record
## and a read-only export of the original game's three localStorage keys.
const LIMIT: int = 1024 * 1024
const FORMAT: String = "winter-spells-godot-1"
const LEGACY_KEYS: Array[String] = ["winter-spells.v1", "winter-spells.second.v1"]
const CLOCK: String = "winter-spells.daylight.v1"
var players: Array[Progress] = [null, null]
var seconds: float = -1
var duo: bool = false
var revision: int = 0
var source: String = "Зимние чары"


static func _json(raw: String) -> Variant:
	if raw.is_empty() or raw.length() > LIMIT or raw.to_utf8_buffer().size() > LIMIT:
		return null
	var doc: JSON = JSON.new()
	if doc.parse(raw.trim_prefix("\uFEFF")) != OK:
		return null
	return doc.data


static func _time(value: Variant) -> float:
	if value is int or value is float:
		var number: float = value
		if is_finite(number) and number >= 0:
			return number
	return -1


static func decode(raw: String, single_slot: int = 0) -> YearArchive:
	if single_slot not in [0, 1]:
		return null
	var decoded: Variant = _json(raw)
	if not decoded is Dictionary:
		return null
	var data: Dictionary = decoded
	var year: YearArchive = YearArchive.new()
	if data.has("format"):
		if data.get("format") != FORMAT or not year._full(data):
			return null
	elif data.has(LEGACY_KEYS[0]) or data.has(LEGACY_KEYS[1]):
		if not year._legacy(data):
			return null
	else:
		year.players[single_slot] = Progress.decode(data, single_slot)
		if not year.players[single_slot]:
			return null
		year.source = "Один герой"
	return year


func _full(data: Dictionary) -> bool:
	if not data.get("players") is Array or not data.get("duo") is bool:
		return false
	var team: Array = data.players
	if team.size() != 2:
		return false
	for i: int in range(2):
		players[i] = Progress.decode(team[i], i)
		if not players[i]:
			return false
	duo = data.duo
	seconds = _time(data.get("seconds"))
	revision = HeroProfile.index(data.get("revision"), 2147483647, -1)
	source = "Зимние чары · Godot"
	return seconds >= 0 and seconds <= School.DAY and revision >= 1


func _legacy(data: Dictionary) -> bool:
	for index: int in range(2):
		var value: Variant = data.get(LEGACY_KEYS[index])
		if value == null:
			continue
		if value is String:
			value = _json(str(value))
		players[index] = Progress.decode(value, index)
		if not players[index]:
			return false
	var clock: Variant = data.get(CLOCK)
	if clock != null:
		if clock is String and str(clock).is_valid_float():
			clock = str(clock).to_float()
		var milliseconds: float = _time(clock)
		if milliseconds < 0:
			return false
		seconds = minf(School.DAY, milliseconds * 0.001)
	source = "Зимние чары · исходная версия"
	duo = players[1] != null
	return players[0] != null or players[1] != null


func complete() -> bool:
	return players[0] != null and players[1] != null


func copy(source_slot: int, into: int) -> Progress:
	if source_slot not in [0, 1] or into not in [0, 1] or not players[source_slot]:
		return null
	return Progress.decode(players[source_slot].encode(), into)


func summary(index: int) -> String:
	var player: Progress = players[index]
	if not player:
		return ""
	return (
		"%s · %s · Награды %d/7 · Звёзды %d/9"
		% [player.hero_name(), School.date(player.day), player.medals.size(), player.caught.size()]
	)


func time_label() -> String:
	if seconds < 0:
		return "Время дня не записано"
	if seconds >= School.DAY:
		return "Ночь"
	return "От рассвета · %d мин %02d с" % [floori(seconds / 60), floori(fmod(seconds, 60))]
