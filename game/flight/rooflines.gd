@tool
class_name Rooflines
extends RefCounted

## Model bounds are local to the artwork. Only the current scene supplies
## a placement, so a deleted or moved roof cannot leave a height behind.
const SPAN: float = 16.0
const SLOPE: float = 0.74
const LOWEST: float = 9.0
static var _archives: Dictionary = {}
static var _models: Dictionary[String,Shape] = {}
var _cells: Dictionary[Vector2i,Column] = {}


class Shape:
	var boxes: Array[AABB] = []

	func _init(bands: Array) -> void:
		for numbers: Array in bands:
			var band: PackedFloat32Array = PackedFloat32Array(numbers)
			var first: Vector3 = Vector3(band[0], band[1], band[2])
			var last: Vector3 = Vector3(band[3], band[4], band[5])
			boxes.append(AABB(first, last - first))


class Cap:
	var first: Vector2
	var last: Vector2
	var top: float

	func _init(volume: AABB, height: float) -> void:
		first = Vector2(volume.position.x, volume.position.z)
		last = Vector2(volume.end.x, volume.end.z)
		top = height


class Column:
	var bands: Array[Cap] = []

	func limit(position: Vector2, minimum: float) -> float:
		for roof: Cap in bands:
			if roof.top <= minimum:
				continue
			var foot: Vector2 = position.clamp(roof.first, roof.last)
			minimum = maxf(minimum, roof.top - SLOPE * foot.distance_to(position))
		return minimum


func _init() -> void:
	if _archives.is_empty():
		var data: DataArchive = DataArchive.new()
		data.open_pack("rooflines")
		_archives = data.header.bounds


static func _name(model: String) -> String:
	var key: String = model.trim_suffix("_snow")
	for season: String in School.SEASONS:
		if key.ends_with("_" + season):
			return key.trim_suffix("_" + season)
	return key


func add(piece: WorldPiece, pose: Transform3D) -> void:
	if piece.flight_margin <= 0 or piece.archive.is_empty():
		return
	var book: String = piece.archive.get_file().get_basename()
	if not _archives.has(book):
		return
	var key: String = _name(piece.model)
	_place(book, key, pose, piece.flight_margin)
	for variant: String in piece.variants:
		var other: String = _name(variant)
		if other != key and not other.is_empty():
			_place(book, other, pose, piece.flight_margin)
			key = other


func _place(book: String, key: String, pose: Transform3D, margin: float) -> void:
	var name_id: String = book + "/" + key
	var shape: Shape = _models.get(name_id)
	if not shape:
		var entries: Dictionary = _archives[book]
		if not entries.has(key):
			return
		var bands: Array = entries[key]
		shape = Shape.new(bands)
		_models[name_id] = shape
	for box: AABB in shape.boxes:
		var world: AABB = pose * box
		var height: float = world.end.y + margin
		if height <= LOWEST:
			continue
		var cap: Cap = Cap.new(world, height)
		var approach: Vector2 = Vector2.ONE * ((height - LOWEST) / SLOPE)
		var start: Vector2i = Vector2i(((cap.first - approach) / SPAN).floor())
		var finish: Vector2i = Vector2i(((cap.last + approach) / SPAN).floor())
		for z: int in range(start.y, finish.y + 1):
			for x: int in range(start.x, finish.x + 1):
				var cell: Vector2i = Vector2i(x, z)
				var column: Column = _cells.get(cell)
				if not column:
					column = Column.new()
					_cells[cell] = column
				column.bands.append(cap)


func clearance(at: Vector2, floor_level: float) -> float:
	var key: Vector2i = Vector2i((at / SPAN).floor())
	var cell: Column = _cells.get(key)
	return cell.limit(at, floor_level) if cell else floor_level
