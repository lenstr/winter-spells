class_name Buravchik
extends Node3D

## A hatless gnome pacing in a pocket of forest away from the trails.
const HOME: Vector2 = Vector2(-87, 294)
const MEETING: Vector2 = HOME + Vector2(-1.28, 2.29)
const RUN: Vector2 = Vector2(-80, 294)

var hat: MeshInstance3D
var surprised: bool = false
var _head: MeshInstance3D
var _mouth: MeshInstance3D
var _arms: Array[MeshInstance3D] = []
var _boots: Array[MeshInstance3D] = []
var _steps: float = 0
var _age: float = 0
var _leaving: float = 0


func _init() -> void:
	name = "Буравчик"
	var coat: MeshInstance3D = ThicketCraft.make(self, "coat")
	_head = ThicketCraft.make(coat, "head", Vector3.UP * 0.834)
	_mouth = ThicketCraft.make(_head, "mouth", Vector3(0, -0.181, -0.251))
	hat = ThicketCraft.make(_head, "hat", Vector3.UP * 0.157)
	hat.hide()
	for side: int in [-1, 1]:
		_arms.append(ThicketCraft.make(coat, "arm", Vector3(0.223 * side, 0.54, 0)))
		_boots.append(ThicketCraft.make(coat, "leg", Vector3(0.118 * side, 0.31, 0)))
	# The portrait light only reaches actors on the interior layer.
	for part: MeshInstance3D in find_children("*", "MeshInstance3D", true, false):
		part.layers |= PlanarReflection.INTERIOR


func advance(world: Stage, delta: float) -> void:
	var hero: Vector2 = world.traveller.point
	var paths: SchoolPaths = world.context.paths
	var current: Vector2 = SchoolPaths.flat(position)
	var near: bool = hero.distance_squared_to(HOME) < 31.0
	var pose: bool = world.in_dialogue() and near
	var away: bool = world.save.thicket == "done" and not pose
	var looking: bool = surprised or hat.visible or world.save.thicket == "return"
	var step: Vector2 = Vector2.ZERO
	_age += delta
	if away:
		_leaving += delta
		if _leaving > 1.94:
			world.effects.burst(position + Vector3.UP * 0.61, ThicketCraft.JADE)
			hide()
			return
		step = current.direction_to(RUN) * 4.3 * delta
	elif near:
		step = current.move_toward(HOME, delta * 1.91) - current
	else:
		var next: Vector2 = HOME + Vector2(sin(_age * 1.71), cos(_age * 1.71) * 0.41)
		step = current.move_toward(next, delta * 1.91) - current
	var bearing: Vector2 = hero - current if near and looking and not away else step
	if near and not looking and not away:
		bearing = Vector2(-1, -0.27)
	if bearing.length_squared() > 0.000001:
		var turn: float = atan2(-bearing.x, -bearing.y)
		rotation.y = lerp_angle(rotation.y, turn, 1 - exp(-delta * 9.0))
	if not step.is_zero_approx():
		position = paths.ground(paths.slide(current, step, 0))
	var stride: float = clampf(step.length() / (delta * 1.7 + 0.0001), 0, 1)
	_steps += (19 if away else 11) * delta
	position.y = paths.height(SchoolPaths.flat(position)) + absf(cos(_steps)) * stride * 0.039
	var glance: float = 0.03 if pose else 0.25 if looking and near else -0.08
	_head.rotation.x = glance + 0.065 * sin(_age * 3.1)
	_head.rotation.z = 0.079 * sin(_age * 3.4)
	_mouth.scale.y = 0.6 + absf(cos(_age * 13.2)) * (1.11 if pose else 0.1)
	var panic: float = 1.0 if not looking and near else 0.0
	for i: int in range(2):
		var sign_x: float = -1.0 if i == 0 else 1.0
		var swing: float = cos(_steps) * stride * sign_x
		_boots[i].rotation.x = 0.78 * swing
		_arms[i].rotation.x = -0.79 * swing + 0.37 * panic
		_arms[i].rotation.z = sign_x * (0.27 + panic * (1.69 + 0.34 * cos(_age * 7.8)))
