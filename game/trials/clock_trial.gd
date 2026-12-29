class_name ClockTrial
extends RefCounted

enum Event { WAIT, NOTE, WRONG, ROUND, WON, LOST, BOOK, MISS }
const HEIGHTS: Array[float] = [0.51, 0.78, 0.33]
const MELODY: Array[int] = [3, 4, 5]
const SECONDS: float = 32.0
const NAMES: Dictionary[String,String] = {
	"hall": "Беглые книги", "stars": "Лунное притяжение", "bells": "Полночный перезвон"
}
const RULES: Dictionary[String,String] = {
	"hall":
	"Поймай палочкой пять летающих книг за 32 секунды. Нажимай на книги или направляй на них палочку и колдуй.",
	"stars":
	"Удерживай заклинание, чтобы поднять луну. Отпусти, когда она окажется в золотом кольце. Повтори три раза.",
	"bells":
	"Послушай звон и повтори мелодию по памяти. Каждая следующая песенка будет на одну ноту длиннее."
}

var place: String
var elapsed: float = 0.0
var count: int = 0
var level: int = 0
var finished: bool = false
var won: bool = false
var notes: Array[int] = []
var demonstration: float = 0.0
var highlight: int = -1
var lifted: bool = false
var height: float = 0.0
var fall_speed: float = 0.0
var books: Array[int] = []
var result_delay: float = 0.0


func _init(room: String) -> void:
	place = room
	if room == "bells":
		_new_melody()


func _new_melody() -> void:
	notes.clear()
	while notes.size() < MELODY[level]:
		var note: int = randi_range(0, 2)
		if notes.is_empty() or note != notes[-1]:
			notes.append(note)
	replay()


func replay() -> void:
	count = 0
	demonstration = 0.85 + 0.8 * notes.size()
	highlight = -1


func aligned() -> bool:
	return absf(height - HEIGHTS[mini(level, 2)]) <= 0.096


func advance(delta: float) -> Event:
	if finished:
		result_delay -= delta
		return Event.WAIT
	elapsed += delta
	match place:
		"hall":
			if elapsed >= SECONDS:
				finished = true
				result_delay = 0.48
				return Event.LOST
		"stars":
			if lifted:
				height = minf(1, height + delta * 0.49)
				fall_speed = 0.0
			else:
				fall_speed = minf(0.91, fall_speed + delta * 1.72)
				height = maxf(0, height - delta * fall_speed)
		"bells":
			if demonstration > 0:
				demonstration = maxf(0, demonstration - delta)
				var index: int = floori(notes.size() - demonstration / 0.8)
				var note: int = notes[index] if index >= 0 and index < notes.size() else -1
				if highlight != note:
					highlight = note
					if note >= 0:
						return Event.NOTE
	return Event.WAIT


func strike(index: int) -> Event:
	if finished:
		return Event.WAIT
	match place:
		"hall":
			if index < 0 or index >= 5 or index in books:
				return Event.MISS
			books.append(index)
			count += 1
			if count < 5:
				return Event.BOOK
		"stars":
			if not lifted:
				return Event.WAIT
			lifted = false
			if not aligned():
				return Event.MISS
			level += 1
			if level < 3:
				return Event.ROUND
		"bells":
			if demonstration > 0 or index < 0 or index > 2:
				return Event.WAIT
			if notes[count] != index:
				replay()
				return Event.WRONG
			count += 1
			if count < notes.size():
				return Event.NOTE
			level += 1
			if level < 3:
				_new_melody()
				return Event.ROUND
	finished = true
	won = true
	result_delay = 1.38
	return Event.WON
