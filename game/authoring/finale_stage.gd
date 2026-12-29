@tool
class_name FinaleStage
extends Node3D

## Choreography in local space. The performers, wands, moving camera and
## the constellation all follow this scene when it is moved in the court.
@export_group("Предпросмотр")
@export var preview_cast: bool = true:
	set(value):
		preview_cast = value
		_refresh()
@export_enum("Осень", "Зима", "Весна", "Лето") var preview_season: int = 0:
	set(value):
		preview_season = value
		_refresh()
@export var preview_second: bool = false:
	set(value):
		preview_second = value
		_refresh()
@export_group("Созвездие")
@export var colours: PackedColorArray = PackedColorArray(
	[
		Color("ffcf56"),
		Color("71edff"),
		Color("fd96e3"),
		Color("ffdb77"),
		Color("60ffe8"),
		Color("bd9afe"),
		Color("ff9868")
	]
)
@export_range(0.1, 18, 0.01) var radius_x: float = 7.2:
	set(value):
		radius_x = value
		_refresh()
@export_range(0.1, 18, 0.01) var radius_y: float = 5.7:
	set(value):
		radius_y = value
		_refresh()
@export_group("Камера")
@export_range(30, 85, 0.1) var vertical_fov: float = 56.0

@onready var actors: Array[Marker3D] = [$Players/First, $Players/Second, $Players/Visitor]
@onready var orbit: Marker3D = $Orbit
@onready var ring: Marker3D = $Constellation
@onready var start: Marker3D = $Overture/Start
@onready var face: Marker3D = $Overture/Face
@onready var approach: Marker3D = $Overture/Approach
@onready var eyes: Marker3D = $Overture/Eyes
@onready var wide: Marker3D = $Reveal/First
@onready var group: Marker3D = $Reveal/Group
@onready var arc: Marker3D = $Reveal/Second
@onready var wands: Marker3D = $Reveal/Wands
@onready var tower: Marker3D = $Reveal/Top
@onready var clock: Marker3D = $Reveal/Clock
var _previews: Array[Node3D] = []


func _ready() -> void:
	_refresh()


func _refresh() -> void:
	if not is_inside_tree() or not Engine.is_editor_hint():
		return
	for node: Node3D in _previews:
		node.hide()
		node.queue_free()
	_previews.clear()
	if not preview_cast:
		return
	var side: String = "right" if preview_second else "left"
	for index: int in range(actors.size()):
		var role: Node3D = ArtPack.get_pack("hero%d" % index).make(
			side + "_" + School.SEASONS[preview_season]
		)
		actors[index].add_child(role)
		_previews.append(role)
	for index: int in range(7):
		var star: Node3D = ArtPack.get_pack("magic").make("star")
		ring.add_child(star)
		star.position = ring_point(index)
		_previews.append(star)


func ring_point(index: int) -> Vector3:
	var angle: float = TAU * (index / 7.0 + 0.25)
	return Vector3(radius_x * cos(angle), radius_y * sin(angle), 0)
