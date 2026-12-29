@tool
class_name SunRiddle
extends SecretRiddle

## Зал солнечных зеркал · A dawn lamp hits the visitor's wand. The reflected
## spot runs across the mirrors wherever the visitor looks. Three amber
## suns soak up its warmth and turn the mirror blades.
const DAWN: Color = Color("ffd263")
const WARM: Color = Color("ff9d3c")
@export var blades: int = 6
@export var opening: Vector2 = Vector2(3.24, 4.34)
@export_range(0.2, 3, 0.05) var warm_seconds: float = 0.95
## An amber sun stays hot for this long before it starts to cool.
@export_range(3, 60, 0.5) var memory: float = 16.0
@export_range(0.1, 0.8, 0.01) var spot_radius: float = 0.36
@export var arc: Vector2 = Vector2(2.33, 0.357)

var heat: PackedFloat32Array = [0, 0, 0]
var spot: float = 0
var _hot: PackedFloat32Array = [0, 0, 0]
var _suns: Array[SecretProp] = []
var _cores: Array[SecretProp] = []
var _blades: Array[SecretProp] = []
var _turn: float = 0
var _slide: float = 0
var _beams: Array[MeshInstance3D] = []
var _aim: float = NAN

@onready var lamp: Node3D = $Sunlamp


func _ready() -> void:
	for node: Node in get_children():
		if node.name.begins_with("Sunstone"):
			_suns.append(node)
			_cores.append(node.get_node("Amber"))
	for i: int in range(blades):
		var blade: SecretProp = SecretProp.new()
		blade.shape = "blade"
		add_child(blade, false, Node.INTERNAL_MODE_BACK)
		_blades.append(blade)
	_fold()
	if Engine.is_editor_hint():
		return
	for i: int in range(2):
		var beam: MeshInstance3D = MeshInstance3D.new()
		var rod: CylinderMesh = CylinderMesh.new()
		rod.top_radius = 1
		rod.bottom_radius = 1 if i == 0 else 0.45
		rod.height = 1
		rod.radial_segments = 8
		rod.rings = 1
		beam.mesh = rod
		beam.material_override = FacetModel.light(DAWN * (0.24 if i == 0 else 0.34))
		beam.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		beam.layers = PlanarReflection.INTERIOR
		add_child(beam)
		_beams.append(beam)


func _restore() -> void:
	heat.fill(0)
	_hot.fill(0)
	_turn = 0
	_slide = 0
	_aim = NAN
	for part: SecretProp in _suns + _blades:
		part.show()
	_fold()


## Blades turn first. They then stack against both jambs, clear of the way.
func _fold() -> void:
	var step: float = opening.x / blades
	for i: int in range(blades):
		var x: float = (i + 0.5) * step - opening.x * 0.5
		var side: float = signf(x)
		var rank: float = (absf(x) - step * 0.5) / step
		var edge: float = side * (opening.x * 0.5 - 0.07 - (blades * 0.5 - 1 - rank) * 0.09)
		var pose: Basis = Basis(Vector3.UP, side * _turn * PI * 0.5)
		_blades[i].transform = Transform3D(
			pose.scaled_local(Vector3(step, opening.y, 1)),
			Vector3(lerpf(x, edge, smoothstep(0, 1, _slide)), 0, -0.24)
		)


func playing() -> bool:
	return state == State.PLAYING and inside()


func hint() -> String:
	if state == State.OPEN or not inside():
		return ""
	return "Поймать луч" if state == State.IDLE else "Веди зайчика взглядом"


func use(cursor: Vector2 = Vector2.INF) -> bool:
	if state == State.OPEN or not inside():
		return false
	if state == State.IDLE:
		if not aimed(to_global(Vector3(0, 2, 0)), 1.7, cursor):
			return false
		state = State.PLAYING
		progress()
		guest.rest()
		guest.play("star", 0.62, 1.12)
		say("Палочка поймала луч! Поворачивай взгляд, и зайчик побежит по зеркалам.", 4.8)
		return true
	# A tap on an amber sun turns the visitor towards it.
	if cursor == Vector2.INF:
		say("Смотри на янтарное солнышко, пока оно не согреется.")
		return true
	for i: int in range(_suns.size()):
		if aimed(to_global(_suns[i].position), 0.42, cursor):
			_aim = _suns[i].position.x
			return true
	return false


func nudge() -> String:
	var next: int = _cold()
	if state != State.PLAYING or next < 0:
		return ""
	var shift: float = _suns[next].position.x - spot
	var side: String = "вправо" if shift > 0 else "влево"
	if absf(shift) < spot_radius:
		return "Подержи зайчика на солнышке, не отводи взгляд."
	return "Осталось холодное солнышко. Поверни взгляд %s." % side


func _cold() -> int:
	for i: int in range(heat.size()):
		if heat[i] < 1:
			return i
	return -1


func track(x: float) -> float:
	return arc.x - arc.y * pow(x / 1.2, 2)


func _animate(delta: float) -> void:
	if state == State.PLAYING and not inside():
		if footing().length() > 6:
			reset()
	if playing():
		_steer(delta)
	_warm(delta)
	var warm: int = 0
	for value: float in heat:
		warm += 1 if value >= 1 else 0
	var goal: float = 1.0 if state == State.OPEN else warm * 0.17
	_turn = move_toward(_turn, goal, delta * (1.9 if state == State.OPEN else 0.7))
	if state == State.OPEN and _turn > 0.85:
		_slide = move_toward(_slide, 1, delta * 2.4)
	_fold()
	_beam()


func _steer(delta: float) -> void:
	var person: Vector3 = footing()
	if guest.steering():
		_aim = NAN
	if is_finite(_aim):
		var wanted: float = atan2(person.x - _aim, maxf(0.4, person.z))
		var gap: float = angle_difference(bearing(), wanted)
		guest.turn(clampf(gap, -delta * 2.2, delta * 2.2))
		if absf(gap) < 0.01:
			_aim = NAN
	var angle: float = clampf(bearing(), -1.15, 1.15)
	var goal: float = clampf(person.x - person.z * tan(angle), -1.5, 1.5)
	# The spot has a little weight, so it looks alive when it runs.
	spot = lerpf(spot, goal, 1 - exp(-delta * 11))


func _warm(delta: float) -> void:
	if state != State.PLAYING:
		return
	for i: int in range(_suns.size()):
		var lit: bool = playing() and absf(_suns[i].position.x - spot) < spot_radius
		var before: float = heat[i]
		if lit:
			heat[i] = minf(1, heat[i] + delta / warm_seconds)
			_hot[i] = memory
		elif heat[i] >= 1:
			_hot[i] -= delta
			if _hot[i] <= 0:
				heat[i] = 0
				guest.play("star", 0.3, 0.7)
				say("Одно солнышко остыло. Верни к нему зайчика.")
		else:
			heat[i] = maxf(0, heat[i] - delta * 0.55)
		if heat[i] >= 1 and before < 1:
			progress()
			chime(659.0 + 165.0 * i, 0.6)
			guest.burst(to_global(_suns[i].position), DAWN, 26, 0.9, 0.8)
	if _cold() >= 0:
		return
	say("Все солнышки согрелись! Зеркала открыли солнечный зал.", 4)
	guest.play("lift", 0.57, 1.12)
	guest.play("star", 0.75, 1.32)
	complete()


func _beam() -> void:
	var shown: bool = playing()
	for beam: MeshInstance3D in _beams:
		beam.visible = shown
	var source: Vector3 = lamp.position + Vector3(0, 0, -0.45)
	if state != State.OPEN or _slide < 1:
		sparks.put(source, 1.3 + 0.1 * sin(time * 2.2), Color(DAWN, 0.72))
	for i: int in range(_suns.size()):
		var fade: float = 1.0 - _slide
		_suns[i].visible = fade > 0.02
		_suns[i].scale = Vector3.ONE * maxf(0.02, fade)
		_cores[i].shine(DAWN, 0.05 + heat[i] * 1.5)
		var pulse: float = 0.12 if state == State.PLAYING and heat[i] < 1 else 0.0
		var size: float = 0.35 + 1.1 * heat[i] + pulse * sin(time * 4 + i)
		if fade > 0.3:
			var at: Vector3 = _suns[i].position + Vector3.BACK * 0.12
			sparks.put(at, size, Color(WARM, 0.25 + 0.55 * heat[i]))
			_dial(i, at)
	if not shown:
		return
	var hand: Vector3 = to_local(guest.wand())
	var end: Vector3 = Vector3(spot, track(spot), 0.2)
	StarRiddle.stretch(_beams[0], hand, source, 0.028)
	StarRiddle.stretch(_beams[1], hand, end, 0.075)
	sparks.put(hand, 0.8, Color(DAWN, 0.8))
	sparks.put(end, 1.1 + 0.08 * sin(time * 11), Color(DAWN, 0.95))
	sparks.put(end, 0.5, Color.WHITE)
	# Two bright ears make the spot a recognisable sunny hare.
	for s: float in [-1, 1]:
		sparks.put(end + Vector3(s * 0.1 + 0.02 * sin(time * 7), 0.23, 0), 0.34, Color(DAWN, 0.9))


## Remaining warmth is a ring of sparks around the sun.
func _dial(index: int, at: Vector3) -> void:
	var amount: float = heat[index]
	if amount >= 1:
		amount = clampf(_hot[index] / memory, 0, 1) if state == State.PLAYING else 1.0
	for i: int in range(roundi(12 * amount)):
		var angle: float = PI * 0.5 - TAU * i / 12
		sparks.put(at + Vector3(cos(angle), sin(angle), 0) * 0.42, 0.13, DAWN)
