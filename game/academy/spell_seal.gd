@tool
class_name SpellSeal
extends SchoolDoor

## A passage closed by magic. It behaves like a locked door until its spell
## succeeds. Local +Z faces the visitor and the floor lies at Y = 0.
@export_group("Печать")
## Persistent identity independent of the label or the position in the tree.
@export_enum("temporary", "paintings", "burrow", "nest", "shadows") var room_key: String = "temporary"
@export_enum("mouse", "cat", "dog", "eagle", "fox", "fish", "shield", "vision") var spell: String = "shield":
	set(value):
		spell = value
		_dress()
## Имя прохода в подсказке и на странице испытания.
@export var caption: String = "Теневая завеса"
## Короткое описание преграды. Название урока добавляется автоматически.
@export_multiline var clue: String = "За завесой шевелятся тени. Они боятся света."
@export_range(1.0, 12.0, 0.05) var height: float = 3.6:
	set(value):
		height = value
		_dress()
## Расстояние до завесы, с которого доступна подсказка.
@export_range(1.0, 6.0, 0.1) var reach: float = 2.9

var opened: bool = false
var _paint: ShaderMaterial
var _inside: bool = false
var _crossed: bool = false


func _ready() -> void:
	sliding = true
	slide_offset = opening * 0.5
	super._ready()
	_dress()


func _changed() -> void:
	super._changed()
	_dress()


func _dress() -> void:
	if not is_inside_tree():
		return
	var veil: MeshInstance3D = get_node_or_null("Veil")
	var symbol: Sprite3D = get_node_or_null("Sign")
	if not veil or not symbol:
		return
	var plane: QuadMesh = QuadMesh.new()
	plane.size = Vector2(opening, height)
	veil.mesh = plane
	veil.position.y = height * 0.5
	if not _paint:
		_paint = (veil.material_override as ShaderMaterial).duplicate() as ShaderMaterial
		veil.material_override = _paint
	var tint: Color = SpellCourse.COLORS[spell]
	_paint.set_shader_parameter("tint", tint)
	_paint.set_shader_parameter("deep", tint.darkened(0.84 if spell == "shield" else 0.62))
	_paint.set_shader_parameter("density", 0.94 if spell == "vision" else 0.88)
	_paint.set_shader_parameter("extent", plane.size)
	symbol.texture = load("res://assets/crests/icon-%s.svg" % SpellCourse.icon(spell)) as Texture2D
	symbol.modulate = tint.lightened(0.45)
	symbol.position.y = height * 0.5 - 0.1
	_pose(preview_open if Engine.is_editor_hint() else amount)


func _pose(fraction: float) -> void:
	if not is_inside_tree() or not _paint:
		return
	_paint.set_shader_parameter("opened", School.smooth(0, 1, fraction))
	(get_node("Veil") as MeshInstance3D).visible = fraction < 1
	(get_node("Sign") as Sprite3D).visible = fraction < 0.3


func open() -> void:
	opened = true


func reset() -> void:
	opened = false
	_crossed = false
	amount = 0
	_pose(0)


## Pupils and passers-by never open a seal.
func approach(_point: Vector3) -> void:
	pass


func advance(point: Vector3, delta: float, _velocity: Vector2 = Vector2.ZERO) -> void:
	var local: Vector3 = to_local(point)
	_inside = _touches(local)
	if opened:
		if local.z < -0.45 and absf(local.x) < opening and absf(local.y) < height:
			_crossed = true
		elif (_crossed and local.z > 0.65) or local.length() > 10:
			opened = false
			_crossed = false
	var target: float = 1.0 if opened else 0.0
	if amount != target:
		amount = move_toward(amount, target, delta / swing_seconds)
		_pose(amount)


## Somebody who already stands in the arch may always step out of it.
func blocks(point: Vector3) -> bool:
	return amount < 0.91 and not _inside and _touches(to_local(point))


func near(point: Vector3) -> bool:
	var local: Vector3 = to_local(point)
	return (
		absf(local.y) < 2
		and absf(local.z) < reach
		and absf(local.x) < opening * 0.5 + 0.6
	)


func middle() -> Vector3:
	return to_global(Vector3(0, height * 0.5, 0))


func _touches(local: Vector3) -> bool:
	return absf(local.y) < height and absf(local.x) < opening * 0.5 + 0.1 and absf(local.z) < 0.42
