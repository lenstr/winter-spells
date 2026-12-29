@tool
class_name RoyalGate
extends Node3D

enum Kind { ENTRY, THRONE, REAR, GRILLE, SHELL }

@export var kind: Kind = Kind.ENTRY
@export_range(0.55, 5, 0.01) var half_width: float = 2.2
@export_range(0.12, 2.4, 0.01) var slide_duration: float = 0.68
@export_range(0.2, 2.8, 0.01) var sink_duration: float = 0.54
@export_range(0.0, 1.0, 0.01) var preview_open: float = 0:
	set(value):
		preview_open = value
		if is_inside_tree() and Engine.is_editor_hint():
			progress = value
			_pose()
var progress: float = 0
var active: bool = false
## A door disguised as a shell stays a secret until it opens once.
var found: bool = false
var amount: float:
	get:
		return smoothstep(0, 1, progress)
var _stars: Array[StandardMaterial3D] = []
var _mask: int = -1

@onready var left: WorldPiece = get_node_or_null("Левая створка") as WorldPiece
@onready var right: WorldPiece = get_node_or_null("Правая створка") as WorldPiece
@onready var panel: WorldPiece = get_node_or_null("Панель") as WorldPiece
@onready var seal: WorldPiece = get_node_or_null("Замок") as WorldPiece


func _ready() -> void:
	if Engine.is_editor_hint():
		progress = preview_open
	if seal:
		for i: int in range(2):
			_star(i)
		_light(0)
	_pose()


func _star(index: int) -> void:
	var token: MeshInstance3D = MeshInstance3D.new()
	var shape: ImmediateMesh = ImmediateMesh.new()
	var gold: StandardMaterial3D = StandardMaterial3D.new()
	gold.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	gold.cull_mode = BaseMaterial3D.CULL_DISABLED
	gold.emission_enabled = true
	_stars.append(gold)
	shape.surface_begin(Mesh.PRIMITIVE_TRIANGLES, gold)
	for side: int in [-1, 1]:
		var origin: Vector3 = Vector3((index * 2 - 1) * 0.59, 0, 0.15 * side)
		for j: int in range(10):
			shape.surface_add_vertex(origin)
			for k: int in [j, j + 1]:
				var angle: float = k * PI * 0.2
				var radius: float = 0.406 if k % 2 == 0 else 0.194
				shape.surface_add_vertex(origin + Vector3(sin(angle), cos(angle), 0) * radius)
	shape.surface_end()
	token.mesh = shape
	token.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	seal.add_child(token)


func _light(mask: int) -> void:
	if not seal or mask == _mask:
		return
	_mask = mask
	for i: int in range(2):
		var colour: Color = Color("65fff8") if i == 0 else Color("ff9bc3")
		var lit: bool = bool(mask & (1 << i))
		_stars[i].albedo_color = colour if lit else Color("8c7597")
		_stars[i].emission = colour if lit else Color.BLACK
		_stars[i].emission_energy_multiplier = 1.48


## A gate never reacts to somebody on another storey.
func _level_with(local: Vector3) -> bool:
	return local.y > -7.6 and local.y < 0.35


func advance(point: Vector3, delta: float, lights: int) -> void:
	var local: Vector3 = to_local(point)
	if not _level_with(local):
		local.z = 100.0
	var span: float = absf(local.x)
	var gap: float = absf(local.z)
	var granted: bool = lights == 3
	match kind:
		Kind.GRILLE:
			active = granted
		Kind.SHELL:
			active = span <= (1.65 if progress > 0 else 1.21) and gap < 2.12 + progress * 2.2
			found = found or active
		_:
			if not granted and kind != Kind.ENTRY:
				active = false
			elif span < half_width + 1 and gap < 4.65:
				active = true
			elif span > half_width + 2.4 or gap > 6.3:
				active = false
	_light(lights)
	var rate: float
	if panel:
		rate = 1.0 / sink_duration if active else -1.0 / 1.15
	else:
		rate = 1.0 / slide_duration if active else -1.0 / 1.08
	var next: float = clampf(progress + delta * rate, 0, 1)
	if next != progress:
		progress = next
		_pose()


func _pose() -> void:
	if left and right:
		var centre: float = half_width * 0.5 + amount * (half_width + 0.04)
		left.position.x = -centre
		right.position.x = centre
		left.visible = progress < 1
		right.visible = progress < 1
	if panel:
		panel.position.y = -5.85 * amount
		panel.visible = amount < 0.98
	if seal:
		seal.position.y = -3.76 + (-5.85 * amount if panel else 0.0)
		seal.visible = amount < 0.98 if panel else _mask != 3


func blocks(point: Vector3, margin: float) -> bool:
	if progress >= 1:
		return false
	var local: Vector3 = to_local(point)
	if not _level_with(local):
		return false
	if absf(local.z) > margin + (0.195 if kind == Kind.SHELL else 0.16):
		return false
	if absf(local.x) > half_width + margin:
		return false
	if panel:
		return amount < 0.98
	return absf(local.x) + margin > (half_width + 0.04) * amount
