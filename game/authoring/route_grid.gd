@tool
class_name RouteGrid
extends RefCounted

## Derived during export from the collision shapes that SchoolPaths uses.
## Only closed runs and the cells that can actually change are stored. No
## exported cache exists on disk in the project opened by the level author.
var _variants: Dictionary[int, Dictionary] = {}


static func path_for(scene_path: String) -> String:
	return scene_path.get_basename() + ".routes"


static func _add_run(runs: PackedInt32Array, cell: Vector2i, solid: bool) -> void:
	# Positive width blocks a row. A negative width opens it.
	var last: int = runs.size() - 1
	var sign_value: int = 1 if solid else -1
	if (
		last >= 2
		and runs[last - 1] == cell.y
		and signi(runs[last]) == sign_value
		and runs[last - 2] + absi(runs[last]) == cell.x
	):
		runs[last] += sign_value
		return
	runs.append(cell.x)
	runs.append(cell.y)
	runs.append(sign_value)


static func _paint(network: AStarGrid2D, runs: PackedInt32Array) -> void:
	for offset: int in range(0, runs.size(), 3):
		var count: int = runs[offset + 2]
		var line: Rect2i = Rect2i(runs[offset], runs[offset + 1], absi(count), 1)
		network.fill_solid_region(line, count > 0)


static func capture(
	network: AStarGrid2D,
	step: float,
	layout: SceneLayout,
	base_flags: Callable,
	base_height: Callable
) -> PackedByteArray:
	var rect: Rect2i = network.region
	var held: bool = layout.suspend_flights(true)
	var initial: PackedInt32Array = []
	var variants: Dictionary[int,Dictionary] = {}
	for y: int in range(rect.position.y, rect.end.y):
		for x: int in range(rect.position.x, rect.end.x):
			var cell: Vector2i = Vector2i(x, y)
			var solid: bool = network.is_point_solid(cell)
			if solid:
				_add_run(initial, cell, true)
			if layout._lock_cells.has(cell):
				_capture_cell(variants, layout, cell, solid, step, base_flags, base_height)
	layout.suspend_flights(held)
	var payload: Dictionary = {
		"region": rect,
		"step": step,
		"layout": layout.grid_signature(),
		"initial": initial,
		"variants": variants,
	}
	var data: PackedByteArray = var_to_bytes(payload)
	var packed: PackedByteArray = []
	packed.resize(4)
	packed.encode_u32(0, data.size())
	packed.append_array(data.compress(FileAccess.COMPRESSION_ZSTD))
	return packed


## A cell in one tower may depend on the house, the uniform and the
## landing. Enumerate only those bits, independently of other towers.
static func _capture_cell(
	variants: Dictionary[int,Dictionary],
	layout: SceneLayout,
	cell: Vector2i,
	solid: bool,
	step: float,
	base_flags: Callable,
	base_height: Callable
) -> void:
	var layers: int = layout._lock_cells[cell]
	if not variants.has(layers):
		var runs: Dictionary[int,PackedInt32Array] = {0: PackedInt32Array()}
		var mask: int = layers
		while mask:
			runs[mask] = PackedInt32Array()
			mask = (mask - 1) & layers
		variants[layers] = runs
	var states: Dictionary = variants[layers]
	var at: Vector2 = Vector2(cell) * step
	var changed: Array[int] = []
	for mask: int in states:
		if mask and layout._solid_at(at, mask, base_flags, base_height) != solid:
			changed.append(mask)
	if changed.is_empty():
		return
	for mask: int in states:
		var row: PackedInt32Array = states[mask]
		_add_run(row, cell, not solid if mask in changed else solid)


func restore(data: PackedByteArray, network: AStarGrid2D, step: float, layout: SceneLayout) -> bool:
	if data.size() < 5:
		return false
	var plain: PackedByteArray = data.slice(4).decompress(
		data.decode_u32(0), FileAccess.COMPRESSION_ZSTD
	)
	var payload: Dictionary = bytes_to_var(plain)
	if (
		payload.region != network.region
		or payload.step != step
		or layout.grid_signature() != payload.layout
	):
		return false
	var variants: Dictionary = payload.variants
	var initial: PackedInt32Array = payload.initial
	_variants.assign(variants)
	_paint(network, initial)
	return true


func update_access(network: AStarGrid2D, previous: int, next: int) -> void:
	var changed: int = previous ^ next
	for layers: int in _variants:
		if layers & changed:
			var states: Dictionary = _variants[layers]
			var runs: PackedInt32Array = states[next & layers]
			_paint(network, runs)
