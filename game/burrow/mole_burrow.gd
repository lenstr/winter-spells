class_name MoleBurrow
extends SchoolActivity

## A view through the hillside. Drawing a path and moving use the same
## coordinate system, independent of the screen and zoom of either player.
const SPEED: float = 245.0
const IDLE: int = -42

var map: BurrowMap
var view: Rect2
var zoom: float
var _player: PlayerScreen
var _direction: Vector2 = Vector2.RIGHT
var _pointer: int = IDLE
var _target: Vector2 = Vector2.INF
var _touched: float
var _drag: Vector2
var _stride: float = 0
var _digging: bool = false
var _rustle: float = 0
var _bloom: float = 0
var _art: BurrowArt = BurrowArt.new()


static func available(world: Stage) -> bool:
	var walker: Traveller = world.traveller
	return (
		walker.form == "mole"
		and walker.paths == world.context.paths
		and walker.area & SchoolPaths.SKY
		and not walker.area & (SchoolPaths.LAKE | SchoolPaths.PIER | SchoolPaths.INSIDE)
		and walker.swimming < 0.1
		and walker.air_time == 0
		and not world.flight.active
		and not world.assembly
		and not world.cup.playing
		and not world.depths.active
		and not world.in_dialogue()
	)


static func enter(player: PlayerScreen) -> void:
	player.controls.clear()
	player.world.traveller.cancel()
	player.world.traveller.velocity = Vector2.ZERO
	player.menu.open("burrow", "Под корнями")
	player.menu.activity = MoleBurrow.new(player)
	player.menu.reset_focus("back")
	player.ui.hide()
	player.sound.play("snow", 0.7, 0.65)


func _init(player: PlayerScreen) -> void:
	_player = player
	var book: Spellbook = player.world.spells
	if not book.burrow:
		book.burrow = BurrowMap.new()
	map = book.burrow
	_frame(player.size)


func rest() -> void:
	_pointer = IDLE
	_target = Vector2.INF
	_digging = false


func finish() -> void:
	rest()
	_player.ui.show()


func choose(player: PlayerScreen, key: String) -> bool:
	if key in ["back", "close"]:
		player.sound.play("lift", 0.6)
		player._close()
		return true
	return key == "dig"


func press(player: PlayerScreen, key: StringName, down: bool) -> bool:
	if key in [&"up", &"down", &"left", &"right"]:
		# Read continuous motion from Controls. Menu repeats from the
		# analogue stick must not select the exit while the mole is moving.
		return true
	if down and key in [&"pause", &"use"]:
		return choose(player, "back")
	return false


func captures_pointer(key: String) -> bool:
	return key == "dig"


func sample(index: int, key: String, down: bool, point: Vector2, _previous: Vector2) -> void:
	if _pointer == IDLE and down and key == "dig":
		_pointer = index
		_touched = age
	if _pointer != index:
		return
	if down:
		_drag = point
		_target = view.position + point / zoom
	else:
		_pointer = IDLE
		if age - _touched > 0.22:
			_target = Vector2.INF


func _frame(size: Vector2) -> void:
	zoom = maxf(size.x / 1040, size.y / 830)
	var span: Vector2 = size / zoom
	var margin: Vector2 = Vector2(30, 78) / zoom
	var corner: Vector2 = map.point - span / 2
	view = Rect2(corner.clamp(-margin, BurrowMap.SIZE + margin - span), span)


func advance(page: SchoolMenu, delta: float) -> void:
	super.advance(page, delta)
	_frame(page.size)
	_bloom = maxf(0, _bloom - delta)
	_rustle = maxf(0, _rustle - delta)
	var movement: Vector2 = _player.controls.movement()
	if movement != Vector2.ZERO:
		_target = Vector2.INF
	elif _target.is_finite():
		# A tap reaches a fixed place. Holding lets us steer even after
		# the camera has begun to follow the mole around the map.
		if _pointer != IDLE and age - _touched > 0.22:
			_target = view.position + _drag / zoom
		var distance: float = map.point.distance_to(_target)
		if distance < 8:
			if _pointer == IDLE:
				_target = Vector2.INF
		else:
			movement = map.point.direction_to(_target)
	_digging = false
	if movement.is_zero_approx():
		return
	_direction = movement.normalized()
	var travel: float = SPEED * minf(delta, 0.1) * movement.length()
	var before: Vector2 = map.point
	while travel > 0:
		var step: float = minf(6, travel)
		_digging = map.move(_direction, step)
		travel -= step
	var moved: float = before.distance_to(map.point)
	if moved < 0.01:
		if _pointer == IDLE:
			_target = Vector2.INF
		_digging = false
		return
	_stride += moved * (0.17 if _digging else 0.1)
	if _digging and _rustle == 0:
		_rustle = 0.18
		_player.sound.play("snow", 0.22, 0.83 + 0.08 * sin(age * 3))
	var seed_at: Vector2 = map.nearest()
	if map.point.distance_to(seed_at) <= 32:
		map.bloomed.append(seed_at)
		_bloom = 1.8
		_player.sound.play("star", 0.75, 0.8 + map.bloomed.size() * 0.09)
		if map.bloomed.size() == BurrowMap.SEEDS.size():
			_player.sound.cue("jingle")


func paint(page: SchoolMenu) -> void:
	_frame(page.size)
	page.draw_set_transform(-view.position * zoom, 0, Vector2.ONE * zoom)
	_art.draw(page, map, view, age, _target)
	_art.mole(page, (map.point - view.position) * zoom, zoom, _direction, _stride, _digging)
	page.draw_set_transform(Vector2.ZERO, 0)
	_banner(page)
	page.hit("dig", Rect2(Vector2.ZERO, page.size))


func _banner(page: SchoolMenu) -> void:
	var small: bool = page.size.x < 520 or page.size.y < 410
	var exit_width: float = 132 if small else 160
	var panel: Rect2 = Rect2(11, 11, minf(213, page.size.x - exit_width - 32), 46)
	page.frame(panel, page.INK, page.EDGE, 17)
	var count: String = "%d / %d" % [map.bloomed.size(), BurrowMap.SEEDS.size()]
	if panel.size.x > 153:
		count = "Цветы луны   " + count
	page.words(panel, count, 17 if small else 20, page.GOLD, page.BOLD)
	var back: Rect2 = Rect2(page.size.x - exit_width - 11, 11, exit_width, 46)
	page.button("back", back, "На поверхность", false, "", 14 if small else 17)
	var hint: String = ""
	if map.bloomed.size() == BurrowMap.SEEDS.size():
		hint = "Все цветы луны раскрылись!"
	elif _bloom > 0:
		hint = "Распустился цветок луны!"
	elif age < 7 or map.bloomed.is_empty():
		hint = "Веди пальцем к огоньку" if _player.ui.touch_mode else "Рой к огоньку мышью или стрелками"
	if hint:
		var width: float = minf(368, page.size.x - 24)
		var message: Rect2 = Rect2((page.size.x - width) / 2, page.size.y - 51, width, 39)
		page.frame(message, page.INK, page.EDGE, 18)
		page.words(message, hint, 15 if small else 17, page.PAPER, page.BOLD)
