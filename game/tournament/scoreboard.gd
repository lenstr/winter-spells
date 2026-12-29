class_name CupScoreboard
extends RefCounted


static func draw(page: GameOverlay, cup: HouseCup, y: float) -> void:
	var fixture: CupMatch = cup.playing
	var id: int = cup.rider
	var seat: CupMatch.Rider = fixture.riders[id]
	var seeker: bool = CupMatch.role(id) == CupMatch.Position.SEEKER
	var carrying: bool = fixture.carrier == id
	var target: Vector3 = fixture.balls[3] if seeker else fixture.balls[0]
	if carrying:
		target = fixture.aim(id)
	var task: String = "Ловец · Снитч" if seeker else "Охотник · Квоффл"
	if carrying:
		task = "Охотник · Кольцо"
	var delta: float = target.y - seat.position.y - 1
	var height: String = ""
	if absf(delta) >= 1.8:
		height = " · Выше" if delta > 0 else " · Ниже"
	var order: String = "%s · %d м%s" % [task, roundi(seat.position.distance_to(target)), height]
	if seat.slowed > 0:
		order = "Удар бладжера · Медленнее!"
	var short: bool = page.short_view()
	var width: float = minf(510, page.size.x - (14 if short else 24))
	var board: Rect2 = Rect2((page.size.x - width) * 0.5, y, width, 51 if short else 72)
	page.reserved.append(board)
	page.frame(board, page.INK, page.EDGE, 16, 1, 7)
	banner(page, fixture, board, CupMatch.team(id))
	var colour: Color = page.PAPER
	if short and page.duration > 0 and page.message:
		var label: String = str(School.house(fixture.houses[CupMatch.team(id)]).name)
		order = page.message.trim_prefix(label + " · ")
		colour = page.GOLD
	var line: Rect2 = Rect2(board.position.x + 5, y + (26 if short else 40), width - 10, 23)
	page.words(line, order, 14 if short else 16, colour, page.BOLD)
	pointer(page, cup.stadium.to_global(target), seeker or carrying, board.end.y)


static func pointer(page: GameOverlay, target: Vector3, gold: bool, top: float) -> void:
	var camera: Camera3D = page.stage.camera
	var point: Vector2 = page.stage.project(target, page.size)
	var center: Vector2 = page.size * 0.5
	var arrow: Vector2
	if not point.is_finite():
		arrow = Vector2.LEFT if camera.to_local(target).x < 0 else Vector2.RIGHT
		point = center + arrow * page.size.x
	else:
		arrow = (point - center).normalized()
	var limit: Vector2 = Vector2(page.size.x - 36, maxf(top + 30, page.size.y - 128))
	if page.short_view():
		limit = Vector2(page.size.x - 26, maxf(top + 22, page.size.y - 145))
	var marker: Vector2 = point.clamp(Vector2(26 if page.short_view() else 36, top + 21), limit)
	page.reserved.append(Rect2(marker - Vector2.ONE * 21, Vector2.ONE * 42))
	var tint: Color = page.GOLD if gold else Color("ff674e")
	if not marker.is_equal_approx(point):
		page.draw_circle(marker, 21, page.INK)
		page.draw_arc(marker, 20, 0, TAU, 32, tint, 1.7, true)
		SchoolActivity.arrow(page, marker, arrow, 11, tint)
	else:
		var radius: float = clampf(
			150 / maxf(1, camera.global_position.distance_to(target)), 16, 41
		)
		for index: int in range(4):
			var angle: float = index * PI * 0.5 - 0.42
			page.draw_arc(marker, radius, angle, angle + 0.84, 12, Color("3b1937a8"), 4, true)
			page.draw_arc(marker, radius, angle, angle + 0.84, 12, tint, 2, true)


static func banner(page: SpellPage, fixture: CupMatch, board: Rect2, own: int = -1) -> void:
	var width: float = board.size.x
	var y: float = board.position.y
	var mid: float = board.get_center().x
	var narrow: bool = width < 380
	var short: bool = board.size.y < 56
	var span: float = 74 if short else 82 if narrow else 111
	var label: Rect2 = Rect2(mid - span * 0.5, y + 2, span, 26 if short else 38)
	if not fixture.empty() or fixture.finished():
		page.words(
			label,
			"%d : %d" % [fixture.score[0], fixture.score[1]],
			21 if short else 25,
			page.GOLD,
			page.DISPLAY
		)
	else:
		page.icon("broom", label.get_center(), 26, page.GOLD)
	for side: int in range(2):
		var home: bool = side == 0
		var team: String = fixture.houses[side]
		var header: Rect2 = Rect2(
			board.position.x if home else label.end.x,
			y + 3,
			(width - span) * 0.5,
			25 if short else 35
		)
		var gap: float = 18 if short else 25
		var shield: float = header.position.x + gap if home else header.end.x - gap
		page.icon(
			team, Vector2(shield, y + (16 if short else 23)), 18 if short else 24, Color.WHITE, true
		)
		var inset: float = 31 if short else 43
		var nameplate: Rect2 = header.grow_individual(
			-inset if home else 0.0, 0, 0.0 if home else -inset, 0
		)
		if nameplate.size.x > 61:
			var ink: Color = page.MINT if own == side else page.PAPER
			page.words(
				nameplate,
				str(School.house(team).name),
				13 if short else 15 if narrow else 18,
				ink,
				page.BOLD
			)
