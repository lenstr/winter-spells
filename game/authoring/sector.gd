@tool
class_name SchoolSector
extends Node3D

## A room or landscape section. Placement, collision and markers are always
## available. Only the artwork is streamed at the edge of the visible area.
@export var key: String
@export_range(4, 300, 0.5) var visible_distance: float = 25.0
@export_range(1, 80, 0.5) var warm_distance: float = 9.0
## Второй вход, откуда эта комната видна через открытые двери.
## Подгрузка начинается у обеих точек, без расширения радиуса во все стороны.
@export var visible_from: Node3D
@export var preview: bool = true:
	set(value):
		preview = value
		if Engine.is_editor_hint():
			visible = preview

## Behind closed walls a room stays loaded, but is not drawn. The owner of
## the room decides from the place where the hero stands.
var asleep: bool = false
var pieces: Array[WorldPiece] = []
var cursor: int = 0
var _upload: PieceUpload
const PHONE_LEAD: float = 5.0


func _enter_tree() -> void:
	visible = preview if Engine.is_editor_hint() else false


func near(point: Vector3) -> float:
	var distance: float = global_position.distance_to(point)
	if visible_from:
		distance = minf(distance, visible_from.global_position.distance_to(point))
	return distance - visible_distance


## Distance along the current heading until the room becomes visible.
## Only consider unfinished, hidden rooms in the phone's preload band.
func entry_distance(point: Vector3, heading: Vector3) -> float:
	if cursor == pieces.size() or visible:
		return INF
	var first: float = _entry_at(global_position - point, heading)
	if visible_from:
		first = minf(first, _entry_at(visible_from.global_position - point, heading))
	return first


func _entry_at(offset: Vector3, heading: Vector3) -> float:
	var along: float = offset.dot(heading)
	var distance_sq: float = offset.length_squared()
	var limit: float = visible_distance + warm_distance + PHONE_LEAD
	if along <= 0 or distance_sq >= limit * limit:
		return INF
	var outside: float = distance_sq - visible_distance * visible_distance
	var chord_sq: float = along * along - outside
	if outside <= 0 or chord_sq <= 0:
		return INF
	return along - sqrt(chord_sq)


func stream(point: Vector3, budget: int, deadline: int = 0) -> bool:
	var gap: float = near(point)
	var shown: bool = visible
	if gap > warm_distance + 24 and (cursor > 0 or _upload):
		_upload = null
		for i: int in range(cursor):
			pieces[i].unload_art()
		cursor = 0
	# Decode nearby inscriptions and furniture in smaller pieces before
	# they are visible. Never postpone a visible room or a teleport.
	var warm: float = warm_distance
	if deadline and PhoneGraphics.enabled:
		warm += PHONE_LEAD
	if gap < warm:
		var whole: bool = gap < 0 and not asleep
		var until: int = pieces.size() if whole else mini(cursor + budget, pieces.size())
		# A hidden approach may overlap the entire first band. Slice even
		# the close pieces until the landscape reaches the camera.
		if deadline:
			until = pieces.size()
		while cursor < until:
			var piece: WorldPiece = pieces[cursor]
			if deadline:
				if Time.get_ticks_usec() >= deadline:
					break
				if not _upload or _upload.season != piece.preview_season:
					_upload = PieceUpload.new(piece)
				if not _upload.advance(deadline):
					break
			piece.load_art()
			_upload = null
			cursor += 1
	visible = not asleep and gap < (2.5 if shown else 0.0) and cursor == pieces.size()
	return shown != visible
