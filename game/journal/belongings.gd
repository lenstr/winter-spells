class_name Belongings
extends RefCounted

## One ordered collection is used by the full satchel and the five pockets.
const MEDALS: Array[String] = ["mentor", "keeper", "brew", "skater", "race", "stars", "letter"]
const TITLES: Dictionary[String,String] = {
	"mentor": "Тайна лунных часов",
	"keeper": "Огни долины",
	"brew": "Северное сияние",
	"skater": "Озёрные светлячки",
	"race": "Выше шпилей",
	"stars": "Звёздная россыпь",
	"letter": "Совиная почта"
}
const SYMBOLS: Dictionary[String,String] = {
	"mentor": "yard",
	"keeper": "hut",
	"brew": "potion",
	"skater": "waves",
	"race": "wing",
	"stars": "spark",
	"letter": "letter"
}
const SEALS: Dictionary[String,String] = {
	"hall": "Большой зал", "stars": "Обсерватория", "bells": "Колокольня"
}
const STORES: Array[String] = [
	"Пекарня", "Почтовый архив", "Снежная мастерская", "Зал солнечных зеркал"
]


class Item:
	var icon: String
	var title: String
	var detail: String
	var award: bool = false


var items: Array[Item] = []
var _stamp: int = -1


func _add(symbol: String, label: String, detail: String, award: bool = false) -> void:
	var item: Item = Item.new()
	item.icon = symbol
	item.title = label
	item.detail = detail
	item.award = award
	items.append(item)


func refresh(save: Progress) -> void:
	var stamp: int = hash(
		[
			save.day,
			save.friendship,
			save.deeds.size(),
			save.rescue,
			save.reunited,
			save.heist,
			save.thicket,
			save.borrowed_broom,
			save.broom,
			save.letter,
			save.seals,
			save.medals,
			save.souvenirs,
			save.minutes.size(),
			save.cup_wins.size()
		]
	)
	if stamp == _stamp:
		return
	_stamp = stamp
	items.clear()
	_add("wand", "Волшебная палочка", "Для чар и заклинаний")
	if save.rescue == "pearl":
		_add(
			"bracelet",
			"Браслет Эммы",
			"Эмма доверила его тебе" if save.reunited else "Покажи Эмме у озера"
		)
		_add("pearl", "Жемчужина Нерея", "За спасение королевства")
	if save.friendship == "moon":
		var resting: bool = "shell" in save.deeds
		_add(
			"amulet",
			"Спящий амулет",
			"Лежит в каменной ракушке у озера" if resting else "Его разбудит голубой лунный свет"
		)
	if save.friendship in ["amulet", "dive"]:
		_add(
			"amulet",
			"Амулет воды",
			"Позволяет нырять в озеро" if save.friendship == "dive" else "Нужно показать Эмме"
		)
	if save.friendship == "rolls":
		_add("bag", "Корзинка с булочками", "Луна, звёздочка и сердечко для друзей")
		_add("ribbon", "Голубая лента", "С колокольчиком. Рыжик принёс её с озера")
	if save.friendship == "bakery" and "jars" not in save.deeds:
		var papers: int = 0
		for i: int in range(3):
			papers += int("note%d" % i in save.deeds)
		if papers:
			_add("scroll", "Записки рецепта", "Найдено %d из 3" % papers)
	match save.heist:
		"bracelet", "gallery", "chamber":
			_add("bracelet", "Браслет правды", "Подмени им браслет Эммы в покоях Нерея")
		"return":
			_add("bracelet", "Браслет Эммы", "Отнеси его Эмме")
		"done":
			_add("bracelet", "Браслет возвращён Эмме", "Проклятие снято")
	if save.borrowed_broom:
		_add("broom", "Метла Лады", "Фиолетовая · вернуть после поисков")
	if save.thicket == "return":
		_add("bag", "Шляпка гнома", "Верни её гному в чаще")
	if save.broom:
		_add("broom", "Метла факультета", "Для полётов и турниров")
	if save.letter and not "letter" in save.medals:
		_add("letter", "Письмо из совятни", "Бабочку из письма ждут в саду")
	if not save.minutes.is_empty():
		var found: int = save.minutes.size()
		_add(
			"hourglass",
			"Сбежавшие минуты",
			"Часы идут точно" if found == 7 else "Найдено %d из 7" % found
		)
	for id: int in save.souvenirs:
		_add(Pastime.ICONS[id], Pastime.GIFTS[id], STORES[id])
	for seal: String in save.seals:
		_add("crest", "Печать", SEALS[seal])
	for medal: String in MEDALS:
		if medal in save.medals:
			var symbol: String = SYMBOLS[medal]
			if medal == "skater" and School.season(save.day) == "winter":
				symbol = "snow"
			_add(symbol, TITLES[medal], "Награда за задание", true)
	if save.cup_wins:
		_add("wing", "Победы в квиддиче", "Выиграно матчей · %d" % save.cup_wins.size(), true)


static func draw_icon(page: SpellPage, icon: String, point: Vector2, extent: float) -> void:
	var illustrated: bool = icon in ["bag", "bracelet", "pearl"]
	page.icon(icon, point, extent, Color.WHITE if illustrated else page.GOLD)
