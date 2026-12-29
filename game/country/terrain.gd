class_name CountryTerrain
extends RefCounted

## Height follows the actual two triangles of each three-metre cell, including
## the diagonal. The shared height file contains the exact rounded vertex data.
const WIDTH: int = 61
const DEPTH: int = 261
const GRID: float = 3.0
const SPAN: float = 180.0
const BANK: float = 390.0
var _tiles: Array[Patch] = []
var _index: Dictionary[int,Patch] = {}
var _last: Patch
var _banks: PackedFloat32Array
var _river: Transform3D
var _base: SchoolPaths


class Patch:
	var parcel: LandParcel
	var origin: Transform3D
	var inverse: Transform3D
	var grid: PackedFloat32Array
	var bounds: Rect2

	func height(point: Vector2) -> float:
		var local: Vector3 = inverse * Vector3(point.x, 0, point.y)
		var u: float = clampf((local.x + SPAN * 0.5) / GRID, 0, WIDTH - 1)
		var v: float = clampf((local.z + BANK) / GRID, 0, DEPTH - 1)
		var x: int = mini(floori(u), WIDTH - 2)
		var z: int = mini(floori(v), DEPTH - 2)
		var i: int = z * WIDTH + x
		u -= x
		v -= z
		var right: float = grid[i + 1]
		var below: float = grid[i + WIDTH]
		var y: float
		if u + v <= 1:
			y = right * u + below * v + grid[i] * (1 - u - v)
		else:
			y = right * (1 - v) + below * (1 - u) + grid[i + WIDTH + 1] * (u + v - 1)
		return origin.origin.y + origin.basis.y.y * y


func _init(campus: Campus, school: SchoolPaths) -> void:
	_base = school
	var tiles: DataArchive = DataArchive.new()
	tiles.open_pack("heights")
	_banks = tiles.block(tiles.header.banks).to_float32_array()
	for piece: WorldPiece in campus.pieces:
		if piece is ValleyRiver:
			_river = piece.global_transform
		elif piece is LandParcel:
			var id: int = piece.archive.get_file().get_basename().trim_prefix("fields").to_int()
			var patch: Patch = Patch.new()
			patch.parcel = piece as LandParcel
			patch.origin = piece.global_transform
			patch.inverse = patch.origin.affine_inverse()
			patch.grid = tiles.block(tiles.header.layers[id]).to_float32_array()
			var axes: Transform2D = Transform2D(
				SchoolPaths.flat(patch.origin.basis.x),
				SchoolPaths.flat(patch.origin.basis.z),
				SchoolPaths.flat(patch.origin.origin)
			)
			patch.bounds = axes * Rect2(-SPAN * 0.5, -BANK, SPAN, BANK * 2)
			_tiles.append(patch)
			for i: int in range(
				floori(patch.bounds.position.x / SPAN), ceili(patch.bounds.end.x / SPAN)
			):
				_index[i] = patch


func patch_at(point: Vector2) -> Patch:
	if _last and _last.bounds.has_point(point):
		return _last
	var patch: Patch = _index.get(floori(point.x / SPAN))
	if patch and patch.bounds.has_point(point):
		_last = patch
		return patch
	for tile: Patch in _tiles:
		if tile.bounds.has_point(point):
			_last = tile
			return tile
	return null


func ground(point: Vector2) -> float:
	var tile: Patch = patch_at(point)
	if not tile:
		return _base.height(point)
	var height: float = tile.height(point)
	if point.x < 145:
		height = maxf(height, _base.height(point))
	return height


func river_height(point: Vector2) -> float:
	var local: Vector3 = _river.affine_inverse() * Vector3(point.x, 0, point.y)
	var col: float = (local.x - _banks[0]) / (_banks[4] - _banks[0])
	var slot: int = floori(col) * 4
	if slot < 0 or slot + 7 >= _banks.size():
		return -INF
	var mix: float = col - floorf(col)
	var north: float = lerpf(_banks[slot + 2], _banks[slot + 6], mix)
	var south: float = lerpf(_banks[slot + 3], _banks[slot + 7], mix)
	if local.z < north or local.z > south:
		return -INF
	var level: float = lerpf(_banks[slot + 1], _banks[slot + 5], mix)
	return _river.origin.y + _river.basis.y.y * level


func wooded(at: Vector3, margin: float) -> bool:
	for tile: Patch in _tiles:
		if not tile.parcel.grove or not tile.bounds.grow(18).has_point(SchoolPaths.flat(at)):
			continue
		if tile.parcel.grove.blocks(tile.inverse * at, margin):
			return true
	return false
