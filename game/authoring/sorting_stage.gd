@tool
class_name SortingStage
extends Node3D

## Editable lineup and camera marks shared by the preview and both views.
@onready var chair: WorldPiece = $Chair
@onready var companion: Marker3D = $Chair/Companion
@onready var cushion: Marker3D = $Chair/Cushion
@onready var hover: Marker3D = $Chair/Floating
@onready var stand: Marker3D = $Chair/Stand
@onready var pupil_position: Marker3D = $Chair/Pupil
@onready var hero_position: Marker3D = $Chair/Hero
@onready var hat: WorldPiece = $Chair/Cushion/Hat
@onready var charm: WorldPiece = $Chair/Cushion/Hat/Charm
@onready var crown: WorldPiece = $Chair/Cushion/Hat/Crown
@onready var shade: WorldPiece = $Chair/Shade
@onready var jewel: WorldPiece = $Chair/Cushion/Hat/Jewel
@onready var glow: OmniLight3D = $Chair/Light
@onready var wide: Marker3D = $Chair/Cameras/Wide
@onready var close: Marker3D = $Chair/Cameras/Close
@onready var follow: Marker3D = $Chair/Cameras/Follow
@onready var portrait: Marker3D = $Chair/Cameras/Portrait
@onready var welcome: Marker3D = $Chair/Cameras/Welcome
@onready var table_view: Marker3D = $Chair/Cameras/Table
@onready var partner: WorldAnchor = $Partner
@onready var queue: Node3D = $Queue
@onready var tutors: Node3D = $Teachers
var tables: Array[SortingTable] = []
var flags: Array[WorldPiece] = []


func _ready() -> void:
	tables.resize(4)
	flags.resize(4)
	for child: Node in $Tables.get_children():
		if child is SortingTable:
			var table: SortingTable = child
			tables[table.house] = table
	for child: Node in $Banners.get_children():
		if child is WorldPiece:
			var pennant: WorldPiece = child.get_node("Cloth")
			var index: int = pennant.model.trim_prefix("flag").to_int()
			flags[index] = pennant
	if Engine.is_editor_hint() and get_tree().edited_scene_root == self:
		var lighting: PackedScene = load("res://game/scenes/lighting.tscn")
		add_child(lighting.instantiate())
		add_child(ArtPack.get_pack("lawns").make("lawn_autumn"))


func waiting(rank: float) -> Vector3:
	var first: int = clampi(floori(rank), 0, queue.get_child_count() - 1)
	var next: int = mini(first + 1, queue.get_child_count() - 1)
	var from: Marker3D = queue.get_child(first) as Marker3D
	var to: Marker3D = queue.get_child(next) as Marker3D
	return from.global_position.lerp(to.global_position, clampf(rank - first, 0, 1))
