class_name NorthCourt
extends Node3D

## Each viewport owns the doors. Only the meshes are shared between pupils.
var _world: Stage
var _halls: Array[NorthPlan.Room] = NorthPlan.rooms()
var _built: Dictionary[NorthPlan.Room, Node3D] = {}
var _figures: Dictionary[int, MeshInstance3D] = {}
var _stars: Dictionary[int, MeshInstance3D] = {}
var _gates: Array[MeshInstance3D] = []
var _entered: Array[bool] = [false, false, false]
var _last: Vector2 = Vector2.INF
var _active: bool = false
var _enclosed: bool = false


func setup(stage: Stage) -> void:
	_world = stage
	position.y = NorthPlan.HEIGHT
	for id: int in NorthPlan.LOCKS:
		var door: MeshInstance3D = NorthArt.make(self, "lock", func(art: NorthArt) -> void: art.gate())
		var at: Vector2 = _halls[id].entrance()
		door.position = Vector3(at.x, 0, at.y)
		_gates.append(door)
	var back: MeshInstance3D = NorthArt.make(self, "lock", func(art: NorthArt) -> void: art.gate())
	back.position = Vector3(28, 0, NorthPlan.ENTRANCE)
	var roof: MeshInstance3D = NorthArt.make(self, "skyline", func(art: NorthArt) -> void: art.skyline())
	roof.layers = PlanarReflection.OUTDOOR


func _room(hall: NorthPlan.Room) -> void:
	var root: Node3D = Node3D.new()
	root.position = Vector3(hall.at.x, 0, hall.at.y)
	root.name = hall.title
	add_child(root)
	_built[hall] = root
	var id: int = hall.id
	var theme: int = NorthPlan.THEMES[id] if id >= 0 else (3 if hall.at.x < 0 else 6)
	var tint: Color = NorthArt.PALETTE[theme]
	var shape: String = "%d-%d" % [mini(0, id), hall.doors]
	NorthArt.make(root, "shell" + shape, func(art: NorthArt) -> void: art.shell(hall))
	var panes: String = "glass" + shape + "-" + str(theme)
	NorthArt.make(root, panes, func(art: NorthArt) -> void: art.windows(hall, tint), true)
	if id < 0:
		if id == -3:
			_bridge(root)
		return
	var display: Vector3 = Vector3(hall.focus.x, 0, hall.focus.y)
	var stand: MeshInstance3D = NorthArt.make(
		root, "stand%d" % theme, func(art: NorthArt) -> void: art.stand(Vector3.ZERO, tint)
	)
	stand.position = display
	NorthArt.make(root, "corners%d" % theme, func(art: NorthArt) -> void: art.fittings(theme, tint))
	var object: MeshInstance3D = _exhibit(root, id, theme, tint)
	object.position = display + Vector3.UP * 3
	_figures[id] = object
	var star: MeshInstance3D = NorthArt.make(
		root, "reward", func(art: NorthArt) -> void: art._star(Vector3.ZERO, Basis.IDENTITY, 0.53, NorthArt.GOLD), true
	)
	star.position = display + Vector3.UP * 4.84
	_stars[id] = star
	var light: OmniLight3D = OmniLight3D.new()
	light.position = display * 0.5 + Vector3.UP * 4.3
	light.light_color = tint.lightened(0.66)
	light.omni_range = 11
	light.light_energy = 1.65
	root.add_child(light)


func _exhibit(root: Node3D, id: int, theme: int, tint: Color) -> MeshInstance3D:
	var slot: int = NorthPlan.LOCKS.find(id) + 1
	if slot > 0 or id == NorthPlan.KEYS[0]:
		return NorthArt.make(
			root, "relic%d" % slot, func(art: NorthArt) -> void: art.relic(slot), true
		)
	return NorthArt.make(
		root, "figure%d" % theme, func(art: NorthArt) -> void: art.exhibit(theme, tint), true
	)


func _bridge(parent: Node3D) -> void:
	for i: int in range(NorthPlan.NAMES.size()):
		var star: MeshInstance3D = NorthArt.make(
			parent, "reward", func(art: NorthArt) -> void: art._star(Vector3.ZERO, Basis.IDENTITY, 0.53, NorthArt.GOLD), true
		)
		star.position = Vector3(-35 + (i % 20) * 3.65, 3.6, -3.64 if i < 20 else 3.64)
		star.rotation.y = PI if i >= 20 else 0.0
		star.visible = i in _world.save.north_lights
		star.name = "Light%d" % i


func _stream(point: Vector2) -> void:
	var nearest: NorthPlan.Room
	var best: float = INF
	for hall: NorthPlan.Room in _halls:
		var distance: float = ((hall.at - point).abs() - hall.size * 0.5).max(Vector2.ZERO).length()
		if _built.has(hall):
			var root: Node3D = _built[hall]
			root.visible = distance < 45
			if root.visible and hall.id == -3:
				for id: int in _world.save.north_lights:
					(root.get_node("Light%d" % id) as MeshInstance3D).show()
		elif distance < 39 and distance < best:
			best = distance
			nearest = hall
	if nearest:
		_room(nearest)
	else:
		_last = point


func _close(slot: int) -> void:
	_entered[slot] = false
	_world.traveller.secret_mask &= ~NorthPlan.PASS_BITS[slot]
	_gates[slot].show()


func advance() -> void:
	var hero: Traveller = _world.traveller
	var point: Vector2 = hero.point
	var walking: bool = (
		point.y <= -32
		and (hero.paths == _world.context.paths or hero.paths is CountryPaths)
		and not _world.flight.active
		and not _world.rail.away()
	)
	if not walking and not _active:
		return
	_active = walking
	# These corridors are enclosed within the mountains. The valley
	# includes the solid mountain backdrop as well as the distant trees.
	var zone: String = hero.paths.zone(point, hero.secret_mask) if walking else ""
	var enclosed: bool = (
		zone.begins_with("north") or zone.begins_with("spire") or zone in ["workshop2", "workshop5"]
	)
	if enclosed != _enclosed:
		_world.valley.visible = not enclosed
		_enclosed = enclosed
	if not walking:
		for slot: int in range(_gates.size()):
			if not _gates[slot].visible:
				_close(slot)
		for root: Node3D in _built.values():
			root.hide()
		_last = Vector2.INF
		return
	if _last.distance_squared_to(point) > 4:
		_stream(point)
	for slot: int in range(_gates.size()):
		if _gates[slot].visible:
			continue
		var hall: NorthPlan.Room = _halls[NorthPlan.LOCKS[slot]]
		var gap: Vector2 = point - hall.entrance()
		var depth: float = signf(hall.at.x) * gap.x
		if depth > 0.6 and absf(gap.y) < 1.8:
			_entered[slot] = true
		elif (depth < -0.75 and _entered[slot]) or (depth < 0 and gap.length() > 6):
			_close(slot)
	for id: int in _figures:
		var figure: MeshInstance3D = _figures[id]
		if not figure.is_visible_in_tree():
			continue
		var phase: float = _world.time + id
		figure.position.y = 3 + 0.2 * sin(phase * 1.3)
		figure.rotation.y = phase * 0.58
		figure.rotation.z = 0.12 * sin(phase)
		_stars[id].visible = id in _world.save.north_lights
		_stars[id].rotation.y = -phase


func _near_gate() -> int:
	for slot: int in range(_gates.size()):
		var gate: MeshInstance3D = _gates[slot]
		if gate.visible and gate.global_position.distance_to(_world.traveller.hero.position) < 3.1:
			return slot
	return -1


func _near_room() -> int:
	var point: Vector2 = _world.traveller.point
	var zone: String = _world.traveller.paths.zone(point, _world.traveller.secret_mask)
	if not zone.begins_with("north") or zone == "north_walk":
		return -1
	var id: int = zone.substr(5).to_int()
	var hall: NorthPlan.Room = _halls[id]
	return id if point.distance_to(hall.at + hall.focus) < 6.1 else -1


func hint() -> String:
	if not _active:
		return ""
	var gate: int = _near_gate()
	if gate >= 0:
		return "Открыть тайник" if NorthPlan.KEYS[gate] in _world.save.north_lights else "Прочитать печать"
	var id: int = _near_room()
	if id < 0:
		return ""
	return "Загадка · " + NorthPlan.NAMES[id] if id not in _world.save.north_lights else "Посмотреть огонёк"


func tap(player: PlayerScreen, cursor: Vector2) -> bool:
	if not _active:
		return false
	var camera: Camera3D = _world.camera
	var ray: Vector3 = camera.project_ray_normal(cursor)
	var slot: int = _near_gate()
	if slot >= 0:
		var centre: Vector3 = _gates[slot].global_position
		var panel: Plane = Plane(Vector3.RIGHT, centre)
		var hit: Variant = panel.intersects_ray(camera.global_position, ray)
		if hit is Vector3:
			var offset: Vector3 = hit - centre
			if absf(offset.z) < 1.8 and offset.y > 0 and offset.y < 5.7:
				return use(player)
		return false
	var id: int = _near_room()
	if not _figures.has(id):
		return false
	var relative: Vector3 = _figures[id].global_position - camera.global_position
	var along: float = relative.dot(ray)
	if along <= 0 or relative.distance_to(ray * along) > 1.65:
		return false
	return use(player)


func use(player: PlayerScreen) -> bool:
	if not _active:
		return false
	var slot: int = _near_gate()
	if slot >= 0:
		var key: int = NorthPlan.KEYS[slot]
		if key not in player.save.north_lights:
			player.menu.open(
				"north-key", "Дверь без ручки", "Надпись на створках",
				"Зажги огонёк в зале «%s». Он станет твоим ключом." % NorthPlan.NAMES[key]
			)
			player.menu.add("north-go/%d" % key, "Показать дорогу", "compass")
			player.menu.add("close", "Вернуться", "left")
		else:
			_gates[slot].hide()
			_world.traveller.secret_mask |= NorthPlan.PASS_BITS[slot]
			_world.sound.play("moonray", 0.74)
			_world.effects.celebrate(_gates[slot].global_position)
			guide(player, NorthPlan.LOCKS[slot])
		return true
	var id: int = _near_room()
	if id < 0:
		return false
	if id in player.save.north_lights:
		var next: int = NorthPlan.KEYS.find(id)
		var count: int = player.save.north_lights.size()
		player.menu.open(
			"north-lit", NorthPlan.NAMES[id], "Огни Севера",
			"Этот огонёк уже сияет на Мосту двух лун. Зажжено %d из 40." % count
		)
		if next >= 0:
			player.menu.add("north-go/%d" % NorthPlan.LOCKS[next], "К потайной двери", "keys")
		player.menu.add("close", "Вернуться", "left")
	else:
		NorthRiddles.ask(player, id)
	return true


func guide(player: PlayerScreen, id: int) -> void:
	if id < 0 or id >= NorthPlan.NAMES.size():
		return
	var hall: NorthPlan.Room = _halls[id]
	var slot: int = NorthPlan.LOCKS.find(id)
	var point: Vector2 = hall.at
	var gaze: Vector2 = -hall.focus
	if slot >= 0 and _gates[slot].visible:
		gaze = Vector2(-signf(point.x), 0)
		point = hall.entrance() + gaze * 1.95
	player.go_to("north%d" % id, hall.title, {"x": point.x, "z": point.y, "angle": atan2(gaze.x, gaze.y)})
