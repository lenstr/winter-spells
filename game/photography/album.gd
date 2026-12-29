class_name PhotoAlbum
extends RefCounted

## Neither player can replace an existing photograph. Automated checks
## always use their own results folder, never the system Pictures folder.
var serial: int = 0
var path: String = ""
var caption: String = ""
var dimensions: Vector2i


func write(frame: Image, slot: int) -> bool:
	if not frame or frame.is_empty():
		return false
	var bytes: PackedByteArray = frame.save_png_to_buffer()
	if bytes.is_empty():
		return false
	dimensions = frame.get_size()
	serial += 1
	caption = "Снимок · %d × %d · PNG" % [dimensions.x, dimensions.y]
	if OS.has_feature("web"):
		var name: String = "Зимние чары — %03d.png" % serial
		JavaScriptBridge.download_buffer(bytes, name, "image/png")
		path = name
		return true
	var root: String = OS.get_system_dir(OS.SYSTEM_DIR_PICTURES)
	var diagnostic: bool = "--verify" in OS.get_cmdline_user_args()
	if diagnostic:
		root = OS.get_environment("WINTER_RESULTS")
		if not root:
			root = ProjectSettings.globalize_path("user://verification")
	if root and _file(root.path_join("Зимние чары"), bytes, slot):
		caption += " · Папка «Зимние чары»"
		return true
	if not diagnostic and _file(ProjectSettings.globalize_path("user://Снимки"), bytes, slot):
		caption += " · В папке игры"
		return true
	return false


func _file(folder: String, bytes: PackedByteArray, slot: int) -> bool:
	if DirAccess.make_dir_recursive_absolute(folder) != OK:
		return false
	var date: String = Time.get_datetime_string_from_system(false, true).replace(":", "-")
	var base: String = "%s · Игрок %d" % [date, slot + 1]
	var candidate: String = folder.path_join(base + ".png")
	var n: int = 1
	while FileAccess.file_exists(candidate):
		n += 1
		candidate = folder.path_join("%s (%d).png" % [base, n])
	var file: FileAccess = FileAccess.open(candidate, FileAccess.WRITE)
	if not file:
		return false
	file.store_buffer(bytes)
	file.flush()
	var ok: bool = file.get_error() == OK and file.get_length() == bytes.size()
	file.close()
	if ok:
		path = candidate
	return ok
