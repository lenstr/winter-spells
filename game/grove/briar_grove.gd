class_name BriarGrove
extends RefCounted

## Each pupil follows their own moth. Only the discoveries persist; the
## latch and the moving branches belong to the current visit.
const SONG: Array[int] = [0, 2, 1]
const PITCH: Array[float] = [587.33, 392.0, 493.88]
const REACH: float = 4.65
const BRANCHES: int = 5
const KNOCKBACK: float = 5.0
const WARNING: float = 0.94
const STRIKE: float = 0.22
const RETURN: float = 0.76
const MINT: Color = Color("86ffe3")
const EMBER: Color = Color("ffc35e")
const ALERT: Color = Color("ff632b")

var lamp: Node3D
var choir: Node3D
var tree: Node3D
var snag: Node3D
var bells: Array[MeshInstance3D] = []
var opened: bool = false
var doorway: float = 0
var notes: int = 0
var _world: Stage
var _moth: Node3D = Node3D.new()
var _wings: Array[MeshInstance3D] = []
var _shutters: Array[MeshInstance3D] = []
var _lights: Glints = Glints.new()
var _branches: Array[MeshInstance3D] = []
var _attacker: int = 0
var _aim: Vector3
var _bearing: float = 0
var _on_root: bool = false
var _age: float = 0
var _swing: float = -1
var _cooldown: float = 0
var _warning_given: bool = false
var _choir_greeted: bool = false
var _bell_swing: Array[float] = [0.0, 0.0, 0.0]


func _init(stage: Stage) -> void:
	_world = stage
	var site: Node3D = stage.valley.get_node("BriarGrove")
	lamp = site.get_node("Moonlamp")
	choir = site.get_node("Choir")
	tree = site.get_node("Tree")
	snag = tree.get_node("Snag")
	_fixture(lamp, "moonlamp")
	_lights.setup(88, 1.85, 0.62)
	stage.add_child(_lights)
	stage.add_child(_moth)
	_fixture(_moth, "body")
	for side: int in [-1, 1]:
		var wing: MeshInstance3D = _fixture(_moth, "wing")
		wing.scale.x = side
		_wings.append(wing)
	_moth.scale = Vector3.ONE * 1.45
	for i: int in range(3):
		var tower: Node3D = choir.get_child(i) as Node3D
		BriarCarving.make(tower, "belfry")
		var bell: MeshInstance3D = BriarCarving.make(tower, "chime", Vector3.UP * 1.34)
		bell.scale = Vector3.ONE * (0.72 + SONG.find(i) * 0.24)
		bells.append(bell)
	BriarCarving.make(tree, "thornbush")
	BriarCarving.make(tree, "hollow", Vector3.BACK * 1.11)
	BriarCarving.make(snag, "snag")
	for side: int in [-1, 1]:
		var door: MeshInstance3D = BriarCarving.make(tree, "shutter", Vector3.BACK * 1.29)
		door.scale.x = side
		_shutters.append(door)
	for i: int in range(10):
		var at: Vector3 = Vector3(0, 0, 2.2 + sin(3.9 * i) * 0.51)
		var spot: Vector3 = at.rotated(Vector3.UP, 0.84 + i * 0.51)
		var cap: MeshInstance3D = BriarCarving.make(tree, "mushroom", spot)
		cap.scale = Vector3.ONE * (0.7 + 0.39 * cos(i * 2.1))
	for i: int in range(BRANCHES):
		var height: float = 3.24 + 0.41 * sin(4.3 * i)
		var branch: MeshInstance3D = BriarCarving.make(tree, "lash", Vector3.UP * height)
		branch.rotation = Vector3(0.1, _rest_angle(i), 0)
		branch.scale = Vector3.ONE * (0.82 + 0.1 * cos(i * 4.3))
		_branches.append(branch)


func _fixture(parent: Node3D, id: String) -> MeshInstance3D:
	var piece: MeshInstance3D = MeshInstance3D.new()
	piece.mesh = FacetModel.model(id)
	piece.material_override = FacetModel.paint()
	parent.add_child(piece)
	return piece


func _free() -> bool:
	return (
		not _world.flight.active
		and not _world.assembly
		and not _world.in_dialogue()
		and not _world.rail.away()
		and not _world.depths.active
		and not _world.clock.current
		and not _world.finale.active
		and not _world.cup.stands.seated
		and _world.traveller.paths == _world.context.paths
	)


func _distance(node: Node3D) -> float:
	return node.global_position.distance_to(_world.traveller.hero.position)


func guide(player: PlayerScreen) -> void:
	match player.save.grove_step:
		0:
			_guide(player, lamp, 1.7, "Фонарь с мотыльком")
		1:
			_guide(player, choir, 2.0, "Лесные бубенцы")
		_:
			_guide(player, tree, REACH + 0.95, "Чащобник")


func _guide(player: PlayerScreen, marker: Node3D, distance: float, title: String) -> void:
	# Centre the three chimes in the over-the-shoulder view.
	var offset: float = -0.37 if marker == choir else 0.0
	var point: Vector3 = marker.to_global(Vector3(offset, 0, distance))
	player.go_to("briar", title, {"x": point.x, "z": point.z, "angle": marker.global_rotation.y})


func _nearest_bell() -> int:
	var chosen: int = -1
	var closest: float = 2.17
	for i: int in range(bells.size()):
		var distance: float = _distance(bells[i].get_parent_node_3d())
		if distance < closest:
			chosen = i
			closest = distance
	return chosen


func _at_door() -> bool:
	var feet: Vector3 = tree.to_local(_world.traveller.hero.position)
	return opened and absf(feet.x) < 1.56 and feet.z > 0.9 and feet.z < 3.15


func hint() -> String:
	if not _free():
		return ""
	if _distance(lamp) < 2.15:
		return "Выпустить мотылька" if _world.save.grove_step == 0 else "По следу мотылька"
	if _distance(choir) < 4 and _nearest_bell() >= 0:
		if _world.save.grove_step == 0:
			return "Осмотреть бубенцы"
		if _world.save.grove_step == 1:
			return "Позвонить · %d / 3" % notes
		return "Найти Чащобник"
	if _at_door():
		return "Войти под корни" if _world.save.grove_step >= 2 else "Снять печать"
	if not opened and _distance(snag) < 1.36:
		return "Нажать на корягу"
	if _distance(tree) < 3.9:
		return "Исследовать корни"
	return ""


func tap(player: PlayerScreen, cursor: Vector2) -> bool:
	if not _free():
		return false
	if _distance(lamp) < 5 and _aimed(lamp, 1.59, 0.79, cursor):
		_free_moth(player)
		return true
	if _distance(choir) < 6:
		var choice: int = -1
		var nearest: float = INF
		for i: int in range(3):
			if not _aimed(bells[i], 0.43, 0.59, cursor):
				continue
			var at: Vector3 = bells[i].global_position + Vector3.UP * 0.43
			var gap: float = _world.camera.unproject_position(at).distance_squared_to(cursor)
			if gap < nearest:
				nearest = gap
				choice = i
		if choice >= 0:
			_ring(player, choice)
			return true
	if not opened and _distance(snag) < 4.2 and _aimed(snag, 0.19, 0.55, cursor):
		_unlatch()
		return true
	if _at_door() and _aimed(tree, 1.3, 1.5, cursor):
		_enter(player)
		return true
	return false


func _aimed(node: Node3D, height: float, radius: float, cursor: Vector2) -> bool:
	var at: Vector3 = node.global_position + Vector3.UP * height
	return SecretRiddle.on_target(_world.camera, at, radius, cursor)


func use(player: PlayerScreen) -> bool:
	if not _free():
		return false
	if _distance(lamp) < 2.15:
		_free_moth(player)
		return true
	if _distance(choir) < 4:
		var bell: int = _nearest_bell()
		if bell >= 0:
			_ring(player, bell)
			return true
	if _at_door():
		_enter(player)
		return true
	if not opened and _distance(snag) < 1.36:
		_unlatch()
		return true
	if _distance(tree) < 3.9:
		if opened:
			_say("Обойди ствол со стороны бубенцов и загляни в дупло")
		else:
			_say("Один корень пружинит. Ищи рядом с ним два зелёных листочка!")
		return true
	return false


func _say(line: String) -> void:
	_world.advice.emit(line, 4.3)


func _free_moth(player: PlayerScreen) -> void:
	if player.save.grove_step == 0:
		_discover(1)
		_world.effects.burst(lamp.global_position + Vector3.UP * 1.4, MINT)
		_say("Мотылёк вылетел за ворота. Отыщи три бубенца за стеной!")
	guide(player)


func _discover(step: int) -> void:
	if _world.save.grove_step < step:
		_world.save.grove_step = step
		_world.context.ledger.store()
		_world.sound.play("star", 0.7, 1.2)


func _ring(player: PlayerScreen, index: int) -> void:
	if player.save.grove_step == 0:
		_say("Язычки скованы инеем. Мотылёк заперт в фонаре во дворе.")
		guide(player)
		return
	if player.save.grove_step > 1:
		guide(player)
		return
	var bell: MeshInstance3D = bells[index]
	_bell_swing[index] = 0.78
	_world.sound.play("bell", 0.61, PITCH[index] / 2033.0)
	if SONG[notes] != index:
		notes = 0
		_say("Мотылёк начинает сначала. Звони от самого маленького бубенца к большому.")
		return
	_world.effects.burst(bell.global_position, MINT, 22, 0.91)
	notes += 1
	if notes == SONG.size():
		_discover(2)
		_say("За бубенцами проснулся Чащобник. Уклонись от веток и найди живую корягу!")
		guide(player)


func _unlatch() -> void:
	opened = true
	_swing = -1.0
	_world.sound.cue("gate", 0.7, 0.74)
	_world.effects.burst(snag.global_position, MINT, 30)
	_say("В коре появилась щель. Вход со стороны бубенцов.")


func _enter(player: PlayerScreen) -> void:
	if _world.save.grove_step < 2:
		_say("Вход затянут паутиной. Её разорвёт песня трёх бубенцов.")
		guide(player)
		return
	if doorway < 0.84:
		return
	_world.sound.cue("gate", 0.56, 1.3)
	_close()
	BriarVault.new(player)


func _close() -> void:
	opened = false
	_swing = -1.0
	_cooldown = 2.4
	doorway = 0.0
	_move_doors()


func _move_doors() -> void:
	for i: int in range(_shutters.size()):
		var side: float = -1 if i == 0 else 1
		var amount: float = smoothstep(0, 1, doorway)
		_shutters[i].position.x = side * amount * 0.86
		_shutters[i].position.z = 1.29 - amount * 0.16
	snag.position.y = -0.13 * doorway


func advance(delta: float) -> void:
	_age += delta
	var hero: Vector3 = _world.traveller.hero.position
	var distance: float = hero.distance_to(tree.global_position)
	var awake: bool = _free()
	if (not awake or distance > 9.0) and (opened or _swing >= 0):
		_close()
	_lights.begin()
	if distance >= 26:
		_on_root = false
	else:
		if awake:
			_world.forest.shade = maxf(_world.forest.shade, 1.0 - smoothstep(2.4, 8.0, distance))
			_tree(delta, distance)
		_spores()
	_flock(hero, delta)
	_lights.end()


func _tree(delta: float, distance: float) -> void:
	var pressed: bool = _distance(snag) < 0.62 and _world.traveller.air_time <= 0
	if not opened and pressed and not _on_root:
		_unlatch()
	_on_root = pressed
	if opened:
		doorway = minf(1, doorway + delta * 1.38)
		_move_doors()
	if distance > 7:
		_warning_given = false
	if (
		distance < 6
		and not _warning_given
		and _world.save.grove_step < 3
		and _world.traveller.destination != "briar"
	):
		_warning_given = true
		_say("Чащобник замахивается! Отступи с огненного круга или прыгни.")
	_cooldown = maxf(0, _cooldown - delta)
	_sway(delta)
	if _swing < 0:
		if distance > REACH or opened or _cooldown > 0 or _world.save.grove_step == 3:
			return
		_swing = 0
		_aim = _world.context.paths.ground(_world.traveller.point)
		var direction: Vector3 = tree.to_local(_aim)
		_bearing = atan2(direction.x, direction.z)
		_attacker = floori(fposmod(_bearing, TAU) * BRANCHES / TAU) % BRANCHES
		_world.sound.play("lift", 0.68, 0.66)
	_attack(delta)


func _rest_angle(index: int) -> float:
	return (index + 0.5) * TAU / BRANCHES


func _sway(delta: float) -> void:
	var ease: float = 1.0 - exp(-5 * delta)
	for i: int in range(_branches.size()):
		if _swing >= 0 and i == _attacker:
			continue
		var limb: MeshInstance3D = _branches[i]
		var wind: float = sin(_age * 1.6 + i * 2.4)
		var angle: float = _rest_angle(i) + wind * 0.13
		var pitch: float = -0.22 if opened else 0.12 + 0.14 * cos(_age + i)
		limb.rotation.y = lerp_angle(limb.rotation.y, angle, ease)
		limb.rotation.x = lerpf(limb.rotation.x, pitch, ease)
		limb.scale.z = lerpf(limb.scale.z, limb.scale.x, ease)


## Each bough guards its own sector. Once it draws back the strike
## is committed to that spot, giving the pupil time to dodge.
func _attack(delta: float) -> void:
	var limb: MeshInstance3D = _branches[_attacker]
	var turn: float = 0.87 if angle_difference(_bearing, _rest_angle(_attacker)) >= 0 else -0.87
	var before: float = _swing
	_swing += delta
	var down: float = WARNING + STRIKE
	var reach: float = SchoolPaths.flat(tree.global_position - _aim).length()
	var attack: float = atan2(limb.global_position.y - _aim.y, reach)
	if _swing < WARNING:
		var windup: float = smoothstep(0, WARNING, _swing)
		var angle: float = _bearing + windup * turn
		limb.rotation.y = lerp_angle(limb.rotation.y, angle, 1.0 - exp(-8 * delta))
		limb.rotation.x = lerpf(limb.rotation.x, -0.22, windup)
		limb.scale.z = lerpf(limb.scale.x, limb.global_position.distance_to(_aim) / 5.5, windup)
		for i: int in range(22):
			var phi: float = TAU * i / 22 + _age
			var dot: Vector3 = _aim + Vector3(cos(phi) * 1.25, 0.13, sin(phi) * 1.25)
			_lights.put(dot, 0.31 + _swing * 0.18, ALERT)
	elif _swing < down:
		var strike: float = pow((_swing - WARNING) / STRIKE, 2)
		limb.rotation.y = _bearing + (1.0 - strike) * turn
		limb.rotation.x = lerpf(-0.22, attack, strike)
	else:
		if before < down:
			limb.rotation.y = _bearing
			_impact()
		var relax: float = smoothstep(down, down + RETURN, _swing)
		limb.rotation.x = lerpf(attack, 0.14, relax)
		limb.rotation.y = lerp_angle(_bearing, _rest_angle(_attacker), relax)
		if _swing > down + RETURN:
			_swing = -1.0
			_cooldown = 1.9


func _impact() -> void:
	_world.sound.cue("crack", 0.73, 0.76)
	_world.effects.burst(_aim + Vector3.UP * 0.13, ALERT, 27, 1.8)
	var walker: Traveller = _world.traveller
	if walker.point.distance_to(SchoolPaths.flat(_aim)) > 1.25 or walker.jump_height > 0.4:
		return
	var away: Vector2 = SchoolPaths.flat(tree.global_position).direction_to(walker.point)
	walker.knock_back(away * KNOCKBACK)
	_say("Ветка хлестнула по ногам. Наступи на корягу с двумя листочками!")


func _spores() -> void:
	for i: int in range(24):
		var phi: float = _age * 0.24 + i * 2.4
		var y: float = fposmod(_age * 0.26 + 0.73 * i, 3.6)
		var at: Vector3 = tree.global_position + Vector3(cos(phi) * 2.31, y, sin(phi) * 2.31)
		_lights.put(at, 0.17 * sin(PI * y / 3.6), MINT if opened else EMBER)
	if opened:
		for i: int in range(8):
			var point: Vector3 = tree.to_global(Vector3(0, 0.36 + i * 0.19, 1.39))
			_lights.put(point, 0.69 - i * 0.05, MINT)
	elif _world.save.grove_step >= 2:
		_lights.put(snag.global_position + Vector3.UP * 0.3, 0.25 + 0.13 * sin(_age * 3), EMBER)


func _flock(hero: Vector3, delta: float) -> void:
	var perch: Vector3 = lamp.global_position + Vector3.UP * 1.56
	match _world.save.grove_step:
		1:
			perch = bells[SONG[notes]].global_position + Vector3.UP * 0.72
			if (
				_distance(choir) < 4.15
				and not _choir_greeted
				and _world.traveller.destination != "briar"
			):
				_choir_greeted = true
				_say("Повтори песню. Звони от маленького бубенца к большому.")
		2:
			perch = tree.global_position + Vector3(1.7, 2.49, 0)
		3:
			perch = hero + Vector3(0.8, 1.65, 0)
	_moth.visible = hero.distance_to(perch) < 30 and _free()
	if _moth.visible:
		_moth.global_position = perch + Vector3(cos(_age * 1.7) * 0.31, 0.14 * sin(_age * 4.2), 0.36)
		_moth.rotation.y = _age * 1.27
		_wings[0].rotation.z = 0.47 + sin(_age * 15) * 0.65
		_wings[1].rotation.z = -_wings[0].rotation.z
		_lights.put(_moth.global_position, 0.57, MINT)
	for i: int in range(3):
		_bell_swing[i] = maxf(0, _bell_swing[i] - delta)
		bells[i].rotation.z = sin(_bell_swing[i] * 15) * _bell_swing[i] * 0.41
		if SONG.find(i) < notes or _world.save.grove_step > 1:
			_lights.put(bells[i].global_position + Vector3.UP * 0.29, 0.82, EMBER)
