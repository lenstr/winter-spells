class_name ForestLights
extends RefCounted

## Each landmark plays a different note. Awakening the whole loop brings
## out the moths at all three clearings, even on a later visit.
const KEYS: Array[String] = ["mushroom_glade", "amber_glade", "silver_glade"]
const ACTIONS: Array[String] = ["Разбудить грибы", "Согреть янтарь", "Зажечь созвездие"]
const RESPONSES: Array[String] = [
	"Грибы зазвенели! На звук слетелись мотыльки.",
	"Янтарное солнце ожило и осветило поляну.",
	"Серебряные звёзды спустились с верхушек елей."
]
const DYES: Array[Color] = [Color("46f6cf"), Color("ff982f"), Color("b891ff")]

var nearby: int = -1
var _stage: Stage
var _sites: Array[Node3D] = []
var _groves: Dictionary[int, FireflyGlen] = {}
var _lit: Array[int]:
	get:
		return _stage.save.grove_lights


func _init(world: Stage) -> void:
	_stage = world
	for id: String in KEYS:
		_sites.append(world.valley.sector(id).get_node("Светлячки"))


func _next() -> int:
	for i: int in range(KEYS.size()):
		if not i in _lit:
			return i
	return 0


func advance(delta: float) -> void:
	nearby = -1
	var hero: Vector3 = _stage.traveller.hero.position
	if hero.z < 200 and _groves.is_empty():
		return
	for i: int in range(_sites.size()):
		var spot: Node3D = _sites[i]
		var distance: float = spot.global_position.distance_squared_to(hero)
		if distance > 52 * 52 or not spot.is_visible_in_tree() or _stage.rail.away():
			if _groves.has(i):
				_groves[i].hide()
			continue
		if not _groves.has(i):
			var glen: FireflyGlen = FireflyGlen.new()
			spot.add_child(glen)
			glen.build(i, DYES[i], _stage.context.paths)
			_groves[i] = glen
		var awake: bool = i in _lit
		_groves[i].advance(delta, _stage.time, awake, _lit.size() == KEYS.size())
		if distance < 3.27 * 3.27 and not _stage.flight.active and not _stage.in_dialogue():
			nearby = i


func hint() -> String:
	if nearby < 0:
		return ""
	return "Позвать мотыльков" if nearby in _lit else ACTIONS[nearby]


func touch(player: PlayerScreen) -> bool:
	if nearby < 0:
		return false
	var tone: float = [392.0, 493.88, 587.33][nearby]
	_stage.sound.play("bell", 0.79, tone / 2033.0)
	var perch: Vector3 = _sites[nearby].global_position + Vector3.UP * 1.48
	_stage.effects.burst(perch, DYES[nearby], 53, 1.52)
	_groves[nearby].call_moths()
	if nearby in _lit:
		return true
	_lit.append(nearby)
	_stage.context.ledger.store()
	if _lit.size() == KEYS.size():
		_stage.effects.celebrate(perch)
		_stage.advice.emit("Три огня зажглись! Мотыльки устроили звёздный хоровод.", 4.5)
	else:
		guide(player)
		_stage.advice.emit(RESPONSES[nearby], 4.2)
	return true


func guide(player: PlayerScreen) -> void:
	var id: String = KEYS[_next()]
	var place: Dictionary = _stage.context.paths.waypoints[id]
	player.go_to(id, str(place.title), place)


func journal(menu: SchoolMenu) -> void:
	var complete: bool = _lit.size() == KEYS.size()
	var note: String = "Тропа светлячков · %d / %d" % [_lit.size(), KEYS.size()]
	if complete:
		note = "Вернуться на тропу светлячков"
	menu.add("forest-lights", "Три огня леса", "forest", note, false, complete)
