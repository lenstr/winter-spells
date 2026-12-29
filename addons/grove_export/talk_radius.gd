@tool
extends EditorNode3DGizmoPlugin

## Радиус обозначает доступную дистанцию разговора в плоскости земли.
## Правки живут в обычной истории сцены. Размер задаётся в метрах мира,
## даже когда родительская комната или группа персонажей масштабирована.
const SEGMENTS: int = 72
const MAXIMUM: float = 30.0
const STEP: float = 0.05
const LIFT: Vector3 = Vector3.UP * 0.062


func _init() -> void:
	create_material("radius", Color("ffe292"), false, true)
	create_material("rim", Color("482137"), false, true)
	create_handle_material("distance")


func _has_gizmo(node: Node3D) -> bool:
	return node is WorldAnchor


func _get_gizmo_name() -> String:
	return "Дистанция разговора"


func _get_priority() -> int:
	return 1


func _editable(anchor: WorldAnchor) -> bool:
	if anchor is MeetingSpot:
		return anchor.key in ["emma", "sonya"]
	return anchor.kind == WorldAnchor.Kind.RESIDENT


## Keep the handles between the editor's X and Z arrows. Draw a narrow
## dark border for contrast against snow, ice, and pale stonework.
func _axis(id: int) -> Vector3:
	return Vector3.RIGHT.rotated(Vector3.UP, id * PI / 2.0 - PI / 4.0)


func _ring(local: Basis, radius: float) -> ImmediateMesh:
	var mesh: ImmediateMesh = ImmediateMesh.new()
	var width: float = clampf(radius * 0.016, 0.015, 0.054)
	mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
	for i: int in range(SEGMENTS + 1):
		var angle: float = TAU * i / SEGMENTS
		var radial: Vector3 = Vector3(cos(angle), 0, sin(angle))
		mesh.surface_add_vertex(local * (LIFT + radial * (radius - width)))
		mesh.surface_add_vertex(local * (LIFT + radial * (radius + width)))
	mesh.surface_end()
	return mesh


func _redraw(gizmo: EditorNode3DGizmo) -> void:
	gizmo.clear()
	var anchor: WorldAnchor = gizmo.get_node_3d() as WorldAnchor
	if not gizmo.is_selected() or not anchor or not _editable(anchor):
		return
	var basis: Basis = anchor.global_basis
	if is_zero_approx(basis.determinant()):
		return
	var local: Basis = basis.inverse()
	var lines: PackedVector3Array = []
	var handles: PackedVector3Array = []
	var previous: Vector3 = local * (LIFT + Vector3.RIGHT * anchor.radius)
	for i: int in range(1, SEGMENTS + 1):
		var angle: float = TAU * i / SEGMENTS
		var point: Vector3 = local * (LIFT + Vector3(cos(angle), 0, sin(angle)) * anchor.radius)
		lines.append(previous)
		lines.append(point)
		previous = point
	for id: int in range(4):
		handles.append(local * (LIFT + _axis(id) * anchor.radius))
	var border: StandardMaterial3D = get_material("rim", gizmo)
	border.cull_mode = BaseMaterial3D.CULL_DISABLED
	gizmo.add_mesh(_ring(local, anchor.radius), border)
	gizmo.add_lines(lines, get_material("radius", gizmo))
	gizmo.add_handles(handles, get_material("distance", gizmo), PackedInt32Array([0, 1, 2, 3]))


func _get_handle_name(_gizmo: EditorNode3DGizmo, _id: int, _secondary: bool) -> String:
	return "Радиус разговора, м"


func _get_handle_value(gizmo: EditorNode3DGizmo, _id: int, _secondary: bool) -> Variant:
	var anchor: WorldAnchor = gizmo.get_node_3d() as WorldAnchor
	return anchor.radius


func _set_handle(
	gizmo: EditorNode3DGizmo, id: int, _secondary: bool, camera: Camera3D, screen: Vector2
) -> void:
	var anchor: WorldAnchor = gizmo.get_node_3d() as WorldAnchor
	var centre: Vector3 = anchor.global_position + LIFT
	var ray: Vector3 = camera.project_ray_origin(screen)
	var direction: Vector3 = camera.project_ray_normal(screen)
	var axis: Vector3 = _axis(id)
	if absf(direction.dot(axis)) > 0.99999:
		return
	var points: PackedVector3Array = Geometry3D.get_closest_points_between_segments(
		centre, centre + axis * MAXIMUM, ray, ray + direction * camera.far
	)
	anchor.radius = clampf(snappedf(centre.distance_to(points[0]), STEP), 0.1, MAXIMUM)


func _commit_handle(
	gizmo: EditorNode3DGizmo, _id: int, _secondary: bool, restore: Variant, cancel: bool
) -> void:
	var anchor: WorldAnchor = gizmo.get_node_3d() as WorldAnchor
	var original: float = restore
	if cancel:
		anchor.radius = original
		return
	if is_equal_approx(anchor.radius, original):
		return
	var history: EditorUndoRedoManager = EditorInterface.get_editor_undo_redo()
	history.create_action("Изменить радиус разговора", UndoRedo.MERGE_DISABLE, anchor)
	history.add_do_property(anchor, &"radius", anchor.radius)
	history.add_undo_property(anchor, &"radius", original)
	history.commit_action(false)
