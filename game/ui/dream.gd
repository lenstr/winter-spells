class_name DreamVeil
extends SpellPage

const SKY: Shader = preload("res://game/shaders/dream.gdshader")
const SUN: Texture2D = preload("res://assets/crests/dream-sun.svg")
const MOON: Texture2D = preload("res://assets/crests/dream-moon.svg")
const CLOUDS: Texture2D = preload("res://assets/crests/dream-clouds.svg")

var background: ColorRect
var horizon: ShaderMaterial
var time: float
var sunrise: float
var traveller: Progress


func _ready() -> void:
	super()
	background = ColorRect.new()
	background.mouse_filter = MOUSE_FILTER_IGNORE
	background.show_behind_parent = true
	horizon = ShaderMaterial.new()
	horizon.shader = SKY
	background.material = horizon
	add_child(background)
	background.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	hide()


func paint(remaining: float, player: Progress) -> void:
	visible = remaining > 0.0
	if not visible:
		return
	traveller = player
	time = SchoolSession.DREAM - remaining
	sunrise = smoothstep(SchoolSession.SUNRISE, 2.08, time)
	modulate.a = smoothstep(0, 0.72, time) * (1 - smoothstep(3.01, SchoolSession.DREAM, time))
	horizon.set_shader_parameter("sunrise", sunrise)
	horizon.set_shader_parameter("drift", time / SchoolSession.DREAM)
	horizon.set_shader_parameter("aspect", size.aspect())
	queue_redraw()


func _flash(at: Vector2, radius: float, color: Color) -> void:
	var shape: PackedVector2Array = []
	for i: int in range(8):
		var length: float = radius * (1.0 if i % 2 == 0 else 0.212)
		shape.append(at + Vector2.UP.rotated(i * TAU / 8) * length)
	draw_colored_polygon(shape, color)


func _draw() -> void:
	if not traveller:
		return
	var unit: float = minf(size.x, size.y) * 0.01
	var drift: float = time / SchoolSession.DREAM
	var wave: float = smoothstep(0, 1.22, time)
	var night: float = (
		smoothstep(0.24, 0.71, time) * (1 - smoothstep(1.21, SchoolSession.SUNRISE, time))
	)
	for i: int in range(64):
		var at: Vector2 = (
			Vector2((i * 73 + 2) % 101, (i * i * 7 + 11 * i + 3) % 87 - 4.0 * drift) * 0.01 * size
		)
		var radius: float = 1.7 if i % 8 == 0 else 0.94 if i % 3 == 0 else 0.45
		var shade: Color = Color("bcddff85") if i % 3 == 2 else Color("fff0bc")
		shade.a *= 0.94 - 0.65 * sunrise
		_flash(at, unit * radius * 0.78, shade)
	var width: float = (36 if size.x >= size.y else 52) * unit
	var orbit: Vector2 = Vector2(0.5, 0.44 - 0.10 * sunrise) * size
	var radius: float = width * 91.0 / 220.0
	draw_arc(orbit, radius, 0, TAU, 128, Color("ffdf92a8"), 1, true)
	for j: int in range(88):
		draw_circle(
			orbit + Vector2.UP.rotated(j * TAU / 88) * width * 95 / 220.0,
			width * 0.0045,
			Color("ffdf92ba"),
			true,
			-1,
			true
		)
	for i: int in range(4):
		_flash(orbit + Vector2.UP.rotated(i * PI * 0.5) * radius, width * 0.046, Color("ffefb5"))
	if night > 0:
		draw_set_transform(orbit, deg_to_rad(19) * (wave - 1))
		draw_texture_rect(
			MOON,
			Rect2(-0.5 * width * Vector2.ONE, width * Vector2.ONE),
			false,
			Color(Color.WHITE, night)
		)
		draw_set_transform(Vector2.ZERO)
	if sunrise > 0:
		var sun_width: float = width * (0.7 + 0.3 * sunrise)
		draw_texture_rect(
			SUN,
			Rect2(orbit - 0.5 * sun_width * Vector2.ONE, sun_width * Vector2.ONE),
			false,
			Color(Color.WHITE, sunrise)
		)
	var clouds: Vector2 = Vector2(
		-0.09 + 0.0472 * (drift - 0.5), 0.50 + 0.296 * (1 - wave) + 0.051 * sunrise
	)
	draw_texture_rect(CLOUDS, Rect2(clouds * size, Vector2(1.18, 0.51) * size), false)
	if sunrise <= 0:
		return
	var label_y: float = size.y * 0.54 + 2 * unit * (1 - sunrise)
	var date_area: Rect2 = Rect2(0, label_y, size.x, unit * 5.5)
	var date_tint: Color = Color(Color("ffecad"), sunrise)
	words(
		date_area,
		School.date(traveller.day),
		clampf(4.5 * unit, 19, 52),
		date_tint,
		DISPLAY,
		HORIZONTAL_ALIGNMENT_CENTER,
		true
	)
	var line_size: float = unit * 10
	for side: float in [-1.0, 1.0]:
		var start: Vector2 = date_area.get_center() + Vector2.RIGHT * side * 15 * unit
		draw_line(start, start + Vector2.RIGHT * side * line_size, Color(date_tint, 0.4 * sunrise))
	var area: Rect2 = Rect2(size.x * 0.03, label_y + 7 * unit, size.x * 0.94, 9 * unit)
	words(
		area,
		"Доброе утро, " + traveller.hero_name() + "!",
		clampf(6.7 * unit, 24, 90),
		Color(Color("fff6dd"), sunrise),
		DISPLAY,
		HORIZONTAL_ALIGNMENT_CENTER,
		true
	)
