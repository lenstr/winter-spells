@tool
class_name SchoolLighting
extends Node3D

## Each camera has an independent sky and exposure. Time comes from the
## shared school clock. A northern-light potion affects only its owner.
@export_group("Времена года")
@export var autumn: SeasonLight
@export var winter: SeasonLight
@export var spring: SeasonLight
@export var summer: SeasonLight
@export_group("Солнце")
## Азимут заполняющего света в начале дня.
@export_range(-180.0, 180.0, 0.5, "radians_as_degrees") var fill_angle: float = -1.19
@export_group("Ночь")
@export var moon: Color = Color("a7bdff")
@export var twilight: Color = Color("472084")
@export var dusk: Color = Color("ff753c")
@export var night_mist: Color = Color("243460")
@export var night_sky: Color = Color("7188db")
@export_group("Под пологом леса")
## Цвет дальних стволов и рассеянного света у самой земли.
@export var forest_mist: Color = Color("314c68")
@export var forest_sky: Color = Color("87a9d0")
@export var forest_rim: Color = Color("86cbd7")
@export_range(0.006, 0.07, 0.0005) var forest_density: float = 0.028
@export_group("Сводчатые залы")
@export var window_mist: Color = Color("ae7d96")
@export var window_fill: Color = Color("d8c6f7")
@export_range(0.001, 0.035, 0.0005) var window_density: float = 0.016
@export_group("Северное сияние")
## Зелье меняет свет неба. Сумерки по-прежнему зависят от часов.
@export var polar_sky: Color = Color("abbef6")
@export var polar_mist: Color = Color("505eaa")
@export_range(0.0, 1.3, 0.01) var polar_sun: float = 0.82
@export_group("Просмотр")
@export_enum("Осень", "Зима", "Весна", "Лето") var preview_season: int = 0
@export_range(0, 600, 0.1) var preview_time: float = 0
@export var preview_aurora: bool = false
@export_range(0, 1, 0.01) var preview_woodland: float = 0
@export_range(0, 1, 0.01) var preview_windows: float = 0

@onready var sky: WorldEnvironment = $Sky
@onready var sun: DirectionalLight3D = $Sun
@onready var rim: DirectionalLight3D = $Rim
var paint: ShaderMaterial
var darkness: float = 0
var day: float = 0
var setting: float = 0
var aurora: float = 0
var sun_ray: Vector3
var sky_revision: int = 0
var sky_zenith: Color
var sky_horizon: Color
var solar_tint: Color
var lake_mist: float = 0.0
var windows: float = 0
var _windows: float = 0
var _water: float = 0.0
var _vapour: float = 0.0
var _season: int = -1
var _last_time: float = -1
var _cover: float = -1
var _town: bool = false
var _at_height: float = -1
var _room: float = -1
var _next_preview: float = 0
var _palettes: Array[SeasonLight] = []


func _ready() -> void:
	paint = sky.environment.sky.sky_material as ShaderMaterial
	_palettes.assign([autumn, winter, spring, summer])
	set_process(Engine.is_editor_hint())


func _process(delta: float) -> void:
	if not Engine.is_editor_hint():
		return
	_next_preview -= delta
	# Inspector changes to a nested palette do not notify the owner.
	# Poll those resources slowly while reacting to the time slider at once.
	if (
		_next_preview > 0
		and _season == preview_season
		and _last_time == preview_time
		and preview_aurora == (aurora > 0)
	):
		return
	_next_preview = 0.16
	_palettes.assign([autumn, winter, spring, summer])
	windows = preview_windows
	apply(
		preview_season,
		preview_time,
		preview_woodland,
		0,
		windows,
		false,
		1.0 if preview_aurora else 0.0,
		true
	)


func quality(economy: bool) -> void:
	sun.shadow_enabled = not economy
	var env: Environment = sky.environment
	env.glow_enabled = not economy or PhoneGraphics.detailed
	if PhoneGraphics.detailed:
		env.glow_intensity = 0.56
		env.glow_hdr_threshold = 0.80
		env.adjustment_enabled = true
		env.adjustment_contrast = 1.075
		env.adjustment_saturation = 1.11
		env.adjustment_brightness = 1.045


func apply(
	index: int,
	clock: float,
	cover: float,
	altitude: float,
	room: float,
	town: bool,
	polar: float,
	force: bool = false
) -> void:
	var height: float = smoothstep(18, 46, altitude)
	# Fall-off over the last row of trees. Keep the sky under the canopy
	# cool even around the woodland entrance where the trees are sparse.
	cover = 1.0 - (1.0 - cover) * (1.0 - cover)
	if (
		not force
		and index == _season
		and town == _town
		and is_equal_approx(aurora, polar)
		and absf(_last_time - clock) < 0.054
		and absf(cover - _cover) < 0.003
		and absf(_at_height - height) < 0.003
		and absf(_room - room) < 0.003
		and absf(_windows - windows) < 0.003
		and absf(_water - lake_mist) < 0.003
	):
		return
	_season = index
	_last_time = clock
	_cover = cover
	_room = room
	_windows = windows
	_town = town
	_at_height = height
	aurora = polar
	var rising: float = smoothstep(0, 102, clock)
	setting = smoothstep(436, 570, clock)
	day = rising * (1.0 - setting)
	darkness = smoothstep(540, 600, clock)
	_water = lake_mist
	_vapour = _water * (1.0 - 0.79 * maxf(darkness, aurora)) * (1.0 - 0.58 * day)
	var palette: SeasonLight = _palettes[index]
	if not palette:
		return
	_sky(palette, clock)
	_sources(palette, clock)
	_atmosphere(palette)


func _sky(palette: SeasonLight, clock: float) -> void:
	var sky_weight: float = 0.21 if _season == 3 else 0.69
	var zenith: Color = palette.zenith.lerp(Color("266bc3"), day * sky_weight)
	var horizon: Color = palette.horizon.lerp(Color("92cfff"), day * sky_weight)
	var light: Color = palette.glow.lerp(Color("fff4df"), day * 0.42)
	paint.set_shader_parameter("winter", 1.0 if _season == 1 else 0.0)
	if PhoneGraphics.detailed and _season == 0:
		# Restore the warm cloud band over the autumn arches at dawn.
		zenith = zenith.lerp(Color("973359"), (1.0 - day) * 0.44)
		horizon = horizon.lerp(Color("ff903e"), (1.0 - day) * 0.45)
	sky_zenith = zenith.lerp(twilight, setting)
	sky_horizon = horizon.lerp(dusk, setting)
	solar_tint = light
	sky_revision += 1
	paint.set_shader_parameter("zenith", sky_zenith)
	paint.set_shader_parameter("horizon", sky_horizon)
	paint.set_shader_parameter("sunlight", light)
	var height: float = lerpf(palette.elevation, 0.046, setting)
	height += day * (0.92 if _season == 3 else 0.67)
	var angle: float = 0.548 - 1.42 * smoothstep(0, 575, clock)
	sun_ray = Vector3(sin(angle), height, -cos(angle)).normalized()
	paint.set_shader_parameter("sun_ray", sun_ray)
	paint.set_shader_parameter("daylight", day)
	paint.set_shader_parameter("sunset", setting)
	paint.set_shader_parameter("darkness", darkness)
	paint.set_shader_parameter("aurora", aurora)
	paint.set_shader_parameter("vapour", _vapour)
	paint.set_shader_parameter("canopy", _cover)
	paint.set_shader_parameter("height_fog", maxf(_at_height, 0.82 if _town else 0.0))


func illuminate_water(material: ShaderMaterial, frozen: bool) -> void:
	material.set_shader_parameter("sun_ray", sun_ray)
	material.set_shader_parameter("sunlight", solar_tint)
	material.set_shader_parameter("darkness", darkness)
	material.set_shader_parameter("polar", aurora)
	if not frozen:
		material.set_shader_parameter("horizon", sky_horizon)
		material.set_shader_parameter("zenith", sky_zenith)


func _sources(palette: SeasonLight, clock: float) -> void:
	var sheltered: float = clampf(_room, 0, 1)
	var after_dark: float = darkness * (1.0 - 0.44 * sheltered)
	var clear: float = day * (1.0 - after_dark)
	var sun_tint: Color = palette.key.lerp(winter.key, aurora)
	sun_tint = sun_tint.lerp(Color("fff5e3"), 0.37 * day)
	sun_tint = sun_tint.lerp(Color("ffb365"), setting * 0.41)
	var key: Color = sun_tint.lerp(moon, after_dark).lerp(Color("acc9ff"), _cover * 0.8)
	sun.light_color = key.lerp(Color("ffe3c3"), sheltered * 0.49)
	var strength: float = lerpf(palette.key_energy, winter.key_energy * polar_sun, aurora)
	sun.light_energy = lerpf(strength, 0.182, after_dark) * (1.0 + clear * 0.15)
	sun.light_energy *= 1.0 - 0.38 * sheltered - 0.34 * _cover
	var shadow: float = lerpf(palette.shadow_density, winter.shadow_density, aurora)
	sun.shadow_opacity = lerpf(shadow, 0.45, after_dark)
	sun.rotation = Vector3(-0.74 - day * 0.31 + setting * 0.19, atan2(sun_ray.x, sun_ray.z), 0)
	rim.rotation = Vector3(-0.42 - day * 0.09, fill_angle + 0.69 * smoothstep(0, 570, clock), 0)
	var fill: Color = palette.bounce.lerp(winter.bounce, aurora)
	var edge: Color = fill.lerp(Color("fff2e3"), day * 0.37).lerp(Color("96acff"), after_dark)
	rim.light_color = edge.lerp(forest_rim, _cover)
	var reflected: float = lerpf(palette.bounce_energy, winter.bounce_energy, aurora)
	rim.light_energy = lerpf(reflected, 0.126, after_dark) * (1.0 - 0.28 * sheltered)
	var env: Environment = sky.environment
	var air: Color = palette.ambient.lerp(Color("cfddfa"), day * 0.31)
	air = air.lerp(polar_sky, aurora).lerp(night_sky, after_dark)
	air = air.lerp(window_fill, _windows * 0.78)
	env.ambient_light_color = air.lerp(forest_sky, _cover * 0.93)
	var ambient: float = lerpf(palette.ambient_energy, winter.ambient_energy, aurora)
	var reflected_sky: float = _vapour * (0.16 if _season == 3 else 0.09)
	env.ambient_light_energy = (
		lerpf(ambient, 0.302, after_dark)
		* (1.0 - 0.26 * _cover + 0.055 * sheltered + 0.32 * _windows + reflected_sky)
	)
	env.glow_strength = 0.983 + _windows * 0.34
	env.glow_bloom = 0.063 + _windows * 0.072
	if PhoneGraphics.detailed:
		env.glow_bloom = 0.012 + _windows * 0.018


func _atmosphere(palette: SeasonLight) -> void:
	var env: Environment = sky.environment
	var mist: Color = palette.haze.lerp(Color("aebadd"), day * 0.48)
	mist = mist.lerp(Color("c6797c"), setting * 0.42)
	mist = mist.lerp(polar_mist, aurora)
	mist = mist.lerp(night_mist.lerp(polar_mist, 0.46 * aurora), darkness)
	mist = mist.lerp(forest_mist, _cover)
	mist = mist.lerp(window_mist, _windows)
	var density: float = (0.0084 if _town else palette.density) * (1.0 - _at_height * 0.39)
	density = lerpf(density + 0.0026 * darkness, forest_density, _cover)
	density = lerpf(density, window_density, _windows)
	var sky_light: Color = Color("ffe9e2")
	if _season == 1:
		sky_light = Color("c8b3ff")
	elif _season == 3:
		sky_light = Color("bbdcf8")
	mist = mist.lerp(sky_light, 0.53 * _vapour)
	density += _vapour * (0.0037 if _season == 3 else 0.0022)
	env.fog_light_color = mist
	env.fog_light_energy = 1.0 - 0.24 * _cover + 0.16 * _vapour
	env.fog_mode = Environment.FOG_MODE_DEPTH
	env.fog_depth_begin = 3.0 - 1.27 * _windows
	env.fog_depth_curve = lerpf(1.11, 1.82, _cover)
	env.fog_depth_end = minf(1000, 1.04 / maxf(density, 0.0001))
	env.fog_density = (0.73 + 0.055 * _cover) * smoothstep(0, 0.00104, density)
	paint.set_shader_parameter("mist", mist)
