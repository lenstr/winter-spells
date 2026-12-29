class_name TeaService
extends RefCounted

## Each counter has its own service cycle. A greeting interrupts it and
## the teapot returns to its stand before the free hand starts gesturing.
var set_piece: TeaSet
var seconds: float = 0
var interruption: float = 0
var _stepping: Footwork = Footwork.new()
var _start: Vector3
var _end: Vector3


func _init(station: TeaSet) -> void:
	set_piece = station


func _grip(actor: SchoolActor) -> void:
	actor.hand_goal = set_piece.hand
	actor.grasp = set_piece.holding


func greet(actor: SchoolActor, post: ResidentPost, delta: float) -> void:
	if not is_instance_valid(set_piece) or not set_piece.available():
		actor.grasp = 0
		return
	if interruption == 0:
		_start = actor.global_position
		var place: Vector3 = set_piece.place.global_position
		_end = (
			place
			if _start.distance_to(place) < _start.distance_to(post.global_position)
			else post.global_position
		)
	interruption = minf(0.52, interruption + delta)
	# If called mid-step, finish the step to the nearer station. The
	# kettle must not hide a speaker stopped between the two stations.
	var duration: float = maxf(0.08, _start.distance_to(_end) * 0.593)
	actor.global_position = _start.lerp(_end, smoothstep(0, duration, interruption))
	set_piece.sample(seconds, interruption)
	_grip(actor)


func serve(actor: SchoolActor, post: ResidentPost, delta: float) -> void:
	if not is_instance_valid(set_piece) or not set_piece.available():
		actor.grasp = 0
		actor.pace = 0
		return
	if interruption > 0:
		# A short tap may end the conversation while the pot is still aloft.
		if interruption < 0.5:
			greet(actor, post, delta)
			return
		interruption = 0
		seconds = 8.0
	seconds = fposmod(seconds + delta, set_piece.interval)
	set_piece.sample(seconds)
	_grip(actor)
	var work: Transform3D = set_piece.place.global_transform
	var desired: Vector3 = post.global_position.lerp(work.origin, set_piece.standing)
	var previous: Vector3 = actor.global_position
	actor.global_position = previous.move_toward(desired, delta * 1.78)
	var speed: float = previous.distance_to(actor.global_position) / maxf(0.0001, delta)
	actor.pace = lerpf(actor.pace, minf(1, speed / 1.82), 1 - exp(-delta * 15))
	var busy: float = smoothstep(0.21, 0.92, set_piece.standing)
	if busy > 0:
		actor.greet *= 1.0 - busy
		actor.resting *= 1.0 - busy
		var forward: float = work.basis.orthonormalized().get_euler().y
		actor.rotation.y = lerp_angle(actor.rotation.y, forward, busy)
		actor.target = set_piece.nozzle


func feet(actor: SchoolActor, paths: SchoolPaths, delta: float) -> void:
	_stepping.apply(actor, paths, 0, delta)


func view_from(gaze: Vector3, regular: Vector3) -> Vector3:
	if not is_instance_valid(set_piece) or not set_piece.available():
		return regular
	# Meet the visitor from the same side of the teapot as the speaker.
	# In the middle of a step the camera rises a little above the lid.
	var across: float = set_piece.pot.to_local(gaze).x
	var side: float = clampf(across * 2.9, -1.0, 1.0)
	var up: float = 0.28 + 1.07 * (1 - smoothstep(0.01, 0.49, absf(across)))
	var front: Vector3 = -set_piece.place.global_basis.z.normalized()
	var position: Vector3 = gaze + front.rotated(Vector3.UP, 0.14 * side) * 2.65
	position.y += up
	return position.lerp(regular, smoothstep(0.72, 1.18, absf(across)))
