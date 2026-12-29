class_name WandAim
extends RefCounted

## All projections use render pixels. A minimum hit radius is specified in
## control pixels so switching resolution does not shrink the touch target.
enum Target { NONE, STAR, PROP, INSECT, LAMP, TOY, MINUTE, CLUE }
var kind: Target = Target.NONE
var index: int = -1
var point: Vector3
var center: Vector2
var size: float
var camera: Camera3D
var cursor: Vector2
var assisted: bool
var viewport: Vector2
var pixel_scale: float
var covers: Array[WorldPiece] = []
var doors: Array[SchoolDoor] = []
var _eye: Vector3
var _forward: Vector3
var _focal: float
var _distance: float = INF
var _depth: float = INF


func _init(lens: Camera3D, at: Vector2, assist: bool, ratio: float = 1) -> void:
	camera = lens
	cursor = at
	assisted = assist
	pixel_scale = ratio
	viewport = lens.get_viewport().get_visible_rect().size
	_eye = lens.global_position
	_forward = -lens.global_basis.z
	_focal = viewport.y / (2.0 * tan(deg_to_rad(lens.fov * 0.5)))


func has_target() -> bool:
	return kind != Target.NONE


func offer(target: Target, id: int, location: Vector3, radius: float, exact: bool = false) -> void:
	var offset: Vector3 = location - _eye
	var depth: float = _forward.dot(offset)
	if depth < camera.near or depth > camera.far:
		return
	var squared: float = offset.length_squared()
	var lamp: bool = target == Target.LAMP
	if lamp and (squared > 52 * 52 or squared < 0.16):
		return
	var position: Vector2 = camera.unproject_position(location)
	if not Rect2(Vector2.ZERO, viewport).has_point(position):
		return
	var distance: float = position.distance_squared_to(cursor)
	if distance > _distance or (distance == _distance and depth >= _depth):
		return
	var span: float = radius * _focal / (depth if lamp else sqrt(squared))
	var minimum: float = (18.0 if lamp else 28.0) * pixel_scale
	if assisted:
		minimum = viewport.y * 0.245
		if lamp:
			# A tall viewport used to let a lamp at either edge intercept
			# the cast button even while facing the exhibit in the centre.
			minimum = minf(minimum, viewport.x * 0.245)
	var hitbox: float = span if exact else maxf(span, minimum)
	if distance > hitbox * hitbox:
		return
	if lamp and not _visible(location, radius):
		return
	kind = target
	index = id
	point = location
	center = position
	size = span
	_distance = distance
	_depth = depth


func _visible(location: Vector3, radius: float) -> bool:
	# Test only candidates closer to the pointer than the current hit.
	# Stop at the near side of the glass to avoid hitting the lamp itself.
	var stop: Vector3 = location.move_toward(_eye, radius + 0.15)
	if stop.distance_squared_to(_eye) < 0.001:
		return true
	var query: PhysicsRayQueryParameters3D = PhysicsRayQueryParameters3D.create(
		_eye, stop, SceneLayout.LENS
	)
	var space: PhysicsDirectSpaceState3D = camera.get_world_3d().direct_space_state
	if not space.intersect_ray(query).is_empty():
		return false
	if Sightline.door_impact(doors, _eye, stop) < INF:
		return false
	for cover: WorldPiece in covers:
		if WandCover.occludes(cover, _eye, stop):
			return false
	return true
