extends SceneTree


## Derive install icons from the project artwork at export time.
func _initialize() -> void:
	var path: String = OS.get_cmdline_user_args()[0]
	var image: Image = Image.new()
	var bytes: PackedByteArray = FileAccess.get_file_as_bytes("res://assets/icon.png")
	if image.load_png_from_buffer(bytes) != OK:
		quit(1)
		return
	var small: Image = image.duplicate()
	small.resize(192, 192, Image.INTERPOLATE_LANCZOS)
	var error: Error = small.save_png(path.path_join("index.192x192.png"))
	if error != OK:
		quit(1)
		return
	var mask: Image = Image.create_empty(512, 512, false, Image.FORMAT_RGBA8)
	mask.fill(Color("111a38"))
	image.convert(Image.FORMAT_RGBA8)
	image.resize(366, 366, Image.INTERPOLATE_LANCZOS)
	mask.blit_rect(image, Rect2i(0, 0, 366, 366), Vector2i(73, 73))
	error = mask.save_png(path.path_join("index.maskable.png"))
	quit(0 if error == OK else 1)
