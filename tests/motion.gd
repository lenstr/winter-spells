extends SceneTree

var failures: int = 0


func _initialize() -> void:
	_run.call_deferred()


func _expect(condition: bool, label: String) -> void:
	if not condition:
		print("FAIL ", label)
		failures += 1


func _run() -> void:
	var hero: SchoolActor = SchoolActor.new()
	root.add_child(hero)
	var save: Progress = Progress.new()
	for i: int in range(3):
		save.hero = i
		hero.outfit(save, "winter")
		_gaze(hero)
		_wrist(hero)
		_strokes(hero)
		_breaks(hero)
		_cloak(hero)
	hero.free()
	print("Three outfits, gaze, grip, turns, swimming and cloth, failures ", failures)
	quit(1 if failures else 0)


func _gaze(actor: SchoolActor) -> void:
	var left: Vector3 = actor.global_position + Vector3(-3.2, 2.4, -3.1)
	var right: Vector3 = actor.global_position + Vector3(3.2, 1.3, -3.1)
	for focus: Vector3 in [left, right]:
		actor.target = focus
		var error: float = 0
		for i: int in range(42):
			actor.animate(1.0 / 60)
			if i == 41:
				var head: Transform3D = (
					actor.rig.global_transform
					* actor.rig.get_bone_global_pose(actor.rig.find_bone(&"head"))
				)
				var desired: Vector3 = head.origin.direction_to(focus)
				error = rad_to_deg((-head.basis.z).angle_to(desired))
		_expect(error < 6.0, "head follows speaker " + str(error))
	actor.target = Vector3.INF
	var eyes: int = actor.rig.find_bone(&"eyes")
	var smallest: float = 1
	var open: int = 0
	for i: int in range(252):
		actor.animate(1.0 / 60)
		var aperture: float = actor.rig.get_bone_pose_scale(eyes).y
		smallest = minf(smallest, aperture)
		if aperture > 0.95:
			open += 1
	_expect(smallest < 0.18 and open >= 226, "blink without closing the eyes for too long")


func _wrist(actor: SchoolActor) -> void:
	var worst: float = 0
	var length_error: float = 0
	for yaw: float in [-1.12, -0.18, 0.96]:
		actor.rotation.y = yaw
		for pitch: float in [-0.73, 0.0, 0.51, 1.1]:
			var direction: Vector3 = Vector3.FORWARD.rotated(Vector3.RIGHT, pitch).rotated(
				Vector3.UP, yaw + 0.29
			)
			actor.target = actor.global_position + Vector3.UP * 1.1 + direction * 4.9
			actor.spell = 0.56
			for i: int in range(18):
				actor.animate(1.0 / 60)
				actor.point_wand()
				var wrist: Vector3 = actor.joint(&"arm_1_wrist")
				var tip: Vector3 = actor.joint(&"arm_1_tip")
				length_error = maxf(length_error, absf(wrist.distance_to(tip) - 0.57))
				if i >= 10:
					var error: float = (tip - wrist).angle_to(actor.target - wrist)
					worst = maxf(worst, rad_to_deg(error))
	actor.rotation.y = 0
	actor.target = Vector3.INF
	actor.spell = 0
	for i: int in range(33):
		actor.animate(1.0 / 60)
	print("Wand ° ", worst, " length error ", length_error)
	_expect(worst < 0.01 and length_error < 0.0001, "wand points along the actual cast ray")


func _strokes(actor: SchoolActor) -> void:
	var max_step: float = 0
	var reach: float = 0
	var start: Vector3
	var previous: Vector3
	var speed: float = 0
	actor.time = 600.0
	actor.swimming = 1
	for frame: int in range(360):
		var direction: int = School.integer([1, -1, 1, 0][floori(frame / 90.0)])
		speed = lerpf(speed, direction * 0.44, 1 - exp(-14.0 / 60))
		actor.pace = lerpf(actor.pace, absf(speed), 1 - exp(-13.0 / 60))
		actor.animate(1.0 / 60)
		var position: Vector3 = actor.joint(&"arm_1_wrist")
		if frame == 0:
			start = position
		else:
			reach = maxf(reach, start.distance_to(position))
			max_step = maxf(max_step, previous.distance_to(position))
		previous = position
	actor.swimming = 0
	print("STROKE reach %.5f, max %.5f" % [reach, max_step])
	_expect(max_step < 0.10 and reach > 0.12, "no discontinuity on a change of swimming speed")


func _breaks(actor: SchoolActor) -> void:
	for fps: int in [30, 60, 120]:
		var start: float = actor.steps
		for pace: float in [1.0, 0.0, 0.5]:
			actor.pace = pace
			for frame: int in range(fps):
				actor.animate(1.0 / fps)
		_expect(
			absf(actor.steps - start - 3 * 4.24 - 1.5 * 1.7) < 0.0001,
			"stroke integrator " + str(fps)
		)
	actor.pace = 0


func _cloak(actor: SchoolActor) -> void:
	var fabric: CostumeMotion = actor.fabric
	var gear: Vector3 = fabric.response
	actor.pace = 1
	for i: int in range(58):
		actor.rotation.y += 0.12
		actor.animate(1.0 / 60)
	_expect(
		fabric.response.z > 0.1 and gear.distance_to(fabric.response) > 0.26,
		"fabric lags behind a turn"
	)
	actor.pace = 0
	for i: int in range(54):
		actor.animate(1.0 / 60)
	_expect(fabric.response.length() < 0.001, "cloth damping")
	actor.rotation.y = 0
	var before: Vector4 = fabric.waves
	actor.animate(0)
	_expect(before.is_equal_approx(fabric.waves), "a frozen frame does not advance the scarf")
