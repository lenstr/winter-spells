class_name InventoryTray
extends RefCounted

## Persist the fraction of travel along each axis. A corner stays a corner
## after a phone rotation, after resizing a window or after the bag grows.
const KEY: String = "pockets"
const NONE: int = -4487
var bag: Belongings = Belongings.new()
var rect: Rect2
var pointer: int = NONE
var _start: Vector2
var _origin: Vector2
var _moved: bool = false
var _dragged: Vector2
var _space: Rect2


func _shown(page: GameOverlay) -> int:
	if not page.short_view():
		return mini(5, bag.items.size())
	if page.guide_area.has_area() or page.stage.depths.active or page.stage.flight.active:
		return 1
	var between: float = page.size.x - (191 if page.touch_mode else 132)
	var count: int = clampi(floori((between - 61) / 29), 1, 5)
	return mini(count, bag.items.size())


func _small_fit(page: GameOverlay) -> Rect2:
	var shown: int = _shown(page)
	var length: float = 28 + shown * 29 + (33 if bag.items.size() > shown else 0)
	var dimensions: Vector2 = Vector2(length, 42)
	var top: float = 54
	if page.reef_info.has_area() and not page.guide_area.has_area():
		top = maxf(top, page.reef_info.end.y + 4)
	var fraction: Vector2 = _dragged if pointer != NONE and _moved else page.save.tray
	_space = Rect2(6, top, page.size.x - 12 - length, maxf(0, page.size.y - 50 - top))
	return _snap(page, dimensions, fraction)


func _snap(page: GameOverlay, dimensions: Vector2, fraction: Vector2) -> Rect2:
	var requested: Vector2 = (_space.position + fraction * _space.size).round()
	var tray: Rect2 = Rect2(requested, dimensions)
	if page.marker_free(tray):
		return tray
	# Keep the saved anchor, sliding only the visible tray around the
	# nearest free edge of the compass, a thumb stick or an action.
	var best: Rect2 = Rect2(_space.position, dimensions)
	var nearest: float = INF
	var corners: PackedVector2Array = [
		_space.position,
		Vector2(_space.end.x, _space.position.y),
		Vector2(_space.position.x, _space.end.y)
	]
	var obstacles: Array[Rect2] = page.hits.values()
	obstacles.append_array(page.reserved)
	if page.touch_mode:
		obstacles.append(page.stick_area())
	if page.pop_area.has_area():
		obstacles.append(page.pop_area)
	for obstacle: Rect2 in obstacles:
		var low: Vector2 = obstacle.position - dimensions - Vector2.ONE * 4
		var high: Vector2 = obstacle.end + Vector2.ONE * 4
		for x: float in [low.x, high.x]:
			corners.append(Vector2(x, requested.y))
			if page.pop_area.has_area():
				corners.append(Vector2(x, page.pop_area.end.y + 4))
		for y: float in [low.y, high.y]:
			corners.append(Vector2(requested.x, y))
			corners.append(Vector2(_space.position.x, y))
			corners.append(Vector2(_space.end.x, y))
	for at: Vector2 in corners:
		var candidate: Rect2 = Rect2(at.clamp(_space.position, _space.end).round(), dimensions)
		var distance: float = candidate.position.distance_squared_to(requested)
		if distance < nearest and page.marker_free(candidate):
			best = candidate
			nearest = distance
	return best


func _fit(page: GameOverlay) -> Rect2:
	if page.short_view():
		return _small_fit(page)
	var single: bool = bag.items.size() == 1
	var extent: float = 40.0 if page.size.x > 600 else 35.0
	var shown: int = mini(5, bag.items.size())
	var length: float = 31 + extent * shown + (47 if bag.items.size() > shown else 0)
	if single:
		length += 147
	var dimensions: Vector2 = Vector2(minf(page.size.x - 24, length), extent + 13)
	var top: float = 76 if page.compact else 88
	var fraction: Vector2 = _dragged if pointer != NONE and _moved else page.save.tray
	var left: float = 12 + fraction.x * maxf(0, page.size.x - 24 - dimensions.x)
	# Keep the guide button above the pockets even when the path changes
	# while the tray is already pinned in a corner.
	for key: String in ["journal_card", "rail-card", "cup-invite", "guide"]:
		if key in page.hits:
			var reserved: Rect2 = page.hits[key]
			if left + dimensions.x > reserved.position.x - 8 and left < reserved.end.x + 8:
				top = maxf(top, reserved.end.y + 9)
	if page.stage.depths.active:
		top = maxf(top, 138)
	_space = Rect2(
		12, top, page.size.x - 24 - dimensions.x, maxf(0, page.size.y - 16 - top - dimensions.y)
	)
	return _snap(page, dimensions, fraction)


func draw(page: GameOverlay) -> void:
	if (
		page.save.tray.x < 0
		or page.stage.depths.battling
		or page.stage.errands.lake.active
		or page.stage.clock.current
		or page.stage.cup.playing
	):
		rect = Rect2()
		return
	bag.refresh(page.save)
	rect = _fit(page)
	var active: bool = page.highlighted(KEY) or pointer != NONE
	page.frame(
		rect, Color("101934f0"), page.GOLD if active else page.EDGE, 15, 2 if active else 1, 6
	)
	var y: float = rect.get_center().y
	for i: int in range(6):
		var spot: Vector2 = Vector2(rect.position.x + 10 + 5 * (i % 2), y - 6 + floorf(i / 2.0) * 6)
		page.draw_circle(spot, 1.26, page.GOLD)
	var shown: int = _shown(page)
	var step: float = rect.size.y - 13
	var left: float = rect.position.x + 23
	for i: int in range(shown):
		var place: Rect2 = Rect2(left + i * step, rect.position.y + 7, step - 3, step - 1)
		var piece: Belongings.Item = bag.items[i]
		page.frame(place, Color("264455") if piece.award else Color("343351"), Color("c4a07b50"), 9)
		Belongings.draw_icon(page, piece.icon, place.get_center(), step - 12)
	var x: float = left + shown * step
	var label: Rect2 = Rect2(x, y - 17, rect.end.x - x - 6, 34)
	if bag.items.size() == 1 and not page.short_view():
		page.words(label, bag.items[0].title, 14, page.PAPER, page.BOLD)
	elif bag.items.size() > shown:
		page.words(
			label,
			"+%d" % (bag.items.size() - shown),
			15 if page.short_view() else 17,
			page.GOLD,
			page.BOLD
		)
	page.hit(KEY, rect)


func start(index: int, at: Vector2) -> void:
	if pointer != NONE:
		return
	pointer = index
	_start = at
	_origin = rect.position
	_moved = false


func drag(index: int, at: Vector2) -> bool:
	if pointer != index:
		return false
	var shift: Vector2 = at - _start
	if _moved or shift.length() >= 5:
		_moved = true
		var target: Vector2 = _origin - _space.position + shift
		_dragged = (target / _space.size.max(Vector2.ONE)).clamp(Vector2.ZERO, Vector2.ONE)
	return true


func release(index: int, player: PlayerScreen) -> bool:
	if pointer != index:
		return false
	pointer = NONE
	if _moved:
		if player.save.tray.x >= 0:
			player.save.tray = _dragged
			player.context.ledger.store()
	else:
		player.command("inventory")
	return true


func cancel() -> void:
	pointer = NONE
	_moved = false
