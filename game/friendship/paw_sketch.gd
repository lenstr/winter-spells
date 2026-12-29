class_name PawSketch
extends RefCounted

## The same prints as on the ground, drawn for the notebook and the card.
## Shapes use a unit square with the walking direction upwards.


static func _toe(
	page: SpellPage,
	at: Vector2,
	size: float,
	color: Color,
	spot: Vector2,
	extent: Vector2,
	angle: float = 0
) -> void:
	page.draw_colored_polygon(SchoolActivity.oval(at + spot * size, extent * size, angle), color)


static func _wedge(
	page: SpellPage, at: Vector2, size: float, color: Color, points: PackedVector2Array
) -> void:
	var shape: PackedVector2Array = []
	for point: Vector2 in points:
		shape.append(at + point * size)
	page.draw_colored_polygon(shape, color)


static func draw(page: SpellPage, kind: String, at: Vector2, size: float, color: Color) -> void:
	match kind:
		"cat", "fox":
			var fox: bool = kind == "fox"
			if fox:
				_wedge(
					page,
					at,
					size,
					color,
					[Vector2(0, -0.02), Vector2(0.24, 0.3), Vector2(0, 0.24), Vector2(-0.24, 0.3)]
				)
			else:
				_toe(page, at, size, color, Vector2(0, 0.14), Vector2(0.23, 0.17))
				_toe(page, at, size, color, Vector2(-0.13, 0.24), Vector2(0.1, 0.08))
				_toe(page, at, size, color, Vector2(0.13, 0.24), Vector2(0.1, 0.08))
			for i: int in range(4):
				var side: float = i - 1.5
				var spot: Vector2 = Vector2(side * 0.2, -0.27 + 0.1 * absf(side) * absf(side) * 0.8)
				_toe(page, at, size, color, spot, Vector2(0.075, 0.115), side * 0.2)
				if fox:
					_wedge(
						page,
						at,
						size,
						color,
						[
							spot + Vector2(-0.04, -0.13),
							spot + Vector2(0, -0.27),
							spot + Vector2(0.04, -0.13)
						]
					)
		"hare":
			for side: float in [-1.0, 1.0]:
				var hind: Vector2 = Vector2(0.17 * side, -0.2)
				_toe(page, at, size, color, hind, Vector2(0.09, 0.26), side * 0.08)
			_toe(page, at, size, color, Vector2(-0.02, 0.2), Vector2(0.075, 0.09))
			_toe(page, at, size, color, Vector2(0.04, 0.42), Vector2(0.075, 0.09))
		"owl":
			for angle: float in [-0.62, 0.0, 0.62, PI]:
				var reach: float = 0.3 if angle == PI else 0.46
				var way: Vector2 = Vector2.UP.rotated(angle)
				var across: Vector2 = way.orthogonal() * 0.05
				_wedge(
					page,
					at,
					size,
					color,
					[
						-across,
						way * reach * 0.8 - across,
						way * reach,
						way * reach * 0.8 + across,
						across
					]
				)
		"hog":
			_toe(page, at, size, color, Vector2(0, 0.1), Vector2(0.17, 0.18))
			for i: int in range(5):
				var angle: float = (i - 2) * 0.52
				var spot: Vector2 = Vector2.UP.rotated(angle) * 0.32 + Vector2(0, 0.08)
				_toe(page, at, size, color, spot, Vector2(0.05, 0.12), angle)
		"ribbon":
			var wave: PackedVector2Array = []
			for i: int in range(25):
				var t: float = i / 24.0
				wave.append(at + Vector2(sin(t * TAU) * 0.09, t - 0.5) * size)
			page.draw_polyline(wave, color, maxf(2, size * 0.075), true)
