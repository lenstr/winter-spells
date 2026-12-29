@tool
class_name TorchModel
extends RefCounted

## One shared mesh for the forged wall plate, sockets, handle and crown.
## Local +Z points into the passage. The cup rim is centred on WICK.
const WICK: Vector3 = Vector3(0, 0.416, 0.455)
const IRON: Color = Color("372433")
const STEEL: Color = Color("574252")
const BRASS: Color = Color("b7713a")
const GOLD: Color = Color("edb450")
const OAK: Color = Color("843f27")
const CHARCOAL: Color = Color("2c1923")

static var _hardware: ArrayMesh
static var _fire: ArrayMesh
var tool: SurfaceTool = SurfaceTool.new()


static func fitting() -> ArrayMesh:
	if not _hardware:
		var smith: TorchModel = TorchModel.new()
		smith.tool.begin(Mesh.PRIMITIVE_TRIANGLES)
		smith._plate()
		smith._staff()
		smith._crown()
		_hardware = smith.tool.commit()
	return _hardware


static func fire() -> ArrayMesh:
	if not _fire:
		var flame: TorchModel = TorchModel.new()
		flame.tool.begin(Mesh.PRIMITIVE_TRIANGLES)
		flame._tongue(0.0, 0.145, 0.58, 0.0)
		flame._tongue(1.69, 0.078, 0.38, 0.107)
		flame._tongue(3.42, 0.064, 0.46, 0.105)
		flame._tongue(5.58, 0.093, 0.32, 0.096)
		_fire = flame.tool.commit()
	return _fire


func _corner(point: Vector3, normal: Vector3, color: Color, uv: Vector2 = Vector2.ZERO) -> void:
	tool.set_color(color)
	tool.set_normal(normal)
	tool.set_uv(uv)
	tool.add_vertex(point)


## Revolve a profile around the axis between two points. Bevels, hems and
## collars are real geometry even in the shadow silhouette.
func _rod(
	a: Vector3, b: Vector3, start: float, finish: float, tone: Color, sides: int = 10
) -> void:
	var axis: Vector3 = a.direction_to(b)
	var ref: Vector3 = Vector3.UP if absf(axis.y) < 0.89 else Vector3.RIGHT
	var right: Vector3 = axis.cross(ref).normalized()
	var back: Vector3 = axis.cross(right)
	var slope: float = (start - finish) / a.distance_to(b)
	for j: int in range(sides):
		var angle: float = TAU * j / sides
		var next: float = TAU * (j + 1) / sides
		var p: Vector3 = right * cos(angle) + back * sin(angle)
		var q: Vector3 = right * cos(next) + back * sin(next)
		var normal: Vector3 = ((p + q) * 0.5 + axis * slope).normalized()
		var tint: Color = tone.lerp(IRON, 0.09 if j % 2 == 0 else 0.0)
		var v0: Vector3 = a + start * p
		var v1: Vector3 = a + start * q
		var v2: Vector3 = b + finish * q
		var v3: Vector3 = b + finish * p
		if start > 0:
			_corner(v0, normal, tint)
			_corner(v2, normal, tint)
			_corner(v1, normal, tint)
		if finish > 0:
			_corner(v0, normal, tint)
			_corner(v3, normal, tint)
			_corner(v2, normal, tint)


func _plate() -> void:
	# A hammered boss with an eight-pointed gold border and three rivets.
	_rod(Vector3(0, 0, -0.043), Vector3(0, 0, 0.025), 0.153, 0.153, IRON, 8)
	_rod(Vector3(0, 0, 0.025), Vector3(0, 0, 0.046), 0.153, 0.128, BRASS, 8)
	_rod(Vector3(0, 0, 0.046), Vector3(0, 0, 0.073), 0.128, 0.086, STEEL, 8)
	_rod(Vector3(0, 0, 0.073), Vector3(0, 0, 0.078), 0.086, 0, IRON, 8)
	for s: float in [-1, 1]:
		var inner: Vector3 = Vector3(0, s * 0.045, 0.016)
		var end: Vector3 = Vector3(0, s * 0.34, 0.016)
		_rod(inner, end, 0.087, 0.014, IRON, 6)
		var rivet: Vector3 = Vector3(0, s * 0.208, 0.065)
		_rod(rivet - Vector3.BACK * 0.028, rivet, 0.022, 0.042, BRASS, 8)
		_rod(rivet, rivet + Vector3.BACK * 0.025, 0.042, 0, GOLD, 8)
	_rod(Vector3(0, 0, 0.07), Vector3(0, 0, 0.307), 0.062, 0.048, BRASS)
	_rod(Vector3(0.0, -0.212, 0.035), Vector3(0, 0, 0.287), 0.032, 0.031, STEEL, 7)
	_rod(Vector3(0, 0.179, 0.035), Vector3(0, 0.078, 0.347), 0.019, 0.035, IRON, 7)


func _staff() -> void:
	var heel: Vector3 = Vector3(0, -0.528, 0.176)
	var head: Vector3 = WICK - Vector3.UP * 0.17
	var tilt: Vector3 = heel.direction_to(head)
	_rod(heel, head, 0.051, 0.078, OAK, 9)
	_rod(heel - tilt * 0.104, heel, 0, 0.066, GOLD, 8)
	_rod(heel, heel + tilt * 0.087, 0.066, 0.06, STEEL)
	for portion: float in [0.09, 0.28, 0.56, 0.68, 0.91]:
		var point: Vector3 = heel.lerp(head, portion)
		var radius: float = 0.064 + portion * 0.024
		_rod(point, point + tilt * 0.031, radius, radius * 1.04, GOLD)
	var catch: Vector3 = heel.lerp(head, 0.66)
	_rod(catch - tilt * 0.079, catch + tilt * 0.04, 0.096, 0.105, IRON)
	_rod(catch - tilt * 0.043, catch + tilt * 0.011, 0.106, 0.108, BRASS)


func _crown() -> void:
	_rod(WICK - Vector3.UP * 0.236, WICK - Vector3.UP * 0.191, 0.082, 0.119, GOLD)
	_rod(WICK - Vector3.UP * 0.192, WICK - Vector3.UP * 0.068, 0.109, 0.193, STEEL)
	_rod(WICK - Vector3.UP * 0.071, WICK - Vector3.UP * 0.044, 0.195, 0.207, BRASS)
	_rod(WICK - Vector3.UP * 0.044, WICK, 0.19, 0.185, IRON)
	_rod(WICK - Vector3.UP * 0.015, WICK + Vector3.UP * 0.013, 0.196, 0.196, GOLD)
	_rod(WICK + Vector3.UP * 0.013, WICK + Vector3.UP * 0.019, 0.196, 0, CHARCOAL)
	for i: int in range(6):
		var radial: Vector3 = Vector3.BACK.rotated(Vector3.UP, i * TAU / 6)
		var base: Vector3 = WICK + radial * 0.145 - Vector3.UP * 0.135
		var edge: Vector3 = WICK + radial * 0.194
		var end: Vector3 = WICK + radial * 0.214 + Vector3.UP * 0.109
		_rod(base, edge, 0.014, 0.017, BRASS, 5)
		_rod(edge, end, 0.017, 0.012, STEEL, 5)
		_rod(end - Vector3.UP * 0.012, end + Vector3.UP * 0.031, 0.031, 0, GOLD, 6)


func _tongue(phase: float, radius: float, height: float, offset: float) -> void:
	var sides: int = 12
	var rows: int = 9
	for i: int in range(rows):
		for j: int in range(sides):
			for corner: Vector2 in [
				Vector2(0, 0),
				Vector2(1, 1),
				Vector2(1, 0),
				Vector2(0, 0),
				Vector2(0, 1),
				Vector2(1, 1)
			]:
				var u: float = (float(j) + corner.x) / sides
				var v: float = (float(i) + corner.y) / rows
				var around: Vector3 = Vector3.BACK.rotated(Vector3.UP, u * TAU)
				var radial: Vector3 = Vector3.BACK.rotated(Vector3.UP, phase)
				var opening: float = smoothstep(-0.2, 0.29, v)
				var r: float = radius * opening * pow(1 - v, 0.68) * 1.3
				var point: Vector3 = Vector3.UP * (v * height + 0.013)
				point += around * r + radial * (offset + 0.037 * v * v)
				var normal: Vector3 = (around + Vector3.UP * (v - 0.18) * 0.73).normalized()
				_corner(point, normal, Color(phase / TAU, height, offset, 1), Vector2(u, v))
