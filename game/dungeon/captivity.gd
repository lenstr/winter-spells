class_name Captivity
extends RefCounted

## A stay in the dungeon. The cell borrows the walker and the camera from the
## dive and gives them back. The only escape is a crack for a mouse, open
## while the guards are at lunch.
const SCENE: String = "res://game/dungeon/dungeon.tscn"
const MOUSE: String = "mouse"
## Access to the floor of the crack. Bits of the school halls are not used.
const BURROW: int = 1
## Depth of the crack, from the face of the wall, where the river begins.
const FREEDOM: float = 1.0
const LINE: String = "Обед! Перерыв пять минут!"
var scene: SeaDungeon
var paths: SchoolPaths
var inside: bool = false
## Position in the routine of the guards, in seconds.
var clock: float:
	get:
		return _stage.save.cell_seconds + _fraction
var _stage: Stage
var _fraction: float = 0
var _phase: LunchBreak.Phase = LunchBreak.Phase.WATCH
var _near: bool = false
var _escaped: bool = false
var _eye: CellLens
var _lens: DiveLens


func _init(stage: Stage) -> void:
	_stage = stage


func prepare() -> void:
	if scene:
		return
	scene = (load(SCENE) as PackedScene).instantiate() as SeaDungeon
	scene.hide()
	_stage.add_child(scene)
	paths = SchoolPaths.new(null, null, scene, 0.5)
	_eye = CellLens.new(_stage.traveller, scene)
	_lens = DiveLens.new(_stage.traveller, scene, paths, [], null)


## Write the checkpoint before anything of the next scene can fail.
func lock_up() -> void:
	var save: Progress = _stage.save
	save.rescue = "prison"
	save.captive = true
	_stage.context.ledger.store()
	enter()


func enter() -> void:
	prepare()
	inside = true
	_escaped = false
	_near = false
	_fraction = 0
	_phase = LunchBreak.phase(clock)
	_stage.depths.quiet()
	_stage.depths.level.hide()
	scene.show()
	var walker: Traveller = _stage.traveller
	walker.paths = paths
	walker.secret_mask = 0
	var at: Vector2 = SchoolPaths.flat(scene.spawn.global_position)
	if _stage.context.ledger.duo:
		at.x += 0.78 if _stage.save.player else -0.78
	walker.place(at, scene.spawn.global_rotation.y)
	walker.controls.clear()
	walker.pet.hide()
	walker.hero.show()
	_stage.depths.settle()
	_stage.camera.environment = scene.water.water
	_stage.camera.far = scene.water.quality(_stage.save.economy)
	_stage.save.captive = true
	release_camera()


func leave() -> void:
	if inside:
		_stage.sound.silence()
	inside = false
	if scene:
		scene.hide()


## Without the lesson the way back is written on the screen, not left to be
## guessed. The break goes on from the same second after the return.
func explain() -> void:
	var line: String = "В углу есть щель. Дождись, когда стража уйдёт на обед"
	if not _stage.save.knows(MOUSE):
		line = "В щель пролезет только мышь. На урок превращений: пауза, «Отложить историю»"
	elif _phase == LunchBreak.Phase.AWAY:
		line = "Стражи нет! Превратись в мышку и беги в щель в углу"
	_stage.advice.emit(line, 6)


func release_camera() -> void:
	_eye.reset()
	_eye.follow(1)


func advance(delta: float) -> void:
	if not _stage.depths.staged:
		_count(delta)
	var walker: Traveller = _stage.traveller
	var height: float = 0.2 if walker.form == MOUSE else 1.35
	var prisoner: Vector3 = walker.hero.position + Vector3.UP * height
	scene.animate_guards(delta, _stage.time, prisoner, clock)
	if not _stage.depths.staged:
		_notice_hole()
		if not _escaped and walker.form == MOUSE and _depth(walker.point).y > FREEDOM:
			_escape()


## Movement takes bounded steps. The lunch bell uses the whole active frame.
func account_for_delay(extra: float) -> void:
	_fraction += extra


## The save keeps whole seconds, the remainder is worth less than a write.
func _count(delta: float) -> void:
	_fraction += delta
	var whole: float = floorf(_fraction)
	_fraction -= whole
	var save: Progress = _stage.save
	save.cell_seconds = fmod(save.cell_seconds + whole, LunchBreak.LENGTH)
	var now: LunchBreak.Phase = LunchBreak.phase(clock)
	if now == _phase:
		return
	_phase = now
	match now:
		LunchBreak.Phase.CALL:
			_stage.sound.speak("lunch")
			_stage.advice.emit(LINE, LunchBreak.CALL)
		LunchBreak.Phase.LEAVE:
			_stage.sound.cue("gate", 0.5)
		LunchBreak.Phase.AWAY:
			_stage.sound.cue("gate", 0.3, 1.5)
			explain()
		LunchBreak.Phase.RETURN:
			_stage.sound.cue("gate", 0.5)
			_stage.advice.emit("Стража возвращается с обеда", 4)


## Across the crack and into the wall, from the middle of the opening.
func _depth(at: Vector2) -> Vector2:
	return SchoolPaths.flat(scene.hole.to_local(Vector3(at.x, scene.hole.global_position.y, at.y)))


func hint() -> String:
	return "Осмотреть щель" if _near and _stage.traveller.form.is_empty() else ""


func objective() -> String:
	var left: int
	if _phase == LunchBreak.Phase.WATCH:
		left = ceili(LunchBreak.WATCH - clock)
		return "До обеда · %d:%02d" % [left / 60, left % 60]
	if _phase == LunchBreak.Phase.AWAY:
		left = ceili(LunchBreak.COMEBACK - clock)
		return "До смены · %d:%02d" % [left / 60, left % 60]
	if _phase == LunchBreak.Phase.RETURN:
		return "Стража возвращается"
	return "Стража уходит на обед"


func inspect(player: PlayerScreen, cursor: Vector2) -> void:
	var lens: Camera3D = _stage.camera
	var hole: MouseHole = scene.hole
	var centre: Vector3 = hole.to_global(Vector3.UP * hole.height * 0.5)
	if lens.is_position_behind(centre):
		return
	var edge: Vector3 = centre + hole.global_basis.x * hole.width * 0.5
	var spot: Vector2 = lens.unproject_position(centre)
	var radius: float = spot.distance_to(lens.unproject_position(edge))
	var touch: float = 25.0 * player.viewport.size.y / player.size.y
	if spot.distance_to(cursor) > maxf(touch, radius * 1.65):
		return
	if _stage.traveller.hero.global_position.distance_to(centre) > 3.5:
		_stage.advice.emit("Подойди к щели ближе", 2)
		return
	_stage.spells.offer_forms(player)


## A choice of forms, not a way through. The mouse walks into the wall itself.
func use(player: PlayerScreen) -> void:
	if not hint().is_empty():
		_stage.spells.offer_forms(player)


func _notice_hole() -> void:
	var walker: Traveller = _stage.traveller
	var near: bool = _depth(walker.point).length() < 1.25
	if near == _near:
		return
	_near = near
	if not near:
		return
	if walker.form != MOUSE:
		explain()
	elif _phase != LunchBreak.Phase.AWAY:
		_stage.advice.emit("Щель закрыта решёткой. Её поднимут, когда стража уйдёт на обед", 5)


func _escape() -> void:
	_escaped = true
	_stage.sound.silence()
	_stage.save.cell_seconds = 0
	_fraction = 0
	_stage.traveller.change_form("")
	_stage.depths.escape_to_river()


func follow(delta: float) -> void:
	var walker: Traveller = _stage.traveller
	if walker.form == MOUSE:
		# Even a swimming mouse goes under the stones along the floor.
		var low: float = smoothstep(-1.1, -0.35, _depth(walker.point).y)
		low *= 1 - smoothstep(0.4, 1.0, absf(_depth(walker.point).x))
		walker.hero.position.y = lerpf(walker.hero.position.y, walker.floor_y, low)
	_eye.follow(delta)


func move(at: Vector2, velocity: Vector2, delta: float) -> Vector2:
	var walker: Traveller = _stage.traveller
	var place: Vector2 = _depth(at)
	var mouse: bool = walker.form == MOUSE
	var under: bool = paths.zone(at) != "cell"
	if under and not mouse:
		# The form ended inside the wall. Step back to the opening.
		walker.velocity = Vector2.ZERO
		walker.secret_mask = 0
		return SchoolPaths.flat(scene.hole.to_global(Vector3(0, 0, -0.75)))
	# The grate never comes down on a mouse that is already on its way.
	var open: bool = mouse and (under or _phase == LunchBreak.Phase.AWAY)
	walker.secret_mask = BURROW if open else 0
	var travel: Vector2 = velocity * delta
	if open and velocity.y > 0.3 and absf(place.x) < 0.6 and place.y > -1.2:
		# The opening is half a metre wide, guide the nose into it.
		travel.x -= place.x * (1 - exp(-9 * delta))
	return paths.slide(at, travel, walker.secret_mask)


## Only the photo mode asks. It keeps its own boom inside the walls.
func obstructed(eye: Vector3) -> bool:
	return _lens.obstructed(eye)
