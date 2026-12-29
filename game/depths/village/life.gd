class_name VillageLife
extends RefCounted

## Everyday life around the palace. Homes, residents, animals and street
## lamps belong to the reef of one camera, like the patrols in the palace.
const NOTES: Dictionary[String,String] = {
	"tea": "Марта · чай и пирожные",
	"stargazer": "Астер · звёзды сквозь лёд",
	"snail": "Мелисса, Кап и Бусинка",
	"nautilus": "Прошка · рак-отшельник",
	"boat": "Панцирь · почта озера",
	"workshop": "Бурун · колокольчики",
	"garden": "Мирта · сад анемонов",
	"bell": "Фитиль · смотритель фонарей",
}
const ICONS: Dictionary[String,String] = {
	"tea": "potion",
	"stargazer": "star8",
	"snail": "heart",
	"nautilus": "shell",
	"boat": "letter",
	"workshop": "bells",
	"garden": "spring",
	"bell": "hourglass",
}

var stage: Stage
var dive: LakeDive:
	get:
		return stage.depths
var residents: Array[VillageResident] = []
var homes: Array[ReefHome] = []
var critters: Array[ReefCritter] = []
var lanterns: Array[ReefLantern] = []
var garland: Array[ReefLantern] = []
var chimes: Array[ReefChime] = []
var stands: Array[ShellStand] = []
var hideouts: Array[HidingPlace] = []
var actions: Array[WorldAnchor] = []
var deeds: Array[VillageDeed] = []
var focus: VillageDeed
var feast: VillageFeast
var glow: Glints
## Lamp glass is dim by itself. This glow sits in front of the globe.
var halos: Glints
var pools: LampPools
var near_action: WorldAnchor
var _asked: Array[int] = []
var _turn: int = 0
var _bells: Vector2 = Vector2.INF


func _init(world: Stage) -> void:
	stage = world
	for node: Node in dive.level.find_children("*", "", true, false):
		if node is VillageResident:
			residents.append(node as VillageResident)
		elif node is ReefHome:
			homes.append(node as ReefHome)
		elif node is ReefCritter:
			critters.append(node as ReefCritter)
		elif node is ReefLantern:
			var lamp: ReefLantern = node
			if lamp.swinging:
				garland.append(lamp)
			else:
				lanterns.append(lamp)
		elif node is ReefChime:
			chimes.append(node as ReefChime)
		elif node is ShellStand:
			stands.append(node as ShellStand)
		elif node is HidingPlace:
			hideouts.append(node as HidingPlace)
		elif node is WorldAnchor and (node as WorldAnchor).kind == WorldAnchor.Kind.ACTION:
			var spot: WorldAnchor = node
			if spot.key.begins_with("village_"):
				actions.append(spot)
	lanterns.sort_custom(_by_index)
	garland.sort_custom(_by_index)
	glow = Glints.new()
	glow.setup(72, 0.96, 0.03, 0.05)
	dive.level.add_child(glow)
	halos = Glints.new()
	halos.setup(24, 1.0, 0.05, 0.05)
	halos.shader.set_shader_parameter("lens_bias", 0.6)
	halos.shader.set_shader_parameter("softness", 0.3)
	dive.level.add_child(halos)
	pools = LampPools.new()
	pools.setup(lanterns.size())
	dive.level.add_child(pools)
	feast = VillageFeast.new(self)
	deeds.append(HideAndSeek.new(self))
	deeds.append(ShellFitting.new(self))
	deeds.append(BottlePost.new(self))
	deeds.append(LampRelay.new(self))
	deeds.append(TeaErrand.new(self))
	deeds.append(LakeStars.new(self))
	restore()
	_clear_roofs()


## The big schools circle the lake above the houses, never through them.
func _clear_roofs() -> void:
	var roofs: Array[Vector4] = []
	for home: ReefHome in homes:
		var at: Vector3 = dive.level.to_local(home.global_position)
		roofs.append(Vector4(at.x, at.y + home.roof, at.z, home.girth))
	for node: Node in dive.level.find_children("*", "", true, false):
		if node is Shoals:
			(node as Shoals).pass_over(roofs)


static func _by_index(a: ReefLantern, b: ReefLantern) -> bool:
	return a.index < b.index


func who(neighbour: VillageResident.Villager) -> VillageResident:
	for resident: VillageResident in residents:
		if resident.neighbour == neighbour:
			return resident
	return null


func restore() -> void:
	for i: int in range(garland.size()):
		garland[i].light_up(i < deeds.size() and deeds[i].done, true)
	var lit: bool = "lamps" in stage.save.village
	for lamp: ReefLantern in lanterns:
		lamp.light_up(lit, true)


func finished() -> int:
	var total: int = 0
	for deed: VillageDeed in deeds:
		total += int(deed.done)
	return total


func reward(deed: VillageDeed, message: String) -> void:
	var fresh: bool = not deed.done
	stage.effects.celebrate(stage.traveller.hero.position)
	stage.sound.play("seal", 0.72, 1.24)
	if not fresh:
		stage.notice.emit(message)
		return
	stage.save.village.append(deed.key)
	stage.context.ledger.store()
	var index: int = deeds.find(deed)
	if index < garland.size():
		garland[index].light_up(true)
	if finished() == deeds.size():
		stage.notice.emit(message + " Вся гирлянда горит! Лира ждёт на площади")
	else:
		stage.notice.emit(message + " Огней на гирлянде · %d из 6" % finished())


## Leaving the reef pauses everything that follows or accompanies the hero.
func rest() -> void:
	for deed: VillageDeed in deeds:
		deed.rest()
	feast.stop()


func advance(delta: float, busy: bool) -> void:
	var hero: Vector3 = stage.traveller.hero.position
	glow.begin()
	halos.begin()
	for home: ReefHome in homes:
		home.approach(hero)
	_turn = (_turn + 1) % 2
	for i: int in range(critters.size()):
		var critter: ReefCritter = critters[i]
		critter.advance(delta, stage.time, hero, _seen(critter.position_now(), hero, i))
	for i: int in range(residents.size()):
		residents[i].awake = _seen(residents[i].position_now(), hero, i)
	for deed: VillageDeed in deeds:
		deed.advance(delta, busy)
	feast.advance(delta, busy)
	_lamps(delta, hero)
	_ring(delta, hero)
	_reach(hero)
	glow.end()
	halos.end()


## Who needs a fresh pose this frame. Far ones take turns.
func _seen(at: Vector3, hero: Vector3, order: int) -> bool:
	var gap: float = at.distance_squared_to(hero)
	if gap > 260 and order % 2 == _turn:
		return false
	return gap < 20 or stage.camera.is_position_in_frustum(at + Vector3.UP * 0.7)


func shine(at: Vector3, size: float, color: Color) -> void:
	glow.put(dive.level.to_local(at), size, color)


func _lamps(delta: float, hero: Vector3) -> void:
	for i: int in range(lanterns.size()):
		var post: ReefLantern = lanterns[i]
		_lamp(post, delta, hero)
		pools.shine(i, dive.level.to_local(post.global_position), post.tint, post.warmth)
	for lamp: ReefLantern in garland:
		_lamp(lamp, delta, hero)
	var keeper: VillageResident = who(VillageResident.Villager.FITIL)
	if keeper and keeper.figure.model.visible:
		var light: Vector3 = keeper.figure.joint(&"lamp") + Vector3.DOWN * 0.12
		var flutter: float = 0.66 + 0.1 * sin(stage.time * 5.3) * sin(stage.time * 2.1)
		shine(light, 1.5, Color(1, 0.84, 0.5, flutter))


func _lamp(lamp: ReefLantern, delta: float, hero: Vector3) -> void:
	lamp.sway(delta, stage.time)
	if lamp.warmth > 0.01 and lamp.global_position.distance_squared_to(hero) < 1700:
		# Paper keeps its own colour, the glass of a street lamp is white hot.
		var pulse: float = (0.42 if lamp.swinging else 0.8) + 0.06 * sin(stage.time * 2.2 + lamp.index * 1.7)
		var at: Vector3 = dive.level.to_local(lamp.bulb())
		halos.put(at, lamp.glow_size, Color(lamp.tint, pulse * lamp.warmth))


## Swimming through the shell bells makes them ring, and so does a spell.
func _ring(delta: float, hero: Vector3) -> void:
	var tip: Vector2 = SchoolPaths.flat(hero)
	for bell: ReefChime in chimes:
		bell.settle(delta)
		var at: Vector2 = SchoolPaths.flat(bell.global_position)
		if tip.distance_to(at) < 0.62 and _bells.is_finite() and _bells.distance_to(at) >= 0.62:
			toll(bell, 0.8)
	_bells = tip


func toll(bell: ReefChime, force: float = 1.0) -> void:
	bell.strike(force if stage.traveller.point.x < bell.global_position.x else -force)
	stage.sound.play("bell", 0.34 * force, ReefChime.PITCHES[bell.note])
	stage.effects.burst(
		bell.global_position + Vector3.DOWN * 0.7, Color("ffe3b8"), 9, 0.7, 0.7, 0.6
	)


func _reach(hero: Vector3) -> void:
	near_action = null
	var best: float = INF
	var zone: String = stage.traveller.paths.zone(SchoolPaths.flat(hero))
	for spot: WorldAnchor in actions:
		var at: Vector2 = SchoolPaths.flat(spot.global_position)
		var away: float = at.distance_to(SchoolPaths.flat(hero))
		if away < minf(best, spot.radius) and stage.traveller.paths.zone(at) == zone:
			best = away
			near_action = spot
	if near_action and dive.nearest:
		var guest: Vector2 = SchoolPaths.flat(dive.nearest.position_now())
		if guest.distance_to(SchoolPaths.flat(hero)) < best:
			near_action = null


func hint() -> String:
	for deed: VillageDeed in deeds:
		var line: String = deed.hint()
		if line:
			return line
	return near_action.caption if near_action else ""


func use(player: PlayerScreen) -> bool:
	for deed: VillageDeed in deeds:
		if deed.hint() and deed.use(player):
			return true
	if not near_action:
		return false
	match near_action.key:
		"village_board":
			board(player)
		"village_telescope":
			LakeTelescope.new(player, _deed("stars") as LakeStars)
		"village_bells":
			_play_next()
		_:
			return false
	return true


func _play_next() -> void:
	var first: ReefChime
	for bell: ReefChime in chimes:
		if absf(bell.swing) < 0.06 and (not first or bell.note < first.note):
			first = bell
	if first:
		toll(first)


func _deed(key: String) -> VillageDeed:
	for deed: VillageDeed in deeds:
		if deed.key == key:
			return deed
	return null


func cast(cursor: Vector2, assist: bool) -> bool:
	for deed: VillageDeed in deeds:
		if deed.active and deed.cast(cursor, assist):
			return true
	var eye: Vector3 = stage.camera.project_ray_origin(cursor)
	var ray: Vector3 = stage.camera.project_ray_normal(cursor)
	for bell: ReefChime in chimes:
		var at: Vector3 = bell.global_position + Vector3.DOWN * 0.5
		if at.distance_to(stage.traveller.hero.position) > 7.5:
			continue
		if (at - eye).cross(ray).length() < 0.36 and (at - eye).dot(ray) > 0:
			stage.fire(at, Conjuring.AMBER, toll.bind(bell))
			return true
	return false


func guide() -> String:
	if feast.active:
		return feast.guide()
	if focus and focus.active and focus.guide():
		return focus.guide()
	for deed: VillageDeed in deeds:
		if deed.active and deed.guide():
			return deed.guide()
	var host: VillageResident = dive.nearest as VillageResident
	if host:
		for deed: VillageDeed in deeds:
			if deed.host == host.neighbour and not deed.done:
				return "Можно помочь · " + deed.title
		return "В гостях · " + host.call_name
	return ""


# ------------------------------------------------------------ conversations


func converse(player: PlayerScreen, resident: VillageResident) -> void:
	_asked.clear()
	var line: String = resident.greeting
	for deed: VillageDeed in deeds:
		if deed.host == resident.neighbour and deed.greeting():
			line = deed.greeting()
	speak(player, resident, line)


func speak(player: PlayerScreen, resident: WaterResident, line: String) -> void:
	dive._page(player.menu, line)
	for deed: VillageDeed in deeds:
		deed.offer(player.menu, resident)
	_topics(player.menu, resident)
	player.menu.add("close", "До встречи!", "right")


## Two unanswered questions fit beside an errand even on a narrow phone.
func _topics(menu: SchoolMenu, resident: WaterResident) -> void:
	var villager: VillageResident = resident as VillageResident
	if not villager:
		return
	var shown: int = 0
	for i: int in range(villager.topics.size() + 1):
		if i in _asked or shown == 2:
			continue
		var question: String = villager.question if i == 0 else villager.topics[i - 1]
		menu.add("reef-v/ask/%d" % i, question, "conversation", "", menu.entries.is_empty())
		shown += 1


func offer(menu: SchoolMenu, resident: WaterResident) -> void:
	for deed: VillageDeed in deeds:
		deed.offer(menu, resident)
	if resident.role != 0:
		return
	if finished() == deeds.size():
		menu.add("reef-v/feast", "Праздник на площади!", "stars", "", true)
	else:
		menu.add("reef-v/board", "Кто живёт в деревне?", "shell")


func command(player: PlayerScreen, path: String) -> void:
	var verb: String = path.get_slice("/", 0)
	var value: String = path.get_slice("/", 1)
	match verb:
		"ask":
			var villager: VillageResident = dive.speaker as VillageResident
			var index: int = value.to_int()
			if villager and index >= 0 and index <= villager.replies.size():
				_asked.append(index)
				speak(player, villager, villager.answer if index == 0 else villager.replies[index - 1])
		"board":
			player.command("close")
			board(player)
		"home":
			player.command("close")
			lead(value)
		"feast":
			player.command("close")
			feast.start()
		_:
			var deed: VillageDeed = _deed(verb)
			if deed:
				deed.command(player, value, path.get_slice("/", 2))


# ------------------------------------------------------------- notice board


func board(player: PlayerScreen) -> void:
	var menu: SchoolMenu = player.menu
	stage.traveller.cancel()
	menu.open("village", "Деревня жемчужных раковин", "Огней на гирлянде · %d из 6" % finished())
	for key: String in NOTES:
		var deed: VillageDeed = _for_home(key)
		var note: String = NOTES[key]
		if deed and deed.active:
			note += " · в деле"
		menu.add(
			"reef-v/home/" + key,
			str(_place(key).get("title", "")),
			ICONS[key],
			note,
			deed != null and deed.active,
			deed != null and deed.done
		)
	menu.add("close", "Закрыть", "right")


func _for_home(key: String) -> VillageDeed:
	for deed: VillageDeed in deeds:
		var owner: VillageResident = who(deed.host)
		if owner and owner.home == key:
			return deed
	return null


func _place(key: String) -> Dictionary:
	return dive.paths.waypoints.get(key, {})


func lead(key: String) -> void:
	var spot: Dictionary = _place(key)
	if spot.is_empty():
		return
	var at: Vector2 = SchoolPaths.flat(School.point(spot))
	if stage.traveller.point.distance_to(at) < 0.6:
		return
	var title: String = str(spot.title)
	if not stage.traveller.guide("reef_" + key, title, at, School.number(spot.angle)):
		stage.notice.emit("Здесь препятствие. Подплыви ближе к проходу")


func journal(menu: SchoolMenu) -> void:
	var total: int = finished()
	var note: String = "Добрые дела · %d из 6 · Доска у площади" % total
	if total == deeds.size():
		note = "Все огни горят · Лира зовёт на праздник"
	menu.add("reef-v/board", "Подводная деревня", "shell", note, false, total == deeds.size())
