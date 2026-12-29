extends SceneTree

var failures: int = 0
var checks: int = 0
var screen: SceneLayout


func _initialize() -> void:
	_run.call_deferred()


func _assert(condition: bool, label: String) -> void:
	checks += 1
	if not condition:
		print("FAIL ", label)
		failures += 1


func _run() -> void:
	for room: PackedScene in [
		preload("res://game/depths/west.tscn"), preload("res://game/depths/east.tscn")
	]:
		for rate: int in [15, 30, 60, 120]:
			_encounter(room, 1.0 / rate)
			_escape(room, 1.0 / rate)
			_loop(room, 1.0 / rate)
	_moved()
	print("Palace watch checks ", checks, ", failures ", failures)
	quit(1 if failures else 0)


func _clear(a: Vector3, b: Vector3) -> bool:
	return not screen.crosses(a, b, SceneLayout.LENS)


## Rotate the whole gallery to prove that nothing depends on world axes.
func _open(room: PackedScene) -> PalacePatrol:
	var area: Node3D = room.instantiate() as Node3D
	area.rotation.y = 1.23
	area.position = Vector3(43.2, -4.2, 0.12)
	root.add_child(area)
	screen = SceneLayout.new()
	screen.add_scene(area)
	return area.get_node("Дозорный") as PalacePatrol


func _wall(guard: PalacePatrol, dx: float, width: float = 2.1) -> void:
	screen = SceneLayout.new()
	var shape: BoxShape3D = BoxShape3D.new()
	shape.size = Vector3(0.16, 4.0, width)
	var blocker: StaticBody3D = StaticBody3D.new()
	var solid: CollisionShape3D = CollisionShape3D.new()
	solid.shape = shape
	blocker.collision_layer = 3
	blocker.add_child(solid)
	var here: Vector3 = guard.soldier.model.position
	blocker.transform = guard.global_transform.translated_local(Vector3(here.x + dx, 1.3, here.z))
	screen.add_scene(blocker)
	blocker.free()


func _ahead(guard: PalacePatrol, gap: float, turn: float = 0) -> Vector3:
	var here: Vector3 = guard.soldier.model.position
	var angle: float = guard.facing + turn
	return guard.to_global(
		Vector3(here.x + gap * sin(angle), 0.32, here.z + gap * cos(angle))
	)


func _place(guard: PalacePatrol, x: float, z: float, facing: float) -> void:
	guard.soldier.model.position = Vector3(x, 1.85, z)
	guard.facing = facing


func _encounter(room: PackedScene, dt: float) -> void:
	var guard: PalacePatrol = _open(room)
	var free: SceneLayout = screen
	_place(guard, 0, 2.75, PI / 2)
	var before: Vector3 = guard.soldier.model.global_position
	guard.advance(dt, 0, _ahead(guard, 1.7, PI), false, _clear)
	_assert(guard.notice == 0 and not guard.seen, "rear blind spot")
	_place(guard, 0, 2.75, PI / 2)
	var lit: Vector3 = _ahead(guard, 2.6)
	_wall(guard, 1.1)
	guard.advance(dt, dt, lit, false, _clear)
	_assert(guard.notice == 0 and not guard.alert, "cover blocks sight")
	screen = free
	_place(guard, 0, 2.75, PI / 2)
	before = guard.soldier.model.global_position
	var seconds: float = 0
	while not guard.alert and seconds < 3:
		_assert(not guard.advance(dt, seconds, lit, false, _clear), "no catch before the alarm")
		seconds += dt
	var expected: float = guard.warning * 2.6 / guard.reach
	_assert(absf(seconds - expected) <= dt * 2.01, "alarm reaches the visitor in time")
	_assert(seconds > 1.0, "a second to leave the light")
	_assert(
		guard.soldier.model.global_position.distance_to(before) < 0.25, "stop and look first"
	)
	var caught: bool = false
	var chase: float = 0
	while not caught and chase < 2:
		caught = guard.advance(dt, seconds + chase, lit, false, _clear)
		chase += dt
	_assert(caught and chase > 0.24, "catch after a chase")
	_assert(guard.cooldown == 4 and not guard.glow.visible, "rest after catch")
	_assert(guard.patience() > 1.3, "more patient after a catch")
	guard.advance(dt, 2, lit, false, _clear)
	_assert(not guard.alert and guard.notice == 0, "no repeat catch")
	for i: int in range(ceili(4.41 / dt)):
		guard.advance(dt, 2 + i * dt, lit, true, _clear)
	_assert(
		not guard.alert and not guard.glow.visible and guard.cooldown == 0, "authorised visitor"
	)
	guard.advance(dt, 7, guard.to_global(Vector3(0, 0, -5.4)), false, _clear)
	_assert(not guard.alert and guard.glow.visible, "threshold outside the patrol is safe")
	var upstairs: Vector3 = _ahead(guard, 1.4) + Vector3.UP * 7.2
	guard.advance(dt, 7, upstairs, false, _clear)
	_assert(not guard.seen, "gallery above is out of sight")
	guard.get_parent().free()


func _alarm(guard: PalacePatrol, dt: float, at: Vector3) -> void:
	for i: int in range(ceili(3 / dt)):
		if guard.alert:
			return
		guard.advance(dt, i * dt, at, false, _clear)
	_assert(guard.alert, "alarm")


func _escape(room: PackedScene, dt: float) -> void:
	var guard: PalacePatrol = _open(room)
	var free: SceneLayout = screen
	_place(guard, -1.5, 2.75, PI / 2)
	var visitor: Vector3 = _ahead(guard, 2.4)
	_alarm(guard, dt, visitor)
	# An ordinary walking pace along the gallery is enough to get away.
	var gap: float = guard.distance
	var local: Vector3 = guard.to_local(visitor)
	var caught: bool = false
	for i: int in range(ceili(0.6 / dt)):
		local.x += 4.15 * dt
		caught = guard.advance(dt, i * dt, guard.to_global(local), false, _clear) or caught
	_assert(not caught and guard.distance > gap, "outrun the guard at walking pace")
	guard.get_parent().free()

	guard = _open(room)
	_place(guard, -1.5, 2.75, PI / 2)
	visitor = _ahead(guard, 2.4)
	_alarm(guard, dt, visitor)
	_wall(guard, 0.6, 20)
	var behind: Vector3 = guard.soldier.model.global_position
	for i: int in range(ceili(0.8 / dt)):
		caught = guard.advance(dt, i * dt, visitor, false, _clear) or caught
	var after: Vector3 = guard.soldier.model.global_position
	_assert(
		SchoolPaths.flat(behind).distance_to(SchoolPaths.flat(after)) < 0.47,
		"no crossing a closed gate"
	)
	_assert(
		not guard.alert and guard.search_time > 0 and not caught,
		"search cannot catch through walls"
	)
	screen = free
	for i: int in range(ceili(6 / dt)):
		caught = guard.advance(dt, i * dt, guard.to_global(Vector3(0, 0, 9)), false, _clear) or caught
	_assert(not caught and guard.search_time == 0 and guard.notice == 0, "calm down")

	_place(guard, -1.5, 2.75, PI / 2)
	visitor = _ahead(guard, 2.4)
	_alarm(guard, dt, visitor)
	for i: int in range(ceili(4 / dt)):
		caught = guard.advance(dt, i * dt, visitor, false, _clear, true) or caught
	_assert(not caught and not guard.alert, "a shell hides even from a chase")

	_place(guard, -2.6, 2.75, 0)
	var bell: Vector3 = guard.to_global(Vector3(3.45 if guard.east else -3.45, 0, 0))
	_assert(guard.distract(bell), "hear the bell")
	var nearest: float = INF
	var solid: bool = true
	for i: int in range(ceili(9 / dt)):
		guard.advance(dt, i * dt, guard.to_global(Vector3(0, 0, 9)), false, _clear)
		var at: Vector3 = guard.soldier.model.global_position
		nearest = minf(nearest, SchoolPaths.flat(at).distance_to(SchoolPaths.flat(bell)))
		var spot: Vector3 = guard.soldier.model.position
		solid = solid and (absf(spot.x) > 1.2 or absf(spot.z) > 1.6)
	_assert(nearest < 0.7, "go to the bell")
	_assert(solid, "walk around the reef island")
	_assert(guard.lure_time == 0, "return to the patrol")
	guard.get_parent().free()


func _loop(room: PackedScene, dt: float) -> void:
	var guard: PalacePatrol = _open(room)
	var stops: Array[WorldAnchor] = []
	for child: Node in guard.get_children():
		if child is WorldAnchor:
			stops.append(child as WorldAnchor)
	var visits: Array[float] = []
	visits.resize(stops.size())
	visits.fill(INF)
	var solid: bool = true
	var away: Vector3 = guard.to_global(Vector3(0, 0, 9))
	var lap: int = ceili(24 / dt)
	for i: int in range(lap):
		guard.advance(dt, i * dt, away, false, _clear)
		var spot: Vector3 = guard.soldier.model.position
		solid = solid and (absf(spot.x) > 1.2 or absf(spot.z) > 1.6)
		for j: int in range(stops.size()):
			var gap: float = SchoolPaths.flat(stops[j].position - spot).length()
			visits[j] = minf(visits[j], gap)
	var missed: int = visits.filter(func(gap: float) -> bool: return gap > 0.16).size()
	_assert(stops.size() == 4 and missed == 0, "full lap in 24 seconds")
	_assert(solid, "keep clear of the island")
	var shades: int = guard.light.get_shader_parameter("shade_count")
	_assert(shades == 1, "island cuts the light")
	guard.get_parent().free()


func _moved() -> void:
	var source: PackedScene = preload("res://game/depths/west.tscn")
	var place: Node3D = source.instantiate() as Node3D
	var guard: PalacePatrol = place.get_node("Дозорный") as PalacePatrol
	var first: WorldAnchor = guard.get_node("Левый край") as WorldAnchor
	var second: WorldAnchor = guard.get_node("Правый край") as WorldAnchor
	for extra: String in ["Дальний поворот1", "Дальний поворот2"]:
		guard.get_node(extra).free()
	guard.loop = false
	first.position = Vector3(-0.25, 1.1, -1.34)
	second.position = Vector3(0.38, 1.1, 1.35)
	guard.start_fraction = 0.25
	guard.reach = 2.27
	guard.half_angle = 30
	guard.position += Vector3(0.3, 0, 1.08)
	guard.rotation.y = 0.35
	var box: CollisionShape3D = guard.get_node("Bounds1") as CollisionShape3D
	box.rotation.y = 0.19
	var duplicate: PackedScene = PackedScene.new()
	_assert(duplicate.pack(place) == OK, "save a rotated patrol")
	place.free()
	place = duplicate.instantiate() as Node3D
	root.add_child(place)
	screen = SceneLayout.new()
	guard = place.get_node("Дозорный") as PalacePatrol
	first = guard.get_node("Левый край") as WorldAnchor
	second = guard.get_node("Правый край") as WorldAnchor
	var start: Vector3 = first.global_position.lerp(second.global_position, 0.25)
	_assert(
		(
			SchoolPaths.flat(start).distance_to(
				SchoolPaths.flat(guard.soldier.model.global_position)
			)
			< 0.002
		),
		"moved start and direction"
	)
	var reach: float = guard.light.get_shader_parameter("reach")
	var angle: float = guard.light.get_shader_parameter("angle")
	_assert(
		absf(reach - 2.27) < 0.001 and absf(angle - cos(PI / 6)) < 0.001,
		"rendered beam follows inspector"
	)
	var ends: Array[bool] = [false, false]
	for i: int in range(700):
		guard.advance(1.0 / 60, i / 60.0, Vector3(22, 0, -24), false, _clear)
		var position: Vector2 = SchoolPaths.flat(guard.soldier.model.global_position)
		ends[0] = ends[0] or position.distance_to(SchoolPaths.flat(first.global_position)) < 0.15
		ends[1] = ends[1] or position.distance_to(SchoolPaths.flat(second.global_position)) < 0.15
	_assert(ends[0] and ends[1], "patrol reaches both moved stops")
	place.free()
