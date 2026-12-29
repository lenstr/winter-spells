class_name SpellSyllabus
extends RefCounted

## Pages between the timetable and an exercise. They show what is learned,
## what comes next and why a spell or a passage is still closed.
const LIST: String = "spells"


## The tutor's own page. A single spell starts at once until it is learned.
static func greet(player: PlayerScreen, course: int) -> void:
	var first: String = SpellCourse.next(player.save, course)
	if first and SpellCourse.SPELLS[course].size() == 1:
		SpellPractice.new(player, first, SpellPractice.Mode.LESSON)
	else:
		overview(player, course)


static func overview(player: PlayerScreen, course: int) -> void:
	var save: Progress = player.save
	var place: Dictionary = SpellCourse.place(course)
	player.controls.clear()
	player.world.traveller.cancel()
	var next: String = SpellCourse.next(save, course)
	var story: String = "Все чары этого курса освоены. Повторяй уроки и практикуйся, сколько захочется."
	if next:
		story = "Облики осваивают по порядку. Каждый следующий открывается после предыдущего."
		if SpellCourse.SPELLS[course].size() == 1:
			story = SpellCourse.TASKS[next]
	player.menu.open(LIST, str(place.title), str(place.teacher), story)
	for id: String in SpellCourse.SPELLS[course]:
		_entry(player.menu, save, id, id == next)
	player.menu.add("close", "В класс", "right")
	if next:
		player.menu.reset_focus("study/open/" + next)


static func _entry(menu: SchoolMenu, save: Progress, id: String, next: bool) -> void:
	var known: bool = save.knows(id)
	var note: String = "Освоено · Повторить или потренироваться"
	if next:
		note = "Начать урок"
	elif not known:
		note = "Сначала " + SpellCourse.TITLES[_before(id)].to_lower()
	menu.add(
		"study/open/" + id, SpellCourse.TITLES[id], SpellCourse.icon(id), note, next, known
	)


static func _before(id: String) -> String:
	var spells: Array[String] = SpellCourse.spells(SpellCourse.subject(id))
	return spells[maxi(0, spells.find(id) - 1)]


## Free practice of everything learned so far, reachable from the timetable.
static func gym(player: PlayerScreen) -> void:
	player.menu.open(
		"practice",
		"Свободная практика",
		"Освоенные чары",
		"Тренируйся без заданий и отметок. Ошибки ничего не отнимают.",
		"schedule"
	)
	for id: String in SpellCourse.KEYS:
		if player.save.knows(id):
			player.menu.add("study/practice/" + id, SpellCourse.TITLES[id], SpellCourse.icon(id))
	if player.menu.entries.is_empty():
		player.menu.description = "Здесь появятся освоенные чары. Начни с любого урока магии."
	player.menu.add("schedule", "Расписание", "academy")


static func card(player: PlayerScreen, id: String) -> void:
	var course: int = SpellCourse.subject(id)
	var menu: SchoolMenu = player.menu
	menu.open(
		"spell",
		SpellCourse.TITLES[id],
		str(SpellCourse.place(course).title),
		SpellCourse.USES[id],
		"study/list/%d" % course
	)
	menu.add("study/practice/" + id, "Свободная практика", SpellCourse.icon(id), "", true)
	menu.add("study/lesson/" + id, "Повторить урок", "switch")
	menu.add("study/list/%d" % course, "К списку чар", "left")


## Why something is still closed, and the way to the right classroom.
static func locked(player: PlayerScreen, id: String, title: String = "", clue: String = "") -> void:
	var course: int = SpellCourse.subject(id)
	var place: Dictionary = SpellCourse.place(course)
	var lesson: String = SpellCourse.missing(player.save, id)
	var story: String = clue + "\n\n" if clue else ""
	story += "Нужны чары «%s». " % SpellCourse.TITLES[id]
	if lesson != id:
		story += "Начни с урока «%s». " % SpellCourse.TITLES[lesson]
	var tutor: String = str(place.teacher).replace("Профессор", "профессор")
	story += "Учит %s, %s." % [tutor, SpellCourse.storey(place)]
	player.controls.clear()
	player.world.traveller.cancel()
	player.menu.open("spell-locked", title if title else SpellCourse.TITLES[id], "Пока закрыто", story)
	if player.world.target == SpellCourse.TUTORS[course]:
		player.menu.add("study/list/%d" % course, "К списку чар", "left", "", true)
	else:
		player.menu.add(
			"school/%d" % SpellCourse.PLACES[course],
			"К уроку",
			SpellCourse.icon(lesson),
			str(place.title),
			true
		)
	player.menu.add("close", "Позже", "right")


static func command(player: PlayerScreen, key: String) -> void:
	var action: String = key.get_slice("/", 1)
	var id: String = key.get_slice("/", 2)
	if action == "gym":
		gym(player)
		return
	if action == "list":
		var course: int = id.to_int()
		if course >= 0 and course < SpellCourse.SPELLS.size():
			overview(player, course)
		return
	if id == SpellCourse.POTION:
		var brewing: bool = action == "practice"
		SpellPractice.new(
			player, id, SpellPractice.Mode.PRACTICE if brewing else SpellPractice.Mode.LESSON
		)
		return
	if id not in SpellCourse.KEYS:
		return
	if not SpellCourse.available(player.save, id):
		locked(player, id)
		return
	match action:
		"open":
			if player.save.knows(id):
				card(player, id)
			else:
				SpellPractice.new(player, id, SpellPractice.Mode.LESSON)
		"lesson":
			SpellPractice.new(player, id, SpellPractice.Mode.LESSON)
		"practice":
			if player.save.knows(id):
				SpellPractice.new(player, id, SpellPractice.Mode.PRACTICE)


## Teacher, floor and the house at work. In the break the usual note returns.
static func _note(player: PlayerScreen, room: int, note: String) -> String:
	var place: Dictionary = School.campus.places[room]
	var house: int = player.world.pupils.life.house_in(room)
	if house >= 0:
		note = "сейчас «%s»" % School.info.houses[house].name
	return "%s · %s · %s" % [place.teacher, SpellCourse.storey(place), note]


## Both rows of the timetable, daily marks and lasting spells.
static func schedule(player: PlayerScreen) -> void:
	var save: Progress = player.save
	for i: int in range(SpellCourse.PLACES.size()):
		var place: Dictionary = SpellCourse.place(i)
		var next: String = SpellCourse.next(save, i)
		var status: String = "все чары освоены"
		if next:
			status = SpellCourse.TITLES[next].to_lower()
		player.menu.add(
			"school/%d" % SpellCourse.PLACES[i],
			str(place.title),
			str(place.icon),
			_note(player, SpellCourse.PLACES[i], status),
			false,
			next.is_empty()
		)
	var potions: Dictionary = School.campus.places[SpellCourse.POTIONS_PLACE]
	player.menu.add(
		"school/%d" % SpellCourse.POTIONS_PLACE,
		str(potions.title),
		str(potions.icon),
		_note(player, SpellCourse.POTIONS_PLACE, "у котла"),
		false,
		SpellCourse.POTIONS_DAILY in save.lessons
	)
	var count: int = SpellCourse.total(save)
	if count > 0:
		player.menu.add(
			"study/gym",
			"Свободная практика",
			"wand",
			"Освоено чар: %d из %d" % [count, SpellCourse.KEYS.size()]
		)
