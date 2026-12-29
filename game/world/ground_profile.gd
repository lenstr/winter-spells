@tool
class_name GroundProfile
extends RefCounted

## Terrain heights are shared by walkers, the editable roads, and the
## rendered shoulders of the same paths in the editor and in both views.
static var _shared: WeakRef
var tiles: Array[Tile] = []
var labels: Array[String] = []
var solids: Array


class Tile:
	var bounds: Rect2
	var scale: float
	var width: int
	var samples: PackedByteArray

	func _init(meta: Dictionary, data: PackedByteArray) -> void:
		var low: Vector2 = Vector2(School.number(meta.west), School.number(meta.north))
		var high: Vector2 = Vector2(School.number(meta.east), School.number(meta.south))
		bounds = Rect2(low, high - low + Vector2.ONE * 0.001)
		scale = meta.scale
		width = meta.width
		samples = data

	func offset(at: Vector2) -> int:
		var local: Vector2 = (at - bounds.position) * scale
		return (roundi(local.x) + roundi(local.y) * width) * 4

	func all_have(flag: int, start: Vector2, end: Vector2, steps: int, low: int, high: int) -> bool:
		var corner: Vector2 = bounds.position
		for index: int in range(low, high + 1):
			var local: Vector2 = (start.lerp(end, float(index) / steps) - corner) * scale
			var pixel: int = (roundi(local.x) + roundi(local.y) * width) * 4
			if not samples[pixel] & flag:
				return false
		return true

	func elevation(at: Vector2) -> float:
		var local: Vector2 = (at - bounds.position) * scale
		var point: Vector2 = local.floor()
		var base: int = (int(point.x) + int(point.y) * width) * 4 + 2
		var stride: int = width * 4
		if base + stride + 6 > samples.size() or int(point.x) == width - 1:
			return samples.decode_s16(base) / 1024.0
		var delta: Vector2 = local - point
		var first: float = lerpf(samples.decode_s16(base), samples.decode_s16(base + 4), delta.x)
		base += stride
		var last: float = lerpf(samples.decode_s16(base), samples.decode_s16(base + 4), delta.x)
		return lerpf(first, last, delta.y) / 1024.0


static func current() -> GroundProfile:
	if _shared:
		var existing: GroundProfile = _shared.get_ref()
		if existing:
			return existing
	var surface: GroundProfile = GroundProfile.new()
	_shared = weakref(surface)
	return surface


func _init() -> void:
	var archive: DataArchive = DataArchive.new()
	archive.open_pack("paths")
	var metadata: Dictionary = archive.header
	for entry: Dictionary in metadata.tiles:
		tiles.append(Tile.new(entry, archive.block(entry.data)))
	var names: Array = metadata.labels
	labels.assign(names)
	solids = metadata.solids


func tile(at: Vector2) -> Tile:
	for part: Tile in tiles:
		if part.bounds.has_point(at):
			return part
	return null


## Tiles have different densities and overlap. Never bypass a finer
## tile that could be crossed between two endpoints of a walk.
func covering(first: Vector2, last: Vector2) -> Tile:
	var region: Rect2 = Rect2(first, last - first).abs()
	for part: Tile in tiles:
		if part.bounds.has_point(first) and part.bounds.has_point(last):
			return part
		if part.bounds.intersects(region, true):
			return null
	return null


func height(at: Vector2) -> float:
	var part: Tile = tile(at)
	return part.elevation(at) if part else 0.0
