class_name DesktopDisplay
extends RefCounted


## Godot sizes and places the window from the macOS overrides before it
## becomes visible. Only the canvas needs the backing scale of the display.
static func setup(window: Window, diagnostics: bool) -> void:
	if not OS.has_feature("macos") or PhoneGraphics.enabled:
		return
	if DisplayServer.get_name() == "headless":
		return
	# Cross-platform screenshot comparisons explicitly use physical pixels.
	if diagnostics and "--native-scale" not in OS.get_cmdline_user_args():
		return
	_refresh(window)
	window.dpi_changed.connect(_refresh.bind(window))


static func _refresh(window: Window) -> void:
	window.content_scale_factor = maxf(1, DisplayServer.screen_get_scale(window.current_screen))


## Full graphics match each backing pixel, including in a split window.
## The light preset draws at most one 3D pixel per point, leaving text sharp.
static func world_scale(density: float, economy: bool) -> float:
	return minf(1.0, density * 0.72) if economy else density
