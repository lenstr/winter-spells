@tool
class_name ExpressTrain
extends Node3D

## A moving train on the valley line or a stationary one in town. Each car
## follows the tangent of its own axle. Exterior doors slide independently.
@export_range(3, 12, 0.01) var spacing: float = 6.57
@export_range(1, 8) var carriages: int = 3
@export_range(0.2, 1.3, 0.01) var door_travel: float = 0.74
@export_range(-200, 200, 0.05) var preview_offset: float = 0
@export_range(0, 1, 0.01) var preview_opening: float = 1
@export var preview: bool = true

var vehicles: Array[Node3D] = []
var _leaves: Array[Node3D] = []
var _vapor: MultiMeshInstance3D
var _rail: RailBridge
var _last: int = 0
var _clock: float = 0
var _season: int = 0


func _ready() -> void:
	_rail = get_parent() as RailBridge
	if _rail:
		_rail.track_changed.connect(_refresh)
	set_process(Engine.is_editor_hint())
	_assemble()
	_refresh()


func _process(delta: float) -> void:
	_clock += delta
	if _clock < 0.1:
		return
	_clock = 0
	var fingerprint: int = hash(
		[spacing, carriages, door_travel, preview_offset, preview_opening, preview]
	)
	if _last != fingerprint:
		_last = fingerprint
		_refresh()


func _refresh() -> void:
	if vehicles.size() != carriages + 1:
		_assemble()
	if Engine.is_editor_hint():
		visible = preview
		update_cars((_rail.stop if _rail else 2 * spacing) + preview_offset, preview_opening, 0)
	elif not _rail:
		update_cars(2 * spacing, 1, 0)


func _assemble() -> void:
	for child: Node3D in vehicles:
		child.free()
	vehicles.clear()
	_leaves.clear()
	var pack: ArtPack = ArtPack.get_pack("railway")
	for i: int in range(carriages + 1):
		var car: Node3D = pack.make("carriage" if i else "locomotive")
		car.name = "Вагон%d" % i if i else "Паровоз"
		SurfaceFinish.season(car, _season)
		vehicles.append(car)
		add_child(car)
		if i == 0:
			continue
		for side: String in ["left", "right"]:
			var door: Node3D = pack.make("train_" + side + "-door")
			car.add_child(door)
			_leaves.append(door)
	var quad: QuadMesh = QuadMesh.new()
	var vapor: ShaderMaterial = ShaderMaterial.new()
	vapor.shader = preload("res://game/shaders/smoke.gdshader")
	_vapor = MultiMeshInstance3D.new()
	_vapor.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_vapor.material_override = vapor
	_vapor.multimesh = MultiMesh.new()
	_vapor.multimesh.transform_format = MultiMesh.TRANSFORM_3D
	_vapor.multimesh.use_colors = true
	_vapor.multimesh.mesh = quad
	_vapor.multimesh.instance_count = 23
	_vapor.extra_cull_margin = 6
	vehicles[0].add_child(_vapor)


func set_season(index: int) -> void:
	_season = index
	for car: Node3D in vehicles:
		SurfaceFinish.season(car, index)


func update_cars(lead: float, opening: float, time: float) -> void:
	for i: int in range(vehicles.size()):
		var at: float = lead - spacing * i
		var car: Node3D = vehicles[i]
		if _rail:
			car.visible = at >= -2.2 and at <= _rail.length + 2.2
			if car.visible:
				car.transform = _rail.frame(at)
		else:
			car.position.x = at
	for i: int in range(_leaves.size()):
		var side: int = -1 if i % 2 == 0 else 1
		_leaves[i].position = Vector3(side * (0.366 + door_travel * opening), 2.01, -1.46)
	_vapor.visible = _rail != null and vehicles[0].visible
	if not _vapor.visible:
		return
	for i: int in range(23):
		var u: float = fposmod(time * 0.39 + i / 23.0, 1)
		var x: float = 2.09 - (2.16 if opening > 0.97 else 19.85) * u
		var y: float = 3.53 + 6.85 * sqrt(u) + u * sin(i + time)
		var pose: Transform3D = Transform3D(
			Basis.from_scale(Vector3.ONE * (2.45 + u * 5.7)),
			Vector3(x, y, 0.918 * u * cos(i - time))
		)
		_vapor.multimesh.set_instance_transform(i, pose)
		_vapor.multimesh.set_instance_color(i, Color(1, 0.92, 1, 0.36 * (1 - u * u)))
