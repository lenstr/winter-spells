class_name SkyPost
extends Node3D

## The post office is always open. A traveller can find a letter before
## hearing the story, deliver in any order and pick up a route later.
const GUARD: int = 12
const VILLAGER: int = 14
const LETTER: int = 22
const END: int = 28
const SENTRIES: Array[Vector3] = [Vector3(-3.35, 0, -31), Vector3(3.35, 0, -31)]
const NAMES: Array[String] = [
	"Лира", "Ирис", "Леон", "Элиза", "Тимьян", "Булан", "Майя", "Арден"
]
const TRADES: Array[String] = [
	"Скрипачка", "Портниха", "Звездочёт", "Хранительница книг",
	"Садовник", "Пекарь", "Тренер западного луга", "Тренер восточного поля"
]
const MODELS: Array[int] = [8, 3, 1, 0, 2, 4, 6, 7]
const COLOURS: Array[Color] = [
	Color("6cc6ff"), Color("ff73b2"), Color("ffc84b"), Color("bb8aff"),
	Color("5fe2bc"), Color("ff915c"), Color("ff8fc9"), Color("68ddf7")
]
const PLACES: Array[String] = [
	"Галерея змеев", "Органный зал", "Зал парусов",
	"Зал небесного свода", "Луг колокольчиков", "Поле звёзд"
]
const NOTES: Array[String] = [
	"Жду ноты из соседнего королевства. Без них наш оркестр играет одну и ту же колыбельную. Я уже засыпаю на ходу…",
	"Шью парадные попоны для стражей. Сколько делать прорезей под крылья? Мерки мне выслали вчера.",
	"Звёзды поменялись местами! Жду карту неба от сестры. Она наблюдает их с самой высокой башни.",
	"Кто-то вынул последнюю страницу из моей любимой книги. Автор обещал прислать новую концовку.",
	"У нас на лугу распускаются колокольчики. Правда, пока без звука. Жду семена поющей травы.",
	"Мне обещали прислать рецепт булочек, лёгких как облако. А мои пока падают сквозь облака!"
]
const THANKS: Array[String] = [
	"Ты слышишь? Ветер подхватил мелодию! Теперь я смогу разбудить весь двор в день праздника.",
	"Две прорези и маленькая дырочка для хвоста! Вот что я забыла. Спасибо за мерки!",
	"Ага, это не звёзды сдвинулись. Я держал карту вверх ногами. Спасибо тебе!",
	"Оказывается, дракон просто искал, кому почитать на ночь! Побуду сегодня его слушательницей.",
	"Посею траву между колокольчиками. Теперь на лугу будет звучать целый оркестр!",
	"Вместо дрожжей — взбитый туман! Держи булочку крепче, а то улетит."
]
const FINISH: Dictionary[String, String] = {
	"aurora": "Северное сияние", "blossom": "Цветение", "comet": "Хвост кометы"
}
const COURSE: Array[Vector2] = [
	Vector2(150, 15), Vector2(142, 41), Vector2(129, 26),
	Vector2(100, 37), Vector2(84, 26), Vector2(55, 44)
]
const LIMIT: float = 42.0
var race: int = -1
var gate: int = 0
var left: float = 0
var _cast: Array[SchoolActor] = []
var _labels: Array[Label3D] = []
var _letters: Array[MeshInstance3D] = []
var _sign: MeshInstance3D
var _hoops: Array[MeshInstance3D] = []


static func point(id: int) -> Vector3:
	if id < VILLAGER:
		return SENTRIES[id - GUARD]
	if id < LETTER:
		return CloudPalace.VILLAGERS[id - VILLAGER]
	return CloudPalace.TREASURES[id - LETTER]


static func title(id: int) -> String:
	if id < VILLAGER:
		return "Страж Вихрь" if id == GUARD else "Страж Зарница"
	if id < LETTER:
		return NAMES[id - VILLAGER]
	return "Письмо · " + PLACES[id - LETTER]


func populate() -> void:
	_sign = NorthArt.make(self, "sky_post", _envelope.bind(CloudCourt.GOLD), true)
	_sign.position = CloudPalace.SITES[SkyRiddles.POST] + Vector3.UP * 1.8
	for id: int in range(GUARD, LETTER):
		var actor := SchoolActor.new()
		add_child(actor)
		actor.position = point(id)
		actor.rotation.y = PI
		if id < VILLAGER:
			actor.show_model("mounts", "frost" if id == GUARD else "twilight")
			actor.scale = Vector3.ONE * 0.94
			NorthArt.make(actor, "sky_guard", _standard)
		else:
			var index: int = id - VILLAGER
			actor.resident(MODELS[index], "winter")
			NorthArt.make(actor, "sky_circlet%d" % index, _circlet.bind(COLOURS[index]))
		actor.offset = id * 1.91
		_cast.append(actor)
		var label := Label3D.new()
		label.font = SpellPage.BOLD
		label.font_size = 48
		label.pixel_size = 0.0065
		label.outline_size = 10
		label.outline_modulate = Color("20144d")
		label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		label.text = title(id)
		label.position = point(id) + Vector3.UP * (3.4 if id < VILLAGER else 2.82)
		add_child(label)
		_labels.append(label)
	for i: int in range(CloudPalace.TREASURES.size()):
		var letter := NorthArt.make(self, "sky_post%d" % i, _envelope.bind(COLOURS[i]), true)
		letter.position = CloudPalace.TREASURES[i] + Vector3.UP * 1.48
		_letters.append(letter)


func advance(world: Stage, delta: float, hero: Vector3) -> void:
	var time: float = world.time
	_sign.rotation.y = 0.45 * sin(time)
	_sign.position.y = 1.88 + 0.12 * sin(time * 2.1)
	for i: int in range(_cast.size()):
		var actor: SchoolActor = _cast[i]
		var offset: Vector3 = actor.position - hero
		var distance: float = offset.length()
		_labels[i].visible = distance < 20 and not world.in_dialogue()
		if distance > 43 or world.in_dialogue():
			continue
		var facing: float = atan2(offset.x, offset.z) if distance < 6 else PI
		actor.rotation.y = lerp_angle(actor.rotation.y, facing, 1 - exp(-delta * 4))
		actor.greet = smoothstep(0.65, 1, sin(time * 1.7 + i)) if distance < 9 else 0
		actor.animate(delta)
	for i: int in range(_letters.size()):
		var letter: MeshInstance3D = _letters[i]
		letter.visible = i not in world.save.sky_letters
		if letter.visible:
			letter.rotation.y = sin(time + i) * 0.72
			letter.position.y = 2.18 + 0.18 * sin(time * 2.2 + i)
	if race >= 0:
		_run(world, delta, hero)


static func _envelope(art: NorthArt, colour: Color) -> void:
	var centre := Vector3.ZERO
	art._beam(centre, Vector3(1.16, 0.76, 0.12), Color("ffefd0"))
	for side: int in [-1, 1]:
		var z: float = side * 0.072
		art._face(Vector3(-0.56, 0.37, z), Vector3(0.56, 0.37, z), Vector3(0, -0.13, z), colour)
		art._ball(Vector3(0, -0.05, z), Vector3(0.12, 0.12, 0.06), Color("c73968"))
		for i: int in range(3):
			var base := Vector3(0.46 * side, 0.06 - i * 0.13, 0)
			var tip := Vector3(side * (1.13 - 0.12 * i), 0.53 - 0.26 * i, 0)
			art._leaf(base, tip, Vector3.UP * 0.17, Vector3.BACK * 0.05, CloudCourt.PEARL)
	art._star(Vector3.UP * 0.74, Basis.IDENTITY, 0.22, CloudCourt.GOLD)


static func _standard(art: NorthArt) -> void:
	art._rod(Vector3(0.83, 0, 0), Vector3(0.83, 3, 0), 0.04, 0.04, CloudCourt.GOLD)
	art._face(Vector3(0.83, 2.9, 0), Vector3(1.61, 2.65, 0), Vector3(0.83, 2.23, 0), CloudCourt.BLUE)
	art._star(Vector3(0.83, 3, 0), Basis.IDENTITY, 0.22, CloudCourt.GOLD)


static func _circlet(art: NorthArt, colour: Color) -> void:
	var centre: Vector3 = Vector3.UP * 2.17
	art._ring(centre, Basis(Vector3.RIGHT, PI / 2), 0.36, 0.021, CloudCourt.GOLD)
	art._star(centre + Vector3.FORWARD * 0.36, Basis.IDENTITY, 0.16, colour)


static func _hoop(art: NorthArt, colour: Color) -> void:
	art._ring(Vector3.UP * 1.65, Basis.IDENTITY, 1.72, 0.1, colour)
	for i: int in range(7):
		var angle: float = PI * i / 6
		var at: Vector3 = Vector3.UP * 1.65 + Vector3(cos(angle), sin(angle), 0) * 1.72
		art._star(at, Basis.IDENTITY, 0.21, Color("fff7b2"))


func interact(player: PlayerScreen, id: int) -> void:
	var save: Progress = player.save
	var menu: SchoolMenu = player.menu
	if id >= LETTER:
		_collect(player, id - LETTER)
		return
	var npc: SchoolActor = _cast[id - GUARD]
	if id < VILLAGER:
		var message: String = (
			"Северная арка ведёт в Лабиринт ветров. Буря унесла туда четыре письма, ещё два упали в поля. "
			+ "Узнаешь их по белым крылышкам. Помоги жителям получить почту!"
		)
		if save.sky_delivered.size() == 6:
			message = "Спасибо за помощь с почтой! В полях тебя ждут Майя и Арден. Попробуй пробежать через все кольца."
		if id == GUARD + 1:
			message = (
				"За аркой тянутся галереи. Смотри на цвет окон и запоминай повороты. "
				+ "Заблудишься — открой карту. Через лабиринт можно пройти в дальний зал."
			)
		menu.open("cloud-watch", title(id), "Северная стража", message)
		menu.add("cloud-post", "Небесная почта", "scroll")
		menu.add("cloud-go/25", "Через лабиринт", "map", "К дальней двери")
		menu.add("close", "Пойду сам" if save.hero == 1 else "Пойду сама", "right")
		return
	var index: int = id - VILLAGER
	player.world.talk(-1, npc)
	if index < 6:
		_house(player, index)
	else:
		_coach(player, index - 6)
	menu.conversation = true


func _collect(player: PlayerScreen, i: int) -> void:
	var save: Progress = player.save
	if i in save.sky_letters:
		return
	save.sky_letters.append(i)
	player.context.ledger.store()
	_letters[i].hide()
	player.world.effects.burst(_letters[i].global_position, COLOURS[i])
	player.sound.play("star", 0.81, 1 + i * 0.07)
	var menu: SchoolMenu = player.menu
	var address: String = "На конверте написано «%s, %s». Отнеси письмо по адресу." % [
		CloudIsland.HOUSE_NAMES[i], NAMES[i]
	]
	menu.open("cloud-envelope", "Крылатое письмо", PLACES[i], address)
	menu.add("cloud-go/%d" % (VILLAGER + i), "Доставить", "wing", NAMES[i], true)
	menu.add("cloud-post", "Другие письма", "scroll")
	menu.add("close", "Взять с собой", "satchel")


func _house(player: PlayerScreen, i: int) -> void:
	var menu: SchoolMenu = player.menu
	var save: Progress = player.save
	var found: bool = i in save.sky_letters
	var text: String = THANKS[i] if found else NOTES[i]
	if found and i not in save.sky_delivered:
		save.sky_delivered.append(i)
		player.sound.play("star", 0.9, 0.85 + i * 0.09)
		if save.sky_delivered.size() == 6:
			save.sky_plume = "aurora"
			text += " Вся почта на месте! Теперь за крыльями твоего грифона засияет северное сияние."
			player.sound.cue("jingle")
		player.context.ledger.store()
	menu.open("cloud-house", NAMES[i], TRADES[i] + " · " + CloudIsland.HOUSE_NAMES[i], text)
	if not found:
		menu.add("cloud-go/%d" % (LETTER + i), "Искать письмо", "wing", PLACES[i])
	menu.add("cloud-post", "Небесная почта", "scroll", progress(save))
	menu.add("close", "До встречи!", "heart")


func _coach(player: PlayerScreen, side: int) -> void:
	var i: int = side + 6
	var menu: SchoolMenu = player.menu
	var course: String = "Луг колокольчиков" if side == 0 else "Поле звёзд"
	var text: String = (
		"Догони мой ветер! На поле зажгутся шесть колец. Пробеги сквозь них по очереди за 42 секунды. "
		+ "Таймер начнётся у первого кольца. Можно колдовать!"
	)
	menu.open("cloud-coach", NAMES[i], course, text)
	var prize: String = "Цветение" if side == 0 else "Хвост кометы"
	menu.add("cloud-start/%d" % side, "На старт", "wind", "Узор для крыльев · " + prize, true)
	menu.add("close", "В другой раз", "left")


static func progress(save: Progress) -> String:
	return "Доставлено · %d из 6" % save.sky_delivered.size()


func letters(menu: SchoolMenu, save: Progress) -> void:
	var summary: String = (
		"Буря растрепала почтовую сумку. Четыре письма улетели за северную арку, два — в поля. "
		+ "Найди крылатые конверты и отнеси их жителям."
	)
	if save.sky_delivered.size() == 6:
		summary = "Письма дошли! За это жители подарили тебе узор для крыльев «Северное сияние»."
	menu.open("cloud-post", "Письма на ветру", progress(save), summary)
	for i: int in range(6):
		var found: bool = i in save.sky_letters
		var aim: int = (VILLAGER if found else LETTER) + i
		var label: String = "Доставить" if found else "Найти"
		if i in save.sky_delivered:
			label = "В гости"
		var note: String = CloudIsland.HOUSE_NAMES[i] if found else PLACES[i]
		menu.add("cloud-go/%d" % aim, label + " · " + NAMES[i], "wing", note, false, i in save.sky_delivered)
	menu.add("cloud-map", "Карта королевства", "map")


func directory(menu: SchoolMenu, save: Progress) -> void:
	menu.open("cloud-village", "Дома над облаками", "Жители и стражи")
	for id: int in range(VILLAGER, LETTER):
		var i: int = id - VILLAGER
		var note: String = TRADES[i] + " · " + CloudIsland.HOUSE_NAMES[i]
		if i >= 6:
			note = "Бег сквозь кольца · " + ("Запад" if i == 6 else "Восток")
		var visited: bool = i in save.sky_delivered if i < 6 else (i - 6) in save.sky_races
		menu.add("cloud-go/%d" % id, NAMES[i], "wind" if i >= 6 else "heart", note, false, visited)
	for id: int in range(GUARD, VILLAGER):
		menu.add("cloud-go/%d" % id, title(id), "shield", "Северная арка")
	menu.add("cloud-map", "Карта королевства", "map")


func colours(menu: SchoolMenu, save: Progress) -> void:
	menu.open("cloud-colours", "Узоры крыльев", "Сияние за грифоном в полёте")
	menu.add("cloud-dye/plain", "Обычные крылья", "wing", "", false, save.sky_plume.is_empty())
	for pattern: String in save.plumes():
		menu.add("cloud-dye/" + pattern, FINISH[pattern], "star8", "", false, pattern == save.sky_plume)
	menu.add("close", "Готово", "right")


func start(world: Stage, side: int) -> void:
	stop()
	race = side
	gate = 0
	left = LIMIT
	for i: int in range(COURSE.size()):
		var ring := NorthArt.make(self, "cloud_ring%d" % side, _hoop.bind(COLOURS[6 + side]), true)
		var offset: Vector2 = COURSE[i]
		ring.position = Vector3(offset.x * (-1 if side == 0 else 1), 0, offset.y)
		var previous: Vector3 = CloudPalace.VILLAGERS[6 + side] if i == 0 else _hoops[i - 1].position
		ring.rotation.y = atan2(previous.x - ring.position.x, previous.z - ring.position.z)
		ring.visible = i == 0
		_hoops.append(ring)
	_lead(world)
	world.advice.emit("До первого кольца можно идти не спеша", 3.2)


func stop() -> void:
	race = -1
	for ring: MeshInstance3D in _hoops:
		ring.hide()
		ring.queue_free()
	_hoops.clear()


func _lead(world: Stage) -> void:
	var label: String = "Кольцо %d из 6" % (gate + 1)
	world.traveller.guide("cloud-run", label, SchoolPaths.flat(_hoops[gate].position), world.traveller.yaw)


func _run(world: Stage, delta: float, hero: Vector3) -> void:
	if gate > 0:
		left -= delta
	if left <= 0 or world.traveller.destination != "cloud-run":
		if left <= 0:
			world.traveller.cancel()
			world.advice.emit("Ветер обогнал тебя. У тренера можно начать снова!", 3.2)
		stop()
		return
	var ring: MeshInstance3D = _hoops[gate]
	if hero.distance_to(ring.position) > 2.1:
		return
	world.effects.celebrate(ring.global_position + Vector3.UP)
	world.sound.play("star", 0.85, 0.82 + 0.11 * gate)
	ring.hide()
	gate += 1
	if gate < _hoops.size():
		_hoops[gate].show()
		_lead(world)
		return
	world.traveller.cancel()
	if race not in world.save.sky_races:
		world.save.sky_races.append(race)
	world.save.sky_plume = "blossom" if race == 0 else "comet"
	world.context.ledger.store()
	world.sound.cue("jingle")
	world.advice.emit("Победа! Узор для крыльев · " + FINISH[world.save.sky_plume], 4.2)
	stop()
