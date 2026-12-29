@tool
class_name HouseKeepsakes
extends Node3D

## Three memories of the riddle at the door, shown in the common room.
## Each slot is an ordinary node, so a pot, a plate or a stand can be moved.
@export_enum("grove", "star", "tide") var house: String = "grove"
@export var caption: String = "Лунный цветок"
## What to do for the next one.
@export var promise: String = ""
@export var tint: Color = Color.WHITE
## Shows the finished set in the editor.
@export_range(0, 3) var count: int = 0

var _slots: Array[Node3D] = []
var _light: PackedFloat32Array = []
var _sparks: Glints
var _time: float = 0
var _lines: Array[Node3D] = []


func _ready() -> void:
	for node: Node in get_children():
		if node.name.begins_with("Slot"):
			_slots.append(node)
			_light.append(0)
	_sparks = Glints.new()
	_sparks.setup(60, 1.3, 0.55)
	add_child(_sparks, false, Node.INTERNAL_MODE_BACK)
	if house == "star":
		for i: int in range(_slots.size()):
			_figure(i)
	if Engine.is_editor_hint():
		set_process(true)
	else:
		set_process(false)
		_apply()


func _process(delta: float) -> void:
	advance(delta)


func place(index: int) -> Vector3:
	var slot: Node3D = _slots[clampi(index, 0, _slots.size() - 1)]
	return slot.to_global(_centre())


func _centre() -> Vector3:
	match house:
		"grove":
			return Vector3(0, 1.25, 0)
		"tide":
			return Vector3(0, 0.98, 0)
	return Vector3(0, 0, 0.1)


## The same figure that was assembled on the door, at a third of its size.
func _figure(index: int) -> void:
	var root: Node3D = Node3D.new()
	_slots[index].add_child(root, false, Node.INTERNAL_MODE_BACK)
	_lines.append(root)
	var pairs: PackedInt32Array = StarRiddle.links[index]
	for i: int in range(0, pairs.size(), 2):
		var line: MeshInstance3D = MeshInstance3D.new()
		var rod: CylinderMesh = CylinderMesh.new()
		rod.top_radius = 1
		rod.bottom_radius = 1
		rod.height = 1
		rod.radial_segments = 5
		rod.rings = 1
		line.mesh = rod
		line.material_override = FacetModel.light(tint * 0.8)
		line.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		line.layers = PlanarReflection.INTERIOR
		root.add_child(line)
		StarRiddle.stretch(line, _star(index, pairs[i]), _star(index, pairs[i + 1]), 0.009)


static func _star(figure: int, index: int) -> Vector3:
	var at: Vector2 = StarRiddle.figures[figure][index]
	return Vector3(at.x * 0.44, (at.y - 2.56) * 0.48, 0.05)


func advance(delta: float) -> void:
	_time += delta
	for i: int in range(_slots.size()):
		_light[i] = move_toward(_light[i], 1.0 if i < count else 0.0, delta * 0.9)
	_apply()


func _apply() -> void:
	_sparks.begin()
	for i: int in range(_slots.size()):
		var amount: float = smoothstep(0, 1, _light[i])
		var at: Vector3 = _slots[i].transform * _centre()
		match house:
			"grove":
				var petals: SecretProp = _slots[i].get_node("Petals")
				petals.scale = Vector3(1 + amount * 1.5, 1.12 - amount * 0.35, 1 + amount * 1.5)
				petals.shine(Color("8f7bff"), 0.05 + amount * 0.3)
			"tide":
				var pearl: SecretProp = _slots[i].get_node("Pearl")
				pearl.visible = amount > 0.01
				pearl.scale = Vector3.ONE * maxf(0.01, 0.15 * amount)
				pearl.shine(tint, 0.25 * amount)
			"star":
				_lines[i].visible = amount > 0.5
				for j: int in range(5):
					var pulse: float = 0.24 + 0.04 * sin(_time * 2.4 + j * 1.9 + i)
					var star: Vector3 = _slots[i].transform * _star(i, j)
					_sparks.put(star, pulse, Color(tint, 0.12 + 0.88 * amount))
		if amount <= 0 or house == "star":
			continue
		_sparks.put(at, 0.95 * amount, Color(tint, 0.24))
		for j: int in range(4):
			var t: float = fposmod(_time * 0.21 + j * 0.25 + i * 0.4, 1)
			var angle: float = j * 1.9 + t * 3.0
			var drift: Vector3 = Vector3(cos(angle) * 0.18, t * 0.7, sin(angle) * 0.18)
			_sparks.put(at + drift, 0.11 * sin(PI * t), Color(tint, amount))
	_sparks.end()
