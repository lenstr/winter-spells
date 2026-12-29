class_name SpellSeals
extends RefCounted

## Closed passages in the world of one player. The nearest one offers its
## trial to those who know the spell and shows others the way to the lesson.
var seals: Array[SpellSeal] = []
var nearby: SpellSeal
var _stage: Stage


func _init(stage: Stage) -> void:
	_stage = stage
	for door: SchoolDoor in stage.traveller.doors:
		if door is SpellSeal:
			var seal: SpellSeal = door as SpellSeal
			seals.append(seal)


func advance() -> void:
	nearby = null
	if _stage.flight.active or _stage.rail.away():
		return
	var hero: Vector3 = _stage.traveller.hero.position
	var closest: float = INF
	for seal: SpellSeal in seals:
		if seal.opened or not seal.is_visible_in_tree() or not seal.near(hero):
			continue
		var gap: float = seal.global_position.distance_to(hero)
		if gap < closest:
			closest = gap
			nearby = seal


func hint() -> String:
	if not nearby:
		return ""
	if nearby.room_key in _stage.save.open_rooms and _stage.save.knows(nearby.spell):
		return "Открыть снова · " + nearby.caption
	if _stage.save.knows(nearby.spell):
		return "Применить · " + SpellCourse.TITLES[nearby.spell]
	return "Осмотреть · " + nearby.caption


func use(player: PlayerScreen) -> bool:
	if not nearby:
		return false
	if not answer(player, nearby.spell):
		SpellSyllabus.locked(player, nearby.spell, nearby.caption, nearby.clue)
	return true


## A spell from the panel. True when a seal in reach has taken it over.
func answer(player: PlayerScreen, id: String) -> bool:
	if not nearby or nearby.spell != id or not _stage.save.knows(id):
		return false
	if nearby.room_key in _stage.save.open_rooms:
		_open(nearby)
	else:
		SpellPractice.new(player, id, SpellPractice.Mode.TRIAL, _open.bind(nearby))
	return true


func _open(seal: SpellSeal) -> void:
	seal.open()
	if seal.room_key in Progress.HIDDEN_ROOMS and seal.room_key not in _stage.save.open_rooms:
		_stage.save.open_rooms.append(seal.room_key)
		_stage.context.ledger.store()
	nearby = null
	_stage.effects.cast(_stage.traveller.hero, seal.middle(), SpellCourse.COLORS[seal.spell])
	_stage.sound.play("moonray", 0.7)
