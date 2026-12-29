@tool
class_name School
extends RefCounted

const SEASONS: Array[String] = ["autumn", "winter", "spring", "summer"]
const SEASON_NAMES: Array[String] = ["Осень", "Зима", "Весна", "Лето"]
const MONTHS: Array[String] = [
	"Сентябрь",
	"Октябрь",
	"Ноябрь",
	"Декабрь",
	"Январь",
	"Февраль",
	"Март",
	"Апрель",
	"Май",
	"Июнь",
	"Июль",
	"Август"
]
const GENITIVE: Array[String] = [
	"сентября",
	"октября",
	"ноября",
	"декабря",
	"января",
	"февраля",
	"марта",
	"апреля",
	"мая",
	"июня",
	"июля",
	"августа"
]
const HOUSES: Array[String] = ["wing", "grove", "star", "tide"]
const MATCH_DAYS: Array[int] = [3, 7, 14, 21, 28, 35, 42, 49, 56, 63, 70, 77]
const FIRST: Array[String] = ["Мира", "Лев", "Ива"]
const SECOND: Array[String] = ["Лина", "Марк", "Селена"]
const AWARDS: Array[String] = ["mentor", "keeper", "skater", "race", "stars", "letter", "brew"]
const TRIALS: Array[String] = ["hall", "stars", "bells"]
const YEAR: int = 84
const DAY: float = 600.0

static var info: Dictionary = read("school")
static var inhabitants: Array = read("people")
static var campus: Dictionary = read("campus")


static func read(filename: String) -> Variant:
	var source: String = FileAccess.get_file_as_string("res://assets/data/" + filename + ".json")
	var raw: Variant = JSON.parse_string(source)
	assert(raw != null, "Не найдены данные " + filename)
	return raw


static func season(day: int) -> String:
	return SEASONS[floori(day / 21.0)]


static func date(day: int) -> String:
	return "%d %s" % [day % 7 + 1, GENITIVE[floori(day / 7.0)]]


static func house(id: String) -> Dictionary:
	if id.is_empty():
		return {}
	return info.houses[HOUSES.find(id)]


## New staff may share a figure with somebody who is already in the archive.
static func figure(resident: int) -> int:
	var person: Dictionary = inhabitants[resident]
	return integer(person.get("model", resident))


static func vector(values: Variant) -> Vector3:
	var parts: Array = values
	return Vector3(number(parts[0]), number(parts[1]), number(parts[2]))


static func color(value: Variant) -> Color:
	return Color.hex((integer(value) << 8) | 255)


static func point(values: Variant) -> Vector3:
	var item: Dictionary = values
	return Vector3(number(item.x), number(item.get("y", 0)), number(item.z))


static func smooth(from: float, to: float, value: float) -> float:
	var t: float = clampf(inverse_lerp(from, to, value), 0.0, 1.0)
	return t * t * t * (10.0 + t * (6.0 * t - 15.0))


static func number(value: Variant) -> float:
	return value


static func integer(value: Variant) -> int:
	return value
