class_name RiverJourney
extends RefCounted

## The way out of the dungeon. An old mermaid tells who the king really is
## and sends the pupil downstream to her aunt, who needs three crabs.
## The upper reaches stay open for exploration after the shortcut.
const SCENE: String = "res://game/river/river.tscn"
const STEPS: Array[String] = ["current", "aunt", "crabs", "brewed"]
const GOALS: Dictionary[String, String] = {
	"current": "Поговори с русалкой Аглаей",
	"aunt": "Плыви по стрелкам к Нимфадоре",
	"crabs": "Поймай трёх разных крабов",
	"brewed": "Зелье варится. Пора всплывать",
	"surfaced": "Зелье Нимфадоры варится"
}
## Metres between two silent saves on the way.
const MILESTONE: float = 20.0

var messenger: RiverMessenger
var stage: Stage
var scene: RiverScene
var paths: RiverPaths
var lens: RiverLens
var crabs: CrabCatch
var brew: PotionBrew
var inside: bool = false
## Metres along the bed, where the hero is now.
var station: float = 0
var _bubbles: AirBubbles
var _breath: AirBubbles
var _saved: float = 0
var _asked: Array[int] = []
var _turn: int = 0


func _init(world: Stage) -> void:
	stage = world
	messenger = RiverMessenger.new(world)


static func waiting(save: Progress) -> bool:
	return save.rescue == "prison" and save.river_step in STEPS


static func journal(menu: SchoolMenu, save: Progress) -> void:
	if save.heist:
		menu.add(
			"reef-track", "Браслет правды", "amulet",
			PalaceHeist.GOALS[save.heist], false, save.heist == "done"
		)
		return
	var note: String = GOALS.get(save.river_step, "")
	if save.river_step == "crabs":
		note = "Крабы для зелья · %d из 3" % save.river_crabs.size()
	if save.river_step == "surfaced":
		match save.river_letter:
			"arrived":
				note = "Олень принёс весточку"
			"read":
				note = "Нимфадора зовёт к реке у ферм"
	menu.add("reef-track", "Подводная река", "waves", note, save.river_letter == "arrived")


func prepare() -> void:
	if scene:
		return
	var began: int = Time.get_ticks_usec()
	scene = (load(SCENE) as PackedScene).instantiate() as RiverScene
	scene.hide()
	stage.add_child(scene)
	paths = RiverPaths.new(scene)
	scene.plant(paths)
	lens = RiverLens.new(stage.traveller, scene, paths)
	crabs = CrabCatch.new(stage)
	brew = PotionBrew.new(stage)
	_bubbles = AirBubbles.new(150, false)
	_breath = AirBubbles.new(12, true)
	scene.add_child(_bubbles)
	scene.add_child(_breath)
	if "--profile" in OS.get_cmdline_user_args():
		print("RIVER_LOAD ", (Time.get_ticks_usec() - began) * 0.001)


## The drain now opens directly into the last pool.
func _start() -> float:
	return scene.distance_of(scene.spots["arrival"])


func checkpoint(step: String = "") -> void:
	if step:
		stage.save.river_step = step
	# Keep the original survey origin for saved positions, including any
	# excursions into the six reaches upstream from the new entrance.
	var origin: float = scene.distance_of(scene.spots["headwaters"])
	stage.save.river_distance = clampf(station - origin, 0, 1000)
	stage.save.river_checkpoint = true
	_saved = station
	stage.context.ledger.store()


## A first escape and dives from the farms start at the new entrance.
## Older saves predate the shortcut. A new stop can be upstream on purpose.
static func entry_station(save: Progress, origin: float, arrival: float) -> float:
	if save.river_step == "surfaced":
		return arrival
	var saved: float = origin + save.river_distance
	if not save.river_checkpoint:
		if save.river_step == "current":
			return arrival
		if save.river_step == "aunt":
			return maxf(saved, arrival)
	return saved


func enter() -> void:
	prepare()
	inside = true
	var dive: LakeDive = stage.depths
	dive.quiet()
	dive.level.hide()
	scene.show()
	var walker: Traveller = stage.traveller
	walker.paths = paths
	walker.secret_mask = 0
	var step: String = stage.save.river_step
	var origin: float = scene.distance_of(scene.spots["headwaters"])
	var from: float = entry_station(stage.save, origin, _start())
	# The bed is the only safe place to wake up, never the inside of a rock.
	var lane: Vector2 = paths.course.spot(from)
	if stage.context.ledger.duo:
		var side: float = 0.78 if stage.save.player else -0.78
		lane = paths.course.spot(from, side)
	walker.place(lane, paths.course.heading(from))
	walker.controls.clear()
	walker.pet.hide()
	walker.hero.show()
	dive.settle()
	stage.camera.environment = scene.water.water
	stage.camera.far = reach(stage.save.economy)
	stage.save.captive = step != "surfaced"
	station = from
	_saved = from
	crabs.reset()
	brew.reset()
	lens.reset()
	lens.follow(1, null)
	scene.tune(station, stage.camera, stage.time)
	if step == "current" and is_equal_approx(from, _start()):
		stage.notice.emit("Ты на свободе! Кто-то машет впереди")
	else:
		stage.notice.emit(paths.name_at(walker.point))
	track()


func leave() -> void:
	inside = false
	if scene:
		scene.hide()


func reach(economy: bool) -> float:
	return minf(scene.water.quality(economy), RiverScene.FAR)


# ---------------------------------------------------------------- movement


func move(at: Vector2, velocity: Vector2, delta: float, guided: bool) -> Vector2:
	var next: Vector2 = paths.slide(at, velocity * delta, 0)
	if guided:
		return next
	for resident: RiverResident in scene.residents:
		var centre: Vector2 = SchoolPaths.flat(resident.position_now())
		var gap: float = next.distance_to(centre)
		var span: float = resident.clearance + 0.46
		if gap < span:
			var away: Vector2 = centre.direction_to(next) if gap > 0 else Vector2.DOWN
			next = paths.slide(next, away * (span - gap), 0)
	return next


func follow(delta: float) -> void:
	lens.follow(delta, null)


func advance(delta: float, visiting: bool) -> void:
	var walker: Traveller = stage.traveller
	var hero: Vector3 = walker.hero.position
	station = maxf(0, paths.course.locate(walker.point).x)
	if stage.save.captive and absf(station - _saved) >= MILESTONE and not visiting:
		checkpoint()
	_people(delta)
	crabs.advance(delta, visiting)
	brew.advance(delta)
	for home: ReefHome in scene.homes:
		home.approach(hero)
	_turn = (_turn + 1) % 2
	for i: int in range(scene.critters.size()):
		var critter: ReefCritter = scene.critters[i]
		critter.advance(delta, stage.time, hero, _seen(critter.position_now(), hero, i))
	_bubbles.global_position = Vector3(hero.x, paths.course.ceiling() - 8.7, hero.z)
	_bubbles.material.set_shader_parameter("seconds", stage.time)
	_breath.global_position = hero + Vector3.UP * 1.41 - walker.hero.basis.z * 0.36
	_breath.visible = not visiting
	_breath.material.set_shader_parameter("seconds", stage.time)


## After the camera has moved, so the water never lags behind the lens.
func scenery() -> void:
	scene.tune(station, stage.camera, stage.time)


## Who needs a fresh pose this frame. Far ones take turns.
func _seen(at: Vector3, hero: Vector3, order: int) -> bool:
	var gap: float = at.distance_squared_to(hero)
	if gap > 260 and order % 2 == _turn:
		return false
	return gap < 20 or stage.camera.is_position_in_frustum(at + Vector3.UP * 0.7)


func _people(delta: float) -> void:
	var dive: LakeDive = stage.depths
	var walker: Traveller = stage.traveller
	var best: float = INF
	var room: String = paths.zone(walker.point)
	dive.nearest = null
	dive.contacts.clear()
	for i: int in range(scene.residents.size()):
		var person: RiverResident = scene.residents[i]
		var at: Vector3 = person.position_now()
		person.talking = person == dive.speaker and dive.speaking()
		person.awake = _seen(at, walker.hero.position, i)
		person.advance(delta, stage.time, walker.hero.position, 0)
		var gap: float = walker.point.distance_to(SchoolPaths.flat(at))
		if gap > 11 or paths.layout.crosses(
			walker.hero.position + Vector3.UP, at + Vector3.UP * 0.6, SceneLayout.LENS, 0, -0.1
		):
			continue
		dive.contacts.append(person)
		var span: float = person.reach
		if person.home and person.home == room:
			span = maxf(span, 5.4)
		if gap < best and gap < span:
			best = gap
			dive.nearest = person


# ------------------------------------------------------------------ guiding


func guide() -> String:
	var save: Progress = stage.save
	if brew.active:
		return "Зелье варится…"
	if save.river_step == "surfaced":
		if save.heist:
			return PalaceHeist.GOALS[save.heist]
		return "Избушка Нимфадоры"
	if save.river_step == "crabs":
		if crabs.complete():
			return "Отнеси крабов Нимфадоре"
		return "Крабы для зелья · %d из 3" % save.river_crabs.size()
	return GOALS.get(save.river_step, "")


func calls(resident: WaterResident) -> bool:
	var person: RiverResident = resident as RiverResident
	if not person or not person.storyteller or brew.active:
		return false
	var step: String = stage.save.river_step
	if person == scene.resident("aglaya"):
		return step == "current"
	if step == "surfaced":
		return stage.save.river_letter == "read" and stage.save.heist not in ["return", "done"]
	return step == "aunt" or (step == "crabs" and crabs.complete())


func track() -> void:
	var walker: Traveller = stage.traveller
	var key: String = ""
	var title: String = ""
	match stage.save.river_step:
		"current":
			key = "aglaya"
			title = "К русалке"
		"aunt", "surfaced":
			if stage.save.heist in ["return", "done"]:
				return
			key = "nymphadora"
			title = "К Нимфадоре"
		"crabs":
			if not crabs.complete():
				var crab: RiverCrab = crabs.quarry()
				if crab:
					var name: String = RiverCrab.NAMES[crab.species]
					walker.guide("river_crab", name, crab.home, walker.yaw)
				return
			key = "nymphadora"
			title = "К Нимфадоре"
		_:
			return
	var anchor: WorldAnchor = scene.spots[key]
	var at: Vector2 = SchoolPaths.flat(anchor.global_position)
	if walker.point.distance_to(at) < 0.6:
		return
	if not walker.guide("river_" + key, title, at, anchor.global_rotation.y):
		stage.notice.emit("Здесь препятствие. Подплыви ближе к проходу")


func hint() -> String:
	if brew.active:
		return ""
	if crabs.near:
		return "Поймать · " + RiverCrab.NAMES[crabs.near.species]
	if stage.depths.nearest:
		return "Поговорить · " + stage.depths.nearest.call_name
	return "Всплыть" if stage.save.river_step in ["brewed", "surfaced"] else ""


func use(player: PlayerScreen) -> void:
	if brew.active:
		return
	if crabs.near:
		crabs.take()
	elif stage.depths.nearest:
		stage.depths.talk(player, stage.depths.nearest)
	elif stage.save.river_step in ["brewed", "surfaced"]:
		stage.depths.leave()


func cast(cursor: Vector2, assist: bool) -> void:
	if brew.active or crabs.cast(cursor, assist):
		return
	var ray: Vector3 = stage.camera.project_ray_normal(cursor)
	stage.fire(stage.camera.position + ray * 8.0, Conjuring.BLUE)


# ------------------------------------------------------------ conversations


func converse(player: PlayerScreen, who: WaterResident) -> void:
	_asked.clear()
	var person: RiverResident = who as RiverResident
	if person == scene.resident("aglaya"):
		_niece(player)
	elif person == scene.resident("nimfadora"):
		_aunt(player)
	else:
		_neighbour(player, person, person.greeting)


## Two unanswered questions fit even on a narrow phone.
func _neighbour(player: PlayerScreen, person: RiverResident, line: String) -> void:
	stage.depths._page(player.menu, line)
	var shown: int = 0
	for i: int in range(person.topics.size() + 1):
		if i in _asked or shown == 2:
			continue
		var question: String = person.question if i == 0 else person.topics[i - 1]
		player.menu.add("reef-w/ask/%d" % i, question, "conversation", "", shown == 0)
		shown += 1
	player.menu.add("close", "До встречи!", "right")


func _niece(player: PlayerScreen, part: int = 0) -> void:
	var menu: SchoolMenu = player.menu
	if stage.save.river_step != "current":
		var line: String = "Весточка уже у тётушки. Плыви вниз по течению, стрелки не дадут сбиться."
		if stage.save.river_step in ["brewed", "surfaced"]:
			line = "Тётушка уже варит зелье? Значит, Симфиниусу скоро станет не до смеха!"
		if stage.save.heist in ["return", "done"]:
			stage.depths._page(
				menu,
				"Слышала, что творится во дворце! Наконец-то нам поверили. Корона снова у настоящего Нерея."
			)
			menu.add("close", "Спасибо за помощь!", "heart", "", true)
			return
		if stage.save.river_letter == "read":
			line = "Тётушка знает потайной ход во дворец. Попроси её показать дорогу!"
		stage.depths._page(menu, line)
		if stage.save.river_step != "brewed":
			menu.add("reef-w/track", "Показать дорогу", "waves", "", true)
		menu.add("reef-w/niece/1", "Расскажи ещё про Симфиниуса", "conversation")
		menu.add("close", "До встречи!", "right")
		return
	match part:
		0:
			stage.depths._page(
				menu,
				"Тс-с! Не бойся, я своя, меня зовут Аглая. Триста лет плаваю в этой реке и всё помню. Тот, кто тебя запер, на самом деле не Нерей!"
			)
			menu.add("reef-w/niece/1", "Не Нерей? А кто же?", "conversation", "", true)
		1:
			_secret(menu)
		_:
			stage.depths._page(
				menu,
				"Плыви к моей тётке Нимфадоре, она знает толк в зельях. До её избушки 150 метров вниз по течению. Держись стрелок, а я пошлю ей весточку!"
			)
			menu.add("reef-w/go", "Плыву к Нимфадоре!", "waves", "", true)


func _secret(menu: SchoolMenu) -> void:
	stage.depths._page(
		menu,
		"Это Симфиниус! Когда-то он хотел захватить весь мир, но его отбили. А теперь он пробрался сюда снова, под чужой короной."
	)
	if stage.save.river_step == "current":
		menu.add("reef-w/niece/2", "Как его остановить?", "conversation", "", true)
	else:
		menu.add("close", "Мы его остановим!", "right", "", true)


func _aunt(player: PlayerScreen, part: int = 0) -> void:
	var menu: SchoolMenu = player.menu
	match stage.save.river_step:
		"surfaced":
			if stage.save.river_letter == "arrived":
				messenger.open(player)
			elif stage.save.river_letter == "read":
				_bracelet(menu, part)
			else:
				finish(player)
		"current", "aunt":
			if part == 0:
				stage.depths._page(
					menu,
					"Заплывай! Весточка от племянницы уже у меня. Значит, Симфиниус вернулся… Я помогу тебе. Но запомни: позже я тоже попрошу тебя об услуге."
				)
				menu.add("reef-w/aunt/1", "Договорились!", "heart", "", true)
				return
			stage.depths._page(
				menu,
				"Для зелья нужны три разных краба: коралловый, янтарный и сиреневый. Все они живут в нашей реке. Поймай их и принеси мне."
			)
			menu.add("reef-w/hunt", "За крабами!", "waves", "", true)
		"crabs":
			if crabs.complete():
				stage.depths._page(
					menu,
					"Ай да улов! Все трое как на подбор. Не бойтесь, малыши, вам будет только щекотно. Ну что, в котёл их?"
				)
				menu.add("reef-w/brew", "Отдать крабов", "potion", "", true)
				menu.add("close", "Подожди немного", "right")
				return
			stage.depths._page(
				menu,
				"К коралловому подплывай медленно, он пуглив. Янтарного жди на его дорожке. Сиреневый прячется в песок, лови, когда выглянет. А чары посадят любого в пузырь!"
			)
			menu.add("reef-w/track", "Где искать?", "waves", "", true)
			menu.add("close", "Понятно!", "right")
		_:
			finish(player)


func _bracelet(menu: SchoolMenu, part: int) -> void:
	var save: Progress = stage.save
	var boy: bool = save.hero == 1
	if save.heist in ["return", "done"]:
		var line: String = "Зелье сработало! Скорее отнеси браслет Эмме. Она ждёт тебя у озера."
		if save.reunited:
			line = "Олень мне всё рассказал. Эмма и Соня снова вместе, а во дворце правит настоящий Нерей. Заглядывай на чай!"
		stage.depths._page(menu, line)
		stage.depths._bye(menu)
		return
	if save.heist:
		var line: String = "Водоворот за печкой ведёт в замок. Ищи золотые ворота. Каждый твой шаг двигает стражу. Если впереди красный свет, выжди ход."
		if save.heist == "gallery":
			line = "Первая решётка открыта. Я направлю течение сразу в галерею. Пропусти ход, если путь освещён красным."
		elif save.heist == "chamber":
			line = "Обе решётки открыты! Помни, подмену нужно сделать до того, как самозванец вернётся в свои покои."
		stage.depths._page(menu, line)
		menu.add("reef-heist", "В тайный ход", "waves", "", true)
		menu.add("close", "Чуть позже", "right")
		return
	match part:
		0:
			var word: String = "пришёл" if boy else "пришла"
			stage.depths._page(
				menu,
				"Что ж, %s всё-таки! Я пропитала зельем нити этого браслета. Видишь два колокольчика? Точь-в-точь как у Эммы." % word
			)
			menu.add("reef-w/aunt/1", "Как это поможет?", "conversation", "", true)
		1:
			var word: String = "должен" if boy else "должна"
			stage.depths._page(
				menu,
				"Ты %s пробраться в покои Нерея. Самозванец усилил охрану и перестроил замок. Внутри целый лабиринт!" % word
			)
			menu.add("reef-w/aunt/2", "А потом?", "conversation", "", true)
		2:
			stage.depths._page(
				menu,
				"Незаметно забери браслет Эммы и положи на его место мой. Когда Симфиниус наденет его, проклятие спадёт. Весь двор увидит его злодеяния."
			)
			menu.add("reef-w/aunt/3", "Его посадят в темницу?", "conversation", "", true)
		3:
			stage.depths._page(
				menu,
				"Думаю, да. Но это уже решит стража. А ты верни Эмме её браслет. Ну что, договорились?"
			)
			menu.add("reef-w/bracelet", "Взять браслет правды", "amulet", "", true)
			menu.add("close", "Я ещё подумаю", "right")


## Nymphadora's parting words before the messenger comes.
func finish(player: PlayerScreen) -> void:
	var menu: SchoolMenu = player.menu
	stage.depths._page(
		menu,
		"Плюх, плюх и ещё раз плюх! Такое зелье варится долго. Всплывай пока наверх. Когда оно будет готово, я пошлю тебе весточку."
	)
	menu.add("reef-exit", "Всплыть", "waves", "", true)
	menu.add("close", "Ещё поплаваю", "right")


func command(player: PlayerScreen, path: String) -> void:
	var value: int = path.get_slice("/", 1).to_int()
	var person: RiverResident = stage.depths.speaker as RiverResident
	match path.get_slice("/", 0):
		"ask":
			if person and value >= 0 and value <= person.replies.size():
				_asked.append(value)
				_neighbour(
					player, person, person.answer if value == 0 else person.replies[value - 1]
				)
		"niece":
			if person == scene.resident("aglaya"):
				if value == 1:
					_secret(player.menu)
				else:
					_niece(player, value)
		"aunt":
			if person == scene.resident("nimfadora") and player.menu.has_action("reef-w/" + path):
				_aunt(player, value)
		"bracelet":
			if (
				person == scene.resident("nimfadora")
				and player.menu.has_action("reef-w/bracelet")
				and stage.save.river_letter == "read"
				and stage.save.heist.is_empty()
			):
				stage.save.heist = "bracelet"
				stage.context.ledger.store()
				stage.sound.play("seal")
				_aunt(player)
		"go":
			if player.menu.has_action("reef-w/go"):
				player.command("close")
				_advance_to("aunt")
				stage.notice.emit("Удерживай «Плыть» на компасе или плыви по стрелкам")
		"hunt":
			if player.menu.has_action("reef-w/hunt"):
				player.command("close")
				_advance_to("crabs")
				stage.notice.emit("Чары сажают краба в пузырь. Подплыви и поймай его!")
		"track":
			player.command("close")
			track()
		"brew":
			if player.menu.has_action("reef-w/brew") and crabs.complete():
				player.command("close")
				brew.start(player)


func _advance_to(step: String) -> void:
	checkpoint(step)
	stage.sound.play("seal", 0.79, 1.17)
	track()
