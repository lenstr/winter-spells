extends SceneTree

var failures: int = 0


func _expect(condition: bool, case_name: String) -> void:
	if not condition:
		print("FAIL ", case_name)
		failures += 1


func _initialize() -> void:
	_run.call_deferred()


func _run() -> void:
	var paths: SchoolPaths = SchoolPaths.new()
	var valley: Campus = preload("res://game/scenes/valley.tscn").instantiate()
	var copy: HareHome = valley.get_node("Wildlife/Норы/Заяц3")
	copy.position.x += 0.7
	root.add_child(valley)
	var animals: Wildlife = Wildlife.new(valley, paths)
	_expect(animals.hares.size() == 7 and animals.patrols.size() == 1, "meadow population")
	_expect(
		animals.hares[2].home.distance_to(SchoolPaths.flat(copy.global_position)) < 0.03,
		"moved den"
	)
	var safe: bool = true
	var continuous: bool = true
	var range_kept: bool = true
	var visited: Dictionary[int,bool] = {}
	for i: int in range(3600):
		var time: float = i / 30.0
		var hero: Vector3 = Vector3(sin(time * 0.68) * 23, 0, 40 + cos(0.52 * time) * 12)
		for hare: HareWalk in animals.hares:
			var last: Vector2 = hare.point
			hare.advance(time, 1.0 / 30, hero, School.SEASONS[floori(time / 30.0)])
			if not hare.site.joints.rig:
				continue
			visited[hare.site.coat] = true
			if (
				not paths.can_step(hare.point)
				or paths.flags(hare.point) & (SchoolPaths.LAKE | SchoolPaths.PIER)
			):
				if safe:
					print("Jump into obstacle ", hare.point, " home ", hare.home, " at ", time)
				safe = false
			continuous = continuous and last.distance_to(hare.point) < 0.15
			range_kept = (
				range_kept and hare.home.distance_to(hare.point) < hare.site.home_radius + 0.001
			)
	_expect(
		safe and continuous and range_kept,
		"two minutes of hops without clipping, jumps or swimming"
	)
	_expect(visited.size() == 7, "all seven animals on dry ground")
	var total: int = 0
	for hare: HareWalk in animals.hares:
		total += hare.hops
		_expect(hare.hops > 12, "a den is not trapped")
	print("Hare hops ", total)
	_seam(animals.patrols[0])
	valley.free()
	print("Wildlife failures ", failures)
	quit(1 if failures else 0)


func _seam(patrol: OwlPatrol) -> void:
	var duration: float = patrol.curve.get_baked_length() / patrol.speed
	var hero: Vector3 = Vector3(0, 0, 37)
	patrol.fly(duration - 0.01, hero)
	var leader: Skeleton3D = patrol.flock[0].rig
	var before: Vector3 = leader.position
	var motion: Vector3 = -leader.basis.z
	patrol.fly(duration + 0.01, hero)
	_expect(before.distance_to(leader.position) < 0.22, "continuous position at seam")
	_expect(motion.dot(-leader.basis.z) > 0.99, "continuous heading at seam")
	patrol.curve = patrol.curve.duplicate() as Curve3D
	var moved: Vector3 = patrol.curve.get_point_position(2) + Vector3(0, 3, -2)
	patrol.curve.set_point_position(2, moved)
	var time: float = patrol.curve.get_closest_offset(moved) / patrol.speed
	patrol.fly(time, hero)
	_expect(leader.position.distance_to(moved) < 0.09, "owl follows new curve")
	patrol.fly(time, Vector3(130, 100, 47))
	_expect(not leader.visible, "cull away from the meadow")
