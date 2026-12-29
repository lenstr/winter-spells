class_name RouteHud
extends RefCounted

## Each viewport paints its own trail in logical pixels. Walk the existing
## polyline without asking the planner for a second route or moving its cursor.
const STEP: float = 1.65
const REACH: float = 14.0
const OUTLINE: Color = Color("1b193de6")
const AMBER: Color = Color("ffb044")
const LIGHT: Color = Color("fff3a7")

var marks: PackedVector2Array = []
var edge: Vector2 = Vector2.INF
var _direction: Vector2
var _radius: float
var _popup: Rect2


func clear() -> void:
	marks.clear()
	edge = Vector2.INF


func paint(page: GameOverlay) -> void:
	var walker: Traveller = page.stage.traveller
	if walker.destination.is_empty() or page.spells.open:
		return
	_popup = page.popup()
	_radius = clampf(minf(page.size.x, page.size.y) * 0.029, 12.0, 18.0)
	var first: Vector2 = _first_leg(walker)
	if first.is_zero_approx():
		return
	_direction = _bearing(page.stage.camera, first)
	# When the route doubles back, arrows beyond the first corner would
	# invite the pupil to keep walking in the wrong direction.
	if page.stage.depths.below:
		# The reef already has a 3D trail including the bubble lifts.
		if page.stage.depths.ride.active or page.stage.depths.trial.caught > 0:
			return
		if _direction.y < 0.28:
			return
	elif _direction.y < 0.28 and not walker.route.is_empty():
		_trail(page, walker)
	if marks.is_empty():
		_pointer(page)


func _first_leg(walker: Traveller) -> Vector2:
	for corner: Vector2 in walker.route:
		if walker.point.distance_squared_to(corner) > 0.04:
			return walker.point.direction_to(corner)
	return walker.point.direction_to(walker.goal)


## Use the view itself, including a turned camera on a rotating staircase.
## A steep uphill segment must point up even if the camera is below the treads.
func _bearing(lens: Camera3D, heading: Vector2) -> Vector2:
	var right: Vector2 = SchoolPaths.flat(lens.global_basis.x).normalized()
	var back: Vector2 = Vector2(-right.y, right.x)
	return Vector2(heading.dot(right), heading.dot(back)).normalized()


func _trail(page: GameOverlay, walker: Traveller) -> void:
	var start: Vector2 = walker.point
	var covered: float = 0
	var mask: int = walker.secret_mask
	var limit: int = 5 if page.compact else 7
	for corner: Vector2 in walker.route:
		var length: float = start.distance_to(corner)
		if length < 0.01:
			continue
		var heading: Vector2 = start.direction_to(corner)
		var direction: Vector2 = _bearing(page.stage.camera, heading)
		# Anchor the marks to each turn. The pupil walks across them even
		# while holding the guide control, instead of pushing them ahead.
		var along: float = fposmod(length - 0.24, STEP)
		while along <= length and covered + along <= REACH:
			var at: Vector2 = start + heading * along
			mask = walker.paths.settle(at, mask)
			if covered + along >= 0.94:
				var spot: Vector3 = _spot(page, at, direction, mask, covered + along)
				if not marks.is_empty() and not page.stage.sees(spot):
					return
				_mark(page, spot, direction, covered + along)
				if marks.size() >= limit:
					return
			along += STEP
		covered += length
		if covered >= REACH:
			return
		mask = walker.paths.settle(corner, mask)
		start = corner


## A straight row would run up the pupil's back on a narrow view. Trace the
## nearest metres slightly to one side, only on the same walkable floor.
func _spot(
	page: GameOverlay, at: Vector2, direction: Vector2, mask: int, distance: float
) -> Vector3:
	var walker: Traveller = page.stage.traveller
	var floor_y: float = walker.paths.sole_height(at, mask)
	# On a landscape phone the action button can hide the entire foreground.
	var lift: float = 0.5 if page.size.y < 440 else 0.12
	var lead: float = smoothstep(0.44, 0.96, -direction.y) * (1 - smoothstep(3, 10, distance))
	if lead > 0.05:
		var right: Vector2 = SchoolPaths.flat(page.stage.camera.global_basis.x).normalized()
		var offset: float = (0.66 if page.compact else 0.39) * lead
		if page.stage.context.ledger.duo and walker.save.player == 1:
			offset = -offset
		var candidate: Vector2 = at + right * offset
		if walker.paths.can_step(candidate, mask):
			var height: float = walker.paths.sole_height(candidate, mask)
			if absf(height - floor_y) < 0.24:
				return Vector3(candidate.x, height + lift, candidate.y)
	return Vector3(at.x, floor_y + lift, at.y)


func _free(page: GameOverlay, at: Vector2, radius: float) -> bool:
	var box: Rect2 = Rect2(at - Vector2.ONE * radius, Vector2.ONE * radius * 2)
	if not page.marker_free(box) or _popup.intersects(box):
		return false
	for mark: Vector2 in marks:
		if at.distance_squared_to(mark) < pow(radius * 1.9, 2):
			return false
	return true


func _mark(page: GameOverlay, world: Vector3, direction: Vector2, distance: float) -> void:
	var at: Vector2 = page.stage.project(world, page.size)
	if not at.is_finite():
		return
	var radius: float = maxf(9.0, _radius * lerpf(1.0, 0.54, smoothstep(1.0, REACH, distance)))
	# On a low screen the interaction prompt occupies nearly a quarter
	# of the view. Keep the centre line visible just above its upper edge.
	if page.compact and page.hits.has("use"):
		var prompt: Rect2 = page.hits["use"]
		if prompt.grow(radius + 3).has_point(at):
			at.y = prompt.position.y - radius - 5
	if not _free(page, at, radius + 3):
		return
	marks.append(at)
	var pulse: float = 0.5 + 0.5 * cos(distance * 1.35 - page.stage.time * 4.8)
	_chevron(page, at, direction, radius, pulse)


## Keep an actionable bearing when the next step is behind the camera,
## too close to project, or covered by the touch controls at the bottom.
func _pointer(page: GameOverlay) -> void:
	var radius: float = _radius + 6
	var half: Vector2 = page.size * 0.5
	var reach: Vector2 = half - Vector2(radius + 14, radius + 62)
	reach.y = maxf(0, reach.y)
	var scale: float = 1.0 / maxf(0.01, maxf(absf(_direction.x), absf(_direction.y)))
	var offset: Vector2 = _direction * reach * scale
	var side: Vector2 = _direction.orthogonal() * radius
	for factor: float in [1.0, 0.78, 0.56, 0.34, 0.12]:
		var centre: Vector2 = half + offset * factor
		# A touch stick or the jump button can overlap the centre line
		# on small displays. Slide along the edge without changing course.
		for shift: float in [0.0, 1.0, -1.0]:
			var at: Vector2 = centre + side * shift
			if not _free(page, at, radius + 2):
				continue
			edge = at
			page.draw_circle(at, radius + 1.5, OUTLINE)
			page.draw_circle(at, radius, Color("143658"))
			page.draw_arc(at, radius, 0, TAU, 44, page.GOLD, 1.6, true)
			_chevron(page, at, _direction, radius * 0.65, 1.0)
			return


func _chevron(page: GameOverlay, at: Vector2, direction: Vector2, radius: float, pulse: float) -> void:
	var side: Vector2 = direction.orthogonal() * radius
	var back: Vector2 = at - direction * radius * 0.44
	var tip: Vector2 = at + direction * radius * 0.56
	var points: PackedVector2Array = [back - side, tip, back + side]
	var thick: float = radius * 0.48
	page.draw_polyline(points, OUTLINE, thick + 3.5, true)
	page.draw_polyline(points, AMBER.lerp(LIGHT, pulse), thick, true)
	page.draw_polyline(points, Color.WHITE, thick * 0.25, true)
