class_name MoonChapter
extends FriendChapter

## White light only crosses the lake. It has to pass the blue ring before
## the last mirror hands it to the shell with the sleeping amulet.
const REACH: float = 2.7
const VISIBLE: float = 84.0
const AIM: float = 46.0
const RING: float = 0.62
const WAKE: float = 1.5
const WHITE: Color = Color("ffd98a")
const BLUE: Color = Color("2b8dff")
var notch: Array[int] = []
var beam: MoonPath.Beam
var _garden: MoonGarden
var _mirrors: Array[MoonMirror] = []
var _yaw: PackedFloat32Array = []
var _rays: Array[MeshInstance3D] = []
## The blue half of the segment that crosses the ring.
var _tail: MeshInstance3D
var _shine: Glints
var _asleep: Node3D
var _awake: Node3D
var _stop: float = MoonPath.REACH
var _held: float = 0
var _warned: bool = false
var _rise: float = -1
var _moving: bool = true


func _init(owner: FriendshipStory) -> void:
	super(owner)
	for child: Node in world.valley.find_children("*", "Node3D", true, false):
		if child is MoonGarden:
			_garden = child
			break
	if not _garden:
		return
	_mirrors = _garden.mirrors()
	for mirror: MoonMirror in _mirrors:
		notch.append(mirror.notch)
		_yaw.append(mirror.bearing(mirror.notch))
		mirror.disc.global_rotation = Vector3(0, _yaw[mirror.index], 0)


func step() -> String:
	return "light" if done("shell") else "shell"


## The stone stays awake afterwards, so the mirrors remain a toy.
func shining() -> bool:
	return _garden != null and (story.trusted() and (done("shell") or save.friendship != "moon"))


func _gap(at: Vector3) -> float:
	return SchoolPaths.flat(at).distance_to(SchoolPaths.flat(world.traveller.hero.position))


func _near(at: Vector3, reach: float) -> bool:
	return absf(at.y - world.traveller.hero.position.y) < 3.4 and _gap(at) < reach


func _closest() -> int:
	for mirror: MoonMirror in _mirrors:
		if _near(mirror.global_position, REACH):
			return mirror.index
	return -1


func trace(turned: PackedFloat32Array) -> MoonPath.Beam:
	var glass: Array[MoonPath.Mirror] = []
	for mirror: MoonMirror in _mirrors:
		var yaw: float = turned[mirror.index]
		var facing: Vector2 = Vector2(sin(yaw), cos(yaw))
		glass.append(MoonPath.Mirror.new(SchoolPaths.flat(mirror.global_position), facing))
	var source: Vector2 = SchoolPaths.flat(_garden.stone())
	return MoonPath.trace(
		source,
		source.direction_to(glass[0].at),
		glass,
		SchoolPaths.flat(_garden.ring().global_position),
		RING,
		SchoolPaths.flat(_garden.bowl())
	)


func advance(delta: float) -> void:
	if not _garden:
		return
	_wake(delta)
	var close: bool = _gap(_garden.ring().global_position) < VISIBLE
	var glowing: bool = shining() and close and not world.depths.below
	if not glowing:
		for ray: MeshInstance3D in _rays:
			ray.hide()
		if _shine:
			_shine.hide()
		if close:
			_pose(delta, false)
		return
	_pose(delta, true)
	_draw_light(delta)


func _pose(delta: float, live: bool) -> void:
	_garden.ring().rotation.z = 0.06 * sin(world.time * 0.9)
	_garden.pearl().rotation.y = world.time * 0.3
	_garden.pearl().scale = Vector3.ONE * (1.0 + 0.04 * sin(world.time * 2.1) if live else 0.82)
	if not _asleep:
		_asleep = ArtPack.get_pack("keepsakes").make("amulet_asleep")
		_awake = ArtPack.get_pack("keepsakes").make("amulet")
		for gem: Node3D in [_asleep, _awake]:
			_garden.add_child(gem)
			gem.scale = Vector3.ONE * 1.15
	var waiting: bool = save.friendship == "moon" and done("shell")
	_asleep.visible = waiting
	_awake.visible = _rise >= 0
	_asleep.global_position = _garden.bowl() - Vector3.UP * 0.24
	_asleep.global_rotation.y = _facing(_garden.bowl())
	_moving = false
	for mirror: MoonMirror in _mirrors:
		var goal: float = mirror.bearing(notch[mirror.index])
		var left: float = angle_difference(_yaw[mirror.index], goal)
		if absf(left) > 0.0006:
			_moving = true
			_yaw[mirror.index] += clampf(left * (1 - exp(-delta * 9)), -delta * 3, delta * 3)
			if absf(angle_difference(_yaw[mirror.index], goal)) < 0.004:
				_yaw[mirror.index] = goal
		mirror.disc.global_rotation = Vector3(0, _yaw[mirror.index], 0)


func _facing(at: Vector3) -> float:
	var eye: Vector3 = world.camera.global_position
	return atan2(eye.x - at.x, eye.z - at.z)


func _points() -> PackedVector3Array:
	var result: PackedVector3Array = [_garden.stone()]
	for i: int in range(1, beam.points.size()):
		var flat: Vector2 = beam.points[i]
		var height: float = result[i - 1].y
		if i - 1 < beam.touched.size():
			height = _mirrors[beam.touched[i - 1]].focus().y
		elif beam.arrived:
			height = _garden.bowl().y
		result.append(Vector3(flat.x, height, flat.y))
	if not beam.arrived and beam.points.size() == beam.touched.size() + 2:
		# The loose end fades out on the first wall, trunk or hill.
		var last: int = result.size() - 1
		result[last] = result[last - 1].move_toward(result[last], _stop)
	return result


func _draw_light(delta: float) -> void:
	beam = trace(_yaw)
	if _moving or Engine.get_process_frames() % 30 == 0:
		_measure()
	var points: PackedVector3Array = _points()
	while _rays.size() < points.size() - 1:
		_rays.append(_ribbon())
	for i: int in range(_rays.size()):
		var ray: MeshInstance3D = _rays[i]
		ray.visible = i < points.size() - 1
		if not ray.visible:
			continue
		var from: Vector3 = points[i]
		var to: Vector3 = points[i + 1]
		var tinted: bool = beam.blue() and i > beam.tinted
		if beam.blue() and i == beam.tinted:
			# The colour changes exactly inside the ring.
			_segment(ray, from, _garden.ring().global_position, WHITE)
			_split(_garden.ring().global_position, to)
			continue
		_segment(ray, from, to, BLUE if tinted else WHITE)
	if not beam.blue() and _tail:
		_tail.hide()
	_glints(points)
	_judge(delta)


func _split(from: Vector3, to: Vector3) -> void:
	if not _tail:
		_tail = _ribbon()
	_tail.show()
	_segment(_tail, from, to, BLUE)


func _ribbon() -> MeshInstance3D:
	var strip: ArrayMesh = ArrayMesh.new()
	var vertices: PackedVector3Array = []
	var indices: PackedInt32Array = []
	const PIECES: int = 24
	for i: int in range(PIECES + 1):
		for side: int in [-1, 1]:
			vertices.append(Vector3(i / float(PIECES), side, 0))
		if i < PIECES:
			var base: int = i * 2
			indices.append_array([base, base + 1, base + 2, base + 1, base + 3, base + 2])
	var arrays: Array = []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = vertices
	arrays[Mesh.ARRAY_INDEX] = indices
	strip.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	var ray: MeshInstance3D = MeshInstance3D.new()
	ray.mesh = strip
	ray.custom_aabb = AABB(Vector3.ONE * -90, Vector3.ONE * 180)
	ray.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	ray.layers = PlanarReflection.INTERIOR
	var paint: ShaderMaterial = ShaderMaterial.new()
	paint.shader = preload("res://game/shaders/moonbeam.gdshader")
	ray.material_override = paint
	world.add_child(ray)
	return ray


func _segment(ray: MeshInstance3D, from: Vector3, to: Vector3, color: Color) -> void:
	var paint: ShaderMaterial = ray.material_override
	ray.global_position = (from + to) * 0.5
	paint.set_shader_parameter("start", from)
	paint.set_shader_parameter("end", to)
	paint.set_shader_parameter("tint", color)


## Physical length of the loose end.
func _measure() -> void:
	_stop = MoonPath.REACH
	if beam.arrived or beam.points.size() != beam.touched.size() + 2:
		return
	var from: Vector3 = _garden.stone()
	if not beam.touched.is_empty():
		from = _mirrors[beam.touched[-1]].focus()
	var flat: Vector2 = beam.points[beam.points.size() - 1]
	var to: Vector3 = Vector3(flat.x, from.y, flat.y)
	var query: PhysicsRayQueryParameters3D = PhysicsRayQueryParameters3D.create(
		from.move_toward(to, 0.9), to, SceneLayout.LENS
	)
	var hit: Dictionary = world.get_world_3d().direct_space_state.intersect_ray(query)
	if not hit.is_empty():
		var at: Vector3 = hit.position
		_stop = from.distance_to(at)


func _glints(points: PackedVector3Array) -> void:
	if not _shine:
		_shine = Glints.new()
		_shine.setup(48, 1.5, 0.6, 0.1)
		world.add_child(_shine)
	_shine.show()
	_shine.begin()
	var eye: Vector3 = world.camera.global_position
	_shine.put(points[0].move_toward(eye, 0.3), 2.0, WHITE)
	for i: int in range(1, points.size()):
		var cold: bool = beam.blue() and i > beam.tinted
		var pulse: float = 1.1 + 0.14 * sin(world.time * 5 + i)
		_shine.put(points[i].move_toward(eye, 0.2), pulse, BLUE if cold else WHITE)
	var ring: Vector3 = _garden.ring().global_position
	for i: int in range(8):
		var angle: float = i * TAU / 8 + world.time * 0.6
		var side: Vector3 = _garden.ring().global_basis.x * cos(angle)
		var around: Vector3 = ring + (side + Vector3.UP * sin(angle)) * 0.74
		_shine.put(around, 0.5 if beam.blue() else 0.3, BLUE)
	if _rise >= 0:
		for i: int in range(12):
			var angle: float = i * TAU / 12 + _rise * 2.6
			var spread: float = 0.5 + 0.3 * sin(_rise * 3 + i)
			var at: Vector3 = _awake.global_position + Vector3.UP * 0.2
			var orbit: Vector3 = Vector3(cos(angle), 0.4 * sin(angle * 2), sin(angle))
			_shine.put(at + orbit * spread, 0.5, BLUE)
	_shine.end()


func _judge(delta: float) -> void:
	if save.friendship != "moon" or _moving:
		return
	if not beam.arrived:
		_held = 0
		_warned = false
		return
	if not beam.blue():
		if not _warned:
			_warned = true
			world.sound.play("oops", 0.5)
			world.notice.emit("Амулет не проснулся: свет белый, а нужен голубой!")
		return
	if _held == 0:
		world.sound.play("moonray", 0.7)
	_held += delta
	if _held < WAKE:
		return
	_held = 0
	_rise = 0
	save.friendship = "amulet"
	story.store()
	world.sound.play("seal")
	world.effects.burst(_garden.bowl(), BLUE, 120, 2.4, 1.6)
	world.effects.celebrate(_garden.bowl() - Vector3.UP * 1.3)
	world.notice.emit("Амулет проснулся! Отнеси его Эмме")


func _wake(delta: float) -> void:
	if _rise < 0:
		return
	_rise += delta
	var lift: float = smoothstep(0, 1.6, _rise)
	var hero: Vector3 = world.traveller.hero.position + Vector3.UP * 1.1
	var home: float = smoothstep(2.6, 4.0, _rise)
	_awake.global_position = (_garden.bowl() + Vector3.UP * (lift * 0.5 - 0.24)).lerp(hero, home)
	_awake.global_rotation.y = _rise * 2.2
	_awake.scale = Vector3.ONE * (1.15 + 0.35 * lift) * (1 - 0.9 * home)
	if _rise < 4:
		return
	_rise = -1
	_awake.hide()
	world.sound.play("star", 0.8, 1.24)
	story.directed.emit()


func turn(index: int) -> void:
	notch[index] = (notch[index] + 1) % _mirrors[index].notches.size()
	world.sound.play("ratchet", 0.62, 0.92 + index * 0.07)
	world.effects.burst(_mirrors[index].focus(), BLUE, 14, 0.8, 0.5)


func _place() -> void:
	if done("shell") or save.friendship != "moon":
		return
	finish("shell")
	world.sound.play("moonray", 0.7, 0.86)
	world.effects.burst(_garden.stone(), WHITE, 80, 1.9, 1.3)
	world.effects.burst(_garden.bowl(), BLUE, 40, 1.0, 0.9)
	world.notice.emit("Лунный камень проснулся! Поймай луч зеркалами")


func hint() -> String:
	if not _garden:
		return ""
	if save.friendship == "moon" and not done("shell"):
		return "Положить амулет в ракушку" if _near(_garden.bowl(), REACH) else ""
	return "Повернуть зеркало" if shining() and _closest() >= 0 else ""


func use(_player: PlayerScreen) -> bool:
	if hint().is_empty():
		return false
	if not shining():
		_place()
	else:
		turn(_closest())
	return true


func consider(aim: WandAim) -> void:
	if not _garden or world.clock.room or _gap(_garden.ring().global_position) > AIM + 20:
		return
	if save.friendship == "moon" and not done("shell"):
		if _near(_garden.bowl(), REACH * 2):
			aim.offer(WandAim.Target.CLUE, 9, _garden.bowl(), 0.6)
		return
	if not shining():
		return
	for mirror: MoonMirror in _mirrors:
		if _gap(mirror.global_position) < AIM:
			aim.offer(WandAim.Target.CLUE, mirror.index, mirror.focus(), 0.62)


func touch(_player: PlayerScreen, aim: WandAim) -> bool:
	if aim.kind != WandAim.Target.CLUE:
		return false
	if aim.index == 9:
		world.fire(aim.point, BLUE, _place)
	else:
		world.fire(aim.point, BLUE, turn.bind(aim.index))
	return true


func guide(player: PlayerScreen) -> bool:
	if not _garden:
		return false
	var at: Vector3 = _garden.bowl()
	var title: String = "Каменная ракушка"
	if done("shell"):
		# Lead to the mirror where the light goes astray.
		title = "Лунное зеркало"
		at = _mirrors[_astray()].global_position
	var spot: Vector2 = approach(SchoolPaths.flat(at))
	var data: Dictionary = {
		"x": spot.x, "y": 0, "z": spot.y, "angle": atan2(spot.x - at.x, spot.y - at.z)
	}
	player.go_to("moonlight", title, data)
	return true


func _astray() -> int:
	var path: MoonPath.Beam = trace(_yaw)
	if path.touched.is_empty():
		return 0
	return path.touched[-1]


## Free ground beside a pedestal, on the side the player comes from.
func approach(at: Vector2) -> Vector2:
	var walker: Traveller = world.traveller
	var toward: Vector2 = at.direction_to(walker.point)
	for ring: float in [1.5, 1.9, 2.3]:
		for i: int in range(16):
			var angle: float = (1 if i % 2 == 0 else -1) * ceilf(i * 0.5) * PI / 8
			var spot: Vector2 = at + toward.rotated(angle) * ring
			if walker.paths.can_step(spot) and walker.paths.immersion(spot) < 0.1:
				return spot
	return walker.paths.nearest(at)


func paint(page: GameOverlay) -> void:
	if not shining() or save.friendship != "moon" or world.clock.room or not beam:
		return
	if _gap(_garden.ring().global_position) > 44 or world.flight.active:
		return
	var tight: bool = page.size.x < 565 or page.size.y < 505
	var rect: Rect2 = card(page, Vector2(178, 104) if tight else Vector2(226, 146))
	MoonChart.draw(page, rect.grow(-7), self)


func garden() -> MoonGarden:
	return _garden


func bearing(index: int) -> float:
	return _yaw[index]
