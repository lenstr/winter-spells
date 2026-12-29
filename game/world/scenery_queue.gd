class_name SceneryQueue
extends RefCounted

## Decode and upload the next location in short slices while a train or a
## travelling character is still in motion. No worker threads are required
## by the single-threaded Web build. A skipped journey can use a partial cache.
const SLICE_USEC: int = 1700
var destination: int
var street: Campus
var paths: SchoolPaths
var _library: Dictionary[String,ArtPack] = {}
var _cursor: int = 0
var _upload: PieceUpload
var _postponed: bool = false


func _init(template: PackedScene, number: int, season: int) -> void:
	destination = number
	street = template.instantiate() as Campus
	street.preview_season = season
	street.index_scene()
	for piece: WorldPiece in street.pieces:
		piece.preview_season = season


func _notification(what: int) -> void:
	if what == NOTIFICATION_PREDELETE and is_instance_valid(street):
		if street.is_inside_tree():
			street.queue_free()
		else:
			street.free()


func ready() -> bool:
	return paths != null and street and street.is_inside_tree()


func warm(parent: Node3D, session: SchoolSession = null) -> void:
	if ready() or not street:
		return
	var before: int = Time.get_ticks_usec()
	if paths:
		if session and not session.reserve_street() and not _postponed:
			# Never defer an arrival by more than one simulation step.
			_postponed = true
			return
		# Add the private scene on its own frame. Keep interactions,
		# doors, lights and residents detached until the actual arrival.
		street.hide()
		parent.add_child(street)
		if LoadTrace.streaming:
			LoadTrace.asset("stage", street.name, before)
		return
	if _cursor == street.pieces.size():
		paths = SchoolPaths.new(null, null, street, SchoolPaths.STEP)
		paths.prepare()
		return
	var deadline: int = before + SLICE_USEC
	while _cursor < street.pieces.size() and Time.get_ticks_usec() < deadline:
		if not _upload:
			_upload = PieceUpload.new(street.pieces[_cursor])
			if _upload.library:
				_library[_upload.library.id] = _upload.library
		if not _upload.advance(deadline):
			return
		_upload = null
		_cursor += 1


func take() -> Campus:
	var campus: Campus = street
	street = null
	return campus
