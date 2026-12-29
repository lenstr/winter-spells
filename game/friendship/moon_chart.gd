class_name MoonChart
extends RefCounted

## A bird's-eye sketch of the lake with the present path of the light.
## North is up, the same as on the big map.


static func draw(page: SpellPage, rect: Rect2, chapter: MoonChapter) -> void:
	var garden: MoonGarden = chapter.garden()
	var marks: PackedVector2Array = [
		SchoolPaths.flat(garden.stone()),
		SchoolPaths.flat(garden.bowl()),
		SchoolPaths.flat(garden.ring().global_position)
	]
	for mirror: MoonMirror in garden.mirrors():
		marks.append(SchoolPaths.flat(mirror.global_position))
	var bounds: Rect2 = Rect2(marks[0], Vector2.ZERO)
	for at: Vector2 in marks:
		bounds = bounds.expand(at)
	bounds = bounds.grow(3)
	var unit: float = minf(rect.size.x / bounds.size.x, rect.size.y / bounds.size.y)
	var pose: Transform2D = Transform2D(
		0, Vector2.ONE * unit, 0, rect.get_center() - bounds.get_center() * unit
	)
	page.frame(rect, Color("1d2c52"), Color.TRANSPARENT, 9)
	var water: Vector2 = pose * (bounds.get_center() + Vector2(0.4, 0.2))
	page.draw_colored_polygon(
		SchoolActivity.oval(water, Vector2(12.6, 9.6) * unit), Color("2f5f97")
	)
	var beam: MoonPath.Beam = chapter.beam
	for i: int in range(beam.points.size() - 1):
		var from: Vector2 = pose * beam.points[i]
		var to: Vector2 = pose * beam.points[i + 1]
		if not rect.has_point(to):
			to = _clip(rect, from, to)
		var tint: Color = MoonChapter.WHITE
		if beam.blue() and i >= beam.tinted:
			tint = Color("7fd0ff")
		page.draw_line(from, to, Color(tint, 0.3), 5, true)
		page.draw_line(from, to, tint, 2, true)
	page.draw_arc(pose * marks[2], 5.5, 0, TAU, 24, Color("6fd2ff"), 2.4, true)
	page.icon("pearl", pose * marks[0], 19, Color.WHITE)
	page.icon("shell", pose * marks[1], 21, page.GOLD)
	for mirror: MoonMirror in garden.mirrors():
		var at: Vector2 = pose * SchoolPaths.flat(mirror.global_position)
		var yaw: float = chapter.bearing(mirror.index)
		var facing: Vector2 = Vector2(sin(yaw), cos(yaw))
		var side: Vector2 = facing.orthogonal() * 8
		page.draw_line(at - side - facing * 1.5, at + side - facing * 1.5, Color("b97a2f"), 4, true)
		page.draw_line(at - side, at + side, Color("dff3ff"), 2.4, true)


static func _clip(rect: Rect2, from: Vector2, to: Vector2) -> Vector2:
	var way: Vector2 = to - from
	var share: float = 1
	for axis: int in range(2):
		if way[axis] > 0:
			share = minf(share, (rect.end[axis] - from[axis]) / way[axis])
		elif way[axis] < 0:
			share = minf(share, (rect.position[axis] - from[axis]) / way[axis])
	return from + way * maxf(0, share)
