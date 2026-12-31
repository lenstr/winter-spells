class_name SkyPanel
extends RefCounted


static func draw(page: GameOverlay, flight: Pilot) -> void:
	var small: bool = page.size.x < 525
	var y: float = 102 if page.controls.device >= 0 else 76
	var race: AirRace = flight.race
	var short: bool = page.short_view()
	if short:
		y = 55
	var stamp: String = "broom" if flight.broom else "wing"
	if flight.stage.cup.playing:
		CupScoreboard.draw(page, flight.stage.cup, y)
	elif flight.stage.airschool.active:
		LessonPanel.draw(page)
	else:
		_caption(page, flight, y, stamp)
	if flight.landing.is_finite() and flight.voyage < -1:
		return
	var edge: float = page.size.x - 60
	var bottom: float = page.size.y - 59
	var for_use: float = page.size.y - (78 if not small else 210 if page.size.y > 470 else 160)
	if short:
		edge = page.size.x - 36
		bottom = page.size.y - 38
	for i: int in range(2):
		var key: String = "jump" if i == 0 else "cast"
		var rise: float = 61 if short else 82
		var pos: Vector2 = Vector2(edge, bottom - rise if i == 0 else bottom)
		var radius: float = 26 if short else 34
		var circle: Rect2 = Rect2(pos - Vector2.ONE * radius, Vector2.ONE * radius * 2)
		page.frame(
			circle, Color("554878") if page.controls.held(key) else page.INK, page.GOLD, 34, 1, 6
		)
		SchoolActivity.arrow(page, pos, Vector2.UP if i == 0 else Vector2.DOWN, 15.5, page.GOLD)
		page.hit(key, circle)
		page.keycap(circle, "A" if i == 0 else "RT")
	var button: Rect2 = (
		Rect2(edge - 82, bottom - 83, 44, 44) if short else Rect2(edge - 111, bottom - 26, 54, 54)
	)
	page.frame(button, page.INK, page.EDGE, 27, 1, 6)
	page.icon(stamp, button.get_center(), 30)
	page.hit("broom" if flight.broom else "griffin", button)
	page.keycap(button, "B" if flight.broom else "Y")
	var action_text: String = flight.hint()
	if flight.stage.clouds.near_island():
		_approach(page, flight.stage.clouds, short)
		action_text = ""
	if not race.active and action_text:
		var max_width: float = maxf(148, page.size.x - 328)
		var span: float = minf(page.size.x - 24, minf(252, max_width))
		if page.size.x < 515:
			span = minf(204, page.size.x - 150)
		var button_x: float = (page.size.x - span) * 0.5
		if small:
			button_x = maxf(12, button_x - 22)
		var action: Rect2 = Rect2(button_x, for_use, span, 45)
		if short:
			var width: float = minf(page.size.x - 171, 210)
			action = Rect2(97, page.size.y - 60, width, 45)
			page.frame(action, page.INK, page.GOLD, 18, 1, 6)
			page.prompt(action.grow_individual(-6, 0, -6, 0), action_text)
			page.hit("use", action)
		else:
			page.button("use", action, action_text, true, "" if small else stamp, 16)
	page.draw_stick()


static func _caption(page: GameOverlay, flight: Pilot, y: float, stamp: String) -> void:
	var race: AirRace = flight.race
	if page.short_view() and not race.active and flight.walker.destination:
		page._compass()
		return
	var width: float = minf(255, page.size.x - 144)
	if page.short_view():
		width = page.size.x - (107 if race.active else 64)
	var short: bool = page.short_view()
	var note: Rect2 = Rect2(9 if short else 14, y, width, 51 if short else 64)
	page.reserved.append(note)
	page.frame(note, page.INK, page.EDGE, 16, 1, 7)
	var x: float = note.position.x + 14
	if width > 208:
		page.icon(stamp, Vector2(x + 12, note.get_center().y), 29, page.GOLD)
		x += 37
	var heading: Rect2 = Rect2(x, y + (1 if short else 6), note.end.x - x - 12, 26)
	var title: String = (
		"Лети сквозь кольца" if short and race.active and race.elapsed < 3.2 else flight.title()
	)
	if flight.at.y >= CloudRealm.AIR and flight.broom and flight.stage.save.reunited:
		title = "В замок на грифоне"
	page.words(
		heading, title, 16 if short else 19, page.GOLD, page.DISPLAY, HORIZONTAL_ALIGNMENT_LEFT
	)
	var status: String = "Высота · %d м" % roundi(flight.altitude())
	if flight.at.y > 130:
		status = "Высота · %d / %d м" % [roundi(flight.at.y), Pilot.CEILING]
	if flight.voyage >= -1:
		status = "Осталось · %d м" % ceili(flight.landing.distance_to(flight.walker.point))
	elif race.active:
		status = (
			"Кольца · %d / %d    %d с"
			% [race.count, race.gates.size(), ceili(AirRace.LIMIT - race.elapsed)]
		)
	page.words(
		Rect2(x, y + (25 if short else 34), heading.size.x, 23),
		status,
		15,
		page.PAPER,
		page.BOLD,
		HORIZONTAL_ALIGNMENT_LEFT
	)
	if race.active:
		var turn: float = race.bearing(flight)
		var center: Vector2 = (
			Vector2(page.size.x - 49, y + 26) if short else Vector2(page.size.x - 66, y + 35)
		)
		var radius: float = 25 if short else 36
		var target: Vector3 = race.target()
		var distance: float = flight.at.distance_to(target)
		page.reserved.append(
			Rect2(center - Vector2(radius, radius), Vector2(2 * radius, 2 * radius + 23))
		)
		page.draw_circle(center, radius, page.INK)
		page.draw_arc(center, radius - 1, 0, TAU, 48, page.GOLD, 1.3, true)
		var direction: Vector2 = Vector2(-sin(turn), -cos(turn))
		SchoolActivity.arrow(
			page, center, direction, radius * 0.52, page.MINT if absf(turn) < 0.42 else page.GOLD
		)
		page.words(
			Rect2(center.x - 48, center.y + radius, 96, 23),
			"%d м" % roundi(distance),
			16,
			page.PAPER,
			page.BOLD,
			HORIZONTAL_ALIGNMENT_CENTER,
			true
		)
		var projected: Vector2 = flight.stage.project(target, page.size)
		if (
			projected.is_finite()
			and projected.y > 90
			and projected.y < page.size.y - 71
			and distance > 42
		):
			page.draw_circle(projected, 16, Color("141832b0"))
			page.words(
				Rect2(projected - Vector2(12, 13), Vector2(24, 26)),
				str(race.count + 1),
				17,
				page.GOLD,
				page.BOLD
			)
	elif flight.walker.destination:
		page._compass()


## The heading is a marker, never an action button. The rider flies into
## the illuminated arch with the same stick as in ordinary free flight.
static func _approach(page: GameOverlay, realm: CloudRealm, short: bool) -> void:
	var bearing: Vector2 = realm.bearing()
	var width: float = 226 if short or page.size.x < 560 else 276
	var left: float = (page.size.x - width) * 0.5
	var top: float = page.size.y - (60 if short else 214 if page.size.x < 560 else 86)
	var box := Rect2(left, top, width, 40)
	page.frame(box, page.INK, page.EDGE, 20, 1, 4)
	SchoolActivity.arrow(page, box.position + Vector2(23, 20), bearing.normalized(), 11, page.MINT)
	var label: String = "Лети к арке · %d м" % ceili(bearing.length())
	page.words(box.grow_individual(-33, 0, -6, 0), label, 16, page.PAPER, page.BOLD)
