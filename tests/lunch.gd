extends SceneTree

## The routine of the guards and the way through the crack in the corner.
const STEP: float = 1.0 / 30
var failures: int = 0


func _expect(condition: bool, label: String) -> void:
	if not condition:
		print("FAIL ", label)
		failures += 1


func _initialize() -> void:
	call_deferred("_test")


func _test() -> void:
	_timing()
	var scene: SeaDungeon = (load(Captivity.SCENE) as PackedScene).instantiate() as SeaDungeon
	root.add_child(scene)
	_expect(scene.microphone != null and scene.hole != null, "microphone and crack")
	if scene.microphone and scene.hole:
		_microphone(scene)
		_passage(scene)
		_guards(scene)
		_loaded(scene)
	scene.free()
	print("Lunch failures ", failures)
	quit(failures)


func _timing() -> void:
	_expect(LunchBreak.WATCH == 15 * 60, "fifteen minutes on duty")
	_expect(LunchBreak.AWAY == 5 * 60, "five minutes of the break")
	var spent: Dictionary[LunchBreak.Phase, float] = {}
	var order: Array[LunchBreak.Phase] = []
	for i: int in range(roundi(LunchBreak.LENGTH * 10)):
		var clock: float = (i + 0.5) / 10
		var now: LunchBreak.Phase = LunchBreak.phase(clock)
		if order.is_empty() or order[-1] != now:
			order.append(now)
		spent[now] = spent.get(now, 0.0) + 0.1
		for guard: int in range(3):
			var absence: float = LunchBreak.absence(clock, guard, 3)
			if now == LunchBreak.Phase.AWAY:
				_expect(absence == 1, "nobody stays for the break")
			elif now in [LunchBreak.Phase.WATCH, LunchBreak.Phase.CALL]:
				_expect(absence == 0, "everybody is on duty")
		if now != LunchBreak.Phase.AWAY:
			_expect(LunchBreak.grate(clock) == 0, "grate is down with the guards around")
	_expect(order == [0, 1, 2, 3, 4], "order of the day %s" % [order])
	_expect(absf(spent[LunchBreak.Phase.WATCH] - 900) < 0.2, "time before the call")
	_expect(absf(spent[LunchBreak.Phase.AWAY] - 300) < 0.2, "time without the guards")
	_expect(LunchBreak.grate(LunchBreak.EMPTY + 2) == 1, "grate is up")
	for guard: int in range(3):
		_expect(LunchBreak.absence(LunchBreak.LENGTH, guard, 3) == 0, "back at the post")


func _microphone(scene: SeaDungeon) -> void:
	var at: Vector3 = scene.to_local(scene.microphone.global_position)
	_expect(at.z < -0.4 and at.y > 2.8, "behind the bars, overhead %s" % at)


func _slide(paths: SchoolPaths, from: Vector2, motion: Vector2, mask: int) -> Vector2:
	var at: Vector2 = from
	for i: int in range(300):
		at = paths.slide(at, motion * 0.05, mask)
	return at


func _passage(scene: SeaDungeon) -> void:
	var paths: SchoolPaths = SchoolPaths.new(null, null, scene, 0.5)
	var mouth: Vector2 = SchoolPaths.flat(scene.hole.to_global(Vector3(0, 0, -0.8)))
	_expect(paths.can_step(mouth, 0), "floor before the crack")
	var person: Vector2 = _slide(paths, mouth, Vector2.DOWN, 0)
	var limit: float = scene.hole.global_position.z
	_expect(person.y < limit - 0.3, "closed without access")
	var mouse: Vector2 = _slide(paths, mouth, Vector2.DOWN, Captivity.BURROW)
	_expect(mouse.y > limit + Captivity.FREEDOM, "a mouse gets through %.2f" % (mouse.y - limit))
	_expect(is_equal_approx(paths.height(mouse, Captivity.BURROW), -14), "level floor")
	_expect(paths.zone(mouse, Captivity.BURROW) == "burrow", "inside the wall")
	for turn: int in range(48):
		var away: Vector2 = Vector2.from_angle(TAU * turn / 48)
		var edge: Vector2 = _slide(paths, mouth, away, Captivity.BURROW)
		var local: Vector3 = scene.to_local(Vector3(edge.x, -14, edge.y))
		_expect(local.z > 0.5 and absf(local.x) < 2.8, "the bars hold a mouse too")


func _guards(scene: SeaDungeon) -> void:
	var posts: Array[Vector3] = []
	var before: Array[Vector3] = []
	for i: int in range(90):
		scene.animate_guards(STEP, i * STEP, scene.spawn.global_position, 100)
	for guard: PrisonGuard in scene.guards:
		posts.append(guard.figure.model.global_position)
		before.append(guard.figure.model.global_position)
	var clock: float = LunchBreak.WATCH
	while clock < LunchBreak.LENGTH:
		# The quiet part of the break needs no simulation.
		if clock > LunchBreak.EMPTY + 3 and clock < LunchBreak.COMEBACK - 3:
			clock = LunchBreak.COMEBACK - 3
		scene.animate_guards(STEP, clock, scene.spawn.global_position, clock)
		var moving: bool = LunchBreak.phase(clock) in [LunchBreak.Phase.LEAVE, LunchBreak.Phase.RETURN]
		for i: int in range(scene.guards.size()):
			var model: Node3D = scene.guards[i].figure.model
			var at: Vector3 = model.global_position
			if moving:
				_expect(at.distance_to(before[i]) < 0.35, "guard %d never jumps" % i)
				_expect(scene.to_local(at).z < -0.8, "guard %d stays outside" % i)
				for j: int in range(i):
					var other: Node3D = scene.guards[j].figure.model
					if model.visible and other.visible:
						_expect(at.distance_to(other.global_position) > 0.55, "guards apart")
			elif LunchBreak.phase(clock) == LunchBreak.Phase.AWAY:
				_expect(not model.visible, "guard %d is out of sight" % i)
			if clock < LunchBreak.EMPTY and LunchBreak.absence(clock, i, 3) == 0:
				# The patrol keeps walking until its turn to leave.
				posts[i] = at
			before[i] = at
		clock += STEP
	scene.animate_guards(STEP, 0, scene.spawn.global_position, 0)
	for i: int in range(posts.size()):
		var gap: float = posts[i].distance_to(scene.guards[i].figure.model.global_position)
		_expect(scene.guards[i].figure.model.visible and gap < 0.4, "guard %d on post %.2f" % [i, gap])


## A fresh scene can start at any second, without the beginning of the walk.
func _loaded(scene: SeaDungeon) -> void:
	var walk: float = LunchBreak.WALK * 0.5
	for clock: float in [LunchBreak.DEPART + walk, LunchBreak.EMPTY + 80, LunchBreak.COMEBACK + walk]:
		var copy: SeaDungeon = (load(Captivity.SCENE) as PackedScene).instantiate() as SeaDungeon
		root.add_child(copy)
		copy.animate_guards(STEP, 0, scene.spawn.global_position, clock)
		for i: int in range(copy.guards.size()):
			var gone: bool = LunchBreak.absence(clock, i, 3) >= 1
			_expect(copy.guards[i].figure.model.visible != gone, "loaded guard %d at %.0f" % [i, clock])
		copy.free()
