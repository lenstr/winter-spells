class_name SchoolActivity
extends RefCounted

## A per-player illustrated page. It uses the same focus, hit testing and
## input ownership as the rest of the menu and may run its own local clock.
var age: float = 0
var quiet: bool = false


func advance(page: SchoolMenu, delta: float) -> void:
	age += delta
	page.queue_redraw()


func choose(_player: PlayerScreen, _key: String) -> bool:
	return false


func press(_player: PlayerScreen, _action: StringName, _down: bool) -> bool:
	return false


func rest() -> void:
	pass


func finish() -> void:
	rest()


func sample(index: int, key: String, down: bool, _point: Vector2, _previous: Vector2) -> void:
	pointer(index, key, down)


func pointer(_index: int, _key: String, _down: bool) -> void:
	pass


func captures_pointer(_key: String) -> bool:
	return false


func paint(_page: SchoolMenu) -> void:
	pass


## On a portrait screen the illustration scales down to the page width.
## Bring the buttons closer to the scene and keep space for wrapped rows.
func workbook(page: SchoolMenu, rows: int) -> Rect2:
	var height: float = 529
	if page.size.x < 480:
		height = minf(height, 452 + 40 * (rows - 1))
	return sheet(page, Vector2(682, height))


func sheet(page: SchoolMenu, desired: Vector2 = Vector2(684, 535)) -> Rect2:
	var short: bool = page.size.y < 492
	var narrow: bool = page.size.x < 530
	var margin: float = 7 if short or narrow else 18
	var cards: Vector2 = desired.min(page.size - Vector2.ONE * margin * 2)
	var rect: Rect2 = Rect2(((page.size - cards) / 2).round(), cards)
	page.draw_rect(Rect2(Vector2.ZERO, page.size), Color("0c0a217c"))
	page.frame(rect, page.INK, Color("cca270"), 23, 1, 16, true)
	page.frame(rect.grow(-6), Color.TRANSPARENT, Color("ffcc7055"), 18, 1, 0, true)
	var pad: float = 14 if short or narrow else 26
	var heading: float = 57 if short else 86
	var label: Rect2 = Rect2(
		rect.position + Vector2(35, 12 if short else 21), Vector2(cards.x - 84, 18)
	)
	page.words(label, page.subtitle.to_upper(), 11 if short else 13, page.GOLD, page.BOLD)
	label.position.y += 15 if short else 20
	label.size.y = 25 if short else 40
	page.words(label, page.title, 22 if short else 34, page.PAPER, page.DISPLAY)
	page.button(
		"back",
		Rect2(Vector2(rect.end.x - 47, rect.position.y + 13), Vector2(33, 33)),
		"",
		false,
		"cross"
	)
	page.page_rect = rect.grow_individual(-pad, -heading, -pad, -pad)
	return page.page_rect


static func star(
	rays: int, center: Vector2, radius: float, inner: float = 0.4
) -> PackedVector2Array:
	var polygon: PackedVector2Array = []
	for i: int in range(2 * rays):
		var angle: float = i * PI / rays
		var point: Vector2 = Vector2(sin(angle), -cos(angle))
		polygon.append(center + point * radius * (1.0 if i % 2 == 0 else inner))
	return polygon


static func badge(
	page: SpellPage, center: Vector2, radius: float, color: Color, rays: int = 4
) -> void:
	page.draw_colored_polygon(star(rays, center, radius, 0.31), color)


static func oval(center: Vector2, extent: Vector2, angle: float = 0.0) -> PackedVector2Array:
	var points: PackedVector2Array = []
	for i: int in range(41):
		var r: float = TAU * i / 40
		points.append(center + (Vector2(cos(r), sin(r)) * extent).rotated(angle))
	return points


static func arrow(
	page: SpellPage, center: Vector2, direction: Vector2, radius: float, color: Color
) -> void:
	var tail: Vector2 = center - direction * radius
	var end: Vector2 = center + direction * radius
	page.draw_line(tail, end, color, 2.4, true)
	for side: int in [-1, 1]:
		var bar: Vector2 = direction.rotated(0.7 * side) * radius
		page.draw_line(end, end - bar, color, 2.4, true)
