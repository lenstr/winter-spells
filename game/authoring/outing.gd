@tool
class_name Outing
extends Node3D

## Numerical order in the scene tree is the order of the stops. The lines
## preview the itinerary. The compass computes the actual route around props.
@export_range(0.15, 10, 0.01) var speed: float = 1.4
@export_enum("default", "point", "inspect", "listen", "lookout") var gesture: String = "default"
@export var question: String
@export_multiline var reply: String
@export_range(0, 600, 1) var curfew: float = 550
@export var preview_path: bool = true
@export var route_color: Color = Color("ffc779")
@export var seasonal_route: bool = false

var _preview: MeshInstance3D
var _labels: Node3D
var _last: int = 0
var _timer: float = 0


func stops(winter: bool) -> Array[WalkStop]:
	var chain: Array[WalkStop] = []
	for child: Node in get_children():
		var marker: WalkStop = child as WalkStop
		if marker and marker.winter_only == (winter and seasonal_route):
			chain.append(marker)
	return chain


func _ready() -> void:
	set_process(Engine.is_editor_hint())


func _process(delta: float) -> void:
	if not Engine.is_editor_hint():
		return
	_timer -= delta
	if _timer > 0:
		return
	_timer = 0.26
	var campus: SchoolDistrict = get_tree().edited_scene_root as SchoolDistrict
	var routes: bool = preview_path and (not campus or campus.preview_routes)
	var coordinates: Array = [visible, routes, route_color, seasonal_route, curfew]
	for marker: Node in get_children():
		if marker is WalkStop:
			var stop: WalkStop = marker
			coordinates.append([stop.position, stop.evening, stop.winter_only, stop.wait_seconds])
	var key: int = hash(coordinates)
	if key == _last:
		return
	_last = key
	if _preview:
		_preview.queue_free()
		_labels.queue_free()
		_preview = null
		_labels = null
	if not routes:
		return
	_preview = MeshInstance3D.new()
	_labels = Node3D.new()
	add_child(_preview)
	add_child(_labels)
	var shape: ImmediateMesh = ImmediateMesh.new()
	_preview.mesh = shape
	_preview.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_draw_chain(shape, stops(false), route_color)
	if seasonal_route:
		_draw_chain(shape, stops(true), Color("8deafa"))


func _draw_chain(shape: ImmediateMesh, chain: Array[WalkStop], tint: Color) -> void:
	if chain.size() < 2:
		return
	var dye: StandardMaterial3D = StandardMaterial3D.new()
	dye.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	dye.albedo_color = tint
	dye.no_depth_test = true
	shape.surface_begin(Mesh.PRIMITIVE_LINES, dye)
	var previous: Vector3
	for i: int in range(chain.size()):
		var marker: WalkStop = chain[i]
		var at: Vector3 = marker.position + Vector3.UP * 0.21
		if i > 0:
			shape.surface_add_vertex(previous)
			shape.surface_add_vertex(at)
		previous = at
		for j: int in range(16):
			var a: float = TAU * j / 16.0
			var b: float = a + TAU / 16.0
			shape.surface_add_vertex(at + Vector3(cos(a), 0, sin(a)) * 0.34)
			shape.surface_add_vertex(at + Vector3(cos(b), 0, sin(b)) * 0.34)
		var label: Label3D = Label3D.new()
		label.font = SpellPage.BOLD
		label.text = "%d · %s с" % [i + 1, String.num(marker.wait_seconds, 1)]
		if marker.evening:
			label.text += " · вечер с %s с" % String.num(curfew, 1)
		label.modulate = tint
		label.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		label.position = at + Vector3.UP * 0.46
		label.font_size = 34
		label.fixed_size = true
		label.pixel_size = 0.00092
		label.visibility_range_end = 73
		label.visibility_range_end_margin = 4
		_labels.add_child(label)
	shape.surface_end()
