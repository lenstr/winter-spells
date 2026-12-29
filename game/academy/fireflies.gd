class_name FireflyGarden
extends RefCounted

const HUES: Array[Color] = [
	Color("ff4274"), Color("ff9827"), Color("f5df45"), Color("33eacb"), Color("9980ff")
]
var room: SchoolSector
var zone: SchoolTrigger
var rainbow: WorldPiece
var count: int = 0
var round_index: int = 0
var flowers: Array[Flower] = []
## The mushroom tune sets this to one on every note. Fireflies dance to it.
var pulse: float = 0.0
var _clock: float = 0
var _finale: float = -1


class Flower:
	var bug: WorldPiece
	var wings: Array[WorldPiece] = []
	var blossom: WorldPiece
	var index: int
	var base: Vector3
	var tip: Vector3
	var caught: float = -1.0

	func _init(marker: WorldAnchor) -> void:
		index = marker.index
		bug = marker.get_parent() as WorldPiece
		wings.append(bug.get_node("Left") as WorldPiece)
		wings.append(bug.get_node("Right") as WorldPiece)
		blossom = bug.get_node("../Blossom") as WorldPiece
		base = bug.position
		tip = blossom.position

	func animate(t: float, round_index: int, pulse: float) -> void:
		var phase: float = t * 1.82 + 2.24 * index + round_index * 3.65
		var age: float = t - caught
		var light: float = 0.0 if caught < 0 else smoothstep(0.19, 0.85, age)
		var bob: float = cos(phase) * 0.237
		bug.position = base + Vector3(sin(phase * 0.66) * 0.33, bob, 0)
		bug.position.y = lerpf(bug.position.y, tip.y, light)
		bug.rotation.z = 0.126 * sin(phase)
		var dance: float = 0.13 * pulse * pulse
		bug.scale = Vector3(1 + dance, 1 - dance, 1 + dance) * maxf(0.001, 1 - light)
		bug.visible = light < 0.999
		wings[1].rotation.y = sin(t * 22 + index) * 0.84
		wings[0].rotation.y = -wings[1].rotation.y
		blossom.position = tip + Vector3.UP * bob * 0.34
		blossom.rotation.z = 0.13 * sin(phase)
		blossom.scale = Vector3.ONE * (0.168 + light * (0.832 + 0.086 * sin(age * 5)))


func _init(campus: Campus) -> void:
	room = campus.sector("class4")
	if not room:
		return
	rainbow = room.get_node_or_null("Rainbow")
	zone = room.get_node_or_null("FireflyActivity")
	for anchor: WorldAnchor in campus.anchors:
		if anchor.kind == WorldAnchor.Kind.ACTION and anchor.key == "firefly":
			flowers.append(Flower.new(anchor))


func advance(delta: float) -> void:
	if not room or not room.visible:
		return
	_clock += delta
	pulse = maxf(0.0, pulse - delta * 3.4)
	var glow: float = 0 if _finale < 0 else School.smooth(0.42, 1.44, _clock - _finale)
	if rainbow:
		rainbow.visible = glow > 0
		rainbow.scale.y = maxf(0.001, glow)
	for flower: Flower in flowers:
		flower.animate(_clock, round_index, pulse)


func active(walker: Traveller) -> bool:
	if not room or not room.visible or flowers.is_empty():
		return false
	return zone and zone.contains(walker.hero.position)


func finished() -> bool:
	return count == flowers.size() and _clock - _finale > 1.46


func _flower_near(stage: Stage, screen: Vector2, limit: float) -> bool:
	for flower: Flower in flowers:
		var at: Vector3 = flower.blossom.global_position
		if stage.camera.is_position_behind(at):
			continue
		if stage.camera.unproject_position(at).distance_to(screen) <= limit:
			return true
	return false


## Returns whether a firefly was caught or a new round has begun. A tap on
## the screen only counts within the limit from a firefly, in pixels.
func capture(stage: Stage, screen: Vector2 = Vector2.INF, limit: float = INF) -> bool:
	var hero: SchoolActor = stage.traveller.hero
	if count == flowers.size():
		if not finished() or (screen.is_finite() and not _flower_near(stage, screen, limit)):
			return false
		stage.traveller.cancel()
		for flower: Flower in flowers:
			flower.caught = -1.0
		count = 0
		round_index += 1
		_finale = -1.0
		return true
	var choice: Flower
	var distance: float = INF
	for flower: Flower in flowers:
		if flower.caught >= 0:
			continue
		var at: Vector3 = flower.bug.global_position
		var gap: float = absf(room.to_local(at).x - room.to_local(hero.position).x)
		if screen.is_finite():
			if stage.camera.is_position_behind(at):
				continue
			gap = stage.camera.unproject_position(at).distance_to(screen)
		if gap < distance:
			distance = gap
			choice = flower
	if not choice or (screen.is_finite() and distance > limit):
		return false
	stage.traveller.cancel()
	stage.traveller.velocity = Vector2.ZERO
	choice.caught = _clock
	count += 1
	stage.effects.cast(hero, choice.bug.global_position, HUES[posmod(choice.index, HUES.size())])
	stage.sound.play("star", 0.73, 0.72 + 0.11 * count)
	if count == flowers.size():
		_finale = _clock
		stage.sound.play("seal")
		stage.effects.celebrate(room.to_global(Vector3(0, 0.31, -4.1)))
		stage.notice.emit("Все цветы проснулись!")
	return true
