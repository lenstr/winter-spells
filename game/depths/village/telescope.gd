class_name LakeTelescope
extends SchoolActivity

## A slice of the winter sky seen through the ice. The same view works with
## a dragged finger, a stick or the arrow keys, and every figure can also be
## found by its brightest star without precise aiming.
const FIELD: Vector2 = Vector2(5.2, 2.5)
const VIEW: float = 0.92
const HOLD: float = 0.55
const NAMES: Array[String] = ["Кит", "Корона", "Медуза"]
const HOMES: Array[Vector2] = [Vector2(-1.65, 0.42), Vector2(1.72, -0.55), Vector2(0.35, 0.86)]
# Packed arrays inside a constant would silently stay empty.
static var FIGURES: Array[PackedVector2Array] = [
	PackedVector2Array([
		Vector2(-0.46, 0.02),
		Vector2(-0.26, -0.17),
		Vector2(0.02, -0.19),
		Vector2(0.24, -0.04),
		Vector2(0.42, -0.2),
		Vector2(0.5, -0.34),
		Vector2(0.55, -0.1),
		Vector2(0.42, -0.2),
		Vector2(0.24, -0.04),
		Vector2(0.03, 0.15),
		Vector2(-0.28, 0.15),
		Vector2(-0.46, 0.02)
	]),
	PackedVector2Array([
		Vector2(-0.42, 0.2),
		Vector2(-0.46, -0.14),
		Vector2(-0.22, 0.03),
		Vector2(0, -0.25),
		Vector2(0.22, 0.03),
		Vector2(0.46, -0.14),
		Vector2(0.42, 0.2),
		Vector2(-0.42, 0.2)
	]),
	PackedVector2Array([
		Vector2(-0.22, 0.42),
		Vector2(-0.17, 0.1),
		Vector2(-0.34, 0.03),
		Vector2(-0.24, -0.22),
		Vector2(0, -0.33),
		Vector2(0.24, -0.22),
		Vector2(0.34, 0.03),
		Vector2(0.17, 0.1),
		Vector2(0.24, 0.42)
	])
]
var aim: Vector2 = Vector2.ZERO
var found: Array[bool] = [false, false, false]
var _deed: LakeStars
var _speed: Vector2 = Vector2.ZERO
var _hold: float = 0
var _candidate: int = -1
var _stars: PackedVector3Array = []
var _player: PlayerScreen
var _lens: Rect2
var _hint: String


func _init(player: PlayerScreen, deed: LakeStars) -> void:
	quiet = true
	_player = player
	_deed = deed
	player.world.traveller.cancel()
	player.controls.clear()
	var dice: RandomNumberGenerator = RandomNumberGenerator.new()
	dice.seed = 1207
	for i: int in range(210):
		var at: Vector2 = Vector2(
			dice.randf_range(-FIELD.x, FIELD.x), dice.randf_range(-FIELD.y, FIELD.y)
		)
		_stars.append(Vector3(at.x, at.y, pow(dice.randf(), 3)))
	player.menu.open("telescope", "Небо сквозь лёд", "Телескоп Астера")
	player.menu.activity = self
	player.menu.reset_focus("back")
	if deed.done or not deed.active:
		_hint = "Веди телескоп и ищи созвездия"
	else:
		_hint = _task()
	player.sound.play("pages", 0.4, 1.3)


func target() -> int:
	return found.find(false)


func _task() -> String:
	var i: int = target()
	return "Небо полно! Все три созвездия на месте" if i < 0 else "Найди созвездие · " + NAMES[i]


func advance(page: SchoolMenu, delta: float) -> void:
	super.advance(page, delta)
	var input: Controls = _player.controls
	var push: Vector2 = input.movement() + input.look()
	if push.length() > 1:
		push = push.normalized()
	_speed = _speed.lerp(push * 1.15, 1 - exp(-delta * 6))
	aim += _speed * delta
	aim = aim.clamp(-FIELD + Vector2.ONE * 0.5, FIELD - Vector2.ONE * 0.5)
	_candidate = -1
	for i: int in range(HOMES.size()):
		if not found[i] and aim.distance_to(HOMES[i]) < 0.3:
			_candidate = i
	if _candidate >= 0 and _candidate == target() and _speed.length() < 0.42:
		_hold += delta
		if _hold > HOLD:
			_catch(_candidate)
	else:
		_hold = maxf(0, _hold - delta * 2)


func _catch(i: int) -> void:
	found[i] = true
	_hold = 0
	_player.sound.play("star", 0.62, 0.9 + 0.16 * i)
	_hint = "%s найден!" % NAMES[i] if i == 0 else "%s найдена!" % NAMES[i]
	if target() < 0:
		_hint = _task()
		_deed.solved()


func press(_owner: PlayerScreen, action: StringName, down: bool) -> bool:
	if action in [&"up", &"down", &"left", &"right", &"look_left", &"look_right"]:
		return true
	if action == &"pause" and down:
		_player.command("close")
		return true
	return false


func choose(player: PlayerScreen, key: String) -> bool:
	if key in ["back", "use", "jump"]:
		player.command("close")
		return true
	return false


func captures_pointer(key: String) -> bool:
	return key.is_empty() or key == "sky"


func sample(_index: int, _key: String, down: bool, point: Vector2, previous: Vector2) -> void:
	if down and _lens.has_area():
		aim -= (point - previous) / _lens.size.x * VIEW * 2.0


func paint(page: SchoolMenu) -> void:
	var body: Rect2 = sheet(page, Vector2(760, 560))
	var wide: bool = body.size.x > body.size.y * 1.35
	var note: float = 30
	var side: float = minf(body.size.y - note, body.size.x * (0.62 if wide else 1.0))
	if not wide:
		side = minf(body.size.x, body.size.y - note - 92)
	_lens = Rect2(body.position + Vector2(body.size.x - side if wide else (body.size.x - side) * 0.5, 0), Vector2.ONE * side)
	if not wide:
		_lens.position.y += 88
	page.hit("sky", _lens)
	_sky(page)
	for i: int in range(3):
		var card: Rect2
		if wide:
			var tall: float = (side - 16) / 3
			card = Rect2(body.position + Vector2(0, i * (tall + 8)), Vector2(body.size.x - side - 16, tall))
		else:
			var span: float = (body.size.x - 16) / 3
			card = Rect2(body.position + Vector2(i * (span + 8), 0), Vector2(span, 80))
		_card(page, card, i)
	var label: Rect2 = Rect2(body.position.x, body.end.y - note + 4, body.size.x, note)
	page.words(label, _hint if age < 4 or target() < 0 else _progress(), 16, page.GOLD, page.BOLD)


func _progress() -> String:
	if _candidate >= 0 and _candidate != target():
		return "Это другое созвездие. Сверься с рисунком"
	if _hold > 0:
		return "Похоже, оно! Не двигай телескоп"
	return _task()


func _card(page: SchoolMenu, card: Rect2, i: int) -> void:
	var current: bool = i == target()
	page.frame(card, Color("1b2350e8"), page.GOLD if current else Color("e6ad7155"), 13)
	var size: float = minf(card.size.x * 0.8, (card.size.y - 20) * 0.95)
	var middle: Vector2 = card.get_center() - Vector2(0, 9)
	var ink: Color = page.GOLD if found[i] else Color("bcd9ff") if current else Color("6d7fb5")
	_figure(page, i, middle, size, ink, 1.6)
	var name_area: Rect2 = Rect2(card.position.x, card.end.y - 22, card.size.x, 20)
	page.words(name_area, NAMES[i], 14, ink, page.BOLD)


func _figure(page: SchoolMenu, i: int, middle: Vector2, size: float, ink: Color, line: float) -> void:
	var path: PackedVector2Array = []
	for point: Vector2 in FIGURES[i]:
		path.append(middle + point * size)
	page.draw_polyline(path, Color(ink, ink.a * 0.62), line, true)
	for point: Vector2 in path:
		page.draw_circle(point, line * 1.35, ink)


func _sky(page: SchoolMenu) -> void:
	var centre: Vector2 = _lens.get_center()
	var radius: float = _lens.size.x * 0.5 - 6
	page.draw_circle(centre, radius + 6, Color("c9924e"))
	page.draw_circle(centre, radius + 2, Color("4a2c3a"))
	page.draw_circle(centre, radius, Color("0d1540"))
	var scale_now: float = radius / VIEW
	# Slow bands of light come from ripples under the ice.
	for i: int in range(5):
		var wave: PackedVector2Array = []
		var tall: float = (i - 2) * 0.36 * radius + 9 * sin(age * 0.5 + i)
		var half: float = sqrt(maxf(0, radius * radius - tall * tall)) - 4
		for j: int in range(17):
			var x: float = lerpf(-half, half, j / 16.0)
			var y: float = tall + 0.035 * radius * sin(x * 0.02 + age * 0.7 + i * 1.8)
			wave.append(centre + Vector2(x, y).limit_length(radius - 3))
		page.draw_polyline(wave, Color(0.42, 0.75, 1, 0.075), radius * 0.06, true)
	for star_now: Vector3 in _stars:
		_star(page, centre, radius, scale_now, Vector2(star_now.x, star_now.y), 1.0 + 1.9 * star_now.z, Color(0.75, 0.86, 1, 0.36 + 0.42 * star_now.z))
	for i: int in range(HOMES.size()):
		var ink: Color = Color("ffe09a") if found[i] else Color("ffffff")
		var middle: Vector2 = centre + (HOMES[i] - aim) * scale_now
		if found[i] and middle.distance_to(centre) < radius * 0.45:
			_figure(page, i, middle, scale_now, ink, 2.2)
		for point: Vector2 in FIGURES[i]:
			var beat: float = 0.84 + 0.16 * sin(age * 2.6 + point.x * 9)
			_star(page, centre, radius, scale_now, HOMES[i] + point, 2.9 * beat, ink)
	var arc: float = clampf(_hold / HOLD, 0, 1)
	page.draw_arc(centre, radius * 0.62, 0, TAU, 60, Color(1, 0.85, 0.55, 0.22), 1.5, true)
	if arc > 0:
		page.draw_arc(centre, radius * 0.62, -PI / 2, -PI / 2 + arc * TAU, 60, page.GOLD, 4, true)


func _star(
	page: SchoolMenu,
	centre: Vector2,
	radius: float,
	scale_now: float,
	at: Vector2,
	size: float,
	ink: Color
) -> void:
	var place: Vector2 = (at - aim) * scale_now
	var edge: float = place.length() / radius
	if edge < 0.97:
		page.draw_circle(centre + place, size, Color(ink, ink.a * (1 - smoothstep(0.82, 0.97, edge))))
