class_name SpellIndex
extends RefCounted

## The book lists learned magic first, then the way to the next lessons.


static func open(player: PlayerScreen, wanted: String = "") -> void:
	var world: Stage = player.world
	var book: Spellbook = world.spells
	var menu: SchoolMenu = player.menu
	var ahead: Array[String] = book.ahead()
	var known: Array[String] = []
	# Both rewards are cast here, so put them above the quick-slot spells.
	for id: String in Spellbook.SKY_CHARMS + Spellbook.SUMMONS + Spellbook.LESSON_CHARMS:
		if book.knows(id):
			known.append(id)
	known.append_array(book.forms())
	var total: int = Spellbook.SUMMONS.size() + Spellbook.CHARMS.size() + Spellbook.FORMS.size()
	var story: String = ""
	if wanted in Spellbook.SKY_CHARMS and not book.knows(wanted):
		story = "За разгадку в Воздушном замке можно получить «%s»." % Spellbook.TITLES[wanted]
	elif wanted in ahead:
		story = "«%s» ты пока не умеешь. Этому учат на уроке." % Spellbook.TITLES[wanted]
	elif known.is_empty():
		story = "Палочка уже слушается тебя. Новым заклинаниям учат на уроках."
	menu.open("spellbook", "Книга заклинаний", "Выучено %d из %d" % [known.size(), total], story)
	if wanted in ahead:
		_lesson(menu, world, wanted, true)
	for id: String in known:
		var note: String = Spellbook.NOTES[id]
		if world.clouds.active and id in Spellbook.SUMMONS:
			note = "Покинуть замок" if id == "griffin" else "Доступна у школы"
		if id in Spellbook.SKY_CHARMS and book.active(id):
			var seconds: int = ceili(book.left(id) * WindMagic.DURATION)
			note = "Осталось %d с · Продлить" % seconds
		menu.add(_action(id), Spellbook.TITLES[id], Spellbook.symbol(id), note)
	for id: String in ahead:
		if id != wanted:
			_lesson(menu, world, id, false)
	menu.add("close", "Закрыть", "right")


static func _action(id: String) -> String:
	if id in Spellbook.FORMS:
		return "form/" + id
	return "spell/" + id if id in Spellbook.CHARMS else id


static func _lesson(menu: SchoolMenu, world: Stage, id: String, first: bool) -> void:
	var note: String = "Пойти на урок"
	if world.depths.active:
		note = "Урок в школе · сначала вернись к озеру"
	menu.add("learn/" + id, Spellbook.TITLES[id], Spellbook.symbol(id), note, first)


static func learn(player: PlayerScreen, id: String) -> void:
	if not Spellbook.LESSONS.has(id):
		return
	if player.world.depths.active:
		var way: String = (
			"К озеру можно вернуться: пауза, «Отложить историю»"
			if player.world.depths.captive
			else "Сначала всплыви у пристани"
		)
		player.command("close")
		player.ui.toast(way, 5)
		return
	player.command(Spellbook.LESSONS[id])
