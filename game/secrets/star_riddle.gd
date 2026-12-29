@tool
class_name StarRiddle
extends SecretRiddle

## Звездочёт · Glass stars hang between the visitor and the door. The wand
## shines through them, and the bright spots fall where a real projection
## would put them. In one place they all land in the rings of the door.
const LILAC: Color = Color("d9b0ff")
const PALE: Color = Color("fff4bd")
const NAMES: Array[String] = ["Ковшик", "Корона", "Журавль"]
## Each figure is drawn on the door in metres from its axis and the floor.
static var figures: Array[PackedVector2Array] = [
	PackedVector2Array(
		[
			Vector2(-0.88, 3.02),
			Vector2(-0.36, 2.76),
			Vector2(0.06, 2.3),
			Vector2(0.74, 2.12),
			Vector2(0.9, 2.86)
		]
	),
	PackedVector2Array(
		[
			Vector2(-0.94, 2.86),
			Vector2(-0.5, 2.14),
			Vector2(0, 2.72),
			Vector2(0.5, 2.14),
			Vector2(0.94, 2.86)
		]
	),
	PackedVector2Array(
		[
			Vector2(0, 3.18),
			Vector2(-0.82, 2.5),
			Vector2(0, 2.62),
			Vector2(0.82, 2.5),
			Vector2(0, 1.96)
		]
	)
]
## Pairs of stars joined by a golden line when the figure is complete.
static var links: Array[PackedInt32Array] = [
	PackedInt32Array([0, 1, 1, 2, 2, 3, 3, 4]),
	PackedInt32Array([0, 1, 1, 2, 2, 3, 3, 4]),
	PackedInt32Array([0, 2, 2, 4, 1, 2, 2, 3])
]
@export_range(0.08, 0.6, 0.01) var tolerance: float = 0.27
@export_range(0.1, 2, 0.05) var hold_seconds: float = 0.35
@export_range(0.8, 2, 0.01) var wand_height: float = 1.36
## Part of the way from the wand to the door for every hanging star.
@export var depths: PackedFloat32Array = [0.56, 0.7, 0.62, 0.74, 0.59]

var figure: int = 0
var stance: int = -1
var hold: float = 0
var spots: PackedVector3Array = []
var error: float = INF
var _stars: Array[Node3D] = []
var _places: PackedVector3Array = []
var _rings: Array[MeshInstance3D] = []
var _rays: Array[MeshInstance3D] = []
var _lines: Array[MeshInstance3D] = []
var _stances: Array[Marker3D] = []
var _matched: int = 0
var _drawn: float = 0
var _pointer: float = 0

@onready var gate: Marker3D = $Door


func _ready() -> void:
	for node: Node in get_children():
		if node.name.begins_with("Star"):
			_stars.append(node)
		elif node.name.begins_with("Stance"):
			_stances.append(node)
	if Engine.is_editor_hint():
		return
	for i: int in range(5):
		var ring: MeshInstance3D = _drawing(LILAC)
		var hoop: TorusMesh = TorusMesh.new()
		hoop.inner_radius = 0.12
		hoop.outer_radius = 0.158
		hoop.rings = 24
		hoop.ring_segments = 5
		ring.mesh = hoop
		var paint: StandardMaterial3D = ring.material_override
		paint.blend_mode = BaseMaterial3D.BLEND_MODE_MIX
		ring.rotation.x = PI / 2
		_rings.append(ring)
		_rays.append(_beam(PALE))
		if i < 4:
			_lines.append(_beam(PALE))


func _drawing(tint: Color) -> MeshInstance3D:
	var node: MeshInstance3D = MeshInstance3D.new()
	node.material_override = FacetModel.light(tint)
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	node.layers = PlanarReflection.INTERIOR
	add_child(node)
	return node


func _beam(tint: Color) -> MeshInstance3D:
	var node: MeshInstance3D = _drawing(tint)
	var rod: CylinderMesh = CylinderMesh.new()
	rod.top_radius = 1
	rod.bottom_radius = 1
	rod.height = 1
	rod.radial_segments = 6
	rod.rings = 1
	node.mesh = rod
	return node


static func stretch(node: MeshInstance3D, a: Vector3, b: Vector3, width: float) -> void:
	var axis: Vector3 = b - a
	var length: float = axis.length()
	node.visible = length > 0.01 and width > 0.0005
	if not node.visible:
		return
	var up: Vector3 = axis / length
	var side: Vector3 = up.cross(Vector3.UP if absf(up.y) < 0.9 else Vector3.RIGHT).normalized()
	node.transform = Transform3D(
		Basis(side * width, axis, side.cross(up) * width), (a + b) * 0.5
	)


func socket(index: int) -> Vector3:
	var point: Vector2 = figures[figure][index]
	return Vector3(gate.position.x + point.x, point.y, gate.position.z)


func _restore() -> void:
	# The first rounds bring every constellation to the common room.
	var turn: int = guest.rounds()
	figure = turn if turn < figures.size() else randi() % figures.size()
	hold = 0
	_matched = 0
	_drawn = 0
	_pointer = 0
	_hang(randi() % maxi(1, _stances.size()))
	for i: int in range(_stars.size()):
		_stars[i].position = _places[i]


## Work back from the solution. A star's position fixes the only stance from
## which its ray enters the matching ring.
func _hang(choice: int) -> void:
	stance = choice
	var eye: Vector3 = solution()
	_places.clear()
	for i: int in range(5):
		_places.append(eye.lerp(socket(i), depths[i]))


func solution() -> Vector3:
	var at: Vector3 = _stances[stance].position
	return Vector3(at.x, wand_height, at.z)


func active() -> bool:
	return state != State.OPEN and guest.crest() == "star" and inside()


func hint() -> String:
	if state == State.READY:
		return "Зажечь созвездие"
	return "Спросить звёзды" if active() else ""


func use(cursor: Vector2 = Vector2.INF) -> bool:
	if not active() or not aimed(to_global(gate.position), 1.45, cursor):
		return false
	if state != State.READY:
		say(direction() + ". Зайчики должны попасть в колечки.", 3.8)
		guest.play("star", 0.4, 0.8)
		_pointer = 4
		return true
	guest.rest()
	guest.fire(to_global(gate.position), LILAC)
	guest.play("star", 0.9, 1.26)
	guest.burst(to_global(gate.position), PALE, 56, 2.0, 1.2)
	complete()
	return true


## The advice follows the player's own view, not compass directions.
func direction() -> String:
	var shift: Vector3 = solution() - footing()
	var local: Vector2 = Vector2(shift.x, shift.z).rotated(bearing())
	if absf(local.x) > absf(local.y):
		return "Шагни вправо" if local.x > 0 else "Шагни влево"
	return "Подойди ближе к двери" if local.y < 0 else "Отойди немного назад"


func nudge() -> String:
	if guest.crest() != "star" or state == State.READY:
		return ""
	_pointer = 7
	return "На ковре загорелась звёздочка. Оттуда созвездие сложится."


func _animate(delta: float) -> void:
	_pointer = maxf(0, _pointer - delta)
	var lit: bool = active()
	if lit and state == State.IDLE:
		state = State.PLAYING
	for i: int in range(_stars.size()):
		var goal: Vector3 = _places[i]
		if state == State.OPEN:
			goal.y = 4.6
		_stars[i].position = _stars[i].position.lerp(goal, 1 - exp(-delta * 2.6))
		_stars[i].rotation.y = 0.32 * sin(time * 0.9 + i * 1.7)
		sparks.put(_stars[i].position, 0.42, Color(LILAC, 0.75 if lit else 0.3))
	var eye: Vector3 = footing()
	eye.y = wand_height
	error = 0
	spots.clear()
	var matched: int = 0
	for i: int in range(5):
		var spot: Vector3 = _project(eye, _places[i])
		var goal: Vector3 = socket(i)
		var gap: float = spot.distance_to(goal)
		error = maxf(error, gap)
		var near: bool = lit and gap < tolerance
		matched += 1 if near else 0
		# The last few centimetres click into the ring.
		spots.append(spot.lerp(goal, 1.0 - smoothstep(tolerance * 0.55, tolerance, gap)))
		var ring: StandardMaterial3D = _rings[i].material_override
		ring.albedo_color = Color("ffe58a") if near else Color("62e0ff")
		_rings[i].position = goal
		_rings[i].visible = state != State.OPEN
		_rings[i].scale = Vector3.ONE * (1.13 + 0.09 * sin(time * 5) if near else 1.0)
	_track(matched, delta)
	_draw(eye, lit)


func _track(matched: int, delta: float) -> void:
	if state not in [State.PLAYING, State.READY]:
		return
	if matched > _matched and matched < 5:
		chime(587.0 + 131.0 * matched, 0.4)
	if matched != _matched:
		_matched = matched
	hold = hold + delta if matched == 5 else 0.0
	if state == State.PLAYING and hold >= hold_seconds:
		state = State.READY
		progress()
		chime(1318.0, 0.7)
		say("Сложилось созвездие «%s»! Зажги его палочкой." % NAMES[figure], 3.6)
	elif state == State.READY and error > tolerance * 1.5:
		state = State.PLAYING


func _project(eye: Vector3, star: Vector3) -> Vector3:
	var depth: float = star.z - eye.z
	if depth > -0.12:
		return Vector3(0, -9, gate.position.z)
	return eye + (star - eye) * ((gate.position.z - eye.z) / depth)


func _draw(eye: Vector3, lit: bool) -> void:
	for i: int in range(5):
		var spot: Vector3 = spots[i]
		var shown: bool = lit and spot.y > 0.1 and spot.y < 5.2 and absf(spot.x) < 3.25
		_rays[i].visible = shown
		if not shown:
			continue
		stretch(_rays[i], eye, spot, 0.0065)
		var ray: StandardMaterial3D = _rays[i].material_override
		ray.albedo_color = LILAC * 0.42
		sparks.put(spot + Vector3.BACK * 0.05, 0.6, Color("ffdf83"))
	_drawn = move_toward(_drawn, 1.0 if state == State.READY else 0.0, 0.05)
	var pairs: PackedInt32Array = links[figure]
	for i: int in range(_lines.size()):
		var a: Vector3 = socket(pairs[i * 2])
		var b: Vector3 = socket(pairs[i * 2 + 1])
		stretch(_lines[i], a, a.lerp(b, _drawn), 0.02 * _drawn)
	if _pointer > 0 and lit and state == State.PLAYING:
		var at: Vector3 = _stances[stance].position + Vector3.UP * 0.1
		var pulse: float = minf(1, _pointer)
		sparks.put(at, 1.25 + 0.2 * sin(time * 4), Color(PALE, pulse))
		for i: int in range(8):
			var a: float = TAU * i / 8 + time * 0.7
			sparks.put(at + Vector3(cos(a), 0, sin(a)) * 0.42, 0.18, Color(LILAC, pulse))
