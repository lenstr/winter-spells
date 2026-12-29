class_name AirRace
extends RefCounted

const LIMIT: float = 95.0
var gates: Array[WorldAnchor] = []
var elapsed: float = 0.0
var count: int = 0
var active: bool = false
var hoop: Node3D
var _world: Stage
var _guide: Glints
var _remaining: float = 0
var _flash: Node3D


func _init(stage: Stage) -> void:
	_world = stage
	for anchor: WorldAnchor in stage.valley.anchors:
		if anchor.kind == WorldAnchor.Kind.RING:
			gates.append(anchor)
	gates.sort_custom(_order)


static func _order(a: WorldAnchor, b: WorldAnchor) -> bool:
	return a.index < b.index


func target() -> Vector3:
	return gates[count].global_position if active else Vector3.INF


func begin() -> void:
	if gates.is_empty() or active:
		return
	if not hoop:
		var library: ArtPack = ArtPack.get_pack("lake")
		hoop = library.make("race")
		_flash = library.make("race")
		_world.add_child(hoop)
		_world.add_child(_flash)
		_guide = Glints.new()
		_guide.setup(148, 1.51, 0.61, 0.13)
		_world.add_child(_guide)
	_world.traveller.cancel()
	active = true
	count = 0
	elapsed = 0.0
	hoop.show()
	_flash.hide()
	_guide.show()
	advance(_world.flight, 0)
	_world.notice.emit("Летите через золотые кольца. Стрелка укажет направление.")


func cancel() -> void:
	active = false
	if hoop:
		hoop.hide()
		_guide.hide()


func bearing(flight: Pilot) -> float:
	var offset: Vector3 = flight.at - target()
	return angle_difference(flight.yaw, atan2(offset.x, offset.z))


func advance(flight: Pilot, delta: float) -> void:
	if _remaining > 0:
		_remaining = maxf(0, _remaining - delta)
		_flash.scale = Vector3.ONE * (1 + (0.52 - _remaining) * 1.6)
		_flash.rotate_object_local(Vector3.BACK, delta * 1.6)
		_flash.visible = _remaining > 0.09
	if not active:
		return
	elapsed += delta
	if elapsed >= LIMIT:
		cancel()
		_world.notice.emit("Время вышло. Попробуем ещё раз?")
		return
	var current: WorldAnchor = gates[count]
	var at: Vector3 = current.global_position
	var center: Vector3 = flight.at + Vector3.UP * 1.6
	var distance: float = center.distance_to(at)
	hoop.position = at
	hoop.basis = _world.camera.basis * Basis(Vector3.BACK, _world.time * 0.53)
	hoop.scale = Vector3.ONE * (current.radius / 4.38)
	_illuminate(center, at, distance, current.radius)
	if distance < current.radius:
		_pass(flight, at)


func _illuminate(center: Vector3, at: Vector3, distance: float, radius: float) -> void:
	_guide.begin()
	for i: int in range(24):
		var angle: float = TAU * i / 24 + _world.time * 0.53
		_guide.put(
			at + _world.camera.basis * Vector3(cos(angle), sin(angle), 0) * radius,
			0.82 if i % 2 else 1.21,
			Color("ffb735")
		)
	var direction: Vector3 = center.direction_to(at)
	var right: Vector3 = direction.cross(Vector3.UP).normalized()
	var up: Vector3 = right.cross(direction)
	var landing: Vector3 = center + direction * 2
	var steps: int = clampi(ceili(distance * 1.7), 6, 110)
	for i: int in range(steps):
		var t: float = fposmod(i / float(steps) + _world.time * 7.61 / maxf(distance, 1.0), 1.0)
		var curl: float = i * 2.39 + _world.time * 1.31
		var orbit: Vector3 = right * sin(curl) + up * cos(curl)
		var pos: Vector3 = landing.lerp(at, t) + orbit * 0.25
		var color: Color = Color("f9a739") if i % 3 else Color("fff5bf")
		_guide.put(pos, (0.31 + 0.29 * t) * smoothstep(0, 0.16, t), color)
	_guide.end()


func _pass(flight: Pilot, at: Vector3) -> void:
	_remaining = 0.52
	_flash.transform = hoop.transform
	_flash.show()
	_world.effects.burst(at, Color("ffd468"), 93, 3.8, 1.24)
	_world.sound.play("star", 0.76, 1 + 0.06 * count)
	count += 1
	flight.boost = 1.51
	if count < gates.size():
		return
	cancel()
	var record: Progress = _world.save
	if record.race_best == 0 or elapsed < record.race_best:
		record.race_best = elapsed
	_world.errands.award("race", "Выше шпилей")
	_world.context.ledger.store()
	_world.notice.emit(
		"Гонка пройдена за %s! Лучшее время · %s." % [clock(elapsed), clock(record.race_best)]
	)


static func clock(seconds: float) -> String:
	return ("%.1f с" % seconds).replace(".", ",")
