class_name ReefPanel
extends RefCounted


static func draw(page: GameOverlay, trip: LakeDive) -> void:
	var title: String = trip.trial.guide()
	if trip.rafting:
		title = trip.river.guide()
	elif not title:
		title = trip.village.guide()
	if not title and page.save.rescue in ["crabs", "shark", "return"]:
		title = MoonRescue.NEXT[page.save.rescue]
	if trip.magic.key == "coral":
		title = "Танец рыбок"
	if trip.captive:
		title = trip.captivity.objective()
	if not title:
		title = (
			"Ускорься, чтобы поплыть"
			if not page.touch_mode
			else "Сдвинь стик до края, чтобы поплыть"
		)
	var width: float = minf(
		page.size.x - 32,
		maxf(196, page.BOLD.get_string_size(title, HORIZONTAL_ALIGNMENT_LEFT, -1, 16).x + 51)
	)
	var narrow: bool = page.size.x < 565
	var walking: bool = not page.stage.traveller.destination.is_empty()
	var rect: Rect2 = Rect2(16, 86 if page.size.y > 520 else 68, width, 39)
	if not narrow and page.size.x < 816:
		if page.size.x >= 680:
			page.words(
				Rect2(73, 5, page.size.x - 315, 52),
				page.stage.traveller.location,
				18,
				page.PAPER,
				page.DISPLAY,
				HORIZONTAL_ALIGNMENT_CENTER,
				true
			)
		else:
			page.words(
				Rect2(208, 5, page.size.x - 460, 52),
				page.stage.traveller.location,
				16,
				page.PAPER,
				page.DISPLAY,
				HORIZONTAL_ALIGNMENT_CENTER,
				true
			)
	if trip.trial.chasing() and (narrow or page.size.y < 520):
		# A compact edge warning leaves the centre of the passage and
		# both characters visible even in a short two-player viewport.
		var warning_width: float = minf(122, page.size.x * 0.36)
		var label: String = "Погоня!"
		rect = Rect2(8, 68, warning_width, 32)
		page.frame(rect, Color("611c33e6"), Color("ffb473"), 15, 1, 6)
		page.words(rect.grow(-5), label, 15, page.PAPER, page.BOLD)
	elif narrow and walking:
		var usable: float = page.size.x - 222
		var place: Rect2 = Rect2(9, 77, usable, 52)
		var where: String = page.stage.traveller.location
		var wrapped: float = (
			page
			. BOLD
			. get_multiline_string_size(where, HORIZONTAL_ALIGNMENT_CENTER, usable - 12, 14)
			. y
		)
		page.frame(place, Color("082842e0"), Color("80e7ec9d"), 14, 1, 7)
		page.lines(
			place.grow_individual(-6, -maxf(0, (52 - wrapped) * 0.5), -6, 0),
			where,
			14,
			page.PAPER,
			page.BOLD,
			HORIZONTAL_ALIGNMENT_CENTER
		)
		rect = place
	elif narrow:
		rect = Rect2(15, 73, page.size.x - 30, 55)
		page.frame(rect, Color("082842e0"), Color("80e7ec9d"), 17, 1, 7)
		page.words(
			Rect2(24, 75, page.size.x - 48, 24),
			page.stage.traveller.location,
			17,
			page.MINT,
			page.DISPLAY
		)
		page.words(Rect2(24, 100, page.size.x - 48, 22), title, 14, page.PAPER, page.BOLD)
	else:
		page.frame(rect, Color("082842e0"), Color("80e7ec9d"), 20, 1, 7)
		page.icon("waves", Vector2(rect.position.x + 22, rect.get_center().y), 19, page.MINT)
		page.words(rect.grow_individual(-37, 0, -13, 0), title, 15, page.PAPER, page.BOLD)
	page.reef_info = rect
	for guard: PalacePatrol in trip.trial.guards:
		_alarm(page, guard, rect)
	for visitor: WaterResident in trip.contacts:
		var at: Vector3 = visitor.position_now() + Vector3.UP * visitor.badge_height()
		var point: Vector2 = page.stage.project(at, page.size)
		if (
			not point.is_finite()
			or not Rect2(Vector2(19, 70), page.size - Vector2(38, 140)).has_point(point)
		):
			continue
		var key: String = "reef-person/%d" % trip.locals().find(visitor)
		var marker: Rect2 = Rect2(point - Vector2.ONE * 18, Vector2.ONE * 36)
		if rect.intersects(marker):
			marker.position.y = rect.end.y + 4
		page.frame(
			marker, Color("092542e8"), page.GOLD if page.highlighted(key) else page.EDGE, 20, 1, 4
		)
		if trip.calls(visitor):
			page.words(marker, "!", 22, page.GOLD, page.DISPLAY)
		else:
			page.icon("conversation", marker.get_center(), 19, page.GOLD)
		page.hit(key, marker.grow(5))


## The ring closes at the moment the guard gives chase. The sign stays
## inside the picture, even if the guard is right behind the pupil.
static func _alarm_anchor(page: GameOverlay, actor: Skeleton3D, info: Rect2) -> Vector2:
	var skull: Transform3D = actor.get_bone_global_pose(actor.find_bone(&"head"))
	var head: Vector3 = actor.to_global(skull.origin)
	var face: Vector2 = page.stage.project(head, page.size)
	var low: Vector2 = Vector2(30, 95)
	var high: Vector2 = Vector2(page.size.x - 30, page.size.y - 115).max(low)
	if not face.is_finite():
		return Vector2(page.size.x * 0.5, high.y)
	# Scale the space for the helmet with its size on screen. When the
	# swimmer approaches a wall, put the sign beside the face if the
	# instruction strip would otherwise push the sign over the eyes.
	var side: Vector3 = page.stage.camera.global_basis.x
	var rim: Vector2 = page.stage.project(head + side * 0.65, page.size)
	var gap: float = clampf(face.distance_to(rim) + 24, 45, 122)
	var horizontal: Vector2 = Vector2.RIGHT if face.x < page.size.x / 2 else Vector2.LEFT
	var blocked: Rect2 = info.grow(24)
	for direction: Vector2 in [Vector2.UP, horizontal, -horizontal]:
		var aim: Vector2 = (face + gap * direction).clamp(low, high)
		if not blocked.has_point(aim) and aim.distance_to(face) >= gap - 1:
			return aim
	var fallback: Vector2 = (face + gap * horizontal).clamp(low, high)
	fallback.y = maxf(fallback.y, blocked.end.y)
	return fallback


static func _alarm(page: GameOverlay, guard: PalacePatrol, info: Rect2) -> void:
	var level: float = guard.suspicion()
	var searching: bool = guard.search_time > 0 and not guard.alert
	if (level < 0.03 and not searching) or guard.cooldown > 0 or not guard.glow.visible:
		return
	var at: Vector2 = _alarm_anchor(page, guard.soldier.model, info)
	var tint: Color = Color("ffb347").lerp(Color("ff4a55"), 1.0 if guard.alert else level * 0.6)
	var badge: Rect2 = Rect2(at - Vector2.ONE * 19, Vector2.ONE * 38)
	page.reef_alarm = badge
	page.frame(badge, Color("1c1330ec"), Color.TRANSPARENT, 19, 0, 5)
	if searching:
		page.words(badge, "?", 23, tint, page.DISPLAY)
		return
	var start: float = -PI / 2
	page.draw_arc(at, 17, 0, TAU, 32, Color(tint, 0.25), 4, true)
	page.draw_arc(at, 17, start, start + TAU * level, 32, tint, 4, true)
	page.words(badge, "!" if guard.alert else "?", 23, tint, page.DISPLAY)


static func battle(page: GameOverlay, trip: LakeDive) -> void:
	var arena: ReefArena = trip.mission.arena
	var round_now: ReefFight = arena.fight
	var width: float = minf(page.size.x - 26, 516)
	var mid: float = page.size.x * 0.5
	var top: Rect2 = Rect2(mid - width / 2, 16, width, 54)
	var accent: Color = Color("ffb28e") if round_now.warning else page.GOLD
	var hurt: float = round_now.hurt
	if hurt > 0:
		page.draw_rect(Rect2(Vector2.ZERO, page.size), Color(1.0, 0.12, 0.04, 0.17 * hurt))
	page.frame(top, Color("111934ec"), accent, 21, 1, 7)
	var name_size: float = minf(91, width * 0.23)
	var title: Rect2 = Rect2(top.position.x + 7, top.position.y, name_size, top.size.y)
	page.words(title, "Акула" if round_now.shark else "Крабы", 21, page.PAPER, page.DISPLAY)
	var end: float = top.end.x - 17
	var heart_size: float = minf(26, width * 0.067)
	for i: int in range(4):
		var colour: Color = Color("ff7286") if i < round_now.shield else Color("4f5c7e")
		var at: Vector2 = Vector2(end - (3.5 - i) * heart_size, top.get_center().y)
		page.icon("heart", at, heart_size * 0.89, colour)
	var x: float = title.end.x + 6
	var total: float = end - 4 * heart_size - x - 14
	var groups: int = round_now.energy.size()
	var columns: int = 6 if round_now.shark else 2
	var size: float = (total - (groups - 1) * 11) / groups
	for i: int in range(groups):
		var y: float = top.get_center().y
		var cell: float = size / columns
		for j: int in range(columns):
			var charge: Color = (
				Color("ffbd69") if i == round_now.attacker and round_now.warning else page.MINT
			)
			var fill: Color = charge if j < round_now.energy[i] else Color("435279")
			page.frame(Rect2(x + cell * j, y - 6, cell - 2, 12), fill, Color.TRANSPARENT, 3)
		if arena.picked == i and not round_now.shark:
			page.draw_line(Vector2(x, y + 12), Vector2(x + size - 2, y + 12), page.GOLD, 2, true)
		x += size + 11
	var hint: String = round_now.hint()
	var span: float = minf(
		width, page.BOLD.get_string_size(hint, HORIZONTAL_ALIGNMENT_LEFT, -1, 17).x + 42
	)
	var bar: Rect2 = Rect2(mid - span * 0.5, top.end.y + 9, span, 41)
	page.frame(bar, Color("4b202deb") if round_now.warning else Color("112345e0"), accent, 18, 1, 4)
	page.words(bar.grow_individual(-7, 0, -7, 0), hint, 17, accent, page.BOLD)
	if not page.touch_mode and not round_now.hidden:
		var aim: Vector3 = arena.aim()
		var marker: Vector2 = trip_point(page, aim)
		if marker.is_finite() and round_now.age > 0.38:
			for i: int in range(4):
				var start: float = i * PI / 2 + 0.32
				page.draw_arc(marker, 19, start, start + 0.89, 13, Color("182d47"), 4, true)
				page.draw_arc(marker, 19, start, start + 0.89, 13, accent, 2, true)
	var bottom: Rect2 = Rect2(18, page.size.y - 63, 145, 44)
	page.button("reef-retreat", bottom, "Отступить", false, "left", 15, page.BOLD)
	if page.size.x > 560:
		var option: String = (
			"Цель · A / D     Чары · F"
			if not page.save.player
			else "Стрелки · цель     Чары · Enter"
		)
		if page.controls.device >= 0:
			option = "Левый стик · цель      RT · чары"
		if page.touch_mode:
			option = "Коснись цели палочкой"
		var area: Rect2 = Rect2(page.size.x - 302, bottom.position.y, 284, 44)
		page.frame(area, Color("10213bd4"), page.EDGE, 17)
		page.words(area, option, 15, page.PAPER, page.BOLD)


static func trip_point(page: GameOverlay, at: Vector3) -> Vector2:
	if not at.is_finite():
		return Vector2.INF
	return page.stage.project(at, page.size)
