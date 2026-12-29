class_name DesktopDisplay
extends RefCounted


static var _browser_resize: JavaScriptObject


## Godot sizes and places the window from the macOS overrides before it
## becomes visible. Only the canvas needs the backing scale of the display.
static func setup(window: Window, diagnostics: bool) -> void:
	if PhoneGraphics.enabled:
		return
	if OS.has_feature("web"):
		# The engine sizes the backing canvas in device pixels. Lay out
		# controls in CSS pixels, also when zoom changes at fixed resolution.
		var browser: JavaScriptObject = JavaScriptBridge.get_interface("window")
		_browser_resize = JavaScriptBridge.create_callback(_web_scale.bind(window))
		browser.call("addEventListener", "resize", _browser_resize)
		_web_scale([], window)
		return
	if not OS.has_feature("macos"):
		return
	if DisplayServer.get_name() == "headless":
		return
	# Cross-platform screenshot comparisons explicitly use physical pixels.
	if diagnostics and "--native-scale" not in OS.get_cmdline_user_args():
		return
	_refresh(window)
	window.dpi_changed.connect(_refresh.bind(window))


static func _web_scale(_args: Array, window: Window) -> void:
	var ratio: float = School.number(JavaScriptBridge.eval("window.devicePixelRatio", true))
	if ratio > 0 and not is_equal_approx(window.content_scale_factor, ratio):
		window.content_scale_factor = ratio


static func _refresh(window: Window) -> void:
	window.content_scale_factor = maxf(1, DisplayServer.screen_get_scale(window.current_screen))


## Full graphics match each backing pixel, including in a split window.
## The light preset draws at most one 3D pixel per point, leaving text sharp.
static func world_scale(density: float, economy: bool) -> float:
	return minf(1.0, density * 0.72) if economy else density
