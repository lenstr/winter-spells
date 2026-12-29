class_name WebEdition
extends RefCounted

signal focus_changed(active: bool)

## One browser document, one install prompt and one checkpoint callback
## for both seats. None of the gameplay depends on this optional bridge.
var _shell: JavaScriptObject
var _callback: JavaScriptObject
var _ledger: Ledger


func _init(storage: Ledger) -> void:
	if not OS.has_feature("web"):
		return
	# Running a raw export from the Godot editor has no install shell.
	var window: JavaScriptObject = JavaScriptBridge.get_interface("window")
	_shell = window.get("WinterSchool")
	if _shell:
		_ledger = storage
		_callback = JavaScriptBridge.create_callback(_checkpoint)
		_shell.set("checkpoint", _callback)


func _checkpoint(args: Array) -> void:
	var reason: String = str(args[0]) if not args.is_empty() else ""
	if reason == "focus":
		focus_changed.emit(true)
		return
	if reason in ["blur", "context-lost"]:
		focus_changed.emit(false)
	if reason == "context-lost":
		var tree: SceneTree = Engine.get_main_loop() as SceneTree
		if tree:
			tree.paused = true
		RenderingServer.render_loop_enabled = false
	if _ledger and _ledger.store():
		JavaScriptBridge.force_fs_sync()


func offer(menu: SchoolMenu) -> void:
	if not _shell:
		return
	if _shell.get("canUpdate"):
		menu.add("web-update", "Обновить игру", "switch", "Герои вернутся во двор")
	if _shell.get("canInstall"):
		menu.add("web-install", "Установить игру", "star8", "Ярлык и запуск без сети")


func run(action: String) -> void:
	if not _shell:
		return
	if action == "web-update" and _shell.get("canUpdate"):
		_shell.call("update")
	elif action == "web-install" and _shell.get("canInstall"):
		_shell.call("install")
