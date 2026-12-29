class_name CellLens
extends RefCounted

## A cell is narrower than the usual boom of the camera. The eye may step
## behind the walls, which are not drawn from the back, but never beyond
## the bars, and rises when there is no room left behind the hero.
const SPACE: float = 2.05
var _walker: Traveller
var _room: Transform3D
var _bounds: AABB
var _snap: bool = true


func _init(walker: Traveller, scene: SeaDungeon) -> void:
	_walker = walker
	_room = scene.global_transform
	_bounds = scene.lens_area


func reset() -> void:
	_snap = true


func follow(delta: float) -> void:
	var lens: Camera3D = _walker.camera
	var form: HeroForm = _walker.hero.guise
	var pivot: Vector3 = _walker.hero.position + Vector3.UP * (1.28 - form.crouch * 0.95)
	var back: Vector3 = Vector3.BACK.rotated(Vector3.UP, _walker.yaw)
	var pitch: float = clampf(_walker.tilt * 0.75, -0.5, 0.34)
	var arm: float = clampf(_walker.distance * 0.72, SPACE, 3.7) * form.closeness
	var target: Vector3 = pivot + back * (arm * cos(pitch))
	target += lens.global_basis.x.slide(Vector3.UP).normalized() * 0.34
	target.y += 0.72 - arm * sin(pitch)
	var local: Vector3 = _room.affine_inverse() * target
	target = _room * local.clamp(_bounds.position, _bounds.end)
	var gap: Vector2 = SchoolPaths.flat(target - pivot)
	var short: float = 1 - smoothstep(0.4, SPACE * form.closeness, gap.length())
	var ceiling: float = _room.origin.y + _bounds.end.y - form.crouch
	target.y = lerpf(target.y, ceiling, short)
	var eye: Vector3 = target
	if not _snap:
		eye = lens.position.lerp(target, 1 - exp(-13 * delta))
	_snap = false
	var ahead: Vector3 = pivot - back * lerpf(1.5, 0.35, short) - Vector3.UP * 0.1 * short
	lens.fov = _walker.field_of_view()
	lens.position = eye
	lens.look_at(ahead)
