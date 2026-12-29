class_name BottlePost
extends VillageDeed

## The water has washed the addresses away. A line of each letter names the
## reader through something that can be learnt by talking to the neighbours.
class Letter:
	var clue: String
	var reader: String
	var thanks: String
	var delivered: bool = false

	func _init(name: String, line: String, answer: String) -> void:
		reader = name
		clue = line
		thanks = answer


const WRONG: Array[String] = [
	"Нет, это не про меня. Прочти строчку ещё раз. Кто из соседей такой?",
	"Красиво написано, но письмо чужое. Спроси, кто чем занят, и сразу поймёшь.",
	"Ой, чуть чужое не открылось! Поищи того, про кого эта строчка."
]
var _bag: Array[Letter] = []
var _misses: int = 0


func setup() -> void:
	key = "post"
	title = "Письма в бутылках"
	host = VillageResident.Villager.PANZIR
	_fill()


func _fill() -> void:
	_bag.clear()
	_bag.append(
		Letter.new(
			"Коралла",
			"Той, кто каждую ночь считает окна дворца",
			"Это от Янтарки! «Сестрёнка, окон сто двенадцать. Приплывай, вместе пересчитаем». Наконец-то кто-то посчитал!"
		)
	)
	_bag.append(
		Letter.new(
			"Янтарка",
			"Той, кто слышит, как поёт вода в каменной арке",
			"От Кораллы! «Твоя арка вчера пела так громко, что рыбки сбились с вальса. Спой ей в ответ». Обязательно спою!"
		)
	)
	_bag.append(
		Letter.new(
			"Невод",
			"Тому, кто засыпает на сорок третьей рыбке",
			"«Пастуху Неводу. Считай рыбок парами, тогда дойдёшь до конца раньше, чем уснёшь. Марта». Парами! Как я сам не…"
		)
	)


func left() -> int:
	var total: int = 0
	for letter: Letter in _bag:
		total += int(not letter.delivered)
	return total


func greeting() -> String:
	if active and left() == 0:
		return "Сумка пустая, а лица у всех счастливые! Вот что я называю почтой."
	if active:
		return "Осталось писем · %d. Соседи любят поболтать. Слушай внимательно, и каждый сам себя выдаст." % left()
	if done:
		return "Сестрички теперь пишут друг другу каждый день! А мне остаётся только возить. С удовольствием, хе-хе."
	return "Беда на почте! Вода смыла адреса с трёх бутылок. Осталась только первая строчка. Мне с моей скоростью неделю искать."


func offer(menu: SchoolMenu, resident: WaterResident) -> void:
	if resident == life.who(host):
		if active and left() == 0:
			menu.add("reef-v/post/report", "Все письма доставлены!", "letter", "", true)
		elif active:
			menu.add("reef-v/post/read", "Перечитать строчки", "letter", "", true)
		elif not done:
			menu.add("reef-v/post/start", "Я найду, кому письма", "letter", "", true)
		return
	if active and left() > 0:
		menu.add("reef-v/post/bag", "У меня письмо…", "letter", "", true)


func command(player: PlayerScreen, verb: String, value: String) -> void:
	var guest: WaterResident = life.dive.speaker
	if not guest:
		return
	match verb:
		"start":
			if done or active:
				return
			_fill()
			begin()
			life.speak(player, guest, _lines())
		"read":
			life.speak(player, guest, _lines())
		"report":
			if active and left() == 0:
				player.command("close")
				complete("Почта доставлена!")
		"bag":
			_choose(player, guest)
		"give":
			_give(player, guest, value.to_int())


func _lines() -> String:
	var lines: PackedStringArray = []
	for letter: Letter in _bag:
		if not letter.delivered:
			lines.append("«" + letter.clue + "»")
	return "\n".join(lines)


func _choose(player: PlayerScreen, _guest: WaterResident) -> void:
	if not active:
		return
	life.dive._page(player.menu, "Которое из них?")
	for i: int in range(_bag.size()):
		if not _bag[i].delivered:
			player.menu.add("reef-v/post/give/%d" % i, _bag[i].clue, "", "", player.menu.entries.is_empty())
	player.menu.add("close", "Я ещё подумаю", "right")


func _give(player: PlayerScreen, guest: WaterResident, index: int) -> void:
	if not active or index < 0 or index >= _bag.size() or _bag[index].delivered:
		return
	var letter: Letter = _bag[index]
	if guest.call_name != letter.reader:
		life.dive._page(player.menu, WRONG[_misses % WRONG.size()])
		_misses += 1
		player.menu.add("reef-v/post/bag", "Посмотрю ещё раз", "letter", "", true)
		player.menu.add("close", "До встречи!", "right")
		return
	letter.delivered = true
	stage.sound.play("seal", 0.5, 1.4)
	life.dive._page(player.menu, letter.thanks)
	player.menu.add(
		"close", "Письмо нашло хозяина!" if left() else "Осталось сказать Панцирю", "heart", "", true
	)


func guide() -> String:
	if left() == 0:
		return "Расскажи Панцирю, что письма доставлены"
	return "Письма · осталось %d · расспроси соседей" % left()
