@tool
extends EditorPlugin

var errors: int = 0
var _last_frame: int = 0
var _forced: int = 0


## An idle or covered editor can skip drawing after changing scene tabs.
## Only request a frame if the outstanding preview has stopped updating.
func _process(delta: float) -> void:
	var now: int = Time.get_ticks_msec()
	if now - _last_frame > 380:
		_last_frame = now
		_forced += 1
		if _forced == 1:
			print("Editor preview needs a draw at ", Engine.get_frames_drawn())
		RenderingServer.force_draw.call_deferred(false, delta)


func _abort() -> void:
	_check(false, "editor scenario did not finish in five minutes")
	get_tree().quit(1)


func _frames(count: int) -> void:
	for i: int in range(count):
		EditorInterface.get_base_control().queue_redraw()
		await RenderingServer.frame_post_draw
		_last_frame = Time.get_ticks_msec()


func _open(path: String, reload: bool = false) -> void:
	print("Editor open ", path, " at ", Engine.get_frames_drawn())
	var old: Node = EditorInterface.get_edited_scene_root()
	var previous: int = old.get_instance_id() if old and reload else 0
	if reload:
		EditorInterface.reload_scene_from_path(path)
	elif not old or old.scene_file_path != path:
		EditorInterface.open_scene_from_path(path)
	# The initial scene may still be loading when the editor plugin runs.
	# Wait for the requested resource and a fresh instance after reloading.
	var start: int = Time.get_ticks_msec()
	for i: int in range(160):
		await _frames(1)
		var current: Node = EditorInterface.get_edited_scene_root()
		if current and current.scene_file_path == path and current.get_instance_id() != previous:
			await _frames(8)
			if current == EditorInterface.get_edited_scene_root():
				return
		if i in [31, 83] and not reload:
			EditorInterface.open_scene_from_path(path)
		if Time.get_ticks_msec() - start > 16000:
			break
	_check(false, "timeout opening " + path)
	get_tree().quit(1)
	await _frames(2)


func _check(condition: bool, label: String) -> void:
	if condition:
		print("PASS editor ", label)
	else:
		errors += 1
		push_error("FAIL editor " + label)


func _capture(label: String) -> void:
	var folder: String = OS.get_environment("WINTER_RESULTS")
	var target: SubViewport = EditorInterface.get_editor_viewport_3d()
	var base: Viewport = EditorInterface.get_base_control().get_viewport()
	var camera: Camera3D = target.get_camera_3d()
	if camera:
		print("Editor camera ", camera.position, " size ", target.size)
	var scene: Image = target.get_texture().get_image()
	var all: Image = base.get_texture().get_image()
	scene.save_png(folder.path_join(label + ".png"))
	all.save_png(folder.path_join(label + "-editor.png"))
