@tool
class_name EstateTrail
extends Path3D

## The compass and the paving use the same local curve. The first point
## of a fork can follow a control point of the main road, and an endpoint
## can be attached directly to a door, the forest arch or another marker.
signal reshaped

const WOOD: Array[Color] = [Color("836355"), Color("91a6b0"), Color("8a7560"), Color("7b614c")]

enum Role { MEADOW, FOREST, PITCH, STATION, WOODLAND, RING, LANE }

@export var role: Role = Role.MEADOW
@export var enabled: bool = true
@export_range(0.45, 12, 0.01) var width: float = 3.16
@export_node_path("Node3D") var start_anchor: NodePath
@export_range(0, 256, 1) var junction: int = 0
@export_node_path("Node3D") var end_anchor: NodePath
## Ключ входа из соседней сцены. Например, south для порога южных ворот.
## При отдельном просмотре без соседей началом служит первая точка кривой.
@export var entrance: String = ""

var strip: TrailStrip
var _art: MeshInstance3D
var _paint: ShaderMaterial
var _ice: MultiMeshInstance3D
var _grass: MultiMeshInstance3D
var _blooms: MultiMeshInstance3D
var _litter: MultiMeshInstance3D
var _winter_edges: Array[MultiMeshInstance3D] = []
var _gate: WorldAnchor
var _cover: ImageTexture
var _mapping: Vector4
var _season: int = 0
var _stamp: int = 0


static func pose_of(item: Node3D) -> Transform3D:
	if item.is_inside_tree():
		return item.global_transform
	var pose: Transform3D = item.transform
	var parent: Node3D = item.get_parent_node_3d()
	while parent:
		pose = parent.transform * pose
		parent = parent.get_parent_node_3d()
	return pose


func _attach(path: NodePath) -> Vector3:
	if path.is_empty():
		return Vector3.INF
	var marker: Node3D = get_node_or_null(path) as Node3D
	if not marker:
		return Vector3.INF
	var target: Transform3D = pose_of(marker)
	if marker is Path3D:
		var main: Path3D = marker as Path3D
		if not main.curve or main.curve.point_count <= junction:
			return Vector3.INF
		return target * main.curve.get_point_position(junction)
	return target.origin


func bind(campus: Campus) -> void:
	if entrance.is_empty():
		return
	for marker: WorldAnchor in campus.anchors:
		if marker.kind == WorldAnchor.Kind.PASSAGE and marker.key == entrance:
			_gate = marker
			_refresh()
			return


func _start() -> Vector3:
	if is_instance_valid(_gate) and _gate.is_inside_tree() and _gate.key == entrance:
		return _gate.global_position
	return _attach(start_anchor)


func guide_curve(pose: Transform3D, gate: Vector3 = Vector3.INF) -> Curve3D:
	if not enabled or not curve or curve.point_count < 2:
		return null
	var first: Vector3 = gate if gate.is_finite() else _start()
	if not first.is_finite() and end_anchor.is_empty():
		return curve
	var adjusted: Curve3D = curve.duplicate() as Curve3D
	var last: Vector3 = _attach(end_anchor)
	if first.is_finite():
		adjusted.set_point_position(0, pose.affine_inverse() * first)
	if last.is_finite():
		adjusted.set_point_position(adjusted.point_count - 1, pose.affine_inverse() * last)
	return adjusted


func _ready() -> void:
	set_process(Engine.is_editor_hint())
	if Engine.is_editor_hint():
		curve_changed.connect(_invalidate)
	_refresh()


func _invalidate() -> void:
	_stamp = 0


func _fingerprint() -> int:
	return hash([global_transform, width, role, enabled, entrance, _start(), _attach(end_anchor)])


func _process(_delta: float) -> void:
	if _stamp != _fingerprint():
		_refresh()


func _refresh() -> void:
	_stamp = _fingerprint()
	if _art:
		remove_child(_art)
		_art.queue_free()
		_art = null
	strip = null
	_ice = null
	_grass = null
	_blooms = null
	_litter = null
	_winter_edges.clear()
	_paint = null
	var guide: Curve3D = guide_curve(global_transform)
	if guide and guide.get_baked_length() > 0.05:
		_build(guide)
	reshaped.emit()


func _build(guide: Curve3D) -> void:
	var woodland: bool = role in [Role.WOODLAND, Role.RING]
	var lane: bool = role in [Role.STATION, Role.LANE]
	var ground: bool = not Engine.is_editor_hint() or get_tree().edited_scene_root is Campus
	strip = TrailStrip.build(
		guide, global_transform, width, woodland, role == Role.RING, ground, lane
	)
	_art = MeshInstance3D.new()
	_art.name = "Полотно"
	_art.mesh = strip.surface
	_art.layers = (
		PhoneGraphics.DISTANT_LAND
		if PhoneGraphics.enabled and not woodland
		else PlanarReflection.OUTDOOR
	)
	_art.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_paint = ShaderMaterial.new()
	_paint.shader = preload("res://game/shaders/trail.gdshader")
	_paint.set_shader_parameter("woodland", woodland)
	_paint.set_shader_parameter("soil", SurfaceFinish.SOIL)
	_paint.set_shader_parameter("lane", lane)
	_paint.render_priority = 1 if woodland else -1
	_art.material_override = _paint
	add_child(_art, false, Node.INTERNAL_MODE_BACK)
	if not woodland:
		var rock: MultiMeshInstance3D = _edging(strip.border, "Галька")
		rock.material_override = strip.material(false)
		_ice = _edging(strip.frost, "Иней")
		_ice.material_override = strip.material(true)
		_grass = _edging(strip.grass, "Трава")
		_blooms = _edging(strip.flowers, "Цветы")
		if lane:
			_litter = _edging(strip.litter, "Опавшие листья")
			_litter.visibility_range_end = 48
			var drift: MultiMeshInstance3D = _edging(strip.banks, "Сугробы")
			drift.material_override = strip.winter_material("drift_winter")
			var straw: MultiMeshInstance3D = _edging(strip.straw, "Сухие колосья")
			straw.material_override = strip.winter_material("straw_winter")
			_winter_edges.assign([drift, straw])
	set_season(_season)


func _edging(mesh: MultiMesh, title: String) -> MultiMeshInstance3D:
	var layer: MultiMeshInstance3D = MultiMeshInstance3D.new()
	layer.name = title
	layer.multimesh = mesh
	layer.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	layer.layers = PhoneGraphics.DISTANT_LAND if PhoneGraphics.enabled else PlanarReflection.OUTDOOR
	layer.visibility_range_end = 121
	layer.visibility_range_end_margin = 7
	_art.add_child(layer)
	return layer


func set_season(index: int) -> void:
	_season = index
	if not _paint:
		return
	if _ice:
		var book: ArtPack = ArtPack.get_pack("verge")
		_ice.visible = index == 1
		for border: MultiMeshInstance3D in _winter_edges:
			border.visible = index == 1
		_grass.visible = index != 1
		_blooms.visible = index != 1
		if _litter:
			_litter.visible = index != 1
			if index != 1:
				_litter.material_override = strip.fallen_leaves(index)
		if index != 1:
			_grass.material_override = strip.vegetation(false, index)
			_blooms.material_override = strip.vegetation(true, index)
			clear_paving(_cover, _mapping)
		_paint.set_shader_parameter(
			"paving", book.texture_of("path_winter" if index == 1 else "path_autumn")
		)
		_paint.set_shader_parameter("snow", index == 1)
	else:
		_paint.set_shader_parameter("path_color", WOOD[index])
		_paint.set_shader_parameter("snow", index == 1)
		_paint.set_shader_parameter("litter", 1.0 if index == 0 else 0.24)


func clear_paving(cover: ImageTexture, mapping: Vector4) -> void:
	_cover = cover
	_mapping = mapping
	if _grass and _grass.material_override:
		for patch: MultiMeshInstance3D in [_grass, _blooms]:
			var paint: ShaderMaterial = patch.material_override as ShaderMaterial
			paint.set_shader_parameter("trail_cover", cover)
			paint.set_shader_parameter("trail_area", mapping)
