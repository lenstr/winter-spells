class_name VillageFeast
extends RefCounted

## All six lights call the neighbours to the square. They arrive in their
## own burst of bubbles, dance around the star and swim home again.
const LENGTH: float = 52.0
const CENTRE: Vector3 = Vector3(0, -10.44, 21.4)
const RADIUS: float = 5.4
const TUNE: Array[int] = [0, 2, 4, 2, 3, 4, 2, 0, 1, 2, 3, 1, 0, 2, 4, 4]

var active: bool = false
## The owner stores its children, including while it is being built.
## Do not keep a retired profile alive through this back reference.
var _parent_ref: WeakRef
var _life: VillageLife:
	get:
		var parent: VillageLife = _parent_ref.get_ref()
		return parent
var _guests: Array[VillageResident] = []
var _age: float = 0
var _beat: int = 0


func _init(life: VillageLife) -> void:
	_parent_ref = weakref(life)


func start() -> void:
	if active or _life.finished() < _life.deeds.size():
		return
	active = true
	_age = 0
	_beat = 0
	_guests.assign(_life.residents)
	var middle: Vector3 = _life.dive.level.to_global(CENTRE)
	for i: int in range(_guests.size()):
		var guest: VillageResident = _guests[i]
		var bearing: float = _bearing(i)
		var door: Vector3 = middle + Vector3(sin(bearing), 0, cos(bearing)) * (RADIUS + 3.2)
		door.y = guest.global_position.y
		_appear(guest, door)
		guest.summon(_station(i, 0))
	_life.stage.sound.play("seal", 0.7, 1.1)
	_life.stage.notice.emit("Вся деревня спешит на площадь!")
	if "feast" not in _life.stage.save.village:
		_life.stage.save.village.append("feast")
		_life.stage.context.ledger.store()


func _bearing(i: int) -> float:
	# Leave the side of the landing open for the visitor's view.
	return lerpf(0.7, TAU - 0.7, (i + 0.5) / maxf(1, _guests.size()))


func _station(i: int, turn: float) -> Vector3:
	var bearing: float = _bearing(i) + 0.22 * sin(turn)
	var middle: Vector3 = _life.dive.level.to_global(CENTRE)
	var at: Vector3 = middle + Vector3(sin(bearing), 0, cos(bearing)) * RADIUS
	at.y = _guests[i].global_position.y + 0.22 * maxf(0, sin(turn * 2 + i * 1.3))
	return at


func _appear(guest: VillageResident, at: Vector3) -> void:
	guest.figure.model.global_position = at
	_life.stage.effects.burst(at + Vector3.UP * 0.8, Color("bff8ff"), 26, 1.5, 0.9)


func guide() -> String:
	return "Праздник на площади!"


func advance(delta: float, _busy: bool) -> void:
	if not active:
		return
	_age += delta
	for i: int in range(_guests.size()):
		_guests[i].summon(_station(i, _age * 0.9))
		if _age > 3:
			_guests[i].figure.wave = 0.5 + 0.5 * sin(_age * 3 + i * 0.8)
	var middle: Vector3 = _life.dive.level.to_global(CENTRE)
	# A ring of light turns over the star in time with the tune.
	for i: int in range(18):
		var spin: float = i * TAU / 18 + _age * 0.7
		var height: float = 3.3 + 0.7 * sin(_age * 1.3 + i * 0.7)
		var at: Vector3 = middle + Vector3(cos(spin) * 4.2, height, sin(spin) * 4.2)
		var lamp: ReefLantern = _life.garland[i % _life.garland.size()]
		_life.shine(at, 0.85, Color(lamp.tint, 0.72 * _fade()))
	if _age > 2.4 and floori((_age - 2.4) / 0.46) >= _beat:
		var note: int = TUNE[_beat % TUNE.size()]
		_life.stage.sound.play("bell", 0.24, ReefChime.PITCHES[note])
		if _beat % 8 == 0:
			var up: Vector3 = middle + Vector3(randf_range(-3, 3), 4.6, randf_range(-3, 3))
			var lamp: ReefLantern = _life.garland[(_beat / 8) % _life.garland.size()]
			_life.stage.effects.burst(up, lamp.tint, 60, 2.6, 1.7)
		_beat += 1
	if _age > LENGTH or _life.stage.traveller.hero.position.distance_to(middle) > 24:
		stop()
		_life.stage.notice.emit("Соседи расплываются по домам. Лира всегда рада повторить!")


func _fade() -> float:
	return smoothstep(0, 2.5, _age) * (1 - smoothstep(LENGTH - 3, LENGTH, _age))


func stop() -> void:
	if not active:
		return
	active = false
	for guest: VillageResident in _guests:
		guest.release()
		guest.go_home()
	_guests.clear()
