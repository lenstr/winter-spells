extends SceneTree

var failures: int = 0
var count: int = 0
var stairs: int = 0


func _initialize() -> void:
	_run.call_deferred()


func _run() -> void:
	var paths: SchoolPaths = SchoolPaths.new()
	var student: SchoolActor = SchoolActor.new()
	root.add_child(student)
	student.outfit(Progress.new(), "winter")
	var guest: SchoolActor = SchoolActor.new()
	root.add_child(guest)
	guest.resident(7, "summer")
	for mesh: SchoolActor in [student, guest]:
		_expect(
			mesh.rig.find_bone("leg_0_ankle") >= 0 and mesh.rig.find_bone("leg_1_ankle") >= 0,
			"independent soles"
		)
	_treads(paths, student, guest)
	_spiral(paths, student)
	var station: Node3D = preload("res://game/places/station.tscn").instantiate()
	var rails: SchoolPaths = SchoolPaths.new(null, null, station)
	_treads(rails, student, guest)
	_expect(stairs == 493 + SpirePlan.STEPS * 40, "authored stair count " + str(stairs))
	_passage()
	station.free()
	student.free()
	guest.free()
	print("Flight treads ", stairs, ", planted samples ", count, ", failures ", failures)
	quit(1 if failures else 0)


func _expect(condition: bool, label: String) -> void:
	if not condition:
		print("FAIL ", label)
		failures += 1


func _treads(paths: SchoolPaths, hero: SchoolActor, guest: SchoolActor) -> void:
	for stair: SceneLayout.Shape in paths.layout._shapes:
		if stair.treads <= 0:
			continue
		# Wedges of the winding stair are walked together in _spiral.
		if stair.treads == 1:
			continue
		var frame: Transform2D = stair.inverse.affine_inverse()
		var run: float = stair.extent.y * 2 / stair.treads
		var mask: int = stair.required_mask
		for i: int in range(stair.treads):
			var at: Vector2 = frame * Vector2(0, stair.extent.y - run * (i + 0.5))
			var actual: SceneLayout.Shape = paths.surface(at, mask)
			if not actual or actual != stair:
				_expect(false, "step floor " + stair.zone + " " + str(i) + " at " + str(at))
				break
			var lower: Vector2 = at - frame.y * run * 0.49
			var higher: Vector2 = at + frame.y * run * 0.49
			_expect(
				absf(paths.sole_height(lower, mask) - paths.sole_height(higher, mask)) < 0.0001,
				"flat tread " + stair.zone
			)
			_expect(
				absf(paths.sole_height(at, mask) - paths.height(at, mask)) < 0.025,
				"clearance " + stair.zone
			)
			stairs += 1
		var line: Callable = func(offset: float) -> Vector2: return frame * Vector2(0, offset)
		for direction: int in [-1, 1]:
			var speed: float = 2.74 if absf(stair.rise) > 10 else 4.12
			for fps: int in [30, 60, 120]:
				_gait(paths, hero, stair.zone, mask, 2 * stair.extent.y, line, direction, speed, fps)
				if stair.zone == "main_stairs":
					_gait(
						paths, guest, stair.zone, mask, 2 * stair.extent.y, line, direction, 1.43, fps
					)


## The winding stair of the tower, along the middle and both sides.
func _spiral(paths: SchoolPaths, hero: SchoolActor) -> void:
	var centre: Vector2 = Vector2(0, -138.56)
	var first: float = deg_to_rad(24)
	var turn: float = deg_to_rad(240)
	for radius: float in [7.3, 8.0, 8.7]:
		for i: int in range(32):
			for part: float in [0.06, 0.5, 0.94]:
				var angle: float = first + turn * (i + part) / 32
				var at: Vector2 = centre + Vector2(sin(angle), cos(angle)) * radius
				_expect(
					absf(paths.sole_height(at) - 19 - 5 * (i + 0.5) / 32) < 0.01,
					"tread %d of the tower at radius %.1f" % [i, radius]
				)
		var arc: Callable = func(offset: float) -> Vector2:
			var angle: float = first + turn * 0.5 + offset / radius
			return centre + Vector2(sin(angle), cos(angle)) * radius
		for direction: int in [-1, 1]:
			for fps: int in [30, 60, 120]:
				_gait(paths, hero, "spiral %.1f" % radius, 0, turn * radius, arc, direction, 4.12, fps)


## The way takes a distance from the middle of the flight.
func _gait(
	paths: SchoolPaths,
	actor: SchoolActor,
	zone: String,
	mask: int,
	length: float,
	way: Callable,
	direction: int,
	speed: float,
	fps: int
) -> void:
	var n: int = floori((length - 0.8) / speed * fps)
	var feet: Footwork = Footwork.new()
	actor.pace = minf(1, speed / 5.4) if actor.model_key.begins_with("hero") else 0.9
	var max_penetration: float = 0
	var max_gap: float = 0
	var travel: float = 0
	var drift: float = 0
	var head: Vector3 = Vector3.INF
	var last: Array[Vector3] = [Vector3.INF, Vector3.INF]
	var previous: Array[Vector3] = [Vector3.INF, Vector3.INF]
	var toe_clip: float = 0
	var swing_jump: float = 0
	var planted: int = 0
	var duration: int = 0
	var slips: int = 0
	for j: int in range(n):
		var local_z: float = (float(j) / n - 0.5) * (length - 0.8) * direction
		var point: Vector2 = way.call(local_z)
		var ahead: Vector2 = way.call(local_z + 0.01 * direction)
		var stride: Vector2 = (ahead - point).normalized()
		actor.rotation.y = atan2(-stride.x, -stride.y)
		actor.position = paths.ground(point, mask)
		actor.animate(1.0 / fps)
		feet.apply(actor, paths, mask, 1.0 / fps)
		if (
			"--details" in OS.get_cmdline_user_args()
			and j >= 30
			and j < 56
			and zone in ["station_stair", "yard"]
			and direction == 1
		):
			var pelvis: float = actor.joint(&"pelvis").y - actor.position.y
			var detail: String = (
				"%d phase %.2f root %.3f floor %.3f "
				% [j, fposmod(actor.phase, TAU), pelvis, actor.position.y]
			)
			for i: int in range(2):
				var leg: Footwork.Leg = feet.legs[i]
				var delta: Vector3 = feet.contacts[i] - actor.position
				var error: float = (
					feet.contacts[i].y - paths.sole_height(SchoolPaths.flat(feet.contacts[i]), mask)
				)
				detail += (
					" %s y%+.3f z%+.3f d%+.3f"
					% [
						"L" if leg.locked else "-",
						delta.y,
						delta.dot(Vector3(stride.x, 0, stride.y)),
						error
					]
				)
			print("DETAIL ", zone, " ", detail)
		var at: Vector3 = actor.joint(&"head")
		if head.is_finite():
			travel = maxf(travel, absf(at.y - head.y))
		head = at
		for i: int in range(feet.legs.size()):
			var leg: Footwork.Leg = feet.legs[i]
			var sole: Vector3 = feet.contacts[i]
			var offset: float = sole.y - paths.sole_height(SchoolPaths.flat(sole), mask)
			max_penetration = maxf(max_penetration, -offset)
			if previous[i].is_finite() and j > 4:
				swing_jump = maxf(swing_jump, previous[i].distance_to(sole))
			previous[i] = sole
			var fore: Vector3 = (
				actor.rig.global_basis * actor.rig.get_bone_global_pose(leg.ankle).basis.z * 0.107
			)
			for corner: Vector3 in [sole - fore, sole + fore]:
				var difference: float = paths.sole_height(SchoolPaths.flat(corner), mask) - corner.y
				if difference > 0.008 and "--details" in OS.get_cmdline_user_args():
					print(
						"TOE ",
						zone,
						" ",
						direction,
						" ",
						i,
						" j ",
						j,
						" swing ",
						leg.swing,
						" contact ",
						sole,
						" edge ",
						corner,
						" error ",
						difference,
						" aim ",
						leg.aim
					)
				toe_clip = maxf(toe_clip, difference)
			if not leg.locked:
				last[i] = Vector3.INF
				continue
			duration += 1
			if absf(offset) <= 0.026:
				planted += 1
			max_gap = maxf(max_gap, offset)
			if last[i].is_finite():
				var step: float = sole.distance_to(last[i])
				drift = maxf(drift, step)
				if step > 0.065:
					slips += 1
			last[i] = sole
	count += duration
	var label: String = zone + " " + str(direction) + " " + actor.model_key + " " + str(fps)
	print(
		"STAIR ",
		label,
		" contact ",
		planted,
		"/",
		duration,
		(
			" clip %.4f gap %.4f head %.4f drift %.4f slips %d toe %.3f arc %.3f"
			% [max_penetration, max_gap, travel, drift, slips, toe_clip, swing_jump]
		)
	)
	_expect(duration > 8 and planted == duration, "contact " + label)
	_expect(
		max_penetration <= 0.01 and toe_clip < 0.015 and max_gap <= 0.012,
		"sole, heel and toe " + label
	)
	_expect(travel <= 4.64 / fps and swing_jump < 13.0 / fps, "continuous arc " + label)
	_expect(slips == 0 and drift < 0.012, "sliding stance " + label)


func _passage() -> void:
	var chamber: Node3D = Node3D.new()
	var gate: WorldAnchor = WorldAnchor.new()
	chamber.add_child(gate)
	gate.kind = WorldAnchor.Kind.PASSAGE
	gate.position = Vector3(37, 6, 9)
	gate.rotation.y = PI / 2
	gate.approach = Vector2(3.0, 4.0)
	var paths: SchoolPaths = SchoolPaths.new(null, null, chamber)
	var test: Vector2 = Vector2(40, 8.0)
	var entrance: Vector2 = paths.align_stride(test, 6, Vector2.LEFT * 4, 0.12)
	_expect(entrance.y > 8.53 and absf(entrance.x - test.x) < 0.001, "guide follows a rotated arch")
	_expect(paths.align_stride(test, 2, Vector2.LEFT * 4, 0.12) == test, "unrelated floor")
	_expect(
		paths.align_stride(test, 6, Vector2.LEFT * 4 + Vector2.UP, 0.12) == test,
		"lateral input wins"
	)
	chamber.free()
