class_name Workshops
extends RefCounted

const PITCHES: Array[float] = [329.63, 246.94, 329.63]
var triggers: Array[SchoolTrigger] = []
var secrets: Array[SecretChamber] = []
var desks: Array[Exhibit] = []
var nearby: SchoolTrigger
var exhibit: Exhibit
var _notes: int = 0
var _next: float = 0.0


class SecretChamber:
	var trigger: SchoolTrigger
	var gate: WorldPiece
	var riddle: SecretRiddle
	var jewel: WorldPiece
	var start: float
	var lift: float = 0.0
	var unlocked: bool = false
	var entered: bool = false
	var _stage: Stage

	func _init(marker: SchoolTrigger) -> void:
		trigger = marker
		gate = marker.get_parent() as WorldPiece
		riddle = gate.get_node("Riddle")
		jewel = gate.get_node("../Plinth/Crystal")
		start = jewel.position.y

	func advance(stage: Stage, delta: float) -> void:
		if not _stage:
			_stage = stage
			riddle.setup(PupilVisitor.new(stage))
			riddle.solved.connect(_open)
		if not riddle.is_visible_in_tree():
			_close()
			return
		riddle.advance(delta)
		if not unlocked:
			if riddle.inside():
				riddle.greet(delta)
			return
		var local: Vector3 = gate.to_local(stage.traveller.hero.position)
		if local.z < -0.5 and absf(local.x) < 3.9:
			entered = true
		elif (entered and local.z > 0.85) or local.z > 7.5:
			_close()
			return
		if lift < 1.0:
			lift = minf(1, lift + delta * 0.95)
			if lift >= 0.9:
				stage.traveller.secret_mask |= gate.unlock_mask
		jewel.show()
		jewel.position.y = start + 0.11 * sin(stage.time * 1.4)
		var acquired: bool = trigger.index in stage.save.souvenirs
		jewel.rotation.z = stage.time * (0.73 if acquired else 0.14)
		jewel.scale = Vector3.ONE * (1.12 if acquired else 0.8)

	func _open() -> void:
		unlocked = true
		trigger.enabled = false
		_stage.traveller.cancel()

	## Relock only after the visitor has cleared the moving panels.
	func _close() -> void:
		if riddle.state != SecretRiddle.State.IDLE:
			riddle.reset()
		if not unlocked:
			return
		unlocked = false
		entered = false
		lift = 0
		trigger.enabled = true
		jewel.hide()
		_stage.traveller.secret_mask &= ~gate.unlock_mask


class Exhibit:
	var focus: WorldAnchor
	var room: SchoolSector
	var elapsed: float = 3.0
	var distance: float = INF

	func _init(marker: WorldAnchor, sector: SchoolSector) -> void:
		focus = marker
		room = sector

	func advance(delta: float) -> void:
		if elapsed >= 3:
			return
		elapsed = minf(3.0, elapsed + delta)
		var weight: float = sin(PI * elapsed / 3.0)
		for piece: WorldPiece in room.pieces:
			if piece.motion:
				piece.magic = weight * weight

	func activate(stage: Stage) -> void:
		elapsed = 0.0
		stage.effects.cast(stage.traveller.hero, focus.global_position, stage.effects.wand_color)
		match focus.index:
			0, 1:
				stage.sound.play("pages", 0.72, 1.15 if focus.index == 0 else 0.79)
			3, 4:
				stage.sound.play("star", 0.63, 1.3 if focus.index == 3 else 0.9)


func _init(wings: Campus) -> void:
	triggers = wings.triggers
	for marker: SchoolTrigger in triggers:
		if marker.key == "secret":
			secrets.append(SecretChamber.new(marker))
	for marker: WorldAnchor in wings.anchors:
		if marker.kind == WorldAnchor.Kind.ACTION and marker.key.begins_with("workshop"):
			var room: SchoolSector = wings.sector(marker.key)
			if room:
				desks.append(Exhibit.new(marker, room))


func advance(stage: Stage, delta: float) -> void:
	var walker: Traveller = stage.traveller
	var zone: String = walker.paths.zone(walker.point)
	nearby = null
	exhibit = null
	for door: SecretChamber in secrets:
		door.advance(stage, delta)
	for trigger: SchoolTrigger in triggers:
		if trigger.contains(walker.hero.position):
			if trigger.key == "relic" and not zone.ends_with("Secret"):
				continue
			nearby = trigger
			break
	for desk: Exhibit in desks:
		desk.advance(delta)
		if desk.focus.key == zone:
			desk.distance = walker.point.distance_to(SchoolPaths.flat(desk.focus.global_position))
			exhibit = desk
	if _notes > 0:
		_next -= delta
		if _next <= 0:
			stage.sound.play("bell", 0.62, PITCHES[3 - _notes] / 2033.0)
			_next += 0.57
			_notes -= 1


func hint() -> String:
	if nearby:
		var lock: SecretChamber = _chamber()
		return lock.riddle.hint() if lock else nearby.caption
	if not exhibit:
		return ""
	if exhibit.focus.index < 6 and exhibit.distance > exhibit.focus.radius:
		return "Подойти к экспонату"
	return exhibit.focus.caption


func _chamber() -> SecretChamber:
	for door: SecretChamber in secrets:
		if door.trigger == nearby:
			return door
	return null


func use(player: PlayerScreen, cursor: Vector2 = Vector2.INF) -> bool:
	if nearby:
		match nearby.key:
			"secret":
				return _chamber().riddle.use(cursor)
			"relic":
				Pastime.new(player, nearby.index)
				return true
			"harp":
				Recital.new(player, true)
				return true
	if not exhibit:
		return false
	var id: int = exhibit.focus.index
	if id == 6 or id == 7:
		Pastime.new(player, 1 if id == 6 else 0)
		return true
	if exhibit.distance > exhibit.focus.radius:
		return approach(player, exhibit.focus)
	if id == 2:
		Recital.new(player, false)
	else:
		exhibit.activate(player.world)
		if id == 5:
			_notes = 3
			_next = 0
	return true


func approach(player: PlayerScreen, marker: WorldAnchor) -> bool:
	var walker: Traveller = player.world.traveller
	var at: Vector2 = SchoolPaths.flat(marker.global_position)
	var direction: Vector2 = at.direction_to(walker.point)
	var goal: Vector2 = at + direction * 2.35
	for i: int in range(20):
		var spot: Vector2 = (
			at + (goal - at).rotated((1 if i % 2 == 0 else -1) * ceili(i * 0.5) * PI / 10)
		)
		if not walker.paths.can_step(spot, walker.secret_mask):
			continue
		var yaw: float = atan2(spot.x - at.x, spot.y - at.y)
		if walker.guide(marker.key, marker.caption, spot, yaw):
			return true
	return false
