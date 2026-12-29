class_name BriarVault
extends SchoolActivity

## Inside the tree the floor has fallen away. Visit the three islets in
## increasing order of glowcaps. Jumping uses the same keys as the bell game.
const STONES: Array[Vector3] = [
	Vector3(-2.39, 0, 0.42), Vector3(0, 0, -1.44), Vector3(2.39, 0, 0.42),
	Vector3(0, 0, 2.33)
]
const START: int = 3
const DURATION: float = 0.64
const MIST: Color = Color("7dfbe3")

var counts: Array[int] = [3, 1, 2]
var collected: int = 0
var _player: PlayerScreen
var _room: Node3D
var _hero: SchoolActor
var _light: Glints = Glints.new()
var _camera: Camera3D
var _pose: Transform3D
var _far: float
var _environment: Environment
var _current: int = START
var _next: int = START
var _jump: float = 0.0
var _warning: float = 0.0
var _flowers: Array[MeshInstance3D] = []
var _visited: Array[bool] = [false, false, false]


func _init(player: PlayerScreen) -> void:
	_player = player
	player.controls.clear()
	player.world.traveller.cancel()
	player.menu.open("briar-vault", "Водоём под корнями")
	player.menu.activity = self
	player.menu.reset_focus("jump-to/0")
	player.ui.hide()
	_room = Node3D.new()
	_room.position = Vector3(0, -135, 0)
	player.world.add_child(_room)
	_camera = player.world.camera
	_pose = _camera.global_transform
	_far = _camera.far
	_environment = _camera.environment
	var cavern: Environment = Environment.new()
	cavern.background_mode = Environment.BG_COLOR
	cavern.background_color = Color("080818")
	cavern.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	cavern.ambient_light_color = Color("8174a0")
	cavern.ambient_light_energy = 0.72
	cavern.fog_enabled = true
	cavern.fog_light_color = Color("19172f")
	cavern.fog_density = 0.032
	_camera.environment = cavern
	_camera.far = 36
	_build()
	_frame(player.menu.size)


func _build() -> void:
	BriarCarving.make(_room, "cavern")
	counts.shuffle()
	for i: int in range(STONES.size()):
		var stone: MeshInstance3D = BriarCarving.make(_room, "island", STONES[i])
		if i == START:
			continue
		for j: int in range(counts[i]):
			var x: float = (j - 0.5 * (counts[i] - 1)) * 0.59
			var cap: MeshInstance3D = BriarCarving.make(stone, "mushroom", Vector3(x, 0, -0.55))
			cap.scale = Vector3.ONE * 0.69
			var finish: StandardMaterial3D = cap.material_override as StandardMaterial3D
			finish.emission = MIST
			finish.emission_energy_multiplier = 0.33
			_flowers.append(cap)
	_light.setup(72, 1.8, 0.66)
	_room.add_child(_light)
	_hero = SchoolActor.new()
	_room.add_child(_hero)
	_hero.outfit(_player.save, _player.world.traveller.season)
	_hero.position = STONES[START]
	_hero.animate(0)


func _frame(size: Vector2) -> void:
	var range_factor: float = maxf(1, 0.62 * size.y / maxf(size.x, 1))
	_camera.global_position = _room.global_position + Vector3(0, 7.15, 6.46) * minf(range_factor, 2.7)
	_camera.look_at(_room.global_position + Vector3.UP * 0.61)


func advance(page: SchoolMenu, delta: float) -> void:
	super.advance(page, delta)
	_frame(page.size)
	_warning = maxf(0, _warning - delta)
	if _current != _next:
		_jump = minf(1.0, _jump + delta / DURATION)
		_hero.position = STONES[_current].lerp(STONES[_next], _jump) + Vector3.UP * 1.4 * sin(PI * _jump)
		_hero.jump = _jump
		if _jump >= 1:
			_current = _next
			_hero.jump = 0
			_land()
	_hero.animate(delta)
	_light.begin()
	for i: int in range(34):
		var angle: float = 2.4 * i + age * 0.19
		var at: Vector3 = Vector3(sin(angle) * 4.1, 0.37 + 0.6 * sin(i + age), cos(angle) * 3.42)
		_light.put(at, 0.12 + 0.09 * sin(age * 2.6 + i), MIST)
	for flower: MeshInstance3D in _flowers:
		_light.put(flower.get_parent_node_3d().position + flower.position + Vector3.UP * 0.61, 0.33, MIST)
	for i: int in range(3):
		if _visited[i]:
			_light.put(STONES[i] + Vector3.UP, 1.69, Color("ffbf5d"))
	_light.end()


func _land() -> void:
	if _current == START:
		return
	if counts[_current] != collected + 1:
		_warning = 2.1
		_player.sound.play("oops", 0.7)
		_leap(START)
		return
	_visited[_current] = true
	collected += 1
	_player.sound.play("star", 0.8, 0.9 + collected * 0.15)
	if collected == 3:
		_player.save.grove_step = 3
		_player.context.ledger.store()
		_player.menu.reset_focus("leave")
		_player.sound.cue("jingle")
	else:
		for i: int in range(3):
			if not _visited[i]:
				_player.menu.reset_focus("jump-to/%d" % i)
				break


func _leap(index: int) -> void:
	_next = index
	_jump = 0
	var direction: Vector3 = STONES[index] - STONES[_current]
	_hero.rotation.y = atan2(-direction.x, -direction.z)
	_player.sound.play("lift", 0.47, 1.13)


func press(player: PlayerScreen, key: StringName, down: bool) -> bool:
	if not down:
		return false
	if key == &"pause":
		return choose(player, "back")
	if key in [&"1", &"2", &"3"]:
		return choose(player, "jump-to/%d" % (String(key).to_int() - 1))
	return false


func choose(player: PlayerScreen, key: String) -> bool:
	if key in ["leave", "back", "close"]:
		player._close()
		return true
	if not key.begins_with("jump-to/"):
		return false
	var index: int = key.get_slice("/", 1).to_int()
	if index >= 0 and index < 3 and _next == _current and not _visited[index]:
		_leap(index)
	return true


func finish() -> void:
	_camera.environment = _environment
	_camera.far = _far
	_camera.global_transform = _pose
	_room.queue_free()
	_player.ui.show()
	if collected == 3:
		_player.ui.toast("Чащобник успокоился. Мотылёк будет летать с тобой!", 5.2)


func paint(page: SchoolMenu) -> void:
	var small: bool = page.size.x < 520 or page.size.y < 460
	var width: float = minf(page.size.x - 20, 565)
	var box: Rect2 = Rect2((page.size.x - width) / 2, 9, width, 69 if small else 83)
	page.frame(box, page.INK, page.EDGE, 17)
	var heading: Rect2 = box.grow_individual(-8, -4, -8, -box.size.y * 0.51)
	page.words(heading, page.title, 19 if small else 26, page.GOLD, page.DISPLAY)
	var line: String = "На каком островке %s?" % ["один гриб", "два гриба", "три гриба", ""][collected]
	if collected == 3:
		line = "Лунный мотылёк свободен!"
	elif _warning > 0:
		line = "Не тот островок! Посчитай грибы."
	page.words(box.grow_individual(-6, -box.size.y * 0.48, -6, -7), line, 14 if small else 19)
	for i: int in range(3):
		if _visited[i]:
			continue
		var point: Vector3 = _room.global_position + STONES[i] + Vector3.BACK * 0.49
		var center: Vector2 = _camera.unproject_position(point)
		center *= page.size / Vector2(_camera.get_viewport().get_visible_rect().size)
		var size: float = 36 if small else 45
		var key: String = "jump-to/%d" % i
		var bounds: Rect2 = Rect2(center - Vector2.ONE * (size * 0.5), Vector2.ONE * size)
		page.button(key, bounds, str(i + 1))
		page.hit(key, bounds.grow_individual(10, 28, 10, 5))
	var exit_box: Rect2 = Rect2(page.size.x * 0.5 - 90, page.size.y - 54, 180, 41)
	page.button("leave", exit_box, "Выйти из дупла", collected == 3, "right", 15)
