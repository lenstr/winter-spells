class_name CrabCatch
extends RefCounted

## Three different crabs for the potion. Any crab of a missing kind will do,
## wherever it lives, so a visitor may pick a favourite stretch of the river.
const REACH: float = 2.3
var near: RiverCrab
var _stage: Stage
## Reached through the stage. A direct reference would keep an old chapter
## alive after another profile has been loaded.
var _journey: RiverJourney:
	get:
		return _stage.depths.river
var _train: Array[Node3D] = []
var _last: Vector2 = Vector2.INF
var _rush: float = 0


func _init(stage: Stage) -> void:
	_stage = stage


func wanted(kind: int) -> bool:
	var save: Progress = _stage.save
	return save.river_step == "crabs" and kind not in save.river_crabs


func complete() -> bool:
	return _stage.save.river_crabs.size() == 3


func reset() -> void:
	near = null
	_last = Vector2.INF
	for passenger: Node3D in _train:
		passenger.queue_free()
	_train.clear()
	for crab: RiverCrab in _journey.scene.crabs:
		crab.release()
		crab.taken = false
		crab.show()
	if _stage.save.river_step == "crabs":
		for kind: int in _stage.save.river_crabs:
			_carry(kind)


## The closest crab of a kind that is still missing.
func quarry() -> RiverCrab:
	var best: RiverCrab
	var gap: float = INF
	var at: Vector2 = _stage.traveller.point
	for crab: RiverCrab in _journey.scene.crabs:
		if not wanted(crab.species) or crab.taken:
			continue
		var away: float = at.distance_to(crab.point)
		if away < gap:
			gap = away
			best = crab
	return best


func advance(delta: float, busy: bool) -> void:
	var stage: Stage = _stage
	var hero: Vector2 = stage.traveller.point
	if _last.is_finite() and delta > 0:
		_rush = lerpf(_rush, hero.distance_to(_last) / delta, 1 - exp(-delta * 7))
	_last = hero
	near = null
	var best: float = REACH
	for crab: RiverCrab in _journey.scene.crabs:
		var gap: float = hero.distance_to(crab.point)
		if gap > 46:
			continue
		crab.advance(0.0 if busy else delta, stage.time, _journey.paths, hero, _rush)
		if gap < best and wanted(crab.species) and crab.catchable():
			best = gap
			near = crab
	_follow(delta)


func take() -> void:
	var crab: RiverCrab = near
	var stage: Stage = _stage
	if not crab or not wanted(crab.species):
		return
	crab.taken = true
	crab.hide()
	near = null
	stage.save.river_crabs.append(crab.species)
	_carry(crab.species, crab.body())
	stage.traveller.cancel()
	stage.sound.play("star", 0.72, 1.1 + 0.14 * stage.save.river_crabs.size())
	stage.effects.burst(crab.body(), RiverCrab.TINTS[crab.species], 40, 1.3, 0.9)
	_journey.checkpoint()
	if complete():
		stage.notice.emit("Все три краба с тобой! Нимфадора ждёт")
	else:
		stage.notice.emit(
			"%s пойман · %d из 3" % [RiverCrab.NAMES[crab.species], stage.save.river_crabs.size()]
		)
	_journey.track()


func cast(cursor: Vector2, assist: bool) -> bool:
	var stage: Stage = _stage
	var eye: Vector3 = stage.camera.project_ray_origin(cursor)
	var ray: Vector3 = stage.camera.project_ray_normal(cursor)
	var target: RiverCrab
	var best: float = INF
	for crab: RiverCrab in _journey.scene.crabs:
		if not crab.visible or crab.taken or crab.buried > 0.6:
			continue
		var way: Vector3 = crab.body() - eye
		if way.dot(ray) <= 0 or crab.point.distance_to(stage.traveller.point) > 13:
			continue
		var miss: float = way.cross(ray).length()
		if miss < (2.6 if assist else 0.8) and miss < best:
			best = miss
			target = crab
	if not target:
		return false
	stage.fire(target.body(), RiverCrab.TINTS[target.species], _bubble.bind(target))
	return true


func _bubble(crab: RiverCrab) -> void:
	if crab.taken:
		return
	crab.trap()
	_stage.sound.play("pop", 0.6, 1.1)


## A caught crab travels behind the pupil in a bubble of its own.
func _carry(kind: int, from: Vector3 = Vector3.INF) -> void:
	var passenger: Node3D = Node3D.new()
	var rider: ReefFoe = ReefFoe.new()
	rider.archive = "res://assets/art/grotto.wsp"
	rider.model = "crab%d" % kind
	rider.species = kind
	rider.scale = Vector3.ONE * 0.2
	passenger.add_child(rider)
	passenger.add_child(AirSphere.make(0.33))
	_journey.scene.add_child(passenger)
	passenger.global_position = from if from.is_finite() else _seat(_train.size())
	_train.append(passenger)


func _seat(index: int) -> Vector3:
	var walker: Traveller = _stage.traveller
	var hero: Vector3 = walker.hero.position
	var back: Vector3 = Vector3.BACK.rotated(Vector3.UP, walker.hero.rotation.y)
	var side: Vector3 = back.cross(Vector3.UP)
	# Two beside the shoulders and one above the hat, never over the face.
	var place: Vector2 = [Vector2(-0.95, 1.15), Vector2(0.95, 1.15), Vector2(-0.62, 2.55)][index % 3]
	var bob: float = 0.09 * sin(_stage.time * 1.9 + index * 2.1)
	return hero + back * 0.3 + side * place.x + Vector3.UP * (place.y + bob)


func _follow(delta: float) -> void:
	for i: int in range(_train.size()):
		var passenger: Node3D = _train[i]
		passenger.global_position = passenger.global_position.lerp(_seat(i), 1 - exp(-delta * 4.2))
		var rider: ReefFoe = passenger.get_child(0) as ReefFoe
		rider.animate(_stage.time * 0.7 + i, 0, 0.2)
		rider.rotation.y += delta * 0.5


## Hand the next crab over. It leaves the train and flies to the cauldron.
func give() -> Node3D:
	return _train.pop_front() if _train else null
