class_name FoxStory
extends RefCounted

## Each step is attached to one object in the school, even if a player
## reaches it without using the journal or after reloading the save.
const TITLE: String = "Следы в янтаре"
const PENDANT := Vector2(6.76, 1.53)
const WHISTLE := Vector2(-14.59, 35.64)
const PORTAL := Vector2(-39, 61)

var _world: Stage
var _marker: Node3D
var _token: MeshInstance3D
var _gleam: Glints
var _celebrate: float = 0
var _save: Progress:
	get:
		return _world.save
var _hero: Traveller:
	get:
		return _world.traveller


func _init(world: Stage) -> void:
	_world = world


func _ready() -> bool:
	return (
		not _world.flight.active
		and not _world.assembly
		and not _world.in_dialogue()
		and not _world.clock.current
		and not _world.depths.active
		and not _world.finale.active
		and not _world.airschool.active
		and not _world.cup.stands.seated
		and _world.rail.place == RailJourney.Place.GROUNDS
		and _hero.paths == _world.context.paths
	)


func _point() -> Vector2:
	match _save.fox:
		"whistle":
			return WHISTLE
		"den":
			return PORTAL
	return PENDANT


func _clear() -> void:
	if _marker:
		_marker.hide()
		_marker.queue_free()
		_marker = null


func _make() -> void:
	_marker = Node3D.new()
	_marker.position = _world.context.paths.ground(_point())
	_world.add_child(_marker)
	if _save.fox == "den":
		NorthArt.make(_marker, "fox_portal", AmberArt.portal)
	var whistle: bool = _save.fox == "whistle"
	var craft: Callable = AmberArt.whistle if whistle else AmberArt.paw
	_token = NorthArt.make(_marker, "fox_whistle" if whistle else "fox_paw", craft, true)
	_gleam = Glints.new()
	_marker.add_child(_gleam)
	_gleam.setup(23, 1.54, 0.62, 0.16)


func advance(delta: float) -> void:
	if _save.fox == "friend":
		_clear()
		if _celebrate > 0:
			_celebrate = maxf(0, _celebrate - delta)
			if _hero.pet.visible and _hero.velocity.length_squared() < 0.04:
				var turn: Vector3 = _hero.pet.position - _hero.hero.position
				_hero.pet.rotation.y = atan2(turn.x, turn.z)
				_hero.pet.position.y += 0.3 * absf(sin(_celebrate * PI * 2))
		return
	if _hero.point.distance_squared_to(_point()) > 52.0 * 52.0 or not _ready():
		if _marker:
			_marker.hide()
		return
	if not _marker:
		_make()
	_marker.show()
	var t: float = _world.time
	_token.position.y = 1.72 + 0.11 * sin(t * 2.4)
	_token.global_basis = _world.camera.global_basis
	_token.rotate_object_local(Vector3.UP, 0.37 * sin(t * 1.64))
	_gleam.begin()
	_gleam.put(_token.position, 1.09, AmberArt.HONEY)
	for i: int in range(19):
		var angle: float = i * 2.4 + t
		var point := Vector3(0.61 * cos(angle), fposmod(t * 0.68 + i * 0.31, 1.91), sin(angle) * 0.53)
		_gleam.put(point, 0.106 + 0.07 * sin(angle * 2), AmberArt.CORE)
	_gleam.end()


func hint() -> String:
	if not _marker or not _marker.visible or not _ready():
		return ""
	if _hero.hero.position.distance_to(_marker.position) > 2.95:
		return ""
	match _save.fox:
		"whistle":
			return "Поднять свисток"
		"den":
			return "Войти в нору"
	return "Коснуться янтаря"


func tap(player: PlayerScreen, cursor: Vector2) -> bool:
	if hint() and SecretRiddle.on_target(_world.camera, _token.global_position, 0.78, cursor):
		return use(player)
	if _ready() and _save.fox == "friend" and _hero.pet.visible:
		var at: Vector3 = _hero.pet.position + Vector3.UP * 0.36
		if SecretRiddle.on_target(_world.camera, at, 0.44, cursor):
			_companion(player.menu)
			return true
	return false


func use(player: PlayerScreen) -> bool:
	if not hint():
		return false
	_hero.cancel()
	player.controls.clear()
	match _save.fox:
		"":
			AmberDen.new(player, true)
		"whistle":
			_record("den")
			player.sound.play("star", 0.91, 1.4)
			var story: String = (
				"На свистке вырезано имя «Лучик». Едва раздался свист, под елями открылась ледяная арка. "
				+ "За ней в темноте что-то тихонько тявкнуло…"
			)
			player.menu.open("fox-flute", "Чей это голос?", TITLE, story)
			player.menu.add("fox-guide", "К ледяной арке", "paw", "", true)
			player.menu.add("close", "Позже", "left")
		"den":
			AmberDen.new(player, false)
	return true


func _record(step: String) -> void:
	_save.fox = step
	_world.context.ledger.store()
	_clear()


func accept(player: PlayerScreen) -> void:
	_record("whistle")
	_guide(player)


func _guide(player: PlayerScreen) -> void:
	var angle: float = -PI / 2 if not _save.fox else 0
	var point: Vector2 = _point() + Vector2.DOWN.rotated(-angle) * 2.29
	var title: String = "Янтарная лапка"
	if _save.fox == "whistle":
		title = "Свисток Лучика"
	elif _save.fox == "den":
		title = "Ледяная арка"
	# Leave space beside the hero for the glowing token, even in portrait.
	player.go_to("fox", title, {"x": point.x, "z": point.y, "angle": angle + 0.35})


func reward() -> void:
	_clear()
	_celebrate = 1.0
	_world.effects.burst(_hero.pet.position + Vector3.UP * 0.37, AmberArt.HONEY)
	_world.sound.play("star", 0.68, 1.21)


func _companion(menu: SchoolMenu) -> void:
	menu.open("fox-friend", "Лучик", TITLE, "Лисёнок навострил уши и смотрит на тебя. Что будем делать?")
	menu.add("fox-pat", "Погладить", "heart", "", true)
	menu.add("fox-call", "Позвать к себе", "paw")
	if _save.caught.size() < 9:
		menu.add("fox-stars", "Найди звезду!", "star8", "Отыскать звезду во дворе")
	menu.add("close", "Дальше", "right")


func command(player: PlayerScreen, key: String) -> void:
	if not player.menu.visible or not player.menu.has_action(key):
		return
	if key == "fox-guide" and _save.fox != "friend":
		_guide(player)
		return
	if _save.fox != "friend":
		return
	if not _ready() or not _hero.pet.visible:
		player._close()
		player.ui.toast("Лучик ждёт тебя на земле у школы")
		return
	if key == "fox-friend":
		_companion(player.menu)
		return
	player._close()
	_hero.cancel()
	if key == "fox-stars":
		player.command("stars")
		if _world.guided_star >= 0:
			player.ui.toast("Лучик взял след! Иди за огоньками")
	elif key == "fox-call":
		_hero.call_pet()
	else:
		player.ui.toast("Лучик радостно виляет хвостом")
	reward()


func journal(menu: SchoolMenu) -> void:
	if _save.fox == "friend":
		menu.add("fox-friend", "Лучик", "paw", "Позови своего лисёнка", false, true)
		return
	var note: String = "Найди янтарную лапку во дворе замка"
	if _save.fox == "whistle":
		note = "Поищи свисток у старого дерева"
	elif _save.fox == "den":
		note = "Ледяная нора · Огоньки · %d из 3" % _save.fox_lights.size()
	menu.add("fox-guide", TITLE, "paw", note, true)
