@tool
extends RefCounted

## Exercise the same handles and edited resources as the standard 3D viewport.
## All the scenes here belong to the isolated editor copy.
const Test = preload("fixture.gd")
const HALL: String = "res://game/rooms/hall.tscn"
const CLASSROOM: String = "res://game/rooms/class0.tscn"
const WORKSHOP: String = "res://game/rooms/west_secret.tscn"
const PIER: String = "res://game/places/lake.tscn"
const OUTING: String = "res://game/outings/nika.tscn"

var fixture: Test
var _eye: Vector3
var _target: Vector3


func _init(plugin: Test) -> void:
	fixture = plugin


func run() -> void:
	await _parquet()
	await _workshop()
	await _student()
	await _teacher()
	await _meeting()


func _open(path: String, reload: bool = false) -> Node:
	await fixture._open(path, reload)
	return EditorInterface.get_edited_scene_root()


func _reopen(path: String) -> Node:
	EditorInterface.mark_scene_as_unsaved()
	await fixture._frames(3)
	fixture._check(EditorInterface.save_scene() == OK, "save " + path)
	return await _open(path, true)


func _pose() -> void:
	var camera: Camera3D = EditorInterface.get_editor_viewport_3d().get_camera_3d()
	if camera:
		camera.position = _eye
		camera.look_at(_target)


func _select(target: Node, eye: Vector3, focus: Vector3) -> void:
	_eye = eye
	_target = focus
	RenderingServer.frame_pre_draw.connect(_pose)
	var selection: EditorSelection = EditorInterface.get_selection()
	selection.clear()
	selection.add_node(target)
	EditorInterface.edit_node(target)
	await fixture._frames(9)


func _picture(label: String) -> void:
	await fixture._frames(4)
	await fixture._capture(label)
	RenderingServer.frame_pre_draw.disconnect(_pose)
	EditorInterface.get_selection().clear()


func _parquet() -> void:
	var room: Node = await _open(HALL)
	var floor_panel: VarnishedSurface = room.get_node("Паркет")
	var ceiling: WorldPiece = room.get_node("Люстра")
	floor_panel.sheen = 0.41
	ceiling.position.x += 0.84
	room = await _reopen(HALL)
	floor_panel = room.get_node("Паркет")
	ceiling = room.get_node("Люстра")
	var lamp: OmniLight3D = ceiling.get_node("Свет над звездой")
	var piece: GeometryInstance3D = floor_panel.art.get_child(0) as GeometryInstance3D
	var mat: ShaderMaterial = piece.material_override as ShaderMaterial
	var shine: float = mat.get_shader_parameter("varnish_sheen")
	fixture._check(is_equal_approx(shine, 0.41), "saved parquet finish")
	fixture._check(is_equal_approx(lamp.global_position.x, 0.84), "lamp follows chandelier")
	await _select(floor_panel, Vector3(1.38, 2.12, 8), Vector3(0, 1.21, 0))
	await _picture("hall")


func _teacher() -> void:
	var room: Node = await _open(CLASSROOM)
	var desk: WorldPiece = room.get_node("Furniture/Student1")
	var professor: WorldAnchor = room.get_node("Professor")
	desk.position = Vector3(-2.82, 0, -2.14)
	desk.rotation.y = -0.29
	professor.position.x = -1.72
	room = await _reopen(CLASSROOM)
	desk = room.get_node("Furniture/Student1")
	professor = room.get_node("Professor")
	fixture._check(
		(
			desk.position.distance_to(Vector3(-2.82, 0, -2.14)) < 0.001
			and absf(desk.rotation.y + 0.29) < 0.001
		),
		"reload translated and rotated desk"
	)
	var plant: WorldPiece = desk.get_node("Mandrake")
	fixture._check(
		(
			plant.art
			and (
				plant.art.global_position.distance_to(desk.to_global(Vector3(-0.681, 0.94, 0)))
				< 0.001
			)
		),
		"preview plant stays on the moved desk"
	)
	fixture._check(
		professor.preview and absf(professor.preview.global_position.x + 1.72) < 0.001,
		"preview professor at the new position"
	)
	await _select(desk, Vector3(1.97, 3.28, -0.6), Vector3(-1.85, 1.02, -5.3))
	await _picture("herbology")


func _workshop() -> void:
	var room: Node = await _open(WORKSHOP)
	var door: WorldPiece = room.get_node("Secret/Latch")
	var table: WorldPiece = room.get_node("Secret/Plinth")
	door.position.z = 0.18
	table.position.z = -2.32
	room = await _reopen(WORKSHOP)
	door = room.get_node("Secret/Latch")
	table = room.get_node("Secret/Plinth")
	var key: WorldAnchor = door.get_node("Approach")
	var centre: WorldAnchor = table.get_node("Centre")
	var entry: SchoolTrigger = door.get_node("Interaction")
	fixture._check(
		absf(key.global_position.z - 0.18) < 0.001 and entry.contains(key.global_position),
		"flag, passage and approach move together"
	)
	fixture._check(
		absf(centre.global_position.z + 2.32) < 0.001, "moving a plinth moves the workshop arrival"
	)
	await _select(table, Vector3(3.43, 2.36, 1.67), Vector3(-1.86, 1.41, -1.9))
	await _picture("hidden")


func _student() -> void:
	var outing: Outing = await _open(OUTING) as Outing
	var visit: WalkStop = outing.get_node("Stop2")
	visit.position = Vector3(-2.58, 0, -3.46)
	visit.wait_seconds = 8.5
	visit.line = "Видишь огонёк над аркой?"
	outing = await _reopen(OUTING) as Outing
	visit = outing.get_node("Stop2")
	await _select(visit, Vector3(6.51, 10.02, 11.55), Vector3(-0.64, 0.8, 3.41))
	fixture._check(
		outing._preview and outing._labels and outing._labels.get_child_count() == 5,
		"draw five stops"
	)
	if outing._labels and outing._labels.get_child_count() == 5:
		var label: Label3D = outing._labels.get_child(1) as Label3D
		fixture._check(
			(
				visit.position.distance_to(Vector3(-2.58, 0, -3.46)) < 0.001
				and visit.line == "Видишь огонёк над аркой?"
				and label.position.distance_to(visit.position + Vector3.UP * 0.67) < 0.001
				and label.text.contains("8.5")
			),
			"updated stop and its label"
		)
	await _picture("nika")
	var court: SchoolDistrict = await _open("res://game/scenes/courtyard.tscn") as SchoolDistrict
	court.preview_routes = true
	var itinerary: Outing = court.get_node("People/Ника")
	await _select(itinerary, Vector3(1.71, 8.19, 9.91), Vector3(-7.12, 0.63, 2.77))
	var current: WalkStop = itinerary.get_node("Stop2")
	fixture._check(
		current.position.distance_to(Vector3(-2.58, 0, -3.46)) < 0.001,
		"edited stop back in the courtyard"
	)
	await _picture("journey")


func _meeting() -> void:
	var lake: LakeSurface = await _open(PIER) as LakeSurface
	var spot: MeetingSpot = lake.get_node("Pier/Эмма на льду")
	spot.position = Vector3(1.71, 0, 4.59)
	lake.preview_season = 1
	var eye: Vector3 = spot.global_position + Vector3(-1.8, 6.29, 6.2)
	var centre: Vector3 = spot.global_position + Vector3.UP * 0.42
	await _select(spot, eye, centre)
	var found: bool = false
	for entry: Node3DGizmo in spot.get_gizmos():
		var gizmo: EditorNode3DGizmo = entry as EditorNode3DGizmo
		if not gizmo or not gizmo.get_plugin():
			continue
		var driver: EditorNode3DGizmoPlugin = gizmo.get_plugin()
		if driver.get_script() != preload("res://addons/grove_export/talk_radius.gd"):
			continue
		found = true
		fixture._check(gizmo.is_selected(), "conversation radius in 3D selection")
		_drag(spot, driver, gizmo)
		break
	fixture._check(found, "conversation gizmo loaded")
	await _picture("radius")
	lake.preview_season = 0
	lake = await _reopen(PIER) as LakeSurface
	spot = lake.get_node("Pier/Эмма на льду")
	fixture._check(
		(
			absf(spot.radius - 1.65) < 0.001
			and spot.position.distance_to(Vector3(1.71, 0, 4.59)) < 0.001
		),
		"reload the meeting position and radius"
	)


func _drag(spot: MeetingSpot, plugin: EditorNode3DGizmoPlugin, gizmo: EditorNode3DGizmo) -> void:
	var view: Camera3D = EditorInterface.get_editor_viewport_3d().get_camera_3d()
	var centre: Vector3 = spot.global_position + Vector3.UP * 0.062
	var pixel: Vector2 = view.unproject_position(centre + Vector3(1, 0, 1).normalized() * 1.65)
	var original: float = plugin._get_handle_value(gizmo, 0, false)
	plugin._set_handle(gizmo, 0, false, view, pixel)
	fixture._check(absf(spot.radius - 1.65) < 0.001, "drag handle on ground")
	plugin._commit_handle(gizmo, 0, false, original, true)
	fixture._check(absf(spot.radius - original) < 0.001, "cancel drag")
	plugin._set_handle(gizmo, 0, false, view, pixel)
	plugin._commit_handle(gizmo, 0, false, original, false)
	var manager: EditorUndoRedoManager = EditorInterface.get_editor_undo_redo()
	var undo: UndoRedo = manager.get_history_undo_redo(manager.get_object_history_id(spot))
	fixture._check(undo.undo() and absf(spot.radius - original) < 0.001, "undo radius")
	fixture._check(undo.redo() and absf(spot.radius - 1.65) < 0.001, "redo radius")
