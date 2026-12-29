@tool
class_name WatchMicrophone
extends Node3D

## A pearl microphone hangs over the guards, its front looks along local +Z.
## Rings of sound and a lamp show the announcement with the volume at zero.
@export_range(0.1, 4, 0.01) var cable: float = 1.7:
	set(value):
		cable = value
		if is_inside_tree():
			_build()

const BRASS: Color = Color(0.62, 0.41, 0.14)
const DARK: Color = Color(0.09, 0.17, 0.2)
const SHELL: Color = Color(0.72, 0.5, 0.46)
const WAVES: int = 3
var _body: Node3D
var _lamp: MeshInstance3D
var _waves: Array[MeshInstance3D] = []
var _swing: float = 0


func _ready() -> void:
	_build()


func _build() -> void:
	if _body:
		_body.queue_free()
	_waves.clear()
	_body = Node3D.new()
	# Swing from the ceiling, not around the middle of the capsule.
	_body.position.y = cable
	add_child(_body, false, Node.INTERNAL_MODE_BACK)
	var work: StoneMesh = StoneMesh.new()
	var low: Vector3 = Vector3.DOWN * cable
	work.rod(Vector3.ZERO, low + Vector3.UP * 0.35, 0.026, 7, DARK, -0.3)
	work.rod(low + Vector3.UP * 0.31, low + Vector3.UP * 0.42, 0.06, 10, BRASS, -0.75)
	work.ball(low, Vector3(0.22, 0.32, 0.18), DARK, -0.35, 18)
	for i: int in range(7):
		var polar: float = PI * (i + 1) / 8
		_hoop(work, low + Vector3.UP * cos(polar) * 0.325, Vector2(0.225, 0.185) * sin(polar), 0.012)
	_hoop(work, low, Vector2(0.24, 0.2), 0.03)
	for side: int in [-1, 1]:
		for i: int in range(5):
			var angle: float = 0.75 - 0.36 * i
			var tip: Vector3 = Vector3(side * cos(angle) * 0.44, sin(angle) * 0.4, -0.03)
			var root: Vector3 = Vector3(side * 0.19, 0.03 * (2 - i), -0.02)
			work.tube([low + root, low + tip], [0.02, 0.06], 7, SHELL * (1 + 0.1 * (i % 2)))
	StoneMesh.attach(_body, work, "coral")
	var pearl: StoneMesh = StoneMesh.new()
	pearl.ball(low + Vector3(0, -0.36, 0.05), Vector3.ONE * 0.065, Color(1, 0.5, 0.2), 2.4, 12)
	_lamp = StoneMesh.attach(_body, pearl, "coral")
	_lamp.hide()
	for i: int in range(WAVES):
		_waves.append(_wave(low))


func _hoop(work: StoneMesh, centre: Vector3, size: Vector2, thick: float) -> void:
	var path: PackedVector3Array = []
	var radii: PackedFloat32Array = []
	for i: int in range(21):
		var angle: float = TAU * i / 20
		path.append(centre + Vector3(cos(angle) * size.x, 0, sin(angle) * size.y))
		radii.append(thick)
	work.tube(path, radii, 5, BRASS, -0.8)


func _wave(centre: Vector3) -> MeshInstance3D:
	var ring: TorusMesh = TorusMesh.new()
	ring.inner_radius = 0.94
	ring.outer_radius = 1
	ring.rings = 28
	ring.ring_segments = 5
	var paint: StandardMaterial3D = StandardMaterial3D.new()
	paint.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	paint.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	paint.disable_fog = true
	var part: MeshInstance3D = MeshInstance3D.new()
	part.mesh = ring
	part.material_override = paint
	part.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	part.layers = PlanarReflection.INTERIOR
	part.position = centre
	part.rotation.x = PI / 2
	part.hide()
	_body.add_child(part)
	return part


## Negative time means silence.
func advance(delta: float, seconds: float, spoken: float) -> void:
	var speaking: bool = spoken >= 0
	_swing = lerpf(_swing, 1.0 if speaking else 0.0, 1 - exp(-delta * 3))
	_body.rotation.z = (0.012 + 0.05 * _swing) * sin(seconds * lerpf(0.9, 5.5, _swing))
	_lamp.visible = speaking and fmod(spoken, 0.5) < 0.36
	for i: int in range(WAVES):
		var age: float = fposmod(spoken * 1.1 - float(i) / WAVES, 1)
		var ring: MeshInstance3D = _waves[i]
		ring.visible = speaking and spoken * 1.1 > float(i) / WAVES
		ring.scale = Vector3.ONE * lerpf(0.25, 0.85, age)
		ring.position.z = 0.22 + 0.4 * age
		var paint: StandardMaterial3D = ring.material_override as StandardMaterial3D
		paint.albedo_color = Color(1.0, 0.83, 0.5, 0.75 * (1 - age))
