class_name PhoneGraphics
extends RefCounted

## Native Android and the Web shell share the same phone preset.
static var enabled: bool = OS.has_feature("android") or "--handheld" in OS.get_cmdline_user_args()
## Reproduce the APK's rendering path in the desktop screenshot suite.
static var detailed: bool = (
	OS.has_feature("android") or (enabled and "--android-art" in OS.get_cmdline_user_args())
)
static var density: float = 1.0
const DISTANT_LAND: int = 1 << 9
const LAKE: int = 1 << 10
const VALLEY: int = DISTANT_LAND | LAKE


static func setup(window: Window) -> void:
	if not enabled:
		return
	window.content_scale_mode = Window.CONTENT_SCALE_MODE_DISABLED
	if OS.has_feature("android"):
		density = clampf(DisplayServer.screen_get_dpi() / 160.0, 1.0, 4.0)
		if "--match-web" in OS.get_cmdline_user_args():
			# Reproduce the Chrome canvas on the reference Samsung, excluding
			# browser bars. Normal launches use the whole screen.
			window.content_scale_size = Vector2i(672, 1295)
			window.content_scale_mode = Window.CONTENT_SCALE_MODE_VIEWPORT
			window.content_scale_aspect = Window.CONTENT_SCALE_ASPECT_KEEP
			density = 1.75
	elif OS.has_feature("web"):
		var ratio: Variant = JavaScriptBridge.eval("window.winterDensity", true)
		if ratio is float or ratio is int:
			density = clampf(School.number(ratio), 1.0, 3.0)
	else:
		return
	window.content_scale_factor = density
	window.msaa_3d = Viewport.MSAA_DISABLED
	print("PHONE_DISPLAY ", density, " ", window.size)


static func index_path(key: String) -> String:
	return "res://phone-index/" + key + ".lod"


static func library(key: String) -> DataArchive:
	if not enabled:
		return null
	var path: String = index_path(key)
	if OS.has_feature("editor"):
		path = "res://build/phone-index/" + path.get_file()
	if not FileAccess.file_exists(path):
		return null
	var data: DataArchive = DataArchive.new()
	data.read_archive(FileAccess.open(path, FileAccess.READ))
	return data
