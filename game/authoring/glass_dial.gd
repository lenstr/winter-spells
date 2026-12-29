@tool
class_name GlassDial
extends Node3D

## The front surface is a unit square in the XY plane. Editor previews use
## the same folds, stems, gears and orientation as the playable object.
@export_enum("Лунная роза", "Круг камней", "Кристаллы", "Мельница") var preview: int = 0:
	set(value):
		preview = value
		if Engine.is_editor_hint() and is_node_ready():
			_rebuild()
@export_range(0, 7, 1) var preview_moves: int = 0:
	set(value):
		preview_moves = value
		if Engine.is_editor_hint() and is_node_ready():
			_rebuild()

var optics: BeaconOptics
var trail: MoonTrail
var _root: Node3D
var _parts: Array[Node3D] = []
var _wings: Array[Node3D] = []
var _insect: Node3D
var _metal: ShaderMaterial = ShaderMaterial.new()

const PALETTE: Array[Color] = [
	Color("55dbd3"),
	Color("c677e9"),
	Color("f591b3"),
	Color("5fc2ff"),
	Color("77dade"),
	Color("ff9960"),
	Color("a393ff"),
	Color("f883ac"),
	Color("f75384")
]


func _ready() -> void:
	_metal.shader = preload("res://game/shaders/valley_enamel.gdshader")
	_rebuild()


func _rebuild() -> void:
	if _root:
		_root.free()
	_parts.clear()
	_wings.clear()
	_insect = null
	trail = null
	optics = null
	_root = Node3D.new()
	add_child(_root)
	var face: MeshInstance3D = MeshInstance3D.new()
	face.name = "Стекло"
	var material: ShaderMaterial = ShaderMaterial.new()
	material.shader = preload("res://game/shaders/dial_face.gdshader")
	material.set_shader_parameter("garden", preview == 0)
	material.set_shader_parameter("flecks", SurfaceFinish.NOISE)
	face.mesh = QuadMesh.new()
	face.material_override = material
	face.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_root.add_child(face)
	var detail: Enamel = Enamel.new()
	_corners(detail)
	if preview == 0:
		trail = MoonTrail.new()
		_garden(detail)
	else:
		optics = BeaconOptics.new(preview - 1)
		_wheels(detail)
	detail.finish(_root, _metal, "Позолота")
	if Engine.is_editor_hint():
		for i: int in range(preview_moves):
			if optics:
				optics.turn(optics.hint())
			else:
				trail.visit(trail.hint())
	update_pose(0, 0, true)


func _corners(detail: Enamel) -> void:
	for i: int in range(4):
		var diagonal: Vector2 = Vector2(0.426, 0.426).rotated(i * PI / 2)
		detail.hoop(diagonal, 0.02, 0.004, 0.004, Enamel.GOLD)
		detail.gem(diagonal, 0.014, 0.004, Enamel.JADE if preview == 0 else Enamel.BLUE)
		for index: int in range(2):
			var line: Vector2 = Vector2.LEFT if index == 0 else Vector2.UP
			line = line.rotated(i * PI / 2)
			detail.petal(diagonal + line * 0.025, diagonal + line * 0.118, 0.009, 0.003, Enamel.RIM)


static func local(point: Vector2) -> Vector2:
	return (point - Vector2(0.5, 0.5)) * Vector2(1, -1)


func spacing() -> float:
	return 0.84 / optics.width


func tile(cell: Vector2i) -> Vector2:
	return (
		Vector2(0.5, 0.5) + spacing() * (Vector2(cell) - Vector2.ONE * (optics.width - 1.0) * 0.5)
	)


func _wheels(detail: Enamel) -> void:
	var step: float = spacing()
	var size: float = step * 0.35
	for y: int in range(optics.width):
		for x: int in range(optics.width):
			var cell: Vector2i = Vector2i(x, y)
			var at: Vector2 = local(tile(cell))
			if x < optics.width - 1:
				detail.bar(at, at + Vector2.RIGHT * step, 0.002, 0.002, Color("37577c"))
			if y < optics.width - 1:
				detail.bar(at, at + Vector2.UP * step, 0.002, 0.002, Color("37577c"))
			if cell == optics.moon or cell in optics.stars:
				detail.mounting(at, size, Color("1f3058"))
			elif cell not in optics.mirrors:
				detail.gem(at, 0.006, 0.003, Color("779cbe"), 8)
	for i: int in range(optics.mirrors.size()):
		var centre: Vector2 = local(tile(optics.mirrors[i]))
		var glass: Color = Enamel.BLUE
		var backing: Color = Color("1e5091")
		if i == optics.prism:
			glass = Color("ff86ee")
			backing = Color("68206e")
		if i == optics.mill:
			glass = Enamel.GOLD
			backing = Color("884433")
		detail.mounting(centre, size, backing)
		var bar: Enamel = Enamel.new()
		if i == optics.mill:
			for tooth: int in range(12):
				var normal: Vector2 = Vector2.from_angle(tooth * PI / 6) * size
				bar.bar(normal * 0.99, normal * 1.23, 0.007, 0.007, Enamel.GOLD)
		var end: Vector2 = Vector2.RIGHT * size * 0.93
		bar.bar(-end, end, size * 0.21, 0.011, Enamel.GOLD)
		bar.bar(-end, end, size * 0.145, 0.018, glass)
		bar.bar(-end, end, size * 0.042, 0.025, Color("e6ffff"))
		if i == optics.prism:
			bar.gem(Vector2.ZERO, size * 0.44, 0.027, glass, 6)
			bar.hoop(Vector2.ZERO, size * 0.23, 0.003, 0.031, Enamel.RIM)
		for pin: Vector2 in [-end, end]:
			bar.gem(pin, size * 0.13, 0.023, Enamel.RIM)
		var handle: MeshInstance3D = bar.finish(_root, _metal, "Зеркало%d" % (i + 1))
		handle.position = Vector3(centre.x, centre.y, 0)
		_parts.append(handle)


func _garden(detail: Enamel) -> void:
	for branch: Vector2i in MoonTrail.BRANCHES:
		var root: Vector2 = local(MoonTrail.BUDS[branch.x])
		var bud: Vector2 = local(MoonTrail.BUDS[branch.y])
		detail.bar(root, bud, 0.009, 0.002, Enamel.GOLD)
		var across: Vector2 = root.direction_to(bud).orthogonal()
		var base: Vector2 = root.lerp(bud, 0.52)
		for signum: float in [-1.0, 1.0]:
			var aim: Vector2 = root.lerp(bud, 0.69) + signum * across * 0.055
			detail.petal(base, aim, 0.013, 0.004, Color("39cb91"))
	for i: int in range(MoonTrail.BUDS.size()):
		var at: Vector2 = local(MoonTrail.BUDS[i])
		var tone: Color = PALETTE[i]
		var bloom: Enamel = Enamel.new()
		detail.mounting(at, 0.056, tone.darkened(0.6))
		if i > 0:
			_flower(bloom, tone, i == MoonTrail.ROSE)
		else:
			bloom.hoop(Vector2.ZERO, 0.037, 0.004, 0.017, Enamel.RIM)
		var flower: MeshInstance3D = bloom.finish(_root, _metal, "Бутон%d" % i)
		flower.position = Vector3(at.x, at.y, 0)
		_parts.append(flower)
	_butterfly()


func _flower(shape: Enamel, tint: Color, rose: bool) -> void:
	var count: int = 8 if rose else 6
	for i: int in range(count):
		var axis: Vector2 = Vector2.from_angle(i * TAU / count + PI * 0.5)
		shape.petal(axis * 0.009, axis * 0.081, 0.026, 0.011, tint)
		if rose:
			shape.petal(
				Vector2.ZERO, axis.rotated(PI / count) * 0.052, 0.018, 0.025, Color("ffc5dd")
			)
	shape.gem(Vector2.ZERO, 0.023, 0.032, Enamel.RIM)
	shape.gem(Vector2.ZERO, 0.013, 0.036, Color("fff7cb"))


func _butterfly() -> void:
	_insect = Node3D.new()
	_insect.name = "Почтальон"
	_root.add_child(_insect)
	var body: Enamel = Enamel.new()
	body.petal(Vector2(0, -0.035), Vector2(0, 0.026), 0.008, 0.007, Enamel.GOLD)
	body.gem(Vector2(0, 0.021), 0.009, 0.009, Enamel.RIM)
	for signum: float in [-1.0, 1.0]:
		var antenna: Vector2 = Vector2(signum * 0.016, 0.039)
		body.bar(Vector2(0, 0.019), antenna, 0.0021, 0.007, Enamel.GOLD)
		body.gem(antenna, 0.004, 0.007, Enamel.RIM)
		var wing: Enamel = Enamel.new()
		for y: float in [0.049, -0.032]:
			var end: Vector2 = Vector2(signum * (0.068 if y > 0 else 0.058), y)
			wing.petal(Vector2.ZERO, end, 0.027, 0.0, Enamel.GOLD)
			wing.petal(
				Vector2.ZERO, end * 0.92, 0.023, 0.004, Enamel.JADE if y > 0 else Enamel.BLUE
			)
			wing.petal(Vector2.ZERO, end * 0.65, 0.011, 0.01, Color("ebffff"))
			wing.gem(end * 0.73, 0.006, 0.014, Color.WHITE)
		_wings.append(wing.finish(_insect, _metal, "Левое" if signum < 0 else "Правое"))
	body.finish(_insect, _metal, "Тельце")


func update_pose(seconds: float, delta: float, snap: bool = false) -> void:
	var blend: float = 1.0 if snap else 1.0 - exp(-delta * 17.0)
	if optics:
		for i: int in range(_parts.size()):
			var turn: float = PI * (0.25 if optics.forward(i) else -0.25)
			_parts[i].rotation.z = lerp_angle(_parts[i].rotation.z, turn, blend)
		return
	for i: int in range(_parts.size()):
		var visited: bool = i in trail.route
		var ratio: float = 1.07 if visited else (0.79 if i == MoonTrail.ROSE else 0.44)
		var bud: Node3D = _parts[i]
		bud.scale = bud.scale.lerp(Vector3(ratio, ratio, 1), blend)
		bud.rotation.z = lerpf(bud.rotation.z, 1.2 if visited else 0.0, blend)
	var position2: Vector2 = local(MoonTrail.BUDS[trail.route[-1]])
	position2.y += 0.022 + 0.012 * sin(seconds * 3.75)
	var destination: Vector3 = Vector3(position2.x, position2.y, 0.066)
	if trail.complete():
		destination.x += 0.105
		destination.y -= 0.023
	_insect.position = _insect.position.lerp(destination, blend)
	for i: int in range(2):
		var flap: float = 0.47 + 0.36 * cos(10.47 * seconds)
		_wings[i].rotation.y = flap * (1 if i == 0 else -1)
