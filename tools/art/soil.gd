extends SceneTree

## Pack four seamless, linear masks into one small material texture.
## Red is short grass, green is forest loam, blue is patch density and
## inverse alpha is dry leaves. The same mip chain works in all seasons.
const SIDE: int = 512
const TARGET: String = "res://assets/effects/soil.webp"
var _dice: RandomNumberGenerator = RandomNumberGenerator.new()
var _tile: Image = Image.create(SIDE, SIDE, false, Image.FORMAT_RGBA8)


func _initialize() -> void:
	_dice.seed = 673091
	_background()
	for i: int in range(2700):
		_tuft(_point())
	for i: int in range(360):
		var centre: Vector2 = _point()
		for j: int in range(_dice.randi_range(2, 12)):
			var offset: Vector2 = Vector2.RIGHT.rotated(_angle()) * _dice.randf_range(0, 15)
			_gravel(centre + offset, 0.6 + 4.0 * pow(_dice.randf(), 4))
	for i: int in range(360):
		_needle(_point())
	for i: int in range(80):
		_leaf(_point())
	var error: Error = _tile.save_webp(TARGET, false)
	if error:
		printerr("Cannot save ", TARGET)
	quit(error)


func _noise(period: float, octaves: int) -> Image:
	var noise: FastNoiseLite = FastNoiseLite.new()
	noise.seed = _dice.randi_range(1, 2000000)
	noise.frequency = 1.0 / period
	noise.fractal_octaves = octaves
	return noise.get_seamless_image(SIDE, SIDE, false, false, 0.15)


func _background() -> void:
	var islands: Image = _noise(74, 4)
	var crumbs: Image = _noise(7.5, 3)
	for y: int in range(SIDE):
		for x: int in range(SIDE):
			var patch: float = islands.get_pixel(x, y).r - 0.5
			var grain: float = crumbs.get_pixel(x, y).r - 0.5
			var grit: float = _dice.randf_range(-0.097, 0.097)
			var turf: float = 0.49 + 0.28 * patch + 0.36 * grain + grit
			var dirt: float = 0.5 + 0.15 * patch + 0.52 * grain + grit
			_tile.set_pixel(x, y, Color(turf, dirt, 0.5 + patch, 1))


func _point() -> Vector2:
	return Vector2(_dice.randf() * SIDE, _dice.randf() * SIDE)


func _angle() -> float:
	return _dice.randf() * TAU


func _dab(centre: Vector2, axis: Vector2, span: Vector2, tint: Color, strength: float) -> void:
	var perpendicular: Vector2 = axis.orthogonal()
	var extent: Vector2 = axis.abs() * span.x + perpendicular.abs() * span.y
	var low: Vector2i = Vector2i((centre - extent).floor())
	var high: Vector2i = Vector2i((centre + extent).ceil())
	for y: int in range(low.y, high.y + 1):
		for x: int in range(low.x, high.x + 1):
			var local: Vector2 = Vector2(x, y) - centre
			var point: Vector2 = Vector2(local.dot(axis), local.dot(perpendicular)) / span
			var radius: float = point.length_squared()
			if radius >= 1:
				continue
			var u: int = posmod(x, SIDE)
			var v: int = posmod(y, SIDE)
			var old: Color = _tile.get_pixel(u, v)
			var paint: Color = old
			if tint.r >= 0:
				paint.r = tint.r
			if tint.g >= 0:
				paint.g = tint.g
			paint.a = minf(old.a, tint.a)
			var weight: float = strength * (1.0 - smoothstep(0.52, 1.0, radius))
			_tile.set_pixel(u, v, old.lerp(paint, weight))


func _tuft(at: Vector2) -> void:
	var direction: Vector2 = Vector2.RIGHT.rotated(_angle())
	_dab(at, direction, Vector2(5, 2.8), Color(0.21, -1, 0), 0.39)
	for i: int in range(4):
		var axis: Vector2 = direction.rotated(_dice.randf_range(-0.93, 0.93))
		var length: float = _dice.randf_range(1.7, 4.5)
		var centre: Vector2 = at + length * axis
		var tint: Color = Color(_dice.randf_range(0.55, 0.96), -1, 0)
		_dab(centre + Vector2.ONE, axis, Vector2(length, 1.14), Color(0.12, -1, 0), 0.66)
		_dab(centre, axis, Vector2(length, 0.98), tint, 0.86)


func _gravel(at: Vector2, size: float) -> void:
	var axis: Vector2 = Vector2.RIGHT.rotated(_angle())
	var span: Vector2 = Vector2(size, size * _dice.randf_range(0.53, 0.97))
	var diagonal: Vector2 = Vector2(0.27, 0.41) * size
	var value: float = _dice.randf_range(0.42, 0.69)
	_dab(at + diagonal, axis, span * 1.36, Color(-1, 0.09, 0), 0.82)
	_dab(at, axis, span, Color(-1, value, 0), 1.0)
	_dab(at - diagonal * 0.56, axis, span * 0.68, Color(-1, value + 0.23, 0), 0.9)


func _needle(at: Vector2) -> void:
	var axis: Vector2 = Vector2.RIGHT.rotated(_angle())
	var span: Vector2 = Vector2(_dice.randf_range(2.5, 7.3), 0.88)
	_dab(at + Vector2.ONE, axis, span * 1.12, Color(-1, 0.11, 0), 0.71)
	_dab(at, axis, span, Color(-1, 0.72, 0, 0.67), 0.86)


func _leaf(at: Vector2) -> void:
	var axis: Vector2 = Vector2.RIGHT.rotated(_angle())
	var size: float = _dice.randf_range(2.1, 5.2)
	var span: Vector2 = Vector2(size, size * 0.53)
	_dab(at + Vector2.ONE, axis, span * 1.24, Color(0.23, 0.14, 0), 0.87)
	_dab(at, axis, span, Color(0.68, 0.61, 0, _dice.randf_range(0.06, 0.44)), 1.0)
	_dab(at - axis * size * 0.28, axis, Vector2(size, 0.71), Color(0.8, 0.87, 0), 0.82)
