class_name GameOverlay
extends SpellPage

var stage: Stage
var reticle: WandReticle = WandReticle.new()
var dream: DreamVeil = DreamVeil.new()
var spells: SpellBar = SpellBar.new()
var pockets: InventoryTray = InventoryTray.new()
var portrait: HeroMedallion = HeroMedallion.new()
var save: Progress
var controls: Controls
var message: String = ""
var duration: float = 0
var bedtime: float = 0
var _was_night: bool = false
var _show_notice: bool = false
var _paint_time: float = 0
var _last_action: String = ""
var _notice: Rect2
var pop_area: Rect2
var reserved: Array[Rect2] = []
var action: String = ""
var touch_mode: bool = false
var buddy: PartnerBadge = PartnerBadge.new()
var touch_origin: Vector2 = Vector2.ZERO
var touch_active: bool = false
var aim_label: String = "Сияние"
var guide_area: Rect2
var route_hud: RouteHud = RouteHud.new()
var reef_info: Rect2
var reef_alarm: Rect2
var compact: bool = false
var task_title: String = "Тайна лунных часов"
var task_text: String = ""
var detail: String = ""
var activity: String = ""


func setup(world: Stage) -> void:
	add_child(portrait)
	add_child(dream)
	stage = world
	_was_night = stage.context.night()
	save = world.save
	controls = stage.traveller.controls
	touch_mode = DisplayServer.is_touchscreen_available()


func toast(label: String, seconds: float = 3.2) -> void:
	message = label
	duration = seconds


func update_reminder(delta: float, playing: bool) -> void:
	var night: bool = stage.context.night()
	if not night:
		bedtime = 0
	elif not _was_night:
		bedtime = 7
	elif _show_notice:
		bedtime = maxf(0, bedtime - delta)
	_was_night = night
	_show_notice = playing and bedtime > 0 and not stage.depths.battling


func _sleep_badge() -> void:
	var area: Rect2 = _notice
	if not area.has_area():
		var top: float = 78
		if stage.traveller.destination and size.x < 495:
			top = 139
		elif size.y > 420:
			top = 132 if size.x < 565 else 163
		if stage.clock.current or stage.errands.lake.active:
			top = 130
		area = Rect2((size.x - 160) / 2, top, 160, 40)
	var rise: float = 1.0 - smoothstep(0, 0.42, 7.0 - bedtime)
	area.position.y += 6 * rise
	frame(area, Color("202e56f5"), Color("eac77bc6"), 22, 1, 7)
	frame(area.grow(-4), Color.TRANSPARENT, Color("ffd07460"), 20)
	icon("sleep", Vector2(area.position.x + 25, area.get_center().y), 22)
	words(area.grow_individual(-33, 0, -8, 0), "Пора спать", 21, PAPER, DISPLAY)


func tick(delta: float) -> void:
	dream.paint(stage.context.slumber(), save)
	duration = maxf(0, duration - delta)
	if duration == 0:
		message = ""
	if (
		PhoneGraphics.enabled
		and not stage.assembly
		and not stage.in_dialogue()
		and not stage.clock.current
		and not stage.flight.active
		and not stage.depths.active
		and stage.traveller.destination.is_empty()
	):
		_paint_time += delta
		if (
			_paint_time < 0.05
			and _last_action == action
			and not touch_active
			and not reticle.target
		):
			return
		_paint_time = 0
		_last_action = action
	queue_redraw()


func _draw() -> void:
	begin()
	buddy.clear()
	reef_info = Rect2()
	reef_alarm = Rect2()
	guide_area = Rect2()
	route_hud.clear()
	pop_area = Rect2()
	reserved.clear()
	if not stage or dream.visible or stage.assembly or stage.in_dialogue() or stage.depths.battling:
		portrait.hide()
	if not stage or dream.visible:
		return
	compact = size.x < 1050 or size.y < 530
	if stage.finale.active:
		portrait.hide()
		NorthernStar.epilogue(self, stage.finale)
		return
	if stage.depths.staged:
		portrait.hide()
		ArrestScreen.draw(self, stage.depths.arrest)
		return
	if stage.assembly:
		SortingPanel.draw(self, stage.assembly)
	elif not stage.in_dialogue():
		reticle.paint(self)
		_notice = Rect2()
		_game()
		if _show_notice:
			_sleep_badge()
	pop_area = popup()
	if pop_area.has_area():
		frame(pop_area, Color("151731ed"), EDGE, 20, 1, 8)
		var margin: float = (pop_area.size.y - _message_height(pop_area.size.x)) * 0.5
		var inner: Rect2 = pop_area.grow_individual(-12, -margin, -12, 0)
		lines(inner, message, _message_size(), PAPER, BOLD, HORIZONTAL_ALIGNMENT_CENTER)
	if not stage.assembly and not stage.in_dialogue():
		pockets.draw(self)
	if (
		not stage.assembly
		and not stage.in_dialogue()
		and not stage.depths.battling
		and not stage.clock.current
		and not stage.errands.lake.active
	):
		buddy.paint(self, pop_area)


## Where the current message appears, or an empty rectangle.
func popup() -> Rect2:
	if (
		stage.in_dialogue()
		or stage.depths.battling
		or _show_notice
		or duration <= 0
		or (short_view() and stage.cup.playing)
		or (short_view() and stage.flight.race.active and stage.flight.race.elapsed < 3.2)
		or (stage.clock.current and stage.clock.current.lifted)
	):
		return Rect2()
	var width: float = minf(
		size.x - 32,
		maxf(210, TEXT.get_string_size(message, HORIZONTAL_ALIGNMENT_LEFT, -1, 17).x + 30)
	)
	var y: float = size.y * 0.17 if size.y > 580 else size.y * 0.24
	# Keep the quest toast beside the compass on a landscape phone.
	if stage.traveller.destination and size.y <= 420 and size.x >= 500 and not stage.depths.active:
		width = minf(width, size.x - 258)
		return Rect2(14, 76, width, maxf(41, _message_height(width) + 15))
	if stage.depths.below:
		y = 146 if size.y > 520 else size.y - 150
		if stage.traveller.destination and size.x < 816:
			y = 193 if size.y > 520 else size.y - 141
	if stage.clock.current:
		y = size.y - 158
	if stage.flight.active:
		y = 161 if size.y > 540 else 76
		if stage.cup.playing:
			y = 188 if controls.device >= 0 else 156
	var height: float = _message_height(width)
	var box_height: float = maxf(41, height + 15)
	if (
		short_view()
		and not stage.depths.active
		and not stage.flight.active
		and not stage.clock.current
	):
		y = 52
		box_height = maxf(32, height + 9)
	if stage.airschool.active:
		y = LessonPanel.area(self).end.y + 8
	return Rect2((size.x - width) / 2, y, width, box_height)


func _message_size() -> int:
	return 15 if size.x < 565 else 17


func _message_height(width: float) -> float:
	return (
		BOLD
		. get_multiline_string_size(
			message, HORIZONTAL_ALIGNMENT_CENTER, width - 24, _message_size()
		)
		. y
	)


func _toolbar() -> void:
	var mobile: bool = size.x < 565
	var narrow: bool = size.x < 816 or stage.clock.current != null
	var options: Array[String] = [
		"calendar", "schedule", "inventory", "map", "journal", "sound", "pause"
	]
	var symbols: Array[String] = [
		(
			"sleep"
			if stage.context.night()
			else ("snow" if stage.traveller.season == "winter" else stage.traveller.season)
		),
		"academy",
		"satchel",
		"map",
		"journal",
		"muted" if save.muted else "sound",
		"pause"
	]
	var words_list: Array[String] = [School.date(save.day), "Уроки", "Инвентарь", "", "", "", ""]
	if stage.clouds.active or stage.spire.towers.active or stage.hours.active:
		var map_key: String = "cloud-map" if stage.clouds.active else "crown-map"
		if stage.hours.active:
			map_key = "hour-map"
		options.assign([map_key, "spellbook", "inventory", "sound", "pause"])
		symbols.assign(["map", "spellbook", "satchel", "muted" if save.muted else "sound", "pause"])
		words_list.assign(["", "", "", "", ""])
		narrow = true
	if stage.depths.below:
		options.assign(["inventory", "journal", "sound", "reef-exit", "pause"])
		symbols.assign(["satchel", "journal", "muted" if save.muted else "sound", "waves", "pause"])
		words_list.assign(["", "", "", "", ""])
		narrow = true
	if stage.depths.captive or (stage.depths.rafting and save.river_step not in ["brewed", "surfaced"]):
		options.erase("reef-exit")
		symbols.erase("waves")
	if stage.cup.playing or stage.cup.stands.seated:
		options.assign(["sound", "pause"])
		symbols.assign(["muted" if save.muted else "sound", "pause"])
		words_list.assign(["", ""])
		narrow = true
	var small: bool = short_view()
	var reserve: float = 76 if small else 105
	var cell: float = (
		minf(46.0, (size.x - reserve) / options.size()) if mobile else 42.0 if narrow else 47.0
	)
	var widths: Array[float] = []
	var width: float = 10
	for i: int in range(options.size()):
		var amount: float = cell
		if not narrow and i < 3:
			amount += School.integer([96, 54, 93][i])
		width += amount
		widths.append(amount)
	var y: float = 7 if small else 14
	var h: float = 40 if small else 43 if compact else 51
	var x: float = size.x - width - y
	frame(Rect2(x, y, width, h), Color("161d35ed"), Color("e2be887d"), 15, 1, 8)
	x += 5
	for i: int in range(options.size()):
		var key: String = options[i]
		var area: Rect2 = Rect2(x, y, widths[i], h)
		if highlighted(key):
			frame(area.grow(-3), Color("ffffff19"), EDGE, 9)
		var accent: Color = GOLD if i < 3 and not stage.cup.playing else PAPER
		var label: String = "" if narrow else words_list[i]
		icon(
			symbols[i],
			Vector2(area.get_center().x if label.is_empty() else x + 21, y + h / 2),
			minf(cell * 0.62, 21),
			accent
		)
		if not label.is_empty():
			words(
				area.grow_individual(-39, 0, -5, 0),
				label,
				15,
				accent,
				BOLD,
				HORIZONTAL_ALIGNMENT_LEFT
			)
		hit(key, area)
		x += widths[i]
	var face: Rect2 = (
		Rect2(7, 6, 43, 43)
		if small
		else Rect2(14, 12, 53 if compact else 64, 53 if compact else 64)
	)
	frame(face, Color("29142b"), Color.TRANSPARENT, 36, 0, 6)
	portrait.present(face, save)
	hit("hero", face)
	var gap: float = size.x - width - face.end.x - 37
	var available: float = clampf(gap - 110 if gap > 178 else gap, 0, 180)
	var label: Rect2 = Rect2(face.end.x + 10, 15, available, 26)
	var space: float = size.x - width - 27
	if available > 70:
		words(
			label,
			shorten(save.hero_name(), DISPLAY, 21, available),
			21,
			PAPER,
			DISPLAY,
			HORIZONTAL_ALIGNMENT_LEFT,
			true
		)
		if not small:
			icon("star8", Vector2(label.position.x + 7, 51), 15, GOLD)
			words(
				Rect2(label.position.x + 19, 40, available - 19, 24),
				"%d / 9" % save.caught.size(),
				15,
				GOLD,
				BOLD,
				HORIZONTAL_ALIGNMENT_LEFT,
				true
			)
	else:
		label = Rect2()
	var room_x: float = label.end.x + 10 if label.has_area() else face.end.x + 10
	var room: Rect2 = Rect2(room_x, 15, space - room_x, 42)
	if _show_notice:
		if room.size.x >= 142:
			_notice = Rect2(room.get_center() - Vector2(76, 21), Vector2(152, 42))
	elif (
		room.size.x >= 88
		and not stage.clock.current
		and not stage.cup.playing
		and not stage.depths.active
	):
		var location: String = stage.traveller.location
		if stage.cup.stands.seated and room.size.x < 212:
			location = str(School.house(save.house).name)
		words(
			room,
			shorten(location, DISPLAY, 20, room.size.x),
			20,
			PAPER,
			DISPLAY,
			HORIZONTAL_ALIGNMENT_CENTER,
			true
		)
	if controls.device >= 0 and small:
		var number: Rect2 = Rect2(face.end - Vector2(12, 17), Vector2(19, 19))
		frame(number, INK, GOLD, 8)
		words(number, str(controls.device + 1), 13, GOLD, BOLD)
	elif controls.device >= 0:
		words(
			Rect2(7, face.end.y + 1, 130, 21),
			"Геймпад %d" % (controls.device + 1),
			13,
			GOLD,
			BOLD,
			HORIZONTAL_ALIGNMENT_CENTER,
			true
		)


func _game() -> void:
	if stage.clouds.in_transit():
		return
	spells.layout(self)
	if stage.depths.battling:
		ReefPanel.battle(self, stage.depths)
		return
	_toolbar()
	if stage.cup.stands.seated:
		_spectator()
		return
	if stage.flight.active:
		SkyPanel.draw(self, stage.flight)
		return
	if stage.errands.lake.active:
		stage.errands.lake.paint(self)
		_actions()
		return
	if stage.clock.current:
		ClockPanel.draw(self, stage.clock.current)
		_actions()
		return
	var mobile: bool = size.x < 565
	if stage.hours.active:
		if not stage.traveller.destination and (size.y > 420 or stage.hours.games.active):
			var width: float = minf(261, size.x - 28)
			var info := Rect2(14, 81 if size.y > 420 else 53, width, 39)
			var icon: String = "spellbook" if stage.hours.reading.visible else "hourglass"
			button("hour-map", info, stage.hours.progress(), false, icon, 14)
	elif stage.spire.towers.active:
		if not stage.traveller.destination and size.y > 420:
			var info := Rect2(14, 81, 183, 42)
			button("map", info, stage.spire.towers.progress(), false, "star8", 15)
	elif stage.clouds.active:
		var post: SkyPost = stage.clouds.court.post
		if post.race >= 0:
			var title: String = "Забег" if post.gate == 0 else "%d с" % ceili(post.left)
			button("cloud-end", Rect2(14, 81, 96, 42), title, false, "cross", 15)
		elif not stage.traveller.destination and size.y > 420:
			var info := Rect2(14, 81, 168, 42)
			button("map", info, stage.clouds.caption(), false, "star8", 15)
	elif stage.depths.active:
		if stage.depths.depth < 1:
			return
		ReefPanel.draw(self, stage.depths)
	elif stage.airschool.active:
		LessonPanel.draw(self)
	elif mobile and size.y > 420:
		var usable: float = size.x - 28
		if stage.traveller.destination:
			usable -= 219
		if usable >= 72:
			var at: Rect2 = Rect2(14, 79, usable, 42)
			var active_name: String = (
				stage.traveller.location if not stage.traveller.destination else task_title
			)
			var story: Array[String] = stage.friends.status()
			var headline: String = story[1] if story else task_title
			frame(at, Color("141832d9"), EDGE, 13, 1, 6)
			if usable > 220:
				words(
					Rect2(24, 79, usable * 0.49 - 11, 42),
					shorten(active_name, DISPLAY, 16, usable * 0.48 - 10),
					16,
					PAPER,
					DISPLAY
				)
				var score: Rect2 = Rect2(14 + usable * 0.5, 79, usable * 0.5 - 9, 42)
				words(score, shorten(headline, BOLD, 13, score.size.x), 13, GOLD, BOLD)
			else:
				words(
					at.grow(-6), shorten(active_name, DISPLAY, 15, usable - 12), 15, GOLD, DISPLAY
				)
			hit("friend-notes" if story else "journal_card", at)
	elif not mobile and size.y > 420:
		var at: Rect2 = Rect2(17, 103 if controls.device >= 0 else 86, 226, 61)
		frame(at, Color("141832d9"), EDGE, 13, 1, 8)
		var on_pitch: bool = stage.cup.available()
		var trip: Array[String] = stage.rail.status()
		var symbol: String = "broom" if on_pitch else "crest"
		var story: Array[String] = stage.friends.status()
		var heading: String = task_title
		if trip:
			symbol = "express"
			heading = trip[0]
		elif on_pitch:
			heading = "Кубок факультетов"
		elif story:
			symbol = "heart"
			heading = story[0]
		icon(symbol, Vector2(42, at.get_center().y), 25)
		words(
			Rect2(63, at.position.y + 6, 173, 26),
			heading,
			18,
			GOLD,
			DISPLAY,
			HORIZONTAL_ALIGNMENT_LEFT
		)
		var label: String = task_text if task_text else "Печати замка · %d / 3" % save.seals.size()
		if on_pitch:
			label = "Выбери роль на поле"
		elif trip:
			label = trip[1]
		elif story:
			label = story[1]
		words(
			Rect2(63, at.position.y + 31, 169, 22),
			label,
			14,
			PAPER,
			TEXT,
			HORIZONTAL_ALIGNMENT_LEFT
		)
		var page: String = "friend-notes" if story else "journal_card"
		hit("rail-card" if trip else ("cup-invite" if on_pitch else page), at)
	if not stage.traveller.destination.is_empty():
		_compass()
	var school: bool = not (stage.depths.active or stage.clouds.active or stage.spire.towers.active or stage.hours.active)
	if school:
		stage.friends.paint(self)
	if action and not spells.open:
		_interact(mobile)
	if activity:
		var banner: Rect2 = Rect2((size.x - 300) * 0.5, 75, 300, 42)
		frame(banner, INK, EDGE, 17)
		words(banner, activity, 18, GOLD, BOLD)
	if not stage.rail.seated() and not stage.rail.visit.touring():
		_actions()
	spells.paint(self)
	if school:
		_markers()
	route_hud.paint(self)


func _spectator() -> void:
	var fixture: CupMatch = stage.cup.stands.fixture
	var small: bool = short_view()
	var width: float = minf(440, size.x - 26)
	var top: float = 58 if small else 81
	if fixture:
		var board: Rect2 = Rect2((size.x - width) / 2, top, width, 34 if small else 46)
		frame(board, INK, EDGE, 15, 1, 6)
		CupScoreboard.banner(self, fixture, board, fixture.houses.find(save.house))
		if fixture.finished():
			words(
				Rect2(0, board.end.y + 3, size.x, 25),
				"Матч окончен",
				16,
				GOLD,
				BOLD,
				HORIZONTAL_ALIGNMENT_CENTER,
				true
			)
	var bottom: float = size.y - (53 if small else 72)
	var leave: Rect2 = Rect2(size.x * 0.5 - 86, bottom, 172, 43)
	frame(leave, INK, GOLD if highlighted("use") else EDGE, 20, 1, 5)
	var key: String = "Enter" if save.player else "F"
	if controls.device >= 0:
		key = "X"
	var prefix: String = "" if touch_mode and controls.device < 0 else key + " · "
	words(leave, prefix + "Встать", 16, PAPER, BOLD)
	hit("use", leave)
	var cheer: Rect2 = Rect2(size.x - 62, bottom, 44, 44)
	frame(cheer, INK, GOLD, 22, 1, 6)
	icon(save.house, cheer.get_center(), 27, Color.WHITE, true)
	hit("cast", cheer)
	keycap(cheer, "RT")


## The upper edge of the action prompt. Story controls stay above it.
func prompt_top() -> float:
	var top: float = size.y - 97
	if short_view():
		top = size.y - 62
	elif size.x < 565:
		top = size.y - (230 if size.y >= 500 else 55)
	if spells.area.has_area() and not short_view():
		top = minf(top, spells.area.position.y - 51)
	return top


func _interact(mobile: bool) -> void:
	var finger: bool = touch_mode and controls.device < 0
	if (
		stage.depths.below
		and action == "Всплыть"
		and (reef_alarm.has_area() or stage.depths.trial.chasing() or (size.y < 500 and finger))
	):
		# The surface control remains on the toolbar and the use key
		# stays active. Do not cover the avatar with a duplicate prompt.
		return
	var left: float = 16.0
	var right: float = size.x - 16.0
	var top: float = prompt_top()
	if not mobile or size.y < 500:
		left = 144.0 if touch_mode else 22.0
		right = size.x - 121
		if short_view():
			left = 98 if touch_mode else 9
			right = size.x - 86
	if size.y < 445 and stage.playroom.near_toys():
		# Keep low toys accessible on a sideways phone.
		top = maxf(top, size.y - 50)
	var label: String = action
	if finger and label.begins_with("Поговорить · "):
		label = label.trim_prefix("Поговорить · ")
	var padding: float = 28.0 if finger else 68.0
	var desired: float = BOLD.get_string_size(label, HORIZONTAL_ALIGNMENT_LEFT, -1, 16).x + padding
	if right - left < 48:
		return
	var span: float = minf(right - left, maxf(166, desired))
	var x: float = clampf((size.x - span) * 0.5, left, right - span)
	if stage.depths.below and size.y < 500:
		# In landscape the swim camera can come close to the back wall.
		# Leave the centre clear when there is room beside the wand.
		top = size.y - 53
		if size.x * 0.5 + 32 + span < right:
			x = right - span
	var area: Rect2 = spells.clear(Rect2(x, top, span, 45))
	frame(area, Color("10162ff0"), EDGE, 20, 1, 7)
	var caption: Rect2 = area.grow_individual(-10, 0, -10, 0)
	if not finger:
		var binding: String = "X" if controls.device >= 0 else "Enter" if save.player else "F"
		var key: Rect2 = Rect2(
			area.position + Vector2(6, 7), Vector2(38 if binding == "Enter" else 30, 31)
		)
		frame(key, Color("ffc86e"), GOLD, 8)
		words(key, binding, 13 if binding == "Enter" else 16, DARK, BOLD)
		caption = caption.grow_individual(-key.size.x, 0, 0, 0)
	prompt(caption, label)
	hit("use", area)


func prompt(caption: Rect2, label: String) -> void:
	var size_now: int = 14 if short_view() else 15
	var preferred: float = BOLD.get_string_size(label, HORIZONTAL_ALIGNMENT_LEFT, -1, size_now).x
	if preferred > caption.size.x * 1.1:
		for point: int in [size_now, 13, 12]:
			var layout: Vector2 = BOLD.get_multiline_string_size(
				label, HORIZONTAL_ALIGNMENT_CENTER, caption.size.x, point
			)
			if layout.y <= caption.size.y - 2 and layout.x <= caption.size.x + 1:
				var at: Rect2 = caption
				at.position.y += (caption.size.y - layout.y) * 0.5
				lines(at, label, point, PAPER, BOLD, HORIZONTAL_ALIGNMENT_CENTER)
				return
		label = shorten(label, BOLD, 12, caption.size.x)
		size_now = 12
	words(caption, label, size_now, PAPER, BOLD)


func marker_free(rect: Rect2) -> bool:
	if not Rect2(Vector2.ZERO, size).encloses(rect):
		return false
	if touch_mode and stick_area().intersects(rect):
		return false
	if pop_area.intersects(rect):
		return false
	for zone: Rect2 in reserved:
		if rect.intersects(zone):
			return false
	for hitbox: Rect2 in hits.values():
		if rect.intersects(hitbox):
			return false
	return true


func _markers() -> void:
	var lens: Camera3D = stage.camera
	stage.playroom.reserve_toys(self)
	for i: int in stage.reachable:
		var actor: SchoolActor = stage.people[i]
		if not actor.visible or actor.position.distance_to(stage.traveller.hero.position) > 8.5:
			continue
		var point: Vector3 = actor.position + Vector3.UP * (actor.scale.y * 1.94 + 0.19)
		if lens.is_position_behind(point):
			continue
		var pos: Vector2 = stage.project(point, size)
		if pos.y < 74 or pos.y > size.y - 80:
			continue
		var label: String = "person/%d" % i
		var rect: Rect2 = Rect2(pos - Vector2.ONE * 17, Vector2.ONE * 34)
		if not marker_free(rect.grow(6)):
			continue
		frame(rect, Color("151b37e8"), GOLD if highlighted(label) else EDGE, 18, 1, 5)
		if (i == 14 and save.chime.is_empty()) or i == stage.friends.target():
			words(rect, "!", 23, GOLD, DISPLAY)
		else:
			icon("conversation", pos, 18, GOLD)
		hit(label, rect.grow(6))
	_overheard()
	if stage.forest.nearest:
		var actor: Centaur = stage.forest.nearest
		var point: Vector3 = actor.piece.global_position + Vector3.UP * 3.13
		var pos: Vector2 = stage.project(point, size)
		if not lens.is_position_behind(point) and pos.y > 71 and pos.y < size.y - 75:
			var rect: Rect2 = Rect2(pos - Vector2.ONE * 19, Vector2.ONE * 38)
			if not marker_free(rect.grow(5)):
				return
			frame(rect, Color("141832ee"), GOLD if highlighted("glade") else EDGE, 20, 1, 6)
			icon("wand" if actor.index >= 3 else "conversation", pos, 21, GOLD)
			hit("glade", rect.grow(5))
	if stage.locals.nearest and stage.locals.nearest.actor:
		var guest: Neighbour = stage.locals.nearest
		var point: Vector3 = (
			guest.actor.global_position + Vector3.UP * (guest.post.stature * 2.15 + 0.12)
		)
		var pos: Vector2 = stage.project(point, size)
		if not lens.is_position_behind(point) and pos.y > 71 and pos.y < size.y - 74:
			var rect: Rect2 = Rect2(pos - Vector2.ONE * 17, Vector2.ONE * 34)
			if not marker_free(rect.grow(6)):
				return
			frame(rect, Color("141832ee"), GOLD if highlighted("use") else EDGE, 18, 1, 6)
			icon("conversation", pos, 19, GOLD)
			hit("talk_near", rect.grow(6))


## A remark from a conversation of other pupils. It never covers a control.
func _overheard() -> void:
	var pupils: Classmates = stage.pupils
	if pupils.remark_weight < 0.05 or pupils.remark.is_empty():
		return
	var at: Vector3 = pupils.remark_at
	if stage.camera.is_position_behind(at):
		return
	var pos: Vector2 = stage.project(at, size)
	var limit: float = minf(236, size.x * 0.42)
	var text: Vector2 = TEXT.get_multiline_string_size(
		pupils.remark, HORIZONTAL_ALIGNMENT_CENTER, limit, 13
	)
	var area: Rect2 = Rect2(pos - Vector2(text.x * 0.5 + 11, text.y + 52), text + Vector2(22, 12))
	if not marker_free(area):
		return
	# A few steps of transparency share their painted corners in the cache.
	var opacity: float = snappedf(pupils.remark_weight, 0.25)
	frame(area, Color(PAPER, 0.93 * opacity), Color(EDGE, opacity), 11, 1, 4)
	lines(
		area.grow_individual(-11, -6, -11, -6),
		pupils.remark,
		13,
		Color(DARK, opacity),
		TEXT,
		HORIZONTAL_ALIGNMENT_CENTER
	)


func short_view() -> bool:
	return size.x < 500 and size.y < 500


func stick_radius() -> float:
	return 40 if short_view() else 57


func stick_area() -> Rect2:
	var centre: Vector2 = Vector2(52, size.y - 52) if short_view() else Vector2(85, size.y - 91)
	var radius: Vector2 = Vector2.ONE * stick_radius()
	return Rect2(centre - radius, radius * 2)


func draw_stick() -> void:
	if not touch_mode:
		return
	var centre: Vector2 = touch_origin if touch_active else stick_area().get_center()
	var radius: float = stick_radius()
	draw_circle(centre, radius, Color("13173866"))
	draw_arc(centre, radius, 0, TAU, 48, Color("ffe1ad99"), 1.5, true)
	draw_circle(centre + controls.stick * radius * 0.68, radius * 0.405, Color("f7d58ba8"))


func _short_compass(walker: Traveller) -> void:
	var span: float = minf(196, size.x - 110)
	var y: float = 54
	if duration > 0 and not message.is_empty() and not _show_notice and not stage.depths.active:
		y += 35
	var margin: float = 7
	if y + 43 > size.y - 177 and not stage.depths.below and not stage.flight.active:
		margin = 55
		span = minf(span, size.x - margin - 7)
	var rect: Rect2 = Rect2(size.x - span - margin, y, span, 43)
	frame(rect, Color("141832ed"), EDGE, 15, 1, 6)
	guide_area = rect
	hit("guide", rect)
	var centre: Vector2 = rect.position + Vector2(22, 21.5)
	var turn: Vector2 = walker.goal if walker.route.is_empty() else walker.route[0]
	var arrow: Vector2 = walker.point.direction_to(turn).rotated(walker.yaw)
	draw_circle(centre, 15, Color("183752"))
	draw_arc(centre, 15, 0, TAU, 32, GOLD, 1, true)
	SchoolActivity.arrow(self, centre, arrow, 10, GOLD)
	var distance: Rect2 = Rect2(rect.position + Vector2(44, 0), Vector2(span - 83, 22))
	words(distance, "%d м" % ceili(walker.remaining()), 16, PAPER, BOLD, HORIZONTAL_ALIGNMENT_LEFT)
	var title: Rect2 = Rect2(rect.position + Vector2(44, 20), Vector2(span - 83, 20))
	words(
		title,
		shorten(walker.goal_name, TEXT, 13, title.size.x),
		13,
		GOLD,
		TEXT,
		HORIZONTAL_ALIGNMENT_LEFT
	)
	var cancel: Rect2 = Rect2(rect.end - Vector2(40, 43), Vector2(40, 43))
	icon("cross", cancel.get_center(), 16)
	hit("cancel_route", cancel)


func _compass() -> void:
	var walker: Traveller = stage.traveller
	if short_view():
		_short_compass(walker)
		return
	var small: bool = size.x < 565 and stage.depths.below
	var span: float = 190 if small else 216
	var rect: Rect2 = Rect2(size.x - span - (10 if small else 16), 76 if compact else 89, span, 57)
	frame(rect, Color("141832e9"), EDGE, 17, 1, 7)
	guide_area = rect
	hit("guide", rect)
	if stage.depths.below:
		var follow_area: Rect2 = Rect2(rect.end.x - 140, rect.end.y + 5, 140, 38)
		frame(follow_area, Color("ffcc7c"), GOLD, 16)
		var guide: String = (
			"Плыть · держи" if touch_mode else controls.guide_key(save.player) + " · Плыть"
		)
		words(follow_area, guide, 16, DARK, BOLD)
		hit("guide", rect.expand(follow_area.end))
	var center: Vector2 = rect.position + Vector2(30, 28.5)
	draw_circle(center, 22, Color("183752"))
	draw_arc(center, 22, 0, TAU, 48, GOLD, 1.3, true)
	var turn: Vector2 = walker.goal if walker.route.is_empty() else walker.route[0]
	var arrow: Vector2 = walker.point.direction_to(turn).rotated(walker.yaw)
	var side: Vector2 = Vector2(arrow.y, -arrow.x)
	draw_colored_polygon(
		PackedVector2Array(
			[
				center + arrow * 17,
				center - arrow * 12 + side * 9,
				center - arrow * 6,
				center - arrow * 12 - side * 9
			]
		),
		GOLD
	)
	words(
		Rect2(rect.position + Vector2(60, 4), Vector2(span - 96, 25)),
		"%d м" % ceili(walker.remaining()),
		18,
		PAPER,
		BOLD,
		HORIZONTAL_ALIGNMENT_LEFT
	)
	words(
		Rect2(rect.position + Vector2(60, 28), Vector2(span - 96, 20)),
		walker.goal_name,
		14,
		GOLD,
		TEXT,
		HORIZONTAL_ALIGNMENT_LEFT
	)
	icon("cross", Vector2(rect.end.x - 19, rect.get_center().y), 17)
	hit("cancel_route", Rect2(rect.end - Vector2(37, 56), Vector2(37, 56)))


func action_at(point: Vector2) -> String:
	if hits.has(InventoryTray.KEY) and pockets.rect.has_point(point):
		return InventoryTray.KEY
	if hits.has("cancel_route") and hits["cancel_route"].has_point(point):
		return "cancel_route"
	return super.action_at(point)


func keycap(area: Rect2, label: String) -> void:
	if controls.device < 0 or size.x < 420 or size.y < 414:
		return
	var width: float = 28 if label.length() > 1 else 21
	var badge: Rect2 = Rect2(area.end - Vector2(width - 3, 16), Vector2(width, 20))
	frame(badge, Color("14172e"), GOLD, 7, 1, 3)
	words(badge, label, 13, GOLD, BOLD)


func _actions() -> void:
	var small: bool = short_view()
	var origin: Vector2 = size - (Vector2(45, 45) if small else Vector2(68, 69))
	var radius: float = 32 if small else 43
	var primary: Rect2 = Rect2(origin - Vector2.ONE * radius, Vector2.ONE * radius * 2)
	frame(primary, Color("1a2045e9"), GOLD, radius, 1, 8)
	draw_arc(origin, radius - 6, 0, TAU, 64, Color("f7c77884"), 1.1, true)
	icon("wand", origin, radius - 2, GOLD)
	hit("cast", primary)
	keycap(primary, "RT")
	if not compact:
		words(
			Rect2(primary.position.x - 141, origin.y - 16, 130, 32),
			aim_label,
			21,
			PAPER,
			DISPLAY,
			HORIZONTAL_ALIGNMENT_RIGHT,
			true
		)
	if not stage.clock.current and not stage.depths.active:
		_jump(origin, small)
	draw_stick()


func _jump(origin: Vector2, small: bool) -> void:
	var offset: Vector2 = Vector2(28, -82)
	if small:
		offset = Vector2(16, -63)
	elif spells.raised:
		# The dock takes the row above the wand on a narrow phone.
		offset = Vector2(-72, 14)
	var extent: Vector2 = Vector2.ONE * (41 if small else 44)
	var rect: Rect2 = Rect2(origin + offset - extent * 0.5, extent)
	var walker: Traveller = stage.traveller
	var waiting: bool = walker.air_time > 0 or walker.swimming > 0.1
	var border: Color = GOLD if highlighted("jump") else EDGE
	if waiting:
		border = Color("90889185")
	frame(rect, Color("161e36e9"), border, 23)
	var wings: bool = walker.form == "eagle" and not walker.area & SchoolPaths.INSIDE
	icon("wing" if wings else "jump", rect.get_center(), 21, Color("dcd6cc72") if waiting else PAPER)
	# A touch on an unavailable action must not become a wand cast.
	hit("unavailable/jump" if waiting else "jump", rect)
	keycap(rect, "A")
