class_name CaterpillarCorner
extends PlayCorner

const PAINTS: Array[String] = ["красной", "жёлтой", "синей"]
const POT: int = 3
const POUR: float = 0.44
var _parts: Array[ToyModel] = []
var _rest: Array[Vector3] = []
var _pots: Array[Node3D] = []
var _drops: Array[ToyModel] = []
var _wings: Array[Flier] = []
var _splash: PackedFloat32Array = [INF, INF, INF, INF, INF]
var _shown_wish: int = -1
var _knocked: float = INF
var _mood: StringName = &""
var _head: Node3D
var _head_rest: Vector3
var _cocoon: ToyModel
var _dream: Node3D
var _body: Node3D
var _wish: ToyModel
var _dream_height: float


class Flier:
	var root: Node3D
	var left: Node3D
	var right: Node3D
	var body: ToyModel
	var butterfly: CaterpillarSpell.Butterfly

	func _init(node: Node3D) -> void:
		root = node
		left = node.get_node("Left")
		right = node.get_node("Right")
		body = node.get_node("Body")

	func wear(next: CaterpillarSpell.Butterfly) -> void:
		if butterfly == next:
			return
		butterfly = next
		root.visible = next != null
		if next:
			for model: ToyModel in [body, left.get_node("Wing"), right.get_node("Wing")]:
				model.paint(next.colors)


func _begin() -> void:
	_head = piece("Caterpillar/Head")
	_head_rest = _head.position
	_cocoon = piece("Cocoon") as ToyModel
	_dream = piece("Dream")
	_body = piece("Caterpillar")
	_wish = piece("Dream/Wish") as ToyModel
	_dream_height = _dream.position.y
	for i: int in range(CaterpillarSpell.PARTS):
		var part: ToyModel = spot.get_node("Caterpillar/Segment%d" % (i + 1))
		_parts.append(part)
		_rest.append(part.position)
	for i: int in range(POT):
		_pots.append(spot.get_node("Pots/Pot%d" % (i + 1)) as Node3D)
	for i: int in range(2):
		_drops.append(spot.get_node("Drops/Drop%d" % (i + 1)) as ToyModel)
	for node: Node in piece("Butterflies").get_children():
		_wings.append(Flier.new(node as Node3D))
	var spell: CaterpillarSpell = play.spell
	spell.poured.connect(_poured)
	spell.coloured.connect(_coloured)
	spell.spun.connect(_spun)
	spell.knocked.connect(_knock)
	spell.hatched.connect(_hatched)
	spell.returned.connect(_returned)
	for i: int in range(spell.parts.size()):
		_parts[i].paint([CaterpillarSpell.COLORS[spell.parts[i]]])


func item_count() -> int:
	return POT + 1


func item_at(index: int) -> Vector3:
	var phase: CaterpillarSpell.Phase = play.spell.phase
	if index == POT:
		if phase != CaterpillarSpell.Phase.COCOON:
			return Vector3.INF
		return _cocoon.to_global(Vector3.UP * 0.62)
	if phase != CaterpillarSpell.Phase.PAINT:
		return Vector3.INF
	return _pots[index].to_global(Vector3.UP * 0.28)


func caption(index: int) -> String:
	if index == POT:
		return "Постучать в кокон"
	return "Капнуть %s краской" % PAINTS[index]


func touch(index: int) -> void:
	if index == POT:
		play.spell.knock()
	else:
		play.spell.pour(index)


func suggestion() -> int:
	var spell: CaterpillarSpell = play.spell
	if spell.phase == CaterpillarSpell.Phase.COCOON:
		return POT
	if spell.phase != CaterpillarSpell.Phase.PAINT or spell.parts.size() >= 5:
		return -1
	# Show the paints of the dreamed colour one after another.
	for paint: int in range(POT):
		if spell.drops.is_empty() and CaterpillarSpell.needs(spell.wish, paint):
			return paint
		if spell.drops.size() == 1 and CaterpillarSpell.mix(spell.drops[0], paint) == spell.wish:
			return paint
	return -1


func _poured(paint: int, order: int) -> void:
	if not watching():
		return
	host.ring(&"drip", 0.62, 1.0 + 0.19 * order, item_at(paint))
	_drops[order].paint([CaterpillarSpell.COLORS[paint]])


func _coloured(index: int, color: int, wished: bool) -> void:
	_parts[index].paint([CaterpillarSpell.COLORS[color]])
	_splash[index] = 0.0
	if not watching():
		return
	var at: Vector3 = _parts[index].to_global(Vector3.UP * 0.4)
	stage.effects.burst(at, CaterpillarSpell.COLORS[color], 46, 1.15, 0.8, 1.1)
	host.ring(&"splat", 0.6, 1.0 + index * 0.07, at)
	if wished:
		host.ring(&"note", 0.5, 2.0, at)
		host.ring(&"giggle", 0.45, 1.25, _head.global_position)
		stage.effects.burst(_head.to_global(Vector3.UP), Conjuring.ROSE, 30, 0.9, 1.0, 1.2)


func _spun() -> void:
	if watching():
		host.ring(&"whirl", 0.55, 1.0, _cocoon.global_position)


func _knock(count: int) -> void:
	_knocked = 0.0
	if watching():
		var at: Vector3 = _cocoon.to_global(Vector3.UP * 0.7)
		host.ring(&"clack", 0.6, 0.84 + 0.18 * count, at)
		stage.effects.burst(at, Conjuring.AMBER, 16 * count, 0.9, 0.7)


func _hatched(butterfly: CaterpillarSpell.Butterfly) -> void:
	if not watching():
		return
	var at: Vector3 = _cocoon.to_global(Vector3.UP * 0.7)
	for color: Color in butterfly.colors:
		stage.effects.burst(at, color, 30, 1.8, 1.4, 1.2)
	host.ring(&"tada", 0.7, 1.0, at)
	stage.notice.emit(
		"Все цвета сбылись! Золотая бабочка!" if butterfly.golden else "Бабочка твоих цветов!"
	)


func _returned() -> void:
	_splash.fill(INF)
	for part: ToyModel in _parts:
		part.paint([CaterpillarSpell.PLAIN])
	if watching():
		host.ring(&"giggle", 0.4, 1.35, _head.global_position)


func advance(delta: float) -> void:
	var spell: CaterpillarSpell = play.spell
	_knocked += delta
	_crawl(spell, delta)
	_paint_drops(spell)
	_cocoon_pose(spell)
	_dream_pose(spell, delta)
	for i: int in range(_wings.size()):
		var flier: Flier = _wings[i]
		flier.wear(spell.butterflies[i] if i < spell.butterflies.size() else null)
		if flier.butterfly:
			_fly(flier)


func _crawl(spell: CaterpillarSpell, _delta: float) -> void:
	var hidden: float = 0.0
	var appear: float = INF
	match spell.phase:
		CaterpillarSpell.Phase.SPIN:
			hidden = smoothstep(0.1, 1.35, spell.clock)
		CaterpillarSpell.Phase.COCOON, CaterpillarSpell.Phase.HATCH:
			hidden = 1.0
		CaterpillarSpell.Phase.PAINT:
			if spell.parts.is_empty() and spell.drops.is_empty() and not spell.butterflies.is_empty():
				appear = spell.clock
	var middle: Vector3 = _cocoon.position - _body.position
	for i: int in range(_parts.size() + 1):
		var node: Node3D = _head if i == 0 else _parts[i - 1]
		var rest: Vector3 = _head_rest if i == 0 else _rest[i - 1]
		var age: float = INF if i == 0 else _splash[i - 1]
		if i > 0:
			_splash[i - 1] += _delta
		var wave: float = sin(play.time * 2.4 - i * 0.92)
		var grow: float = 1.0 - hidden
		if appear < 3.0:
			grow = smoothstep(0.0, 0.45, appear - i * 0.17)
		var wobble: float = jelly(age, 0.32, 17)
		node.visible = grow > 0.01
		node.position = rest.lerp(middle, hidden)
		node.position.y += 0.05 * maxf(0, wave) + hidden * 0.4 * sin(PI * hidden)
		node.scale = Vector3(1 + wobble, 1 - wobble + 0.03 * wave, 1 + wobble) * maxf(0.001, grow)
	var glee: bool = _splash_age(spell) < 1.1 or (appear < 1.6)
	var mood: StringName = &"Happy" if glee or fposmod(play.time, 4.3) < 0.13 else &"Awake"
	if mood != _mood:
		_mood = mood
		face(_head, mood)
	_head.rotation.z = 0.07 * sin(play.time * 1.3)


func _splash_age(spell: CaterpillarSpell) -> float:
	return _splash[spell.parts.size() - 1] if not spell.parts.is_empty() else INF


func _paint_drops(spell: CaterpillarSpell) -> void:
	var next: int = mini(spell.parts.size(), _parts.size() - 1)
	var bowl: Vector3 = spot.to_local(_parts[next].global_position) + Vector3(0, 1.0, 0.1)
	for i: int in range(_drops.size()):
		var drop: ToyModel = _drops[i]
		drop.visible = i < spell.drops.size()
		if not drop.visible:
			continue
		var from: Vector3 = spot.to_local(_pots[spell.drops[i]].global_position) + Vector3.UP * 0.4
		var last: bool = i == spell.drops.size() - 1
		var t: float = minf(1.0, spell.clock / POUR) if last else 1.0
		var arc: float = 4.0 * t * (1.0 - t)
		var side: float = -0.13 if i == 0 else 0.13
		var place: Vector3 = bowl + Vector3(side, 0.04 * sin(play.time * 3.1 + i * PI), 0)
		var melt: float = 0.0
		if spell.drops.size() == 2:
			# Both drops whirl into one and fall on the back below.
			melt = clampf((spell.clock - POUR) / (CaterpillarSpell.MIXING - POUR), 0, 1)
			place = bowl + Vector3(side, 0, 0).rotated(Vector3.UP, melt * 9.0) * (1.0 - melt)
			place.y -= 0.42 * melt * melt
			var blend: int = CaterpillarSpell.mix(spell.drops[0], spell.drops[1])
			if melt > 0.42:
				drop.paint([CaterpillarSpell.COLORS[blend]])
		drop.position = from.lerp(place, t) + Vector3.UP * arc * 0.55
		var stretch: float = 1.0 + 0.3 * arc
		drop.scale = Vector3(1 / stretch, stretch, 1 / stretch) * (1.25 + 0.35 * melt)


func _cocoon_pose(spell: CaterpillarSpell) -> void:
	var size: float = 0.0
	var sway: float = 0.05 * sin(play.time * 1.9)
	match spell.phase:
		CaterpillarSpell.Phase.SPIN:
			size = smoothstep(0.55, 1.7, spell.clock)
			_cocoon.rotation.y = -6.0 * (1.0 - size)
		CaterpillarSpell.Phase.COCOON:
			size = 1.0
			sway += jelly(_knocked, 0.42, 16)
			sway += 0.05 * sin(play.time * 23) * smoothstep(6.0, 11.0, spell.clock)
		CaterpillarSpell.Phase.HATCH:
			size = 1.0 - smoothstep(0.0, 0.22, spell.clock)
	_cocoon.visible = size > 0.01
	_cocoon.scale = Vector3.ONE * maxf(0.001, size) * (1.0 + 0.09 * spell.knocks)
	_cocoon.rotation.z = sway


func _dream_pose(spell: CaterpillarSpell, delta: float) -> void:
	var asking: bool = spell.phase == CaterpillarSpell.Phase.PAINT and spell.parts.size() < 5
	var size: float = ease_to(_dream.scale.x, 1.0 if asking else 0.001, 7, delta)
	_dream.scale = Vector3.ONE * size
	_dream.visible = size > 0.02
	_dream.position.y = _dream_height + 0.045 * sin(play.time * 1.6)
	var eye: Vector3 = stage.camera.global_position - _dream.global_position
	_dream.global_rotation.y = atan2(eye.x, eye.z)
	if _shown_wish != spell.wish and asking:
		_shown_wish = spell.wish
		_wish.paint([CaterpillarSpell.COLORS[spell.wish]])
	_wish.scale = Vector3.ONE * (1.0 + 0.06 * sin(play.time * 4))


## A new butterfly thanks the pupil with a few circles overhead and then
## joins the slow dance under the roof.
func _fly(flier: Flier) -> void:
	var butterfly: CaterpillarSpell.Butterfly = flier.butterfly
	var age: float = butterfly.age
	var seed_phase: float = butterfly.number * 2.13
	var t: float = play.time * 0.62 + seed_phase
	var dance: Vector3 = Vector3(sin(t * 0.83) * 3.6, 3.35 + 0.42 * sin(t * 1.7), 1.3)
	dance.z += 2.5 * cos(t * 0.61)
	var room: Node3D = host.room
	var start: Vector3 = room.to_local(_cocoon.global_position) + Vector3.UP * (0.7 + age * 0.4)
	var hero: Vector3 = room.to_local(stage.traveller.hero.global_position)
	var ring: Vector3 = Vector3(cos(age * 1.7), 0, sin(age * 1.7)) * 0.95
	var near: Vector3 = hero + ring + Vector3.UP * (2.05 + 0.16 * sin(age * 3.1))
	var at: Vector3 = start.lerp(near, smoothstep(0.7, 2.6, age))
	at = at.lerp(dance, smoothstep(9.0, 12.0, age))
	if butterfly.leaving >= 0:
		at += Vector3(0, 1.3, -2.8) * butterfly.leaving * butterfly.leaving * 0.4
	flier.root.global_position = room.to_global(at)
	var size: float = smoothstep(0.0, 0.8, age) * (0.72 if age > 9 else 0.62)
	if butterfly.leaving >= 0:
		size *= 1.0 - smoothstep(2.5, 4.0, butterfly.leaving)
	flier.root.scale = Vector3.ONE * maxf(0.001, size)
	var eye: Vector3 = stage.camera.global_position - flier.root.global_position
	flier.root.global_rotation = Vector3(-0.18, atan2(eye.x, eye.z) + 0.5 * sin(t * 1.3), 0)
	var beat: float = 0.3 + 0.75 * sin(play.time * 9.5 + seed_phase)
	flier.left.rotation.y = -beat
	flier.right.rotation.y = beat
	if butterfly.golden and int(play.time * 9) != int((play.time - 0.016) * 9):
		stage.effects.burst(flier.root.global_position, Conjuring.AMBER, 2, 0.34, 0.9, 0.7)
