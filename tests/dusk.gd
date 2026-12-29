extends SceneTree

const RATES: Array[int] = [15, 30, 60, 120]
const FAR: Vector3 = Vector3(-190, 0, -280)
var failures: int = 0
var walks: int = 0
var stops: int = 0
var jobs: int = 0
var samples: int = 0
var longest: float = 0


func _initialize() -> void:
	_run.call_deferred()


func _assert(ok: bool, label: String) -> void:
	if not ok:
		print("FAIL ", label)
		failures += 1


func _run() -> void:
	var paths: SchoolPaths = SchoolPaths.new()
	for scene: PackedScene in [
		preload("res://game/scenes/courtyard.tscn"),
		preload("res://game/scenes/valley.tscn"),
		preload("res://game/scenes/flowers.tscn"),
		preload("res://game/scenes/harbour.tscn"),
		preload("res://game/scenes/country.tscn")
	]:
		var place: Campus = scene.instantiate()
		root.add_child(place)
		var routes: SchoolPaths = (
			CountryPaths.new(place, paths)
			if place.scene_file_path.ends_with("country.tscn")
			else paths
		)
		for post: ResidentPost in place.posts:
			if post.archive == "neighbours":
				_counter(post)
		for node: Node in place.find_children("*", "", true, false):
			if node is Outing:
				var plan: Outing = node
				_walk(plan, routes, place.doors, false)
				if plan.seasonal_route:
					_walk(plan, routes, place.doors, true)
		place.free()
	_assert(jobs == 12, "local posts " + str(jobs))
	_assert(walks == 30 and stops == 131, "walking plans " + str(walks) + " stops " + str(stops))
	print(
		"Dusk ",
		jobs,
		" posts, ",
		walks,
		" plans, ",
		stops,
		" stops, ",
		samples,
		" steps, longest return ",
		longest,
		" s, failures ",
		failures
	)
	quit(1 if failures else 0)


func _counter(post: ResidentPost) -> void:
	jobs += 1
	var title: String = post.full_name
	_assert(
		not post.evening_line.is_empty() and post.evening_at > 500 and post.evening_at < School.DAY,
		title + " evening entry"
	)
	var resident: Neighbour = Neighbour.new(post)
	var warm: String = resident.spoken(true)
	resident.evening = true
	_assert(
		resident.spoken(true) == post.evening_line and warm != post.evening_line,
		title + " evening greeting"
	)
	_assert(resident.spoken() == post.lines[1], title + " ongoing story")
	if post.evening_target.is_empty():
		return
	var object: Node3D = post.get_node_or_null(post.evening_target) as Node3D
	_assert(object != null and post.focus_point().is_finite(), title + " work target")
	if not object:
		return
	var origin: Vector3 = post.focus_point()
	var delta: Vector3 = Vector3(0.27, 0.1, -0.5)
	object.global_position += delta
	_assert(post.focus_point().distance_to(origin + delta) < 0.001, title + " moved work target")
	object.global_position -= delta


func _walk(plan: Outing, terrain: SchoolPaths, doors: Array[SchoolDoor], winter: bool) -> void:
	walks += 1
	var chain: Array[WalkStop] = plan.stops(winter)
	var last: WalkStop
	for stop: WalkStop in chain:
		stops += 1
		if stop.evening:
			_assert(last == null, plan.name + " duplicated duty")
			last = stop
	if not last:
		_assert(false, plan.name + " no evening duty")
		return
	for fps: int in RATES:
		_traverse(plan, terrain, doors, winter, chain[0], last, 1.0 / fps)


func _traverse(
	plan: Outing,
	terrain: SchoolPaths,
	doors: Array[SchoolDoor],
	winter: bool,
	first: WalkStop,
	last: WalkStop,
	dt: float
) -> void:
	var destination: Vector2 = SchoolPaths.flat(last.global_position)
	var actor: SchoolActor = SchoolActor.new()
	root.add_child(actor)
	var walk: Stroll = Stroll.new(plan, terrain, actor)
	var before: Vector2 = walk.point
	var elapsed: float = 0
	var change: float = plan.curfew - (first.wait_seconds + 3.46)
	var evening: bool = false
	for i: int in range(ceili(145.0 / dt)):
		var time: float = minf(600, change + i * dt)
		for door: SchoolDoor in doors:
			door.advance(FAR, dt)
		walk.advance(dt, FAR, winter, time, false, doors)
		samples += 1
		var distance: float = walk.point.distance_to(before)
		if distance > plan.speed * dt * (1.72 if winter else 1.03) + 0.01:
			_assert(false, plan.name + " jumps " + str(distance))
			break
		if not terrain.can_step(walk.point):
			_assert(false, plan.name + " blocked at " + str(walk.point))
			break
		before = walk.point
		if walk.on_duty():
			evening = true
			break
		if time >= plan.curfew:
			elapsed += dt
	longest = maxf(longest, elapsed)
	_assert(
		evening and walk.missed == 0,
		plan.name + " unfinished " + str(walk.point) + " -> " + str(destination)
	)
	_assert(
		walk.line() == last.evening_line and last.evening_line != last.line,
		plan.name + " evening line"
	)
	for i: int in range(ceili(11.0 / dt)):
		walk.advance(dt, FAR, winter, 600, false, doors)
	_assert(walk.point.distance_to(destination) < 0.01, plan.name + " stay on duty")
	for i: int in range(ceili(3.4 / dt)):
		for door: SchoolDoor in doors:
			door.advance(FAR, dt)
		walk.advance(dt, FAR, winter, 0, false, doors)
	_assert(
		not walk.on_duty() and walk.point.distance_to(destination) > 0.42,
		plan.name + " morning rounds"
	)
	actor.free()
