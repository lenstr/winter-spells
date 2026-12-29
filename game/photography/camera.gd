class_name StudioCamera
extends RefCounted

## A photo is a render of the player's SubViewport. The overlay, frame and
## controls are siblings, so no frame can contain the HUD.
const RATIOS: Array[float] = [0.0, 2.39, 1.0, 0.75]
const TITLES: Array[String] = ["Экран", "Кино", "1 × 1", "3 × 4"]
const MIN_ZOOM: float = 0.62
const MAX_ZOOM: float = 2.64

var ratio: int = 0
var zoom: float = 1.0
var portrait: bool = false
var grid: bool = false
var target: Vector3
var theta: float
var phi: float
var radius: float
var _world: Stage
var _camera: Camera3D
var _start: Transform3D
var _field: float
var _viewport: SubViewport
var _turned: bool = false
var _old_lens: bool = false
var _mask: int


func _init(world: Stage, viewport: SubViewport, format_index: int = 0) -> void:
	_world = world
	_viewport = viewport
	_camera = world.camera
	_start = _camera.global_transform
	_field = _camera.fov
	_old_lens = world.lens.visible
	_mask = _camera.cull_mask
	ratio = format_index
	var walker: Traveller = world.traveller
	target = walker.hero.global_position + Vector3.UP * (1.26 - walker.swimming * 0.77)
	if world.flight.active:
		target = world.flight.at + Vector3.UP * 1.98
	elif world.depths.below:
		target = walker.hero.global_position + Vector3.UP * 1.26
		world.depths.show_all_shoals()
	target.y -= walker.hero.guise.crouch * 0.95
	reset()


static func crop(dimensions: Vector2i, format_index: int) -> Rect2i:
	var aspect: float = RATIOS[format_index]
	if aspect == 0:
		return Rect2i(Vector2i.ZERO, dimensions)
	var w: int = mini(dimensions.x, roundi(dimensions.y * aspect))
	var h: int = mini(dimensions.y, roundi(dimensions.x / aspect))
	return Rect2i((dimensions.x - w) >> 1, (dimensions.y - h) >> 1, w, h)


func reset() -> void:
	_camera.global_transform = _start
	zoom = 1
	_turned = false
	var arm: Vector3 = _start.origin - target
	radius = arm.length()
	theta = atan2(arm.x, arm.z)
	phi = acos(clampf(arm.y / maxf(0.001, radius), -1, 1))
	compose()


func restore() -> void:
	_world.lens.visible = _old_lens
	_camera.global_transform = _start
	_camera.fov = _field
	_camera.cull_mask = _mask


func orbit(shift: Vector2) -> void:
	_turned = true
	theta -= shift.x * 0.006
	phi = clampf(phi - shift.y * 0.005, 0.12, 1.83)
	compose()


func magnify(factor: float) -> void:
	zoom = clampf(zoom * factor, MIN_ZOOM, MAX_ZOOM)
	compose()


func blocked(position: Vector3) -> bool:
	if _world.depths.below:
		return _world.depths.lens_blocked(position)
	var walker: Traveller = _world.traveller
	var flat: Vector2 = SchoolPaths.flat(position)
	if walker.paths.lens_blocked(position, walker.secret_mask):
		return true
	if position.y < walker.paths.height(flat, walker.secret_mask) + 0.23:
		return true
	for door: SchoolDoor in walker.doors:
		if door.blocks(position):
			return true
	return false


func _orient() -> void:
	var direction: Vector3 = Vector3(sin(phi) * sin(theta), cos(phi), sin(phi) * cos(theta))
	var reach: float = radius
	if not _world.flight.active:
		var steps: int = maxi(1, ceili(13.0 * radius))
		for i: int in range(1, steps + 1):
			if blocked(target + direction * (radius * i / steps)):
				reach = radius * (i - 1) / steps
				break
	if reach > (2.54 if _world.flight.active else 0.96):
		_camera.look_at_from_position(target + direction * reach, target)


func compose() -> void:
	if _turned:
		_orient()
	_camera.fov = clampf(rad_to_deg(2 * atan(tan(deg_to_rad(_field) * 0.5) / zoom)), 5, 140)
	_world.lens.focus(_camera.global_position.distance_to(target), 1.3 if portrait else 0.0)
	if portrait:
		_camera.cull_mask |= FocusLens.MASK
	_world.lights.around(
		_camera.global_position - _camera.global_basis.z * 4.05, _world.time, _world.save.economy
	)


func expose() -> Image:
	var frame: Image = _viewport.get_texture().get_image()
	if not frame or frame.is_empty():
		return null
	var shot: Rect2i = crop(frame.get_size(), ratio)
	return frame if frame.get_size() == shot.size else frame.get_region(shot)
