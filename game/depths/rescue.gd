class_name MoonRescue
extends RefCounted

const NEXT: Dictionary[String,String] = {
	"crabs": "Найди пещеру за дворцом",
	"shark": "Проплыви за решётку",
	"return": "Вернись к Нерею",
	"pearl": "Браслет Эммы и Жемчужина Нерея",
	"prison": "Найди выход"
}
## The grille of the cave never closes again after the crabs.
const OPENED: Array[String] = ["shark", "return", "pearl", "prison"]
var scene: MoonGrotto
var arena: ReefArena
var combat: float = 0
var combat_y: float = 0
var battle: ReefFight:
	get:
		return arena.fight
var _ready: Array[ReefFoe] = []
var _stage: Stage
var _hero: Traveller
var _save: Progress
var _wait: bool = false


func _init(stage: Stage, cave: MoonGrotto) -> void:
	scene = cave
	_stage = stage
	_hero = _stage.traveller
	_save = stage.save
	arena = ReefArena.new(stage, cave)
	_ready.append_array(cave.crab_area.actors)
	_ready.append_array(cave.shark_area.actors)


static func journal(menu: SchoolMenu, save: Progress) -> void:
	if save.rescue == "prison" and save.river_step:
		RiverJourney.journal(menu, save)
	elif NEXT.has(save.rescue):
		var title: String = "Темница Нерея" if save.rescue == "prison" else "Просьба Нерея"
		menu.add("reef-track", title, "shell", NEXT[save.rescue], false, save.rescue == "pearl")


func _checkpoint(step: String) -> void:
	_save.rescue = step
	_stage.context.ledger.store()
	_stage.sound.play("seal", 0.79, 1.17)


func arrive() -> void:
	arena.stop()
	_wait = false
	combat = 0
	scene.grille.set_open(1 if _save.rescue in OPENED else 0)
	_hero.secret_mask = _stage.depths.trial.access()
	track()


func accept() -> void:
	if _save.rescue:
		return
	_checkpoint("crabs")
	_stage.notice.emit("Удерживай «Плыть» на компасе, чтобы попасть в пещеру")
	track()


func track() -> void:
	if battle or _save.rescue not in ["crabs", "shark", "return"]:
		return
	var waypoints: Dictionary[String,Dictionary] = _hero.paths.waypoints
	var id: String = "king" if _save.rescue == "return" else _save.rescue
	if not waypoints.has(id):
		return
	if id == "shark" and not scene.grille.open:
		_wait = true
		return
	_wait = false
	var stop: Dictionary = waypoints[id]
	var at: Vector2 = SchoolPaths.flat(School.point(stop))
	var dive: LakeDive = _stage.depths
	if id == "king" and dive.trial.storey == 0 and at.distance_to(_hero.point) < 0.37:
		return
	# A royal box can be directly above the throne. All story waypoints
	# are on the ground floor, even when the swimmer starts upstairs.
	dive.paths.aim(at, 0)
	var title: String = "К Нерею" if id == "king" else "К пещере"
	if id == "shark":
		title = "К акуле"
	if not _hero.guide("reef_" + id, title, at, School.number(stop.angle)):
		_stage.notice.emit("Здесь препятствие. Подплыви ближе к проходу")


func exit() -> void:
	arena.stop()
	combat = 0
	_wait = false


func _warm() -> void:
	if not _ready or _save.rescue not in ["crabs", "shark"]:
		return
	if not scene.visible or scene.to_local(_hero.hero.position).z > 23:
		return
	var actor: ReefFoe = _ready.pop_front()
	actor.prepare()


func prepare(delta: float, allow: bool) -> void:
	scene.approach(_hero.hero.position)
	_warm()
	if _save.rescue in OPENED:
		scene.grille.advance(delta)
		if _wait and scene.grille.open:
			_hero.secret_mask = _stage.depths.trial.access()
			track()
	if not allow or battle:
		return
	var zone: EncounterZone
	if _save.rescue == "crabs":
		zone = scene.crab_area
	elif _save.rescue == "shark" and scene.grille.open:
		zone = scene.shark_area
	if zone and zone.contains(_hero.hero.position):
		arena.start(zone)
		combat_y = zone.station.global_position.y


func steer(delta: float) -> void:
	var spot: Vector3 = arena.zone.station.global_position
	_hero.velocity = Vector2.ZERO
	_hero.point = _hero.point.lerp(SchoolPaths.flat(spot), 1 - exp(-11 * delta))
	_hero.heading = arena.zone.station.global_rotation.y
	_hero.yaw = _hero.heading
	_hero.tilt = 0


func advance(delta: float, t: float) -> void:
	if not battle:
		arena.finish(delta, t)
		return
	arena.advance(delta, t)
	if battle.won:
		var cleared: bool = battle.shark
		arena.victory()
		_checkpoint("return" if cleared else "shark")
		_stage.notice.emit(
			"Акула уплыла! Вернись к Нерею" if cleared else "Крабы отступили! Решётка открывается"
		)
		track()


func retreat() -> void:
	if not battle:
		return
	var where: WorldAnchor = arena.zone.retreat
	arena.stop()
	_hero.place(SchoolPaths.flat(where.global_position), where.global_rotation.y)
	_hero.pet.hide()
	_hero.controls.clear()
	_stage.sound.play("lift", 0.65, 0.86)
	track()


func retry() -> void:
	if battle and battle.shield == 0:
		arena.start(arena.zone)
		_stage.sound.play("lift")


func defeat(player: PlayerScreen) -> void:
	if not battle or battle.shield > 0 or player.menu.visible:
		return
	player.controls.clear()
	var detail: String = (
		"Решётка останется открытой." if battle.shark else "Крабы всё ещё охраняют решётку."
	)
	player.menu.open(
		"reef-retry", "Щит погас", "Просьба Нерея", "Амулет защитил тебя. " + detail, "reef-retreat"
	)
	player.menu.add("reef-retry", "Ещё раз", "wand", "", true)
	player.menu.add("reef-retreat", "Отступить", "left")


func control(player: PlayerScreen, key: String) -> bool:
	if not battle:
		return false
	match key:
		"sound", "pause", "pause_game", "menu", "quality", "controls", "close", "back", "duo":
			return false
		"reef-retreat":
			retreat()
			player.command("close")
		"reef-retry":
			retry()
			player.command("close")
		"left", "look_left":
			arena.cycle(-1)
		"right", "look_right":
			arena.cycle(1)
		"1", "2", "3":
			arena.fire_at(key.to_int() - 1)
		"use", "jump", "cast":
			if arena.aimed or player.controls.device >= 0:
				arena.fire_at()
	return true
