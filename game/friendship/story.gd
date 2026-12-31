class_name FriendshipStory
extends RefCounted

## Emma and Sonya have fallen out over a lost bracelet. Six chapters lead
## from their secret song to the opening in the ice.
signal called(index: int)
signal directed
const EMMA: int = 10
const SONYA: int = 13
const DECEMBER: int = 21
const TITLE: String = "Браслет дружбы"
static var TEXT: Dictionary = School.read("friendship")
var encounters: Array[MeetingSpot] = []
var seat: MeetingSpot
var tower: MeetingSpot
var cat_place: MeetingSpot
var kitten: SchoolActor
var bowl: WorldPiece
var pool: IceOpening
var world: Stage
var bakery: BakeryChapter
var song: SongChapter
var trail: TrailChapter
var moonlight: MoonChapter
## How many hints the reader has opened for each step.
var opened: Dictionary[String, int] = {}
var _chapters: Dictionary[String, FriendChapter] = {}
var _save: Progress
var _meal: float = 0


func _init(stage: Stage) -> void:
	world = stage
	_save = stage.save
	for campus: Campus in [stage.valley, stage.court]:
		for anchor: WorldAnchor in campus.anchors:
			if not anchor is MeetingSpot:
				continue
			var spot: MeetingSpot = anchor
			encounters.append(spot)
			if spot.key == "kitten":
				cat_place = spot
				bowl = spot.get_node("Миска") as WorldPiece
			elif spot.key == "sonya":
				tower = spot
	for item: WorldPiece in stage.valley.pieces:
		if item is IceOpening:
			pool = item as IceOpening
	song = SongChapter.new(self)
	trail = TrailChapter.new(self)
	bakery = BakeryChapter.new(self)
	moonlight = MoonChapter.new(self)
	_chapters = {"sonya": song, "trail": trail, "bakery": bakery, "moon": moonlight}
	refresh()


func present() -> bool:
	return _save.day == DECEMBER or not _save.friendship.is_empty()


## Sonya has her kitten back and believes Emma.
func trusted() -> bool:
	return _save.friendship in ["moon", "amulet", "dive"]


func found() -> bool:
	return trusted() or _save.friendship == "rolls"


func refresh() -> void:
	var cold: bool = School.season(_save.day) == "winter"
	var visiting: bool = present()
	seat = null
	for spot: MeetingSpot in encounters:
		spot.visible = visiting and spot.applies(cold)
		if spot.key == "emma" and spot.applies(cold):
			seat = spot
	world.traveller.jetty = seat if _save.friendship == "dive" else null
	if pool:
		pool.visible = cold and _save.friendship == "dive"
		world.traveller.opening = pool if pool.visible else null
	if bowl:
		bowl.visible = found()
	if not visiting:
		for id: int in [EMMA, SONYA]:
			var actor: SchoolActor = world.people[id]
			actor.sad = false
			actor.seated = 0


func chapter() -> FriendChapter:
	return _chapters.get(_save.friendship)


func advance(delta: float) -> void:
	for part: FriendChapter in _chapters.values():
		part.advance(delta)
	if not present():
		return
	if pool and pool.visible:
		pool.ripple(world.time)
	_kitten(delta)


func _kitten(delta: float) -> void:
	if not cat_place:
		return
	var near: bool = (
		cat_place.global_position.distance_squared_to(world.traveller.hero.position) < 1296
	)
	# The basket under the arch stays empty until the kitten is found.
	cat_place.visible = near and found()
	if not cat_place.visible:
		_meal = 0
		return
	if not kitten:
		kitten = SchoolActor.new()
		kitten.name = "Рыжик"
		kitten.show_model("mounts", "cat_autumn")
		kitten.scale = Vector3.ONE * 0.91
		cat_place.add_child(kitten)
	_meal = lerpf(_meal, 1, 1 - exp(-delta * 6))
	bowl.visible = true
	bowl.scale = Vector3.ONE * maxf(0.01, _meal)
	kitten.rotation.y = (1 - _meal) * 0.36 * sin(world.time)
	kitten.animate(delta)


func meeting(index: int) -> MeetingSpot:
	if present():
		if index == EMMA:
			return seat
		if index == SONYA:
			return tower
	return null


func waiting(spot: MeetingSpot, person: SchoolActor, hero: Vector3, delta: float) -> void:
	var point: Vector3 = spot.global_position
	person.position = point
	person.visible = point.distance_squared_to(hero) < 4900
	if not person.visible:
		return
	var facing: float = spot.global_rotation.y
	person.target = Vector3.INF
	if point.distance_to(hero) < 4:
		facing = atan2(point.x - hero.x, point.z - hero.z)
		person.target = hero + Vector3.UP * 1.41
	person.rotation.y = lerp_angle(person.rotation.y, facing, 1 - exp(-delta * 6))
	person.seated = 1.0 if spot.seated else 0.0
	person.sad = not _save.reunited and not (spot == tower and found())
	person.pace = 0
	person.glide = 0
	person.resting = 0
	person.swimming = 0
	person.greet = 0
	person.animate(delta)


func task() -> String:
	if _save.reunited:
		return "friends"
	if _save.rescue == "pearl" or _save.heist == "return":
		return "pearl"
	return _save.friendship if _save.friendship else "initial"


func step() -> String:
	var part: FriendChapter = chapter()
	return part.step() if part and not _save.reunited else task()


func brief() -> String:
	var key: String = step()
	var label: String = TEXT.steps[key].task
	return label % chapter().progress() if label.contains("%d") else label


## The task plate while the bracelet is the current adventure.
func status() -> Array[String]:
	if _save.friendship.is_empty() or _save.reunited or not _save.rescue.is_empty():
		return []
	return [TITLE, brief()]


func target() -> int:
	if not present():
		return -1
	match step():
		"initial", "amulet", "pearl":
			return EMMA
		"asked", "trail", "rolls":
			return SONYA
	return -1


func invitation() -> int:
	var index: int = target()
	if index < 0 or not world.reachable.has(index):
		return -1
	var spot: MeetingSpot = meeting(index)
	return (
		index
		if spot and spot.global_position.distance_to(world.traveller.hero.position) <= spot.radius
		else -1
	)


func hint() -> String:
	for part: FriendChapter in _active():
		var label: String = part.hint()
		if label:
			return label
	var id: int = invitation()
	if id >= 0:
		return "Поговорить · " + str(School.inhabitants[id].name)
	return ""


func use(player: PlayerScreen) -> bool:
	for part: FriendChapter in _active():
		if part.use(player):
			return true
	var id: int = invitation()
	if id >= 0:
		player.conversation(id)
		return true
	return false


func consider(aim: WandAim) -> void:
	for part: FriendChapter in _active():
		part.consider(aim)


func touch(player: PlayerScreen, aim: WandAim) -> bool:
	for part: FriendChapter in _active():
		if part.touch(player, aim):
			return true
	return false


## The mirrors can be played with long after their chapter.
func _active() -> Array[FriendChapter]:
	var result: Array[FriendChapter] = []
	var part: FriendChapter = chapter()
	if part:
		result.append(part)
	elif trusted():
		result.append(moonlight)
	return result


func paint(page: GameOverlay) -> void:
	var part: FriendChapter = chapter()
	if part:
		part.paint(page)


func talk(menu: SchoolMenu, index: int) -> void:
	var key: String = task()
	if index == EMMA:
		if _save.heist == "return":
			menu.open(
				"friendship", "Эмма", TITLE,
				"Слышишь? Два колокольчика! Я узнала бы этот звон даже под водой. Неужели это мой браслет?"
			)
			menu.conversation = true
			menu.add("friend-give", "Вернуть браслет Эмме", "amulet", "", true)
			menu.add("close", "Погоди немного", "right")
			return
		_page(menu, index, "emma_" + key)
		return
	if key == "sonya" and "song" in _save.deeds:
		key = "song"
	elif key == "sonya" and "asked" in _save.deeds:
		key = "listen"
	_page(menu, index, "sonya_" + key)


## Neighbours who take part in the story keep their own lines outside it.
func converse(player: PlayerScreen, post: ResidentPost) -> bool:
	if post.tale != "baker" or not bakery.talk(player.menu, post.full_name, post.occupation):
		return false
	player.sound.play("pages", 0.48, 1.14)
	return true


func _page(menu: SchoolMenu, index: int, key: String) -> void:
	page(menu, key, str(School.inhabitants[index].name), TITLE)


func page(menu: SchoolMenu, key: String, title: String, role: String) -> void:
	var body: Dictionary = TEXT.pages[key]
	menu.open("friendship", title, role, str(body.text))
	menu.conversation = true
	for button: Dictionary in body.choices:
		var action: String = button.key
		var label: String = button.title
		var icon: String = "right"
		var note: String = ""
		match action:
			"friend-dive", "friend-amulet":
				icon = "amulet"
			"friend-notes":
				icon = "journal"
			"friend-play":
				icon = "bells"
			"friend-share", "friend-basket":
				icon = "ribbon"
			"friend-trail":
				icon = "paw"
			"friend-heat", "friend-bake":
				icon = "fire"
			"friend-jars":
				icon = "honey"
			"friend-ask":
				label = "Дашь, пожалуйста, амулет воды?"
				note = "Я проверю, там ли браслет."
		menu.add(action, label, icon, note, action not in ["close", "friend-notes"])


func command(player: PlayerScreen, key: String) -> void:
	match key:
		"friend-guide":
			guide(player)
			return
		"friend-notes":
			if present() and _save.friendship:
				world.close_talk()
				FriendNotebook.new(player)
			return
	var menu: SchoolMenu = player.menu
	if menu.page != "friendship" or not menu.has_action(key) or not present():
		return
	if world.talking == EMMA:
		_emma(player, key)
	elif world.talking == SONYA:
		_sonya(player, key)
	else:
		bakery.command(player, key)


func _emma(player: PlayerScreen, key: String) -> void:
	if key == "friend-sky" and _save.reunited:
		CloudRealm.invitation(player)
		world.reply()
	elif key == "friend-accept" and _save.friendship.is_empty():
		_save.friendship = "sonya"
		_save.deeds.clear()
		store()
		player.sound.play("star", 0.79, 0.94)
		_page(player.menu, EMMA, "emma_song")
		world.reply()
	elif key == "friend-dive" and _save.friendship == "amulet":
		advance_to(player, "dive")
	elif key == "friend-give" and _save.heist == "return":
		_save.heist = "done"
		_save.reunited = true
		store()
		player.menu.open(
			"friendship", "Эмма", TITLE,
			"Спасибо! Один колокольчик за меня, второй за Соню… Завтра вплетём третий, за тебя. "
			+ "Слышишь, Соня уже звенит в ответ! Так уж и быть, я тебе кое-что покажу…"
		)
		player.menu.conversation = true
		player.menu.add("friend-sky", "Что ты хочешь показать?", "wing", "", true)
		world.people[EMMA].sad = false
		world.reply()
		player.sound.cue("jingle")
	elif key == "friend-show" and _save.rescue == "pearl" and not _save.reunited:
		_save.reunited = true
		store()
		player.menu.open(
			"friendship", "Эмма", TITLE,
			"Два колокольчика! Это наш браслет! Оставь его у себя на память. "
			+ "А мы с Соней сплетём ещё один, с тремя колокольчиками. Теперь нас трое! "
			+ "Так уж и быть, я тебе кое-что покажу…"
		)
		player.menu.conversation = true
		player.menu.add("friend-sky", "Что ты хочешь показать?", "wing", "", true)
		player.menu.add("inventory", "Открыть инвентарь", "satchel")
		world.people[EMMA].sad = false
		world.reply()
		player.sound.play("seal")


func _sonya(player: PlayerScreen, key: String) -> void:
	match key:
		"friend-ask" when _save.friendship == "sonya":
			song.finish("asked")
			_page(player.menu, SONYA, "offer")
			world.reply()
		"friend-play" when _save.friendship == "sonya":
			player.command("close")
			song.listen()
		"friend-trail" when _save.friendship == "sonya" and "song" in _save.deeds:
			advance_to(player, "trail")
		"friend-share" when _save.friendship == "rolls":
			_page(player.menu, SONYA, "gift")
			world.reply()
			player.sound.play("bell", 0.5, LunarClock.BELL_NOTES[2] / 2033.0)
		"friend-amulet" when _save.friendship == "rolls":
			advance_to(player, "moon")


func store() -> void:
	world.context.ledger.store()
	refresh()


func advance_to(player: PlayerScreen, stage: String) -> void:
	_save.friendship = stage
	store()
	player.sound.play("star", 0.79, 1.24 if stage in ["moon", "amulet"] else 0.94)
	if stage == "dive":
		player.command("close")
		world.effects.celebrate(world.traveller.hero.position)
		player.ui.toast("Иди за край пристани, к голубому сиянию", 5.2)
	else:
		guide(player)


func guide(player: PlayerScreen) -> void:
	var key: String = task()
	if key == "friends":
		player.command("inventory")
		return
	if key == "initial":
		player.command("to/lake")
		return
	var part: FriendChapter = chapter()
	if part and part.guide(player):
		return
	var route: Dictionary = TEXT.guide[key]
	var action: String = route.action
	player.command(action if action.contains("/") else "to/" + action)
	player.ui.toast(brief() + " · " + str(route.location), 3.6)


func journal(menu: SchoolMenu) -> void:
	if not present():
		return
	var started: bool = not _save.friendship.is_empty() and not _save.reunited
	var label: String = TEXT.guide.friends.title if _save.reunited else brief()
	menu.add(
		"friend-notes" if started else "friend-guide",
		TITLE,
		"amulet" if _save.friendship in ["moon", "amulet", "dive"] else "heart",
		label,
		false,
		_save.reunited
	)
