@tool
class_name CupStart
extends Marker3D

## Each team has one seeker, three chasers, two beaters and a keeper.
## A human taking a place hides the computer-controlled model for that spot.
@export_enum("Домашняя", "Гостевая") var side: int = 0:
	set(value):
		side = value
		_preview()
@export_enum("Ловец", "Охотник 1", "Охотник 2", "Охотник 3", "Загонщик 1", "Загонщик 2", "Вратарь")
var role: int = 0:
	set(value):
		role = value
		_preview()
@export var preview: bool = true:
	set(value):
		preview = value
		_preview()
var _pilot: CupRider


func _ready() -> void:
	_preview()


func _preview() -> void:
	if not Engine.is_editor_hint() or not is_inside_tree():
		return
	if _pilot:
		_pilot.rig.hide()
		_pilot.rig.queue_free()
		_pilot = null
	if not preview:
		return
	_pilot = CupRider.new(side * CupMatch.SIZE + role)
	_pilot.dress(self, ArtPack.get_pack("tournament"), School.HOUSES[side])
	var pose: CupMatch.Rider = CupMatch.Rider.new(Vector3.ZERO, 0)
	var far: Vector3 = Vector3.UP * 25
	_pilot.pose(0, pose, [far, far, far, far])


static func lineup(pitch: Node3D) -> Array[Transform3D]:
	var result: Array[Transform3D] = []
	var found: Dictionary[int,Transform3D] = {}
	for item: Node in pitch.find_children("*", "", true, false):
		if not item is CupStart:
			continue
		var point: CupStart = item
		var id: int = point.side * CupMatch.SIZE + point.role
		if found.has(id):
			return []
		var pose: Transform3D = point.transform
		var parent: Node3D = point.get_parent_node_3d()
		while parent and parent != pitch:
			pose = parent.transform * pose
			parent = parent.get_parent_node_3d()
		found[id] = pose
	if found.size() != CupMatch.SIZE * 2:
		return []
	for id: int in range(found.size()):
		result.append(found[id])
	return result
