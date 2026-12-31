class_name SkyRider
extends Node3D

## One visible mount per pupil. Other cameras receive the same live pose.
var griffin: SchoolActor
var broom: Node3D
var mount_name: String
var roost: WorldAnchor
var broom_id: String = ""
var pickup: Vector3
var _takeoff: Basis
var mount_start: Vector3
var approach: bool = false
var _trails: Glints
var _left: PackedVector3Array = []
var _right: PackedVector3Array = []
var _dye: Color
var _wing_tone: Color


func setup(second: bool, start: WorldAnchor) -> void:
	roost = start
	griffin = SchoolActor.new()
	griffin.name = "Griffin"
	add_child(griffin)
	mount_name = "Сумрак" if second else "Иней"
	_wing_tone = Color("f7a4ff") if second else Color("8af3ff")
	griffin.offset = 1.17 if second else 0.0
	griffin.show_model("mounts", "twilight" if second else "frost")
	_trails = Glints.new()
	_trails.setup(145, 1.52, 0.26)
	add_child(_trails)
	if start:
		griffin.global_transform = start.global_transform
	griffin.visible = start != null


func select_broom(key: String) -> void:
	if not broom or broom_id != key:
		if broom:
			broom.queue_free()
			broom.hide()
		broom_id = key
		if key == "lada":
			broom = ThicketCraft.make(self, "broom")
			_dye = Color("d486ff")
		else:
			broom = ArtPack.get_pack("mounts").make(key)
			add_child(broom)
			_dye = Color("72efff") if key == "school" else School.color(School.house(key).tint)
	broom.show()


func start(pilot: Pilot) -> void:
	pickup = pilot.at
	_takeoff = pilot.walker.hero.basis.orthonormalized()
	mount_start = griffin.position
	_left.clear()
	_right.clear()
	approach = griffin.visible and mount_start.distance_to(pickup) < 4.4
	if not pilot.broom:
		pilot.walker.hero.saddle = SaddlePose.new(griffin.rig, pilot.walker.hero.rig)
	griffin.visible = not pilot.broom
	if pilot.broom:
		select_broom(pilot.broom_key())
	elif broom:
		broom.hide()


func settle(pilot: Pilot) -> void:
	_trails.begin()
	_trails.end()
	if broom:
		broom.hide()
	if not pilot.broom:
		griffin.position = pilot.at
		griffin.rotation = Vector3(0, pilot.yaw, 0)
		griffin.scale = Vector3.ONE
	griffin.riding = 0
	griffin.bank = 0
	griffin.pace = 0
	griffin.animate(0)


func idle(hero: SchoolActor, delta: float) -> void:
	griffin.visible = (
		roost != null and hero.position.distance_squared_to(griffin.position) < 56 * 56
	)
	if griffin.visible:
		griffin.animate(delta)


func ride(pilot: Pilot, delta: float) -> void:
	var hero: SchoolActor = pilot.walker.hero
	hero.broom = pilot.broom
	hero.glide = 0
	hero.swimming = 0
	hero.jump = 0
	hero.landing = 0
	hero.bank = pilot.bank
	hero.pace = pilot.speed
	_trails.begin()
	if pilot.broom:
		_broom(pilot, hero)
	else:
		_griffin(pilot, hero, delta)
	_trails.end()
	hero.animate(delta)


func _broom(pilot: Pilot, hero: SchoolActor) -> void:
	var mount: float = smoothstep(0, 0.42, pilot.age)
	var sway: float = 0.06 * sin(pilot.stage.time * 3.1) * smoothstep(0, 1.6, pilot.altitude())
	var tilt: float = clampf(pilot.climb * 0.016, -0.22, 0.24)
	tilt += _steep_pitch(pilot.climb)
	var basis_now: Basis = Basis.from_euler(Vector3(tilt, pilot.yaw, pilot.bank * 0.44))
	broom.position = pilot.at + Vector3.UP * (0.41 + 0.145 * mount + sway)
	broom.basis = basis_now.scaled(Vector3.ONE * (0.01 + 0.99 * mount))
	hero.basis = _takeoff.slerp(basis_now, mount)
	hero.position = broom.position - basis_now.y * lerpf(0.41, 0.51, mount)
	hero.riding = mount
	var tail: Vector3 = broom.to_global(Vector3(0, -0.05, 1.62))
	_trail(_left, tail, pilot.speed * mount, _dye, 61)


func _griffin(pilot: Pilot, hero: SchoolActor, delta: float) -> void:
	var mount: float = School.smooth(0, 0.61, pilot.age)
	var size: float = 1.0 if approach else 0.021 + 0.979 * School.smooth(0.05, 0.387, pilot.age)
	var spot: Vector3 = mount_start.lerp(pilot.at, mount) if approach else pilot.at
	spot.y += pilot.lift * 0.19 * sin(pilot.stage.time * 2.7)
	var tilt: float = clampf(pilot.climb * 0.014, -0.18, 0.19)
	tilt += _steep_pitch(pilot.climb)
	var angle: Basis = Basis.from_euler(Vector3(tilt, pilot.yaw, pilot.bank * 0.38))
	griffin.transform = Transform3D(angle.scaled(Vector3.ONE * size), spot)
	griffin.riding = School.smooth(0, 1, pilot.lift)
	griffin.pace = pilot.speed
	griffin.bank = pilot.bank
	griffin.animate(delta)
	var seat: int = griffin.rig.find_bone(&"seat")
	var saddle: Transform3D = griffin.rig.global_transform * griffin.rig.get_bone_global_pose(seat)
	var hop: float = sin(PI * mount)
	hero.position = pickup.lerp(saddle * SaddlePose.ORIGIN, mount) + Vector3.UP * hop * 0.378
	hero.basis = _takeoff.slerp(saddle.basis.orthonormalized(), mount)
	hero.rotate_object_local(Vector3.BACK, hop * (-0.171 if mount_start.x > pilot.at.x else 0.171))
	hero.riding = mount
	for i: int in range(2):
		var tip: Vector3 = griffin.joint(
			"wing_%d" % i, Vector3(3.21, 0.66 * griffin.wing_flex, 0.24)
		)
		var design: String = pilot.stage.save.sky_plume
		var tint: Color = _wing_tone
		match design:
			"aurora":
				tint = Color.from_hsv(0.52 + 0.21 * sin(pilot.stage.time * 2.7 + i), 0.94, 1)
			"blossom":
				tint = Color("ff4399") if i == 0 else Color("c854ff")
			"comet":
				tint = Color("ff7c15") if i == 0 else Color("ffda39")
		var power: float = pilot.speed if not design else 0.35 + pilot.speed * 0.88
		_trail(_left if i == 0 else _right, tip, power * pilot.lift, tint, 39 if not design else 64)


func _steep_pitch(climb: float) -> float:
	return signf(climb) * 0.26 * smoothstep(23, 58, absf(climb))


func _trail(
	line: PackedVector3Array, at: Vector3, strength: float, color: Color, count: int
) -> void:
	if strength < 0.08:
		line.clear()
		return
	if line.is_empty() or line[0].distance_squared_to(at) > 0.012:
		line.insert(0, at)
	while line.size() > count:
		line.resize(count)
	for i: int in range(line.size()):
		var amount: float = i / float(count)
		var fade: float = (1 - amount) * strength
		var mote: Vector3 = (
			line[i] + Vector3(sin(i * 3.31), cos(i * 4.29), sin(i * 0.63)) * amount * 0.28
		)
		_trails.put(
			mote, (0.53 if i % 4 == 0 else 0.29) * fade, Color(color.lerp(Color.WHITE, 0.43), fade)
		)


func mirror(other: SkyRider, draw: bool) -> void:
	visible = draw
	if not draw:
		return
	griffin.visible = other.griffin.visible
	if griffin.visible:
		griffin.transform = other.griffin.transform
		griffin.flex_wings(other.griffin.wing_flex)
		for i: int in range(griffin.rig.get_bone_count()):
			griffin.rig.set_bone_pose(i, other.griffin.rig.get_bone_pose(i))
	if other.broom and other.broom.visible:
		select_broom(other.broom_id)
		broom.transform = other.broom.transform
	elif broom:
		broom.hide()
	_trails.multimesh = other._trails.multimesh
