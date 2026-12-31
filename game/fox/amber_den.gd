class_name AmberDen
extends SchoolActivity

## The pendant shows a memory of the very same grotto we later enter.
## Every player has a private camera, copy of the maze and lanterns.
const MAP: Array[String] = [
	"#########",
	"#..#F#..#",
	"##.#G#.##",
	"#.......#",
	"#.#####.#",
	"#.......#",
	"###.#.#.#",
	"#...S.#.#",
	"#########"
]
const DEN := Vector2i(4, 1)
const GATE := Vector2i(4, 2)
const START := Vector2i(4, 7)
const FIRES: Array[Vector2i] = [Vector2i(1, 1), Vector2i(7, 1), Vector2i(7, 7)]
const STEP: float = 0.32
const DIRECTIONS: Dictionary[StringName, Vector2i] = {
	&"up": Vector2i.UP, &"left": Vector2i.LEFT, &"down": Vector2i.DOWN, &"right": Vector2i.RIGHT
}

var cell: Vector2i = START
var reunited: bool = false
var _memory: bool
var _player: PlayerScreen
var _camera: Camera3D
var _environment: Environment
var _far: float
var _fov: float
var _pose: Transform3D
var _room: Node3D
var _hero: SchoolActor
var _fox: SchoolActor
var _fires: Array[MeshInstance3D] = []
var _glow: Glints
var _ice: MeshInstance3D
var _melt: float = 0
var _blink: float = 0
var _to: Vector2i = START
var _elapsed: float = 0
var _queue: Vector2i = Vector2i.ZERO
var _swipe: Vector2
var _last: Vector2
var _player_touch: int = -42


static func at(tile: Vector2i) -> Vector3:
	return Vector3(tile.x - 4, 0, tile.y - 4) * 1.8


func _init(player: PlayerScreen, memory: bool) -> void:
	_player = player
	_memory = memory
	player.controls.clear()
	player.world.traveller.cancel()
	player.menu.open("fox-den", "Следы в янтаре")
	player.menu.activity = self
	player.ui.hide()
	_room = Node3D.new()
	_room.position.y = -145
	player.world.add_child(_room)
	_camera = player.world.camera
	_pose = _camera.global_transform
	_far = _camera.far
	_fov = _camera.fov
	_environment = _camera.environment
	var twilight := Environment.new()
	twilight.background_mode = Environment.BG_COLOR
	twilight.background_color = Color("101330")
	twilight.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	twilight.ambient_light_color = Color("d4d7ff")
	twilight.ambient_light_energy = 0.95
	_camera.environment = twilight
	_camera.far = 85
	_build()
	_frame(player.menu.size)
	player.sound.play("moonray", 0.69)


func _build() -> void:
	NorthArt.make(_room, "fox_den", AmberArt.maze)
	_ice = NorthArt.make(_room, "fox_frost", AmberArt.gate, true)
	_ice.position = at(GATE)
	_glow = Glints.new()
	_room.add_child(_glow)
	_glow.setup(104, 1.75, 0.72, 0.12)
	_fox = SchoolActor.new()
	_room.add_child(_fox)
	_fox.show_model("mounts", "fox_" + _player.world.traveller.season)
	_fox.position = at(DEN) + Vector3.BACK * 0.27
	_fox.rotation.y = PI
	_fox.animate(0)
	if _memory:
		return
	_hero = SchoolActor.new()
	_room.add_child(_hero)
	_hero.outfit(_player.save, _player.world.traveller.season)
	_hero.position = at(START)
	_hero.animate(0)
	for id: int in range(FIRES.size()):
		var flame: MeshInstance3D = NorthArt.make(_room, "fox_fire", AmberArt.fire, true)
		flame.position = at(FIRES[id])
		flame.visible = id not in _player.save.fox_lights
		_fires.append(flame)
	if _lit():
		_melt = 1


func _lit() -> bool:
	return _player.save.fox_lights.size() == FIRES.size()


func _frame(size: Vector2) -> void:
	var aspect: float = maxf(0.25, size.x / maxf(size.y, 1))
	var eye: Vector3
	var focus: Vector3
	_camera.fov = 52
	if _memory:
		var t: float = smoothstep(0, 3.2, age)
		focus = at(DEN) + Vector3(0, 0.31, 0.64)
		# Rise over the frozen bars, then settle beside the fox.
		var arch: float = sin(t * PI)
		eye = focus + Vector3(0.46 - 0.73 * t, 1.41 - t + arch * 1.65, 3.41 - 2.37 * t)
		if aspect < 0.9:
			_camera.fov = 78
	elif reunited:
		var t: float = smoothstep(0, 1.75, age)
		focus = at(GATE) + Vector3.UP * 0.88
		eye = focus + Vector3(0.2 + t * 0.23, 1.65 - t * 0.91, 4.12 - 0.82 * t)
		if aspect < 0.85:
			_camera.fov = 84
	else:
		var span: float = maxf(19.8, 17.45 / aspect)
		if size.y < 490 and aspect > 1:
			span = 24
		eye = Vector3(0, span, 0.36 * span)
		focus = Vector3.UP * 0.65
	_camera.global_position = _room.global_position + eye
	_camera.look_at(_room.global_position + focus)


func _sparkles() -> void:
	_glow.begin()
	for i: int in range(53):
		var angle: float = i * 2.43 + age * 0.086
		var spot := Vector3(sin(angle), 0, cos(angle))
		if _memory or reunited:
			spot = at(DEN) + spot * (0.32 + (i % 5) * 0.17) + Vector3.BACK * 0.54
		else:
			spot *= 8 + (i % 4) * 0.63
		spot.y += fposmod(age * 0.45 + i * 0.531, 2.7)
		_glow.put(spot, 0.044 + 0.072 * (1 + sin(age * 2.2 + i)), AmberArt.CORE)
	for i: int in range(_fires.size()):
		var fire: MeshInstance3D = _fires[i]
		fire.position.y = 0.63 + 0.13 * sin(age * 3.6 + i)
		if fire.visible:
			_glow.put(fire.position, 2.24, AmberArt.HONEY)
		elif not reunited:
			var angle: float = TAU * i / 3 + age * 2.16
			_glow.put(_hero.position + Vector3(cos(angle) * 0.6, 1.06, sin(angle) * 0.6), 0.45, AmberArt.HONEY)
	if _melt > 0 and _melt < 1:
		for i: int in range(16):
			var vein := Vector3(sin(i * 3.84), _melt * 1.62, cos(i))
			_glow.put(at(GATE) + vein * _melt, 0.62 * (1 - _melt), AmberArt.ICE)
	_glow.end()


func advance(page: SchoolMenu, delta: float) -> void:
	super.advance(page, delta)
	_frame(page.size)
	if _memory:
		_fox.rotation.y = PI + 0.15 * sin(age * 2)
		_ice.position.y = -1.6 * (1 - smoothstep(0.12, 0.76, age))
		if _ice.visible and age > 2.56:
			_ice.hide()
	elif reunited:
		_reunion()
	else:
		_move(delta)
		if _lit():
			_melt = minf(1, _melt + delta * 1.3)
			_ice.position.y = -1.62 * _melt
		_blink = maxf(0, _blink - delta)
	if _hero:
		_hero.animate(delta)
	_fox.animate(delta)
	_sparkles()


func _reunion() -> void:
	var t: float = smoothstep(0.24, 1.49, age)
	var meet: Vector3 = at(GATE)
	_hero.position = meet + Vector3.RIGHT * t * 0.38
	_hero.rotation.y = t * 1.13
	_hero.pace = 0
	_hero.greet = sin(t * PI)
	_fox.position = at(DEN).lerp(meet + Vector3(-0.49, 0, 0.19), t)
	_fox.position.y += 0.46 * sin(t * PI)
	_fox.rotation.y = PI + t * 0.78
	_fox.pace = sin(t * PI)


func _move(delta: float) -> void:
	if _to == cell:
		var direction: Vector2i = _queue
		_queue = Vector2i.ZERO
		if not direction:
			direction = _axis(_player.controls.movement())
		if not direction:
			_hero.pace = 0
			return
		if not _step(direction):
			return
	_elapsed = minf(STEP, _elapsed + delta)
	_hero.position = at(cell).lerp(at(_to), _elapsed / STEP)
	_hero.pace = 0.84
	if _elapsed == STEP:
		cell = _to
		_elapsed = 0
		_land()


static func _axis(direction: Vector2) -> Vector2i:
	if direction.length_squared() < 0.1:
		return Vector2i.ZERO
	if absf(direction.x) > absf(direction.y):
		return Vector2i.RIGHT if direction.x > 0 else Vector2i.LEFT
	return Vector2i.DOWN if direction.y > 0 else Vector2i.UP


func _can_step(direction: Vector2i) -> bool:
	var next: Vector2i = cell + direction
	return MAP[next.y][next.x] != "#" and (next != GATE or _lit())


func _step(direction: Vector2i) -> bool:
	_hero.rotation.y = atan2(-direction.x, -direction.y)
	if not _can_step(direction):
		_hero.pace = 0
		if _blink <= 0:
			_player.sound.play("oops", 0.32)
			_blink = 0.78
		return false
	_to = cell + direction
	return true


func _land() -> void:
	var id: int = FIRES.find(cell)
	if id >= 0 and id not in _player.save.fox_lights:
		_player.save.fox_lights.append(id)
		_player.context.ledger.store()
		_fires[id].hide()
		_player.sound.play("star", 0.85, 0.92 + _player.save.fox_lights.size() * 0.2)
		if _lit():
			_player.sound.play("moonray", 0.74)
	if cell == GATE and _lit():
		reunited = true
		age = 0
		_player.save.fox = "friend"
		_player.context.ledger.store()
		_player.sound.cue("jingle")


func press(player: PlayerScreen, key: StringName, down: bool) -> bool:
	if not down:
		return false
	if key == &"pause":
		return choose(player, "back")
	if key in [&"use", &"jump"]:
		if _memory or reunited:
			return choose(player, "fox-next")
		return true
	if key in DIRECTIONS and not _memory and not reunited:
		_queue = DIRECTIONS[key]
	return true


func choose(player: PlayerScreen, key: String) -> bool:
	if key in ["leave", "close", "back"]:
		player._close()
	elif key == "fox-next" and (_memory or reunited):
		player._close()
		if _memory:
			player.world.fox.accept(player)
	elif key.begins_with("fox-turn/") and not _memory and not reunited:
		_queue = DIRECTIONS.get(StringName(key.get_slice("/", 1)), Vector2i.ZERO)
	return true


func captures_pointer(key: String) -> bool:
	return key.is_empty() and not _memory and not reunited


func rest() -> void:
	_player_touch = -42
	_queue = Vector2i.ZERO


func sample(index: int, _key: String, down: bool, point: Vector2, _previous: Vector2) -> void:
	if down and _player_touch == -42:
		_player_touch = index
		_swipe = point
		_last = point
	if index != _player_touch:
		return
	if down and point.distance_to(_last) > 24:
		_queue = _axis(point - _last)
		_last = point
	elif not down:
		if _swipe.distance_to(point) < 9 and _last == _swipe:
			_queue = _axis(point - _screen(_player.menu, at(cell)))
		_player_touch = -42


func _screen(page: SchoolMenu, point: Vector3) -> Vector2:
	var projected: Vector2 = _camera.unproject_position(_room.global_position + point)
	return projected * page.size / Vector2(_camera.get_viewport().get_visible_rect().size)


func finish() -> void:
	_camera.environment = _environment
	_camera.far = _far
	_camera.fov = _fov
	_camera.global_transform = _pose
	_room.queue_free()
	_player.ui.show()
	_player.controls.clear()
	if reunited:
		_player.world.traveller.call_pet()
		_player.world.fox.reward()
		_player.ui.toast("Лучик идёт с тобой! Его можно позвать из дневника.", 4.7)


func paint(page: SchoolMenu) -> void:
	var size: Vector2 = page.size
	var center: float = size.x * 0.5
	var small: bool = size.x < 530 or size.y < 480
	if _memory or reunited:
		_caption(page, small)
		return
	var prompt: String = "Собери огоньки · %d из 3" % _player.save.fox_lights.size()
	if _lit():
		prompt = "Лёд растаял! Подойди к лисёнку"
	elif _blink > 0:
		prompt = "Попробуй другой ход"
	var width: float = minf(size.x - 66, 397)
	var title := Rect2(center - width * 0.5 - 16, 8, width, 43)
	page.frame(title, page.INK, page.EDGE, 16)
	page.words(title.grow(-5), prompt, 15 if small else 19, page.GOLD, page.BOLD)
	page.button("leave", Rect2(size.x - 52, 8, 44, 43), "", false, "left")
	var span: float = minf(66, (size.x - 35) / 4.0)
	var row: float = size.y - (50 if small else 61)
	var keys: Array[String] = ["left", "up", "down", "right"]
	for i: int in range(keys.size()):
		var key: String = keys[i]
		var box := Rect2(center + (i - 2) * (span + 6) + 3, row, span, 43 if small else 51)
		var enabled: bool = _can_step(DIRECTIONS[key])
		page.button("fox-turn/" + key, box, "", enabled)
		arrow(page, box.get_center(), Vector2(DIRECTIONS[key]), 12, page.DARK if enabled else page.PAPER)


func _caption(page: SchoolMenu, small: bool) -> void:
	var title: String = "Воспоминание в янтаре" if _memory else "Лучик на свободе!"
	var story: String = (
		"Лисёнок укрыл три огонька от метели, но сам попал в плен. "
		+ "Найди свисток у старого дерева, чтобы открыть нору."
		if _memory else "Лучик ткнулся холодным носом в твою ладонь. Теперь он пойдёт с тобой и поможет искать звёзды."
	)
	var label: String = "Найти свисток" if _memory else "Идём домой!"
	var size: Vector2 = page.size
	var width: float = minf(size.x - 16, 545)
	var text_size: int = 15 if small else 18
	var height: float = page.TEXT.get_multiline_string_size(
		story, HORIZONTAL_ALIGNMENT_CENTER, width - 28, text_size
	).y
	var title_box := Rect2((size.x - width) / 2, 8, width - 51, 42)
	page.frame(title_box, page.INK, page.EDGE, 14)
	page.words(title_box, title, 18 if small else 23, page.GOLD, page.DISPLAY)
	page.button("leave", Rect2(title_box.end.x + 7, 8, 44, 42), "", false, "left")
	var caption := Rect2((size.x - width) / 2, size.y - height - 79, width, height + 72)
	page.frame(caption, page.INK, page.EDGE, 17)
	page.lines(caption.grow(-14), story, text_size, page.PAPER, page.TEXT, HORIZONTAL_ALIGNMENT_CENTER)
	page.button("fox-next", Rect2(size.x / 2 - 107, size.y - 59, 214, 42), label, true, "paw")
