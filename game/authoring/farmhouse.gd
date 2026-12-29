@tool
class_name Farmhouse
extends WorldPiece

## The marker is part of the building scene, so smoke follows the chimney.
var _vent: Marker3D
var _puffs: MultiMesh
var _last: float = -1


func _ready() -> void:
	super._ready()
	_vent = get_node_or_null("Труба") as Marker3D
	appearance_changed.connect(_refresh)
	_refresh()


func _refresh() -> void:
	if not art or not _vent:
		return
	var smoke: MultiMeshInstance3D = pack.batch("puff", 6, art)
	smoke.extra_cull_margin = 6
	_puffs = smoke.multimesh
	smoke_at(phase, 0)


func unload_art() -> void:
	_puffs = null
	super.unload_art()


func smoke_at(seconds: float, distance: float) -> void:
	if not _puffs or not is_visible_in_tree():
		return
	if distance > 120 and seconds - _last < 0.124:
		return
	_last = seconds
	var wind: Basis = global_basis.inverse()
	var origin: Vector3 = _vent.position
	for i: int in range(6):
		var age: float = fposmod(seconds * 0.26 + i / 6.0 + phase, 1.0)
		var radius: float = 0.36 + 1.24 * sin(age * PI * 0.87)
		var offset: Vector3 = Vector3(
			age * age * 7, age * 9, age * sin(seconds * 1.4 + origin.x + 3 * age)
		)
		var size: float = maxf(0.002, radius * (1 - smoothstep(0.71, 1, age)))
		var pose: Transform3D = Transform3D(
			Basis.from_scale(Vector3.ONE * size), origin + wind * offset
		)
		_puffs.set_instance_transform(i, pose)
