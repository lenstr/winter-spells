@tool
extends EditorPlugin

## Build navigation from the authored scenes. Replace orchard editor handles
## with compact MultiMesh buffers and footprints only inside the export.
var _exporter: GroveExporter
var _conversations: EditorNode3DGizmoPlugin


class GroveExporter:
	extends EditorExportPlugin

	const Writer = preload("res://addons/grove_export/mesh_pages.gd")

	func _get_name() -> String:
		return "WinterGroveBatches"

	func _export_begin(
		_features: PackedStringArray, _is_debug: bool, _path: String, _flags: int
	) -> void:
		_routes(SchoolPaths.COURT, SchoolPaths.new())
		for district: String in ["depths", "flowers", "harbour"]:
			var source: String = "res://game/scenes/" + district + ".tscn"
			var scene: PackedScene = load(source)
			var level: Node3D = scene.instantiate() as Node3D
			_routes(source, SchoolPaths.new(null, null, level, SchoolPaths.STEP))
			level.free()

	func _routes(source: String, paths: SchoolPaths) -> void:
		var data: PackedByteArray = paths.bake_routes()
		add_file(RouteGrid.path_for(source), data, false)
		print("ROUTES ", source, " cells ", paths._region.get_area(), " bytes ", data.size())

	func _export_file(path: String, type: String, _features: PackedStringArray) -> void:
		if path.begins_with(DataArchive.FOLDER) and path.ends_with(".wsp"):
			if "web" in _features or "android" in _features:
				var mobile: String = PhoneGraphics.index_path(path.get_file().get_basename())
				var built: String = "res://build/phone-index/" + mobile.get_file()
				if FileAccess.file_exists(built):
					add_file(mobile, FileAccess.get_file_as_bytes(built), false)
			var source: DataArchive = DataArchive.new()
			source.open_pack(path.get_file().get_basename())
			var data: PackedByteArray = Writer.encode(source)
			if not data.is_empty():
				add_file(path, data, false)
				skip()
			return
		if (
			type != "PackedScene"
			or not path.begins_with("res://game/country/trees")
			or not path.ends_with(".tscn")
		):
			return
		var resource: PackedScene = load(path)
		var root: Node = resource.instantiate()
		if root is RoadGrove:
			var grove: RoadGrove = root
			var data: PackedByteArray = grove.export_batches()
			add_file(RoadGrove.stream_path(path), data, false)
			print("GROVE ", path, " trees ", grove.get_child_count(), " bytes ", data.size())
			skip()
		root.free()


func _enter_tree() -> void:
	_exporter = GroveExporter.new()
	add_export_plugin(_exporter)
	_conversations = preload("res://addons/grove_export/talk_radius.gd").new()
	add_node_3d_gizmo_plugin(_conversations)


func _exit_tree() -> void:
	remove_node_3d_gizmo_plugin(_conversations)
	_conversations = null
	remove_export_plugin(_exporter)
	_exporter = null
