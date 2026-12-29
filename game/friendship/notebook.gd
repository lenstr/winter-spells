class_name FriendNotebook
extends SchoolActivity

## What is already known, what to do next and, only on request, one more
## hint at a time.
const PRINTS: Array[String] = ["cat", "fox", "hare", "owl", "hog"]
const ANIMALS: Array[String] = ["Кот", "Лиса", "Заяц", "Сова", "Ёжик"]
var _story: FriendshipStory
var _save: Progress


func _init(player: PlayerScreen) -> void:
	_story = player.world.friends
	_save = player.save
	player.controls.clear()
	player.menu.open("friend-notes", FriendshipStory.TITLE, _chapter(), "", "")
	player.menu.activity = self
	player.menu.reset_focus("friend-guide")
	player.sound.play("pages", 0.6)


func _index() -> int:
	var stage: String = _story.task()
	var all: Array = FriendshipStory.TEXT.chapters
	for i: int in range(all.size()):
		if all[i].stage == stage:
			return i
	return all.size()


func _chapter() -> String:
	var all: Array = FriendshipStory.TEXT.chapters
	return "Глава %d из %d" % [mini(_index() + 1, all.size()), all.size()]


func hints() -> Array:
	return FriendshipStory.TEXT.steps[_story.step()].hints


func choose(player: PlayerScreen, key: String) -> bool:
	if key != "friend-hint":
		return false
	var step: String = _story.step()
	var count: int = _story.opened.get(step, 0)
	if count < hints().size():
		_story.opened[step] = count + 1
		player.sound.play("star", 0.5, 1.1 + count * 0.1)
	if count + 1 >= hints().size():
		player.menu.focus_action("friend-guide")
	return true


func paint(page: SchoolMenu) -> void:
	var area: Rect2 = sheet(page, Vector2(700, 520))
	var short: bool = page.size.y < 500
	var chapters: Array = FriendshipStory.TEXT.chapters
	var now: int = _index()
	var step: float = minf(area.size.x / chapters.size(), 92)
	var y: float = area.position.y + (15 if short else 24)
	var left: float = area.get_center().x - step * (chapters.size() - 1) * 0.5
	var right: float = left + step * (chapters.size() - 1)
	page.draw_line(Vector2(left, y), Vector2(right, y), Color("d4a3695e"), 2, true)
	for i: int in range(chapters.size()):
		var at: Vector2 = Vector2(left + step * i, y)
		var radius: float = 14 if short else 22
		var edge: Color = page.MINT if i < now else page.GOLD if i == now else Color("697699")
		page.draw_circle(at, radius, Color("1b2442"))
		page.draw_arc(at, radius, 0, TAU, 40, edge, 2.4 if i == now else 1.4, true)
		page.icon(str(chapters[i].icon) if i <= now else "star8", at, radius * 1.15, edge)
	y += 20 if short else 34
	var row: float = 38 if short else 48
	var foot: float = area.end.y - row
	var body: Rect2 = Rect2(area.position.x, y, area.size.x, foot - y - 8)
	_body(page, body, short)
	var both: float = (area.size.x - 8) * 0.5
	var known: int = _story.opened.get(_story.step(), 0)
	var spent: bool = known >= hints().size()
	if spent:
		page.button(
			"friend-guide", Rect2(area.position.x, foot, area.size.x, row), "В путь", true, "right"
		)
		return
	page.button("friend-hint", Rect2(area.position.x, foot, both, row), "Подсказка", false, "bulb")
	page.button(
		"friend-guide", Rect2(area.position.x + both + 8, foot, both, row), "В путь", true, "right"
	)


func _body(page: SchoolMenu, rect: Rect2, short: bool) -> void:
	var point: float = 14 if short or rect.size.x < 420 else 17
	var title: Rect2 = Rect2(rect.position, Vector2(rect.size.x, 24 if short else 32))
	page.words(title, _story.brief(), 18 if short else 23, page.GOLD, page.DISPLAY)
	var y: float = title.end.y + 4
	var known: int = _story.opened.get(_story.step(), 0)
	var tall: PackedFloat32Array = []
	for i: int in range(known):
		var text: String = hints()[i]
		var extent: Vector2 = page.TEXT.get_multiline_string_size(
			text, HORIZONTAL_ALIGNMENT_LEFT, rect.size.x - 30, int(point)
		)
		tall.append(extent.y + 4)
	var shown: Rect2 = Rect2(rect.position.x, y, rect.size.x, 0)
	# On a low screen an opened hint matters more than the pictures.
	if known == 0 or y + 104 + tall[known - 1] < rect.end.y:
		match _story.step():
			"asked", "song":
				y = _verse(page, shown, point, short)
			"paw0", "paw1", "paw2":
				shown.size.y = 70 if short else 96
				y = _tracks(page, shown, short)
			"notes", "jars":
				y = _papers(page, shown, point)
	var first: int = 0
	var room: float = 0
	for i: int in range(known - 1, -1, -1):
		room += tall[i]
		if y + room > rect.end.y + 2:
			first = mini(i + 1, known - 1)
			break
	for i: int in range(first, known):
		var text: String = hints()[i]
		page.icon("bulb", Vector2(rect.position.x + 11, y + point * 0.7), 16, page.GOLD)
		page.lines(Rect2(rect.position.x + 28, y, rect.size.x - 30, tall[i]), text, point)
		y += tall[i]


func _verse(page: SchoolMenu, rect: Rect2, point: float, short: bool) -> float:
	var y: float = rect.position.y
	for line: String in FriendshipStory.TEXT.song.lines:
		page.words(Rect2(rect.position.x, y, rect.size.x, point * 1.4), line, point, page.PAPER)
		y += point * (1.25 if short else 1.42)
	return y + 6


func _tracks(page: SchoolMenu, rect: Rect2, short: bool) -> float:
	var step: float = rect.size.x / PRINTS.size()
	for i: int in range(PRINTS.size()):
		var plate: Rect2 = Rect2(
			rect.position + Vector2(step * i, 0), Vector2(step - 5, rect.size.y)
		)
		page.frame(plate, Color("e8dfc6") if i else Color("ffe3a4"), page.EDGE, 10)
		PawSketch.draw(
			page,
			PRINTS[i],
			plate.get_center() - Vector2(0, 8),
			minf(plate.size.x * 0.72, plate.size.y * 0.6),
			Color("2b4f80")
		)
		page.words(
			Rect2(plate.position.x, plate.end.y - (17 if short else 22), plate.size.x, 16),
			ANIMALS[i],
			12 if short else 14,
			Color("5a2f22"),
			page.BOLD
		)
	return rect.end.y + 8


func _papers(page: SchoolMenu, rect: Rect2, point: float) -> float:
	var y: float = rect.position.y
	for i: int in range(3):
		var found: bool = _story.bakery.done("note%d" % i)
		var text: String = "Эта записка ещё где-то в пекарне"
		if found:
			text = _story.bakery.riddle.notes[i].text
		var mark: Vector2 = Vector2(rect.position.x + 11, y + point * 0.7)
		page.icon("scroll", mark, 17, page.GOLD if found else Color("697699"))
		y += page.lines(
			Rect2(rect.position.x + 28, y, rect.size.x - 30, 60),
			text,
			point,
			page.PAPER if found else Color("9aa6c4")
		)
		y += 3
	return y + 4
