class_name AwardJournal
extends RefCounted


## Each entry carries the very same action used by the map. Separate stories
## never advance the seven lights or consume their reward slots.
static func open(player: PlayerScreen) -> void:
	var menu: SchoolMenu = player.menu
	var save: Progress = player.save
	var world: Stage = player.world
	menu.open(
		"journal",
		"Дневник заданий",
		"Награды · %d / %d" % [save.medals.size(), Belongings.MEDALS.size()]
	)
	menu.meta["lights"] = save.medals.duplicate()
	if world.depths.below:
		MoonRescue.journal(menu, save)
		if world.depths.away:
			menu.add("reef-postpone", "Отложить историю", "waves", "Вернуться к озеру")
		else:
			world.depths.village.journal(menu)
			menu.add("reef-exit", "Всплыть", "waves", "К месту погружения")
		menu.add("inventory", "Инвентарь", "satchel")
		return
	if save.has_all():
		menu.add("finale", "Семь огней · Посмотреть финал", "star8", "", true)
	MoonRescue.journal(menu, save)
	if save.reunited:
		menu.add("cloud-letter", "Воздушный замок", "wing", "Секрет Эммы · " + world.clouds.caption())
	world.thicket.journal(menu)
	world.fox.journal(menu)
	world.forest.journal(menu)
	world.friends.journal(menu)
	if save.chime:
		world.chime.journal(menu)
	_seals(player)
	if not world.friends.present():
		var date: String = School.date(FriendshipStory.DECEMBER)
		menu.add("calendar/emma", "Браслет дружбы", "heart", date + " · Эмма у Лунного озера")
	_lights(player)
	if not save.chime:
		world.chime.journal(menu)
	var sky: String = (
		"Ночное небо открыто в меню" if "brew" in save.medals else "Сварите зелье в доме лесничего"
	)
	_entry(player, "brew", "to/brew", sky)
	_fishing(player)
	_race(player)
	var gathered: int = save.caught.size()
	var hint: String = (
		"Звёзды во дворе · 9 / 9"
		if gathered == 9
		else "Звёзды · %d / 9 · Показать ближайшую" % gathered
	)
	_entry(player, "stars", "stars", hint)
	_post(player)
	menu.add("inventory", "Инвентарь", "satchel")
	menu.add("map", "Карта и маршруты", "map")


static func _entry(player: PlayerScreen, key: String, action: String, note: String) -> void:
	var icon: String = Belongings.SYMBOLS[key]
	if key == "skater" and School.season(player.save.day) == "winter":
		icon = "snow"
	var completed: bool = key in player.save.medals
	var label: String = "Выполнено · " + note if completed else note
	player.menu.add(action, Belongings.TITLES[key], icon, label, false, completed)


static func _seals(player: PlayerScreen) -> void:
	var next: String = player.world.clock.next_seal()
	var save: Progress = player.save
	var note: String = "Печати · %d / 3" % save.seals.size()
	if next != "yard":
		note += " · " + Belongings.SEALS[next]
	elif "mentor" not in save.medals:
		note = "Заберите награду у Эстель во дворе"
	elif save.record > 0:
		note += " · Рекорд " + AirRace.clock(save.record)
	_entry(player, "mentor", "to/" + next, note)


static func _lights(player: PlayerScreen) -> void:
	var save: Progress = player.save
	var site: String = player.world.errands.destination()
	var note: String = "Поговорите с Руном у хижины"
	if save.errands or "keeper" in save.medals:
		note = "Маяки · %d / 3" % save.beacons.size()
		if site != "hut":
			note += " · " + str(player.context.paths.site(site).get("title", ""))
		elif "keeper" not in save.medals:
			note = "Вернитесь к лесничему"
	_entry(player, "keeper", "to/" + site, note)


static func _fishing(player: PlayerScreen) -> void:
	var save: Progress = player.save
	var note: String = "Поговорите с Тимом на пристани"
	if School.season(save.day) == "winter":
		note = "Поговорите с Тимом на льду"
	if save.lake_best > 0:
		note = "Рекорд · " + AirRace.clock(save.lake_best)
		if "skater" not in save.medals:
			note += " · Тим ждёт у озера"
	_entry(player, "skater", "to/lake", note)


static func _race(player: PlayerScreen) -> void:
	var save: Progress = player.save
	var griffin: String = "Сумраке" if save.player else "Инее"
	var note: String = "Взлетите на %s и начните гонку" % griffin
	if not save.knows("griffin"):
		note = "Сначала пройдите урок ветра на грифоне"
	if save.race_best > 0:
		note = "Лучший полёт · " + AirRace.clock(save.race_best)
	_entry(player, "race", "air_race", note)


static func _post(player: PlayerScreen) -> void:
	var save: Progress = player.save
	var note: String = "Заберите письмо в совятне"
	if "letter" in save.medals:
		note = "Лунная роза распустилась"
	elif save.letter:
		note = "Проведите бабочку к лунной розе"
	_entry(player, "letter", "to/garden" if save.letter else "to/owls", note)


static func lights(page: SchoolMenu, centre: Vector2, step: float, medals: Array) -> void:
	var span: float = step * 3.59
	for side: int in [-1, 1]:
		var inner: Vector2 = centre + Vector2.RIGHT * span * side
		var outer: Vector2 = inner + Vector2.RIGHT * step * 0.68 * side
		page.draw_line(inner, outer, Color("d4a3699e"), 1.0, true)
		SchoolActivity.badge(page, outer, 3.8, page.GOLD)
	for i: int in range(7):
		var spot: Vector2 = centre + Vector2((i - 3) * step, 0)
		var lit: bool = Belongings.MEDALS[i] in medals
		if lit:
			page.draw_circle(spot, step * 0.46, Color("febe7020"))
		page.icon("star8", spot, step * 0.72, page.GOLD if lit else Color("697699"))
