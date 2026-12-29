class_name LessonPanel
extends RefCounted

## One card for the whole practical course: exercise, control and progress.
const KEYS: Array[Dictionary] = [
	{
		"use": "F",
		"jump": "Пробел",
		"cast": "C",
		"broom": "X",
		"griffin": "B",
		"sprint": "левый Shift"
	},
	{
		"use": "Enter",
		"jump": "правый Shift",
		"cast": "Backspace",
		"broom": "0",
		"griffin": "N",
		"sprint": "/"
	}
]
const PAD: Dictionary = {
	"use": "X", "jump": "A", "cast": "RT", "broom": "B", "griffin": "Y", "sprint": "LT"
}
const TOUCH: Dictionary = {
	"use": "внизу экрана",
	"jump": "стрелку вверх",
	"cast": "стрелку вниз",
	"broom": "значок метлы",
	"griffin": "значок крыльев",
	"sprint": "стик у самого края"
}


static func controls(page: GameOverlay) -> Dictionary:
	if page.controls.device >= 0:
		return PAD
	return TOUCH if page.touch_mode else KEYS[page.save.player]


static func area(page: GameOverlay) -> Rect2:
	var school: AirSchool = page.stage.airschool
	var short: bool = page.short_view()
	var y: float = 55 if short else 102 if page.controls.device >= 0 else 76
	var width: float = minf(470, page.size.x - (14 if short else 24))
	var text: String = school.instruction().format(controls(page))
	var body: float = (
		page
		. TEXT
		. get_multiline_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, width - 24, _point(page))
		. y
	)
	return Rect2((page.size.x - width) * 0.5, y, width, body + (34 if short else 47))


static func _point(page: GameOverlay) -> int:
	return 13 if page.short_view() else 14 if page.size.x < 565 else 16


static func draw(page: GameOverlay) -> void:
	var school: AirSchool = page.stage.airschool
	var short: bool = page.short_view()
	var card: Rect2 = area(page)
	page.reserved.append(card)
	page.frame(card, page.INK, page.EDGE, 16, 1, 7)
	var x: float = card.position.x + 12
	var width: float = card.size.x - 24
	var y: float = card.position.y + (3 if short else 7)
	var steps: Vector2i = school.count()
	page.words(
		Rect2(x, y, width - 52, 23),
		school.heading(),
		16 if short else 19,
		page.GOLD,
		page.DISPLAY,
		HORIZONTAL_ALIGNMENT_LEFT
	)
	page.words(
		Rect2(x + width - 48, y, 48, 23),
		"%d / %d" % [steps.x, steps.y],
		14,
		page.PAPER,
		page.BOLD,
		HORIZONTAL_ALIGNMENT_RIGHT
	)
	y += 23 if short else 27
	page.lines(
		Rect2(x, y, width, card.end.y - y),
		school.instruction().format(controls(page)),
		_point(page),
		page.GOLD if school.note() else page.PAPER
	)
	var track: Rect2 = Rect2(x, card.end.y - 7, width, 3)
	page.frame(track, Color("534e6b"), Color.TRANSPARENT, 1)
	var filled: float = width * clampf(school.share(), 0, 1)
	if filled > 2:
		page.frame(Rect2(track.position, Vector2(filled, 3)), page.MINT, Color.TRANSPARENT, 1)
	var goal: Vector3 = school.target()
	if goal.is_finite():
		var warning: bool = school.drill != null and school.drill.danger >= 0
		CupScoreboard.pointer(page, goal, not warning, card.end.y)
