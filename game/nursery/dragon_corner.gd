class_name DragonCorner
extends PlayCorner

const NEST: int = DragonHide.SPOTS
const NAMES: Array[String] = ["тыкву", "шляпу", "чайник", "сундук", "жёлудь", "капусту"]
const TUNE: Array[float] = [1.0, 1.26, 1.5]
const ROCKETS: Array[float] = [-0.7, 0.6, 0.0, 0.8, -0.5, 0.1]
var _hides: Array[Hideout] = []
var _bells: Array[Node3D] = []
var _mood: StringName = &""
var _jack_at: int = -1
var _rockets: int = 0
var _puffed: int = -1
var _nest: Node3D
var _dragon: Node3D
var _left: Node3D
var _right: Node3D
var _tail: Node3D
var _jack: Node3D
var _bed: Vector3


class Hideout:
	var root: Node3D
	var hinge: Node3D
	var peek: Marker3D

	func _init(node: Node3D) -> void:
		root = node
		hinge = node.get_node("Hinge")
		peek = node.get_node("Peek")

	func lid(age: float) -> float:
		if age >= DragonHide.OPEN:
			return 0.0
		var up: float = smoothstep(0.0, 0.16, age) * (1.0 - smoothstep(1.25, 1.62, age))
		return up + PlayCorner.jelly(age, 0.13, 19) * float(age < 1.2)


func _begin() -> void:
	_nest = piece("Nest")
	_dragon = piece("Nest/Dragon")
	_left = piece("Nest/Dragon/Left")
	_right = piece("Nest/Dragon/Right")
	_tail = piece("Tail")
	_jack = piece("Jack")
	_bed = _dragon.position
	for node: Node in piece("Hideouts").get_children():
		_hides.append(Hideout.new(node as Node3D))
	for i: int in range(DragonHide.GOAL):
		_bells.append(_nest.get_node("Star%d" % (i + 1)) as Node3D)
	var hiding: DragonHide = play.hiding
	hiding.vanished.connect(_vanished)
	hiding.giggled.connect(_giggled)
	hiding.opened.connect(_opened)
	hiding.found.connect(_found)
	hiding.finished.connect(_finished)


## The nest has its own reach. Every hideout can be opened right beside it.
func contains(point: Vector3) -> bool:
	if spot.reach.contains(point):
		return true
	for hide: Hideout in _hides:
		if _beside(hide, point):
			return true
	return false


func _beside(hide: Hideout, point: Vector3) -> bool:
	var at: Vector3 = hide.root.global_position
	return Vector2(at.x - point.x, at.z - point.z).length() < 1.3


func choose(from: Vector3) -> int:
	var index: int = super(from)
	return index if index >= 0 and index != NEST and _beside(_hides[index], from) else NEST


func foot(index: int) -> Vector3:
	return _nest.global_position if index == NEST else _hides[index].root.global_position


func bulk(index: int) -> float:
	return 0.6 if index == NEST else 0.5


func item_count() -> int:
	return DragonHide.SPOTS + 1


func item_at(index: int) -> Vector3:
	if index == NEST:
		if play.hiding.phase in [DragonHide.Phase.NAP, DragonHide.Phase.HIDDEN]:
			return _nest.to_global(Vector3(0, 0.55, 0))
		return Vector3.INF
	return _hides[index].root.to_global(Vector3.UP * 0.42)


func caption(index: int) -> String:
	if index == NEST:
		if play.hiding.phase == DragonHide.Phase.NAP:
			return "Играть в прятки"
		return "Дракончик, ты где?" if play.hiding.phase == DragonHide.Phase.HIDDEN else ""
	return "Заглянуть в " + NAMES[index]


func touch(index: int) -> void:
	if index == NEST:
		play.hiding.wake()
	else:
		play.hiding.knock(index)


func suggestion() -> int:
	match play.hiding.phase:
		DragonHide.Phase.NAP:
			return NEST
		DragonHide.Phase.HIDDEN:
			if play.hiding.hidden_for > 24.0:
				return play.hiding.spot
	return -1


func pointer_lift(index: int) -> float:
	return 0.72 if index == NEST else 0.62


func _puff(at: Vector3) -> void:
	stage.effects.burst(at, Color("9ff2dc"), 34, 0.95, 0.8, 1.2)


func _vanished() -> void:
	if watching():
		host.ring(&"giggle", 0.6, 1.0, _dragon.global_position)
	_jack_at = -1


func _giggled(spot: int) -> void:
	if not watching():
		return
	var at: Vector3 = _hides[spot].root.global_position
	host.ring(&"giggle", 0.68, 1.05 + 0.05 * (spot % 3), at)
	stage.effects.burst(at + Vector3.UP * 0.75, Color("9ff2dc"), 6, 0.45, 0.9, 0.7)


func _opened(index: int, empty: bool) -> void:
	if empty:
		_jack_at = index
	if not watching():
		return
	var at: Vector3 = _hides[index].root.to_global(Vector3.UP * 0.6)
	host.ring(&"pop", 0.62, 1.0, at)
	if empty:
		host.ring(&"boing", 0.42, 1.35, at)
		stage.effects.burst(at, Conjuring.AMBER, 16, 0.8, 0.7)


func _found(spot: int, count: int) -> void:
	if not watching():
		return
	var at: Vector3 = _hides[spot].root.to_global(Vector3.UP * 0.8)
	host.ring(&"giggle", 0.7, 1.3, at)
	host.ring(&"note", 0.6, TUNE[count - 1], at)
	for color: Color in Conjuring.COLORS:
		stage.effects.burst(at, color, 22, 1.3, 1.0)
	var text: String = "Нашёлся! Спрячется ещё раз"
	stage.notice.emit(text if count < DragonHide.GOAL else "Ты нашёл дракончика три раза!")


func _finished() -> void:
	_rockets = 0
	if watching():
		host.ring(&"tada", 0.72, 1.0, _nest.global_position)


func advance(_delta: float) -> void:
	var hiding: DragonHide = play.hiding
	for i: int in range(_hides.size()):
		_hide_pose(i, hiding)
	for i: int in range(_bells.size()):
		face(_bells[i], &"Awake" if i < hiding.count else &"Asleep")
		_bells[i].rotation.z = 0.12 * sin(play.time * 1.7 + i)
	_dragon_pose(hiding)
	_jack_pose(hiding)


func _hide_pose(index: int, hiding: DragonHide) -> void:
	var hide: Hideout = _hides[index]
	var age: float = hiding.lids[index]
	hide.hinge.rotation.x = -1.95 * hide.lid(age)
	var shake: float = 0.0
	if hiding.phase == DragonHide.Phase.HIDDEN and index == hiding.spot:
		shake = jelly(hiding.shaken, 0.17, 24)
		hide.hinge.rotation.x -= absf(jelly(hiding.shaken, 0.24, 13))
	hide.root.rotation.z = shake
	hide.root.scale.y = 1.0 - jelly(age, 0.14, 18)


func _wear(mood: StringName) -> void:
	if mood != _mood:
		_mood = mood
		face(_dragon, mood)


func _dragon_pose(hiding: DragonHide) -> void:
	var clock: float = hiding.clock
	var at: Vector3 = _nest.to_global(_bed)
	var size: float = 1.0
	var turn: float = _nest.global_rotation.y
	var flap: float = 0.12 * sin(play.time * 1.4) - 0.5
	var squash: float = 0.025 * sin(play.time * 1.7)
	_tail.visible = hiding.tail_shown()
	if _tail.visible:
		var peek: Marker3D = _hides[hiding.spot].peek
		var rise: float = smoothstep(0, 0.6, hiding.hidden_for - DragonHide.TAIL)
		var sunk: Vector3 = Vector3.DOWN * 0.3 * (1.0 - rise)
		_tail.global_transform = peek.global_transform.translated_local(sunk)
		_tail.rotation.z += 0.24 * sin(play.time * 5.2)
	match hiding.phase:
		DragonHide.Phase.NAP:
			_wear(&"Asleep")
		DragonHide.Phase.DASH:
			# Out of the nest or out of the last hiding place, then gone.
			if hiding.count > 0:
				at = _hides[hiding.previous].root.to_global(Vector3.UP * 1.48)
			_wear(&"Happy")
			at.y += 0.75 * smoothstep(0.0, 0.5, clock)
			turn += 9.0 * clock
			size = 1.0 - smoothstep(0.5, 0.72, clock)
			flap = sin(play.time * 26)
			if clock > 0.56 and _puffed != hiding.count and watching():
				_puffed = hiding.count
				_puff(at)
		DragonHide.Phase.HIDDEN:
			size = 0.0
			_puffed = -1
		DragonHide.Phase.FOUND:
			_wear(&"Happy")
			var rise: float = smoothstep(0.05, 0.5, clock)
			var root: Node3D = _hides[hiding.spot].root
			at = root.to_global(Vector3.UP * (0.12 + 1.36 * rise + 0.08 * sin(clock * 7)))
			turn = _towards_hero(at) + TAU * smoothstep(0.35, 1.25, clock)
			size = 0.45 + 0.55 * rise
			flap = sin(play.time * 24)
		DragonHide.Phase.PARTY:
			_wear(&"Happy" if fposmod(clock, 1.4) < 0.9 else &"Awake")
			var arrive: float = smoothstep(0, 0.5, clock)
			var leave: float = smoothstep(DragonHide.PARTYING - 0.7, DragonHide.PARTYING, clock)
			var hop: float = absf(sin(clock * 5.0)) * (1.0 - leave)
			size = arrive
			at.y += 0.62 * hop
			squash = 0.16 * (0.5 - hop) * (1.0 - leave)
			turn += TAU * smoothstep(1.6, 2.5, clock)
			flap = lerpf(sin(play.time * 22), -0.5, leave)
			_fireworks(clock)
	_dragon.visible = size > 0.01
	if not _dragon.visible:
		return
	_dragon.global_position = at
	_dragon.global_rotation = Vector3(0, turn, 0)
	_dragon.scale = Vector3(1 + squash, 1 - squash, 1 + squash) * maxf(0.001, size)
	_left.rotation.y = -flap * 0.75
	_right.rotation.y = flap * 0.75


func _towards_hero(at: Vector3) -> float:
	var gap: Vector3 = stage.traveller.hero.global_position - at
	return atan2(gap.x, gap.z)


func _fireworks(clock: float) -> void:
	if _rockets >= 6 or clock < 0.4 + _rockets * 0.62 or not watching():
		return
	var side: float = ROCKETS[_rockets]
	var at: Vector3 = _nest.to_global(Vector3(side, 1.75 + 0.2 * (_rockets % 3), 0.2))
	stage.effects.burst(at, Conjuring.COLORS[_rockets % 3], 54, 1.5, 1.2, 1.2)
	host.ring(&"pop", 0.4, 0.8 + 0.1 * _rockets, at)
	_rockets += 1


## An empty hiding place still has something funny inside.
func _jack_pose(hiding: DragonHide) -> void:
	_jack.visible = _jack_at >= 0 and hiding.lids[_jack_at] < 1.5
	if not _jack.visible:
		return
	var age: float = hiding.lids[_jack_at]
	var rise: float = smoothstep(0.05, 0.22, age) * (1.0 - smoothstep(1.1, 1.42, age))
	_jack.global_position = _hides[_jack_at].root.to_global(Vector3.UP * 0.28)
	_jack.global_rotation.y = _towards_hero(_jack.global_position)
	_jack.rotation.z = 0.2 * sin(age * 15) * exp(-age * 1.6)
	_jack.scale = Vector3(1, maxf(0.01, rise * (1.35 + jelly(age, 0.6, 20))), 1)
