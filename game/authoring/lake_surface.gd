@tool
class_name LakeSurface
extends WorldPiece

## Local dimensions correspond to the shoreline mesh in the art pack.
## Moving or rotating the lake carries the pier, swimmer and quest markers.
@export_group("Берег")
@export var pier_bounds: NodePath
@export_range(0.3, 6.0, 0.05) var wading_depth: float = 2.45
@export_range(0.1, 3.0, 0.05) var pier_edge: float = 1.24
@export_group("Гладь озера")
## Глубина меняет поглощение света. Граница плавания задаётся отдельно на берегу.
@export_range(0.1, 3.2, 0.01) var optical_depth: float = 1.0:
	set(value):
		optical_depth = value
		_appearance()
## Сила волн. Круги от пловцов возникают и в штиль.
@export_range(0, 1.7, 0.01) var wave_strength: float = 1.0:
	set(value):
		wave_strength = value
		_appearance()
## Яркость морозных узоров и компаса.
@export_range(0, 2.0, 0.01) var etching: float = 1.0:
	set(value):
		etching = value
		_appearance()
@export_range(0, 1, 0.01) var reflection: float = 1.0
## Солнечный свет, рассеянный в дымке над берегом.
@export_range(0, 1.5, 0.01) var mist: float = 1.0
@export_range(5.0, 130.0, 0.5) var reflection_distance: float = 76.0
## С высоты видны цвет глубины и блик неба. Съёмка берега плавно отключается.
@export_range(8.0, 96.0, 0.5) var reflection_height: float = 22.0
## В первой панели 3D отразить видимый мир. В игре используется отдельная камера каждого героя.
@export var preview_reflection: bool = true

var surface: ShaderMaterial
var _sky_revision: int = -1
var _preview: PlanarReflection
var _next_update: float = 0.0


func _ready() -> void:
	appearance_changed.connect(_surface)
	super._ready()
	set_process(Engine.is_editor_hint())


func _surface() -> void:
	if _preview:
		_preview.invalidate()
	surface = null
	_sky_revision = -1
	if not art or not art.get_child_count():
		return
	var face: MeshInstance3D = art.get_child(0) as MeshInstance3D
	if not face:
		return
	surface = face.material_override as ShaderMaterial
	_appearance()
	if Engine.is_editor_hint() and get_tree().edited_scene_root == self:
		for node: Node in find_children("*", "Node3D"):
			if node is WorldPiece:
				(node as WorldPiece).use_season(preview_season)
			if node is WorldAnchor:
				(node as WorldAnchor).preview_season = preview_season


func _appearance() -> void:
	if not surface:
		return
	if preview_season == 1:
		surface.set_shader_parameter("etching", etching)
	else:
		surface.set_shader_parameter("optical_depth", optical_depth)
		surface.set_shader_parameter("wave_strength", wave_strength)


func illuminate(lighting: SchoolLighting) -> void:
	if surface and _sky_revision != lighting.sky_revision:
		lighting.illuminate_water(surface, preview_season == 1)
		_sky_revision = lighting.sky_revision


func haze_at(eye: Vector3) -> float:
	var offset: Vector3 = eye - global_position
	if absf(offset.y) > 18:
		return 0
	var lake_width: float = maxf(global_basis.x.length(), global_basis.z.length())
	var distance: float = Vector2(offset.x, offset.z).length() / maxf(0.01, lake_width)
	var reach: float = 1.0 - smoothstep(13.0, 33.0, distance)
	return mist * reach * (1.0 - smoothstep(3.0, 17.0, absf(offset.y)))


func mirror_gain(camera: Camera3D) -> float:
	var offset: Vector3 = global_position - camera.global_position
	var distance: float = offset.length()
	if offset.y >= -0.07 or distance >= reflection_distance or -offset.y >= reflection_height:
		return 0
	var range_fade: float = (
		1.0 - smoothstep(reflection_distance * 0.65, reflection_distance, distance)
	)
	var height_fade: float = (
		1.0 - smoothstep(reflection_height * 0.37, reflection_height, -offset.y)
	)
	# Check the actual projected waterline before waking the mirror at
	# the edge of a shot. The fan fits inside the basin's 18 m radius.
	if distance > 18 * maxf(global_basis.x.length(), global_basis.z.length()):
		var axes: Basis = global_basis
		for side: Plane in camera.get_frustum():
			var radius: float = (
				18.0 * Vector2(side.normal.dot(axes.x), side.normal.dot(axes.z)).length()
			)
			if side.distance_to(global_position) > radius:
				return 0
	return range_fade * height_fade


func _process(delta: float) -> void:
	if not Engine.is_editor_hint() or not Engine.has_singleton("EditorInterface"):
		return
	_next_update -= delta
	if _next_update > 0:
		return
	_next_update = 0.05
	if not surface or not is_visible_in_tree():
		return
	if preview_season != 1:
		surface.set_shader_parameter("seconds", Time.get_ticks_msec() * 0.001)
	var editor: Object = Engine.get_singleton("EditorInterface")
	var panel: SubViewport = editor.call("get_editor_viewport_3d", 0)
	if not panel or not panel.get_camera_3d():
		return
	var eye: Camera3D = panel.get_camera_3d()
	var campus: Campus = get_tree().edited_scene_root as Campus
	if campus and campus._light is SchoolLighting:
		var sky: SchoolLighting = campus._light as SchoolLighting
		sky.lake_mist = haze_at(eye.global_position)
		illuminate(sky)
	var gain: float = reflection * mirror_gain(eye) if preview_reflection else 0.0
	if gain < 0.005:
		if _preview:
			_preview.invalidate()
		return
	if not _preview:
		_preview = PlanarReflection.new()
		add_child(_preview, false, Node.INTERNAL_MODE_BACK)
	_preview.draw_view(eye, self, gain, false, true)


class Basin:
	var centre: Vector2
	var origin: Transform2D
	var jetty: Transform2D
	var pier: Rect2
	var wade: float
	var edge: float
	var radius: float

	func shore(at: Vector2) -> float:
		if at.distance_squared_to(centre) > radius * radius:
			return -INF
		var point: Vector2 = (origin * at) / Vector2(15.15, -11.46)
		var a: float = point.angle()
		var contour: float = 1 + 0.067 * cos(3 * a) + 0.05 * sin(7 * a) + 0.017 * cos(13 * a)
		return (contour - point.length()) * 11.46

	func on_pier(at: Vector2) -> bool:
		return pier.has_point(jetty * at)

	func depth(at: Vector2) -> float:
		var margin: float = shore(at)
		if margin <= 0:
			return 0
		var anywhere: Vector2 = jetty * at
		var deck: float = anywhere.distance_to(anywhere.clamp(pier.position, pier.end))
		return smoothstep(0, 1, minf(margin / wade, deck / edge))


static func _inverse(pose: Transform3D) -> Transform2D:
	var flat: Transform2D = Transform2D(
		Vector2(pose.basis.x.x, pose.basis.x.z),
		Vector2(pose.basis.z.x, pose.basis.z.z),
		Vector2(pose.origin.x, pose.origin.z)
	)
	return flat.affine_inverse()


func basin(pose: Transform3D) -> Basin:
	var water: Basin = Basin.new()
	water.centre = Vector2(pose.origin.x, pose.origin.z)
	water.origin = _inverse(pose)
	water.radius = 18.0 * maxf(pose.basis.x.length(), pose.basis.z.length())
	water.wade = wading_depth
	water.edge = pier_edge
	var platform: CollisionShape3D = get_node_or_null(pier_bounds)
	if platform and platform.shape is BoxShape3D:
		var transform3: Transform3D = platform.transform
		var parent: Node3D = platform.get_parent() as Node3D
		while parent and parent != self:
			transform3 = parent.transform * transform3
			parent = parent.get_parent() as Node3D
		water.jetty = _inverse(pose * transform3)
		var box: BoxShape3D = platform.shape
		var width: Vector2 = Vector2(box.size.x, box.size.z)
		water.pier = Rect2(-width * 0.5, width)
	return water
