@tool
class_name HareHome
extends Node3D

## Home stays put, even while the animal jumps. The seasonal coat swaps just
## the mesh on the current skeleton, keeping the running pose and the shadow.
@export_range(0, 6, 1) var coat: int = 0:
	set(value):
		coat = value
		_preview()
@export var pattern: int = 730
@export_range(0.45, 12, 0.05) var alert_distance: float = 3.42
@export_range(1, 24, 0.1) var home_radius: float = 9.7
@export_range(0.1, 1, 0.001) var hop_duration: float = 0.409
@export_range(0.5, 2, 0.01) var height: float = 1:
	set(value):
		height = value
		if joints.rig:
			joints.rig.scale = Vector3.ONE * height
@export_enum("Осень", "Зима", "Весна", "Лето") var preview_season: int = 0:
	set(value):
		preview_season = value
		_preview()
@export_range(0, 1, 0.01) var preview_hop: float = 0:
	set(value):
		preview_hop = value
		_preview()

var joints: Joints = Joints.new()
var season: String = ""
var leap: float = 0


func _ready() -> void:
	_preview()


func _preview() -> void:
	if is_inside_tree() and Engine.is_editor_hint():
		apply_coat(School.SEASONS[preview_season])
		pose(0, preview_hop)


func apply_coat(colour: String) -> void:
	var nameplate: String = "hare_%d_%s" % [coat, colour]
	var pack: ArtPack = ArtPack.get_pack("wildlife")
	if not joints.rig:
		joints.bind(pack.make(nameplate) as Skeleton3D)
		joints.rig.scale = Vector3.ONE * height
		add_child(joints.rig)
	else:
		var body: MeshInstance3D = joints.rig.get_child(0)
		var description: Dictionary = pack.objects[nameplate]
		var sleeve: Dictionary = description.surfaces[0]
		body.mesh = pack._mesh(sleeve)
	season = colour


func pose(time: float, portion: float) -> void:
	leap = 4 * portion * (1 - portion)
	var swing: float = leap * (1 - 2 * portion)
	var peek: float = 0.5 + 0.5 * sin(time * 1.6)
	var turn: float = 0.159 * sin(time * 2.35) - 0.25 * peek
	joints.turn(&"head", Vector3(turn, 0.337 * sin(time * 1.84), 0.077 * cos(time * 3.2)))
	joints.move(&"nose", joints.rest(&"nose") + Vector3.UP * 0.007 * sin(time * 22))
	joints.turn(&"body", Vector3(0.821 * swing, 0, 0))
	var level: float = 0.221 + 0.317 * leap + sin(time * 3.496) * 0.008
	joints.move(&"body", Vector3.UP * level)
	for i: int in range(2):
		var side: int = i * 2 - 1
		var forward: float = 0.197 + 0.874 * leap + pow(maxf(0, sin(time * 3.1 + side)), 15) * 0.354
		var swivel: float = -side * 0.248 + 0.092 * cos(time * 4.2 + side)
		joints.turn("leg_%d_ear" % i, Vector3(forward, 0, swivel))
		joints.turn("leg_%d_front" % i, Vector3(0.884 * leap, 0, 0))
		joints.turn("leg_%d_hind" % i, Vector3(-1.047 * leap, 0, 0))
