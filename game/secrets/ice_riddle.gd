@tool
class_name IceRiddle
extends SecretRiddle

## Снежная мастерская · Icicles hang before a frozen curtain. A short one has
## a high voice, a long one has a low voice. Each correct note breaks away
## part of the ice. A bigger voice out of turn freezes the song again.
const NOTES: Array[float] = [1318.0, 988.0, 784.0, 587.0]
const LENGTHS: Array[float] = [0.3, 0.52, 0.8, 1.12]
const BLUE: Color = Color("7fe4ff")
const SNOW: Color = Color("f2fdff")
@export var columns: int = 9
@export var opening: Vector2 = Vector2(3.24, 4.34)

var order: Array[int] = [0, 1, 2, 3]
var sung: int = 0
var selected: int = -1
var _hooks: Array[Marker3D] = []
var _ice: Array[SecretProp] = []
var _curtain: Array[SecretProp] = []
var _swing: PackedFloat32Array = [0, 0, 0, 0]
var _melt: PackedFloat32Array = []
var _shelf: float = 0

@onready var bough: SecretProp = $Bough


func _ready() -> void:
	for node: Node in get_children():
		if node.name.begins_with("Hook"):
			_hooks.append(node)
	for i: int in range(_hooks.size()):
		var icicle: SecretProp = _fixture("icicle")
		_ice.append(icicle)
	for row: int in range(2):
		for i: int in range(columns + row):
			var pillar: SecretProp = _fixture("column")
			pillar.solid = 0.86 if row == 0 else 1.0
			var step: float = opening.x / columns
			var wave: float = sin(i * 2.4 + row * 1.7)
			var height: float = opening.y * (1.0 - 0.045 * absf(wave))
			pillar.position = Vector3((i + 0.5 - 0.5 * row) * step - opening.x * 0.5, 0, 0)
			pillar.position.z = -0.17 - row * 0.2 + 0.05 * wave
			pillar.scale = Vector3(step * 1.06, height, 0.3)
			pillar.rotation.y = 0.24 * wave
			_curtain.append(pillar)
	_melt.resize(_curtain.size())
	_shelf = bough.position.y
	_dress()


func _fixture(kind: String) -> SecretProp:
	var prop: SecretProp = SecretProp.new()
	prop.shape = kind
	add_child(prop, false, Node.INTERNAL_MODE_BACK)
	return prop


func _dress() -> void:
	for i: int in range(_ice.size()):
		var size: float = LENGTHS[order[i]]
		_ice[i].position = _hooks[i].position
		_ice[i].scale = Vector3(0.72 + size * 0.5, size, 0.72 + size * 0.5)


func _restore() -> void:
	sung = 0
	selected = -1
	order.shuffle()
	while order == [0, 1, 2, 3] or order == [3, 2, 1, 0]:
		order.shuffle()
	_melt.fill(0)
	for pillar: SecretProp in _curtain:
		pillar.show()
	for icicle: SecretProp in _ice:
		icicle.show()
	_dress()


func body(index: int) -> Vector3:
	return _hooks[index].position + Vector3.DOWN * LENGTHS[order[index]] * 0.5


func hint() -> String:
	if state == State.OPEN or selected < 0:
		return ""
	return "Тронуть сосульку"


func use(cursor: Vector2 = Vector2.INF) -> bool:
	if state == State.OPEN or not inside():
		return false
	var choice: int = selected
	if cursor != Vector2.INF:
		choice = -1
		var closest: float = INF
		for i: int in range(_ice.size()):
			var at: Vector3 = to_global(body(i))
			if not aimed(at, maxf(0.34, LENGTHS[order[i]] * 0.55), cursor):
				continue
			var gap: float = guest.camera().unproject_position(at).distance_to(cursor)
			if gap < closest:
				closest = gap
				choice = i
	if choice < 0:
		return false
	ring(choice)
	return true


func ring(index: int) -> void:
	state = State.PLAYING
	progress()
	guest.rest()
	guest.fire(to_global(body(index)), BLUE)
	_swing[index] = 1
	var voice: int = order[index]
	chime(NOTES[voice], 0.7)
	if voice < sung:
		say("Эта сосулька уже спела. Послушай, кто следующий по росту.")
		return
	if voice > sung:
		sung = 0
		guest.play("snow", 0.5, 0.8)
		say("Кто-то поменьше ещё не пел! Лёд снова замёрз. Начни с самой маленькой.", 4.4)
		return
	sung += 1
	guest.burst(to_global(body(index)), SNOW, 26, 0.9, 0.7)
	if sung < 4:
		if sung == 1:
			say("Динь! Лёд треснул. Теперь сосулька чуть длиннее.")
		return
	say("Ледяная песенка сложилась! Проходи в снежную мастерскую.", 4)
	guest.play("lift", 0.57)
	guest.play("star", 0.7, 1.4)
	complete()


func nudge() -> String:
	if sung == 0:
		return "Сосульки поют по росту. Первой тронь самую короткую."
	return "Найди тихую сосульку. Из них сейчас поёт самая короткая."


func _animate(delta: float) -> void:
	_select()
	for i: int in range(_ice.size()):
		_swing[i] = maxf(0, _swing[i] - delta * 0.7)
		var icicle: SecretProp = _ice[i]
		icicle.rotation.z = 0.16 * sin(time * 17) * _swing[i] * _swing[i]
		icicle.visible = state != State.OPEN or _swing[i] > 0.4
		if not icicle.visible:
			continue
		var singing: bool = order[i] < sung
		var focus: bool = i == selected and state != State.OPEN
		icicle.shine(BLUE, 0.42 if singing else (0.4 if focus else 0.16))
		var tip: Vector3 = _hooks[i].position + Vector3.DOWN * LENGTHS[order[i]]
		if singing:
			sparks.put(body(i), 0.9 + LENGTHS[order[i]] * 0.4, Color(BLUE, 0.3))
			sparks.put(tip, 0.42 + 0.06 * sin(time * 5 + i), SNOW)
		elif focus:
			sparks.put(tip, 0.52 + 0.06 * sin(time * 6), Color(BLUE, 0.9))
	bough.position.y = _shelf + 2.2 * (_melt[0] if state == State.OPEN else 0.0)
	bough.visible = state != State.OPEN or _melt[0] < 0.95
	_curtains(delta)


## Moving along the corridor picks an icicle, so one button is enough.
func _select() -> void:
	selected = -1
	if state == State.OPEN or not inside():
		return
	var person: Vector3 = footing()
	var focus: float = person.x - person.z * tan(clampf(bearing(), -0.9, 0.9))
	var closest: float = INF
	for i: int in range(_hooks.size()):
		var gap: float = absf(_hooks[i].position.x - focus)
		if gap < closest:
			closest = gap
			selected = i


func _curtains(delta: float) -> void:
	for i: int in range(_curtain.size()):
		var broken: float = 0.16 * sung if i % 2 else 0.08 * sung
		if state == State.OPEN:
			broken = 1
		var pace: float = 1.35 if state == State.OPEN else 2.4
		var wait: float = 0.05 * (i % columns)
		if state == State.OPEN and _melt[i] < 0.7 - wait:
			pace *= 0.75
		_melt[i] = move_toward(_melt[i], broken, delta * pace)
		var pillar: SecretProp = _curtain[i]
		pillar.position.y = -opening.y * 1.06 * _melt[i] * _melt[i] * (1.0 if broken == 1 else 1.7)
		pillar.visible = _melt[i] < 0.99
		if state == State.OPEN and pillar.visible and i % 2 == 0:
			var at: Vector3 = pillar.position + Vector3.UP * pillar.scale.y
			sparks.put(at, 0.55, Color(SNOW, 0.6))
	if state == State.OPEN:
		return
	for i: int in range(14):
		var t: float = fposmod(time * 0.11 + i * 0.37, 1)
		var x: float = opening.x * (fposmod(i * 0.618, 1) - 0.5) + 0.1 * sin(time + i)
		sparks.put(Vector3(x, 3.9 * (1 - t), 0.2), 0.1 * sin(PI * t), Color(SNOW, 0.7))
