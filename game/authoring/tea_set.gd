@tool
class_name TeaSet
extends Node3D

## Only the mesh moves. Pouring in the inspector never writes an animated
## transform over the rest placement of the pot, handle or cup.
@export_range(0.01, 0.4, 0.01) var lift: float = 0.184
@export_range(0, 55, 0.1) var tilt: float = 19
@export_range(9, 60, 0.1) var interval: float = 13.8
@export_range(0, 8, 0.01) var preview_time: float = 0
@onready var pot: WorldPiece = get_node_or_null("Чайник") as WorldPiece
@onready var handle: Marker3D = get_node_or_null("Чайник/Ручка") as Marker3D
@onready var spout: Marker3D = get_node_or_null("Чайник/Носик") as Marker3D
@onready var place: Marker3D = get_node_or_null("Чайник/Место мастера") as Marker3D
@onready var stream_end: Marker3D = get_node_or_null("Чашка/Чай") as Marker3D
@onready var steam: TownMotion = get_node_or_null("Чайник/Носик/Пар") as TownMotion
var drink: MeshInstance3D
var stream: ShaderMaterial
var standing: float = 0
var holding: float = 0
var lifted: float = 0
var poured: float = 0
var hand: Vector3
var nozzle: Vector3
var _stamp: int = 0


func _ready() -> void:
	set_process(Engine.is_editor_hint())
	var liquid: CylinderMesh = CylinderMesh.new()
	liquid.top_radius = 0.017
	liquid.bottom_radius = 0.011
	liquid.radial_segments = 8
	liquid.rings = 12
	liquid.height = 1.0
	stream = ShaderMaterial.new()
	stream.shader = preload("res://game/shaders/tea.gdshader")
	drink = MeshInstance3D.new()
	drink.mesh = liquid
	drink.material_override = stream
	drink.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	drink.extra_cull_margin = 1.5
	add_child(drink, false, Node.INTERNAL_MODE_BACK)
	drink.hide()
	sample(preview_time if Engine.is_editor_hint() else 0.0)


func available() -> bool:
	return (
		is_instance_valid(pot)
		and is_instance_valid(handle)
		and is_instance_valid(spout)
		and is_instance_valid(place)
		and is_instance_valid(stream_end)
	)


func _process(_delta: float) -> void:
	if not available():
		drink.hide()
		return
	var current: int = hash(
		[
			lift,
			tilt,
			preview_time,
			pot.global_transform,
			handle.transform,
			spout.transform,
			stream_end.global_transform
		]
	)
	if current != _stamp:
		_stamp = current
		sample(preview_time)


static func _hold(t: float, begin: float, full: float, finish: float, release: float) -> float:
	return smoothstep(begin, full, t) * (1.0 - smoothstep(finish, release, t))


func sample(seconds: float, interruption: float = 0) -> void:
	if not available() or not pot.art:
		drink.hide()
		holding = 0
		lifted = 0
		poured = 0
		return
	standing = _hold(seconds, 0.08, 1.59, 6.38, 7.94)
	holding = _hold(seconds, 1.53, 2.08, 5.91, 6.38) * (1 - smoothstep(0.32, 0.47, interruption))
	lifted = _hold(seconds, 2.1, 2.73, 5.24, 5.87) * (1 - smoothstep(0.175, 0.32, interruption))
	poured = _hold(seconds, 2.68, 3.35, 4.55, 5.2) * (1 - smoothstep(0, 0.175, interruption))
	var turn: Basis = Basis(Vector3.BACK, -deg_to_rad(tilt) * poured)
	var pivot: Vector3 = handle.position
	var shift: Vector3 = Vector3(0.052 * poured, lift * lifted, -0.13 * lifted)
	var move: Transform3D = Transform3D(turn, pivot + shift - turn * pivot)
	pot.art.transform = move
	hand = pot.to_global(move * pivot)
	nozzle = pot.to_global(move * spout.position)
	if is_instance_valid(steam):
		steam.steam_origin = steam.to_local(nozzle)
		steam.animate(seconds)
	var drop: Vector3 = to_local(stream_end.global_position) - to_local(nozzle)
	var flow: float = smoothstep(0.71, 0.95, poured)
	drink.visible = flow > 0 and drop.y < -0.02 and drop.length() < 1.25
	if drink.visible:
		drink.position = to_local(nozzle)
		stream.set_shader_parameter("drop", drop)
		stream.set_shader_parameter("flow", flow)
		stream.set_shader_parameter("time", seconds)


func preview_actor(rig: Skeleton3D, home: Transform3D, stature: float) -> void:
	var left: int = rig.find_bone(&"arm_0_hand")
	var right: int = rig.find_bone(&"arm_1_hand")
	var waist: int = rig.find_bone(&"waist")
	if left < 0 or right < 0 or waist < 0:
		return
	var work: Transform3D = home.orthonormalized().interpolate_with(
		place.global_transform.orthonormalized(), standing
	)
	rig.global_transform = work.scaled_local(Vector3.ONE * stature)
	rig.reset_bone_poses()
	rig.set_bone_pose_rotation(waist, Quaternion(Vector3.RIGHT, -ArmContact.LEAN * holding))
	var lower: int = rig.get_bone_parent(right)
	var upper: int = rig.get_bone_parent(lower)
	rig.set_bone_pose_rotation(upper, Quaternion.from_euler(Vector3(0.47, -0.178, 0.39)))
	rig.set_bone_pose_rotation(lower, Quaternion(Vector3.RIGHT, 1.032))
	ArmContact.steady(rig, right, preview_time)
	ArmContact.work(rig, left, holding, hand)
