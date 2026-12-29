class_name ArchivePicker
extends Node

## Files remain on the player's device. Web reads only the single File
## granted by the file chooser. It does not access the old site's storage.
signal selected(raw: String)
signal status(text: String)

var native: FileDialog
var _element: JavaScriptObject
var _callbacks: Array[JavaScriptObject] = []
var _data: String = ""


func _native_dialog(write: bool) -> FileDialog:
	if not native:
		native = FileDialog.new()
		native.access = FileDialog.ACCESS_FILESYSTEM
		native.use_native_dialog = DisplayServer.has_feature(
			DisplayServer.FEATURE_NATIVE_DIALOG_FILE
		)
		native.filters = PackedStringArray(["*.json ; Зимние чары"])
		native.file_selected.connect(_picked)
		add_child(native)
	native.title = "Создать копию" if write else "Выбрать сохранение"
	native.file_mode = FileDialog.FILE_MODE_SAVE_FILE if write else FileDialog.FILE_MODE_OPEN_FILE
	return native


func pick() -> void:
	_data = ""
	if OS.has_feature("web"):
		_web_dialog()
		return
	var dialog: FileDialog = _native_dialog(false)
	dialog.current_file = ""
	dialog.popup_centered_ratio(0.75)


func export_copy(raw: String) -> void:
	var stamp: String = Time.get_datetime_string_from_system(false, true).replace(":", "-")
	var name: String = "Зимние чары — " + stamp + ".json"
	if OS.has_feature("web"):
		JavaScriptBridge.download_buffer(raw.to_utf8_buffer(), name, "application/json")
		status.emit("Копия отправлена в загрузки браузера.")
		return
	_data = raw
	var dialog: FileDialog = _native_dialog(true)
	dialog.current_file = name
	dialog.popup_centered_ratio(0.75)


static func save_to(path: String, raw: String) -> bool:
	if path.is_empty() or raw.is_empty() or FileAccess.file_exists(path):
		return false
	var file: FileAccess = FileAccess.open(path, FileAccess.WRITE)
	if not file:
		return false
	file.store_string(raw)
	file.flush()
	var ok: bool = file.get_error() == OK
	file.close()
	return ok and Ledger.read_file(path) == raw


func _picked(path: String) -> void:
	if _data.is_empty():
		selected.emit(Ledger.read_file(path))
		return
	var target: String = path if path.get_extension().to_lower() == "json" else path + ".json"
	if save_to(target, _data):
		status.emit("Сохранена копия «" + target.get_file() + "».")
	else:
		status.emit("Копия не создана. Выберите доступную папку и новое имя файла.")
	_data = ""


func _web_dialog() -> void:
	var document: JavaScriptObject = JavaScriptBridge.get_interface("document")
	if not document:
		status.emit("Не удалось открыть выбор файла.")
		return
	_disconnect_browser()
	_element = document.call("createElement", "input")
	_element.set("type", "file")
	_element.set("accept", ".json,application/json")
	_callbacks.assign(
		[
			JavaScriptBridge.create_callback(_chosen),
			JavaScriptBridge.create_callback(_loaded),
			JavaScriptBridge.create_callback(_failed)
		]
	)
	_element.set("onchange", _callbacks[0])
	_element.call("click")


func _chosen(_args: Array) -> void:
	if not _element:
		return
	var files: JavaScriptObject = _element.get("files")
	if not files or files.get("length") == 0:
		return
	var file: JavaScriptObject = files.call("item", 0)
	if School.number(file.get("size")) > YearArchive.LIMIT:
		_failed([])
		return
	var promise: JavaScriptObject = file.call("text")
	promise.call("then", _callbacks[1], _callbacks[2])


func _loaded(args: Array) -> void:
	if args.size() == 1 and args[0] is String:
		selected.emit(str(args[0]))
	else:
		_failed([])


func _failed(_args: Array) -> void:
	status.emit("Не удалось прочитать файл. Выберите сохранение в формате JSON до 1 МБ.")


func _disconnect_browser() -> void:
	if _element:
		_element.set("onchange", null)
		_element = null
	_callbacks.clear()


func _exit_tree() -> void:
	_disconnect_browser()
