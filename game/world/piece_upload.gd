@tool
class_name PieceUpload
extends RefCounted

## A piece can contain several textures (for instance, four inscriptions)
## and several seasonal layers. Retain the archive between frames, stopping
## at surface boundaries even in the single-threaded Web build.
var library: ArtPack
var season: int
var _layers: Array[String]
var _layer: int = 0
var _surface: int = 0


func _init(piece: WorldPiece) -> void:
	season = piece.preview_season
	if piece.archive.is_empty():
		return
	library = ArtPack.get_pack(piece.archive.get_file().get_basename())
	_layers = piece.models(library, season)


func advance(deadline: int) -> bool:
	while _layer < _layers.size():
		if Time.get_ticks_usec() >= deadline:
			return false
		var model: String = _layers[_layer]
		var began: int = Time.get_ticks_usec() if LoadTrace.streaming else 0
		_surface = library.prepare(model, _surface, deadline)
		if LoadTrace.streaming:
			LoadTrace.asset("prefetch", library.id + "/" + model, began)
		if _surface > 0:
			return false
		_layer += 1
	return true
