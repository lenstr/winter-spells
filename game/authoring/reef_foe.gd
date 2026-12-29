@tool
class_name ReefFoe
extends WorldPiece

@export_enum("Коралл", "Янтарь", "Сирень", "Акула") var species: int = 0
@export_range(0, 10, 0.01) var preview_time: float = 0:
	set(value):
		preview_time = value
		if rig and Engine.is_editor_hint():
			animate(preview_time, 0.0, 0.0)
var rig: Skeleton3D
var ray: SkinRay
var _surface: ShaderMaterial
var _bones: Dictionary[StringName,int] = {}


func _ready() -> void:
	super._ready()
	appearance_changed.connect(_refresh)
	_refresh()


func _refresh() -> void:
	rig = art as Skeleton3D
	if not rig:
		return
	var mesh: MeshInstance3D = rig.get_child(0) as MeshInstance3D
	_surface = mesh.material_override as ShaderMaterial
	# GPU rigs already own the material holding their joint palette.
	if not ArtPack.gpu_skin:
		_surface = _surface.duplicate() as ShaderMaterial
		mesh.material_override = _surface
	_surface.set_shader_parameter("shark", species == 3)
	_bones.clear()
	for i: int in range(rig.get_bone_count()):
		_bones[rig.get_bone_name(i)] = i
	ray = null
	animate(preview_time, 0.0, 0.0)


func prepare() -> void:
	if not ray:
		ray = SkinRay.new(pack, model, rig)


func aim() -> Vector3:
	var bone: int = _bones[&"body"]
	return rig.global_transform * rig.get_bone_global_pose(bone).origin


func intersect(origin: Vector3, forward: Vector3) -> Vector3:
	if not visible or rig.scale.x < 0.015:
		return Vector3.INF
	var centre: Vector3 = origin.direction_to(aim())
	if forward.dot(centre) < 0:
		return Vector3.INF
	var gap: float = (aim() - origin).cross(forward).length()
	var width: float = (3.6 if species == 3 else 1.7) * rig.global_basis.get_scale().x
	if gap > width:
		return Vector3.INF
	prepare()
	return ray.hit(rig, origin, forward)


func _turn(joint: StringName, angles: Vector3) -> void:
	var orientation: Basis = Basis.from_euler(angles, EULER_ORDER_XYZ)
	rig.set_bone_pose_rotation(_bones[joint], orientation.get_rotation_quaternion())


func _eye(i: int, blink: float, angry: float, yaw: float) -> void:
	var side: float = i * 2 - 1
	var id: int = _bones["eye_%d" % i]
	var rest: Transform3D = rig.get_bone_rest(id)
	var size: Vector3 = rest.basis.get_scale()
	rig.set_bone_pose_scale(id, Vector3(size.x, size.y * blink, size.z * (0.6 + 0.4 * blink)))
	rig.set_bone_pose_position(id, rest.origin + Vector3.BACK * size.x * 0.571 * (1 - blink))
	_turn("eye_%d" % i, Vector3(0, yaw * side, side * (0.092 + 0.21 * angry)))


func animate(seconds: float, attack: float, hurt: float) -> void:
	_surface.set_shader_parameter("response", Vector3(seconds, attack, hurt))
	if species == 3:
		_shark(seconds, attack, hurt)
	else:
		_crab(seconds + species * 2.08, attack, hurt)


func _blink(seconds: float, hurt: float) -> float:
	return maxf(0.055, minf(1, absf(fmod(seconds, 3.47) - 1.81) * 13) * (1 - hurt))


func _shark(t: float, attack: float, hurt: float) -> void:
	# The tail follows the body in two delayed waves. The smaller fins
	# counterbalance the forward stroke and fold during a charge.
	var sweep: float = t * 3.93
	var power: float = 0.83 + attack * 0.54
	_turn(
		&"body",
		Vector3(
			0.049 * sin(t * 2.7) - 0.165 * hurt,
			0.081 * sin(sweep),
			0.081 * cos(sweep - 0.8) + 0.264 * hurt
		)
	)
	_turn(&"tail", Vector3.UP * 0.358 * power * sin(sweep - 0.87))
	_turn(&"fluke", Vector3.UP * 0.492 * power * sin(sweep - 1.81))
	rig.set_bone_pose_scale(
		_bones[&"jaw"], Vector3(1, 0.762 + 0.058 * sin(sweep) + 0.597 * attack, 1)
	)
	for i: int in range(2):
		var side: float = 2 * i - 1
		_eye(i, _blink(t, hurt), attack, 0.37 - 0.1 * attack)
		var brake: float = side * (0.17 * cos(sweep - 1.55) - 0.32 * attack)
		_turn("joint%d" % (5 + i), Vector3(0.06, 0.12 * side * attack, brake))
		var fin: float = side * (0.113 * cos(sweep - 0.84) + attack * 0.19 - hurt * 0.26)
		_turn("fins_%d_wing" % i, Vector3(0, side * attack * 0.286, fin))


func _crab(t: float, attack: float, hurt: float) -> void:
	var step: float = t * 9.24
	var bounce: float = 0.027 * sin(step * 2) - 0.094 * hurt + 0.069 * attack
	rig.set_bone_pose_position(_bones[&"body"], Vector3.UP * bounce)
	_turn(
		&"body",
		Vector3(-0.175 * attack + 0.183 * hurt, 0.06 * sin(step), 0.054 * sin(step) - 0.21 * hurt)
	)
	for i: int in range(8):
		var side: float = -1 if i < 4 else 1
		var phase_now: float = step + (i % 4) * 2.81 + side * 1.57
		_turn(
			"legs_%d_hip" % i,
			Vector3(0, 0.19 * sin(phase_now - 1.5), side * 0.291 * maxf(0, sin(phase_now)))
		)
		_turn("legs_%d_shank" % i, Vector3.BACK * side * (0.217 * cos(phase_now) - 0.42 * hurt))
	for i: int in range(2):
		var side: float = i * 2 - 1
		_turn(
			"eyes_%d_stalk" % i,
			Vector3.BACK * side * (0.074 * cos(t * 4.76) + 0.117 * attack - 0.235 * hurt)
		)
		var glance: float = 0.12 * sin(t * 1.83 + species)
		_eye(i, _blink(t, hurt), attack, 0.112 + side * glance * (1.0 - attack))
		var wave: float = sin(t * 4.64 + side + 0.4 * species)
		var snap: float = 0.5 + 0.5 * sin(t * (6.4 + 0.36 * species) + side)
		var open: float = lerpf(0.32 * snap, 0.48 * smoothstep(0.06, 0.68, snap), attack)
		var joint: String = "claws_%d_" % i
		var yaw: float = -side * (0.048 + 0.063 * wave + 0.219 * attack)
		var angle: float = side * (0.13 * wave + 0.062 * attack - 0.29 * hurt)
		_turn(joint + "arm", Vector3(0, yaw, angle))
		_turn(
			joint + "hand",
			Vector3(
				0.14 + 0.12 * wave + 0.79 * attack,
				0,
				side * (0.267 + 0.112 * wave - 0.247 * attack)
			)
		)
		_turn(joint + "thumb", Vector3.BACK * (-side) * (0.054 + open + 0.17 * attack))
