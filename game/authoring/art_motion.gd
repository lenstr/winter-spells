@tool
class_name ArtMotion
extends RefCounted

## Each compact track holds a pivot in its moving parent's space. The end of
## the loop blends into its start so even aperiodic exhibits keep moving.
const VALUES: int = 10
var _nodes: Array[Node3D] = []
var _data: PackedFloat32Array
var _frames: int
var _sequence: bool = false
var _has_action: bool = false
var _rate: float
var _stride: int
var _blend: int


func setup(source: ArtPack, model: String, description: Dictionary, art: Node3D) -> void:
	_frames = description.frames
	_rate = description.rate
	_data = source.block(description.values).to_float32_array()
	_sequence = description.get("sequence", false)
	_has_action = description.has("active")
	if _has_action:
		_data.append_array(source.block(description.active).to_float32_array())
	var parents: Array = description.parents
	_stride = parents.size() * VALUES
	_blend = mini(floori(_frames * 0.1), roundi(_rate * 0.64))
	for i: int in range(parents.size()):
		var parent_index: int = parents[i]
		var parent: Node3D = art if parent_index < 0 else _nodes[parent_index]
		var child: Node3D = source.make(model + "Part" + str(i))
		parent.add_child(child)
		_nodes.append(child)


func _point(offset: int) -> Vector3:
	return Vector3(_data[offset], _data[offset + 1], _data[offset + 2])


func _read(offset: int) -> Transform3D:
	var q: Quaternion = Quaternion(
		_data[offset + 3], _data[offset + 4], _data[offset + 5], _data[offset + 6]
	)
	if not q.is_normalized():
		q = q.normalized() if q.length_squared() > 0.00001 else Quaternion.IDENTITY
	var size: Vector3 = _point(offset + 7)
	if absf(size.x * size.y * size.z) < 0.0000001:
		size = Vector3.ONE * 0.001
	return Transform3D(Basis(q).scaled_local(size), _point(offset))


func _pose(a: int, b: int, offset: int, amount: float, wrap: float) -> Transform3D:
	var first: Transform3D = _read(a * _stride + offset)
	var second: Transform3D = _read(b * _stride + offset)
	var pose: Transform3D = first.interpolate_with(second, amount)
	if wrap > 0:
		var period: int = _frames - _blend
		var start: Transform3D = _read((period + a) * _stride + offset)
		var end: Transform3D = _read(mini(period + b, _frames - 1) * _stride + offset)
		pose = pose.interpolate_with(start.interpolate_with(end, amount), wrap)
	return pose


func sample(time: float, action: float = 0.0) -> void:
	var period: int = _frames - _blend
	var frame: float = (
		clampf(time * _rate, 0, _frames - 1) if _sequence else fposmod(time * _rate, period)
	)
	var a: int = floori(frame)
	var b: int = mini(a + 1, _frames - 1)
	var wrap: float = 0.0 if _sequence else 1.0 - smoothstep(0, _blend, frame)
	for i: int in range(_nodes.size()):
		var offset: int = i * VALUES
		var pose: Transform3D = _pose(a, b, offset, frame - a, wrap)
		if _has_action and action > 0:
			var end: Transform3D = _pose(a, b, offset + _frames * _stride, frame - a, wrap)
			pose = pose.interpolate_with(end, action)
		_nodes[i].transform = pose


func pivot(index: int) -> Vector3:
	return _nodes[index].global_position
