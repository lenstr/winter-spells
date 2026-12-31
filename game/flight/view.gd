class_name FlightView
extends RefCounted

var pitch: float
var reach: float = 1
var start: Transform3D
var from_y: float = 0
var lift_fov: float = 0.0
var _rest_pitch: float
var _dive: float = 0.0


func launch(rider: Pilot) -> void:
	start = rider.stage.camera.transform
	lift_fov = rider.stage.camera.fov
	from_y = rider.at.y
	reach = 1
	_rest_pitch = 0.19 if rider.broom else 0.37
	pitch = _rest_pitch
	_dive = 0.0


func follow(rider: Pilot, delta: float) -> void:
	var lens: Camera3D = rider.stage.camera
	var broom: bool = rider.broom
	var low: float = rider.altitude()
	var narrow: bool = lens.get_viewport().get_visible_rect().size.aspect() < 1
	var height: float = rider.at.y
	var sky: float = smoothstep(104, 232, height)
	var overhead: float = smoothstep(75, 192, rider.at.x) * smoothstep(24, 51, height) * (1 - sky)
	var roll: float = 0.055 if broom else 0.084
	var above: float = pitch + (0.44 * smoothstep(8, 41, low) if broom else 0.46 * overhead)
	# Above the spires, keep a destination at the same elevation in view
	# regardless of the terrain below. Preserve manual pitch adjustments.
	var horizon: float = pitch - _rest_pitch + 0.18
	if rider.stage.save.reunited:
		horizon -= 0.15 * smoothstep(555, 700, height)
	var descending: float = smoothstep(12, 86, -rider.climb)
	_dive = lerpf(_dive, descending, 1 - exp(-delta * 4.5))
	above = lerpf(above, horizon + 0.37 * _dive, sky)
	var length: float = 6.2 + rider.speed * 1.2 if broom else 10.18 + rider.momentum * 1.51
	if narrow:
		length += 1.8 if broom else 3.5
	if rider.eagle:
		length = (5.5 if narrow else 4.1) + rider.momentum * 1.1
	elif not broom and rider.stage.rail.train:
		var viaduct: RailBridge = rider.stage.rail.train.bridge
		length = lerpf(length, 4.9, viaduct.camera_restriction(rider.at))
	var forward: Vector3 = Vector3.FORWARD.rotated(Vector3.UP, rider.yaw)
	var right: Vector3 = Vector3.RIGHT.rotated(Vector3.UP, rider.yaw)
	var focus: Vector3 = rider.at + Vector3.UP * 2.42
	var eye: Vector3 = rider.at - forward * length * cos(above)
	if rider.eagle:
		focus.y = height + 1.12
		eye.y = focus.y + 0.22
		eye -= right * rider.bank * 0.5
	elif broom:
		focus = rider.mount.broom.position + Vector3.UP * 0.71
		eye.y = focus.y + 0.38
		eye -= right * rider.bank * 0.78
	else:
		eye.y += 3.1
		eye -= right * rider.bank * 1.711
		if rider.race.active:
			var goal: Vector3 = rider.race.target()
			var gap: float = maxf(14, rider.walker.point.distance_to(SchoolPaths.flat(goal)))
			focus.y += 6.4 * clampf((goal.y - height - 1.6) / gap, -0.24, 0.26)
	eye.y += length * sin(above)
	var flat: Vector2 = SchoolPaths.flat(eye)
	var floor_y: float = rider.ground(flat)
	if not broom or not rider.paths.on_field(flat):
		var roof: float = maxf(rider.roof(flat) - 1.4, floor_y + 3.5)
		eye.y += smoothstep(7, 17, low) * maxf(0, roof - eye.y)
	eye.y = maxf(eye.y, floor_y + 1.32)
	var limit: float = 1.0
	if low < 24:
		for i: int in range(1, 29):
			var sample: Vector3 = focus.lerp(eye, i / 28.0)
			var pos: Vector2 = SchoolPaths.flat(sample)
			var blocked: bool
			if rider.paths is CountryPaths:
				var road: CountryPaths = rider.paths
				blocked = road.flight_blocked(sample)
			else:
				blocked = (
					rider.paths.layout.blocked(pos, sample.y, true, 0.11)
					or sample.y < rider.ground(pos) + 0.4
				)
			if blocked:
				limit = (i - 1) / 28.0
				break
	reach = minf(limit, lerpf(reach, limit, 1 - exp(-delta * 5.2)))
	eye = focus.lerp(eye, reach)
	eye.y += 2.6 * (1 - reach)
	var lead: float = 3.1 if broom else 4.8 - overhead * 1.52
	if rider.eagle:
		lead = 1.85
	focus += forward * lead * maxf(0.06, reach)
	var next: Transform3D = Transform3D(Basis.IDENTITY, eye).looking_at(focus)
	next.basis = next.basis * Basis(Vector3.BACK, rider.bank * roll)
	var amount: float = smoothstep(0, 0.8 if broom else 1.18, rider.age)
	var previous: Transform3D = start
	previous.origin.y += height - from_y
	lens.transform = previous.interpolate_with(next, amount)
	lens.fov = lerpf(lift_fov, rider.walker.field_of_view(), amount)
