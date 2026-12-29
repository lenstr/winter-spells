class_name SortingMagic
extends Node3D

## Each camera has its own cloth, badge and hat materials. Moving through
## the choices must never preview a house on the other player's screen.
const VELVET: Shader = preload("res://game/shaders/constellations.gdshader")
const HERALDRY: Shader = preload("res://game/shaders/heraldry.gdshader")
const CURL: Vector3 = Vector3(-0.02, 0.118, 0.024)
var _hall: SortingStage
var _gold: Color
var _staff: Array[ShaderMaterial] = []
var _runners: Array[ShaderMaterial] = []
var _signs: Array[ShaderMaterial] = []
var _tints: Array[Color] = []
var _velvet: ShaderMaterial
var _jewel: StandardMaterial3D
var _shade: GeometryInstance3D
var _sparkle: Glints = Glints.new()
var _glow: Glints = Glints.new()
var _tip: Vector3
var _last: int = -2


func setup(layout: SortingStage) -> void:
	_hall = layout
	_tip = layout.charm.position
	_gold = layout.glow.light_color
	var book: ArtPack = layout.crown.pack
	_velvet = ShaderMaterial.new()
	_velvet.shader = VELVET
	_velvet.set_shader_parameter("velvet", book.texture_of("crown"))
	_velvet.set_shader_parameter("embroidery", book.texture_of("chart"))
	_velvet.set_shader_parameter("curl", CURL)
	_surface(layout.crown).material_override = _velvet
	_shade = _surface(layout.shade)
	_jewel = StandardMaterial3D.new()
	_jewel.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	_surface(layout.jewel).material_override = _jewel
	for i: int in range(4):
		var table: SortingTable = layout.tables[i]
		_runners.append(_cloth(table.cloth))
		_signs.append(_cloth(table.sign, true))
		_staff.append(_cloth(layout.flags[i]))
		_staff[i].set_shader_parameter("flutter", 0.028)
		_tints.append(School.color(School.house(School.HOUSES[i]).tint))
	_sparkle.setup(148, 1.72, 0.94)
	_glow.setup(2, 1.2, 0.36)
	add_child(_sparkle)
	add_child(_glow)


func _surface(piece: WorldPiece) -> GeometryInstance3D:
	return piece.art.get_child(0) as GeometryInstance3D


func _cloth(piece: WorldPiece, placard: bool = false) -> ShaderMaterial:
	var material: ShaderMaterial = ShaderMaterial.new()
	material.shader = HERALDRY
	material.set_shader_parameter("velvet", piece.pack.texture_of(piece.model))
	material.set_shader_parameter("placard", placard)
	_surface(piece).material_override = material
	return material


func _light(index: int) -> void:
	for i: int in range(4):
		var active: bool = i == index
		_runners[i].set_shader_parameter("shine", 0.53 if active else 0.19)
		_signs[i].set_shader_parameter("shine", 1.24 if active else 1.02)
		_staff[i].set_shader_parameter("shine", 1.46 if active else 0.32)
	var tint: Color = _tints[index] if index >= 0 else _gold
	_hall.glow.light_color = _gold.lerp(tint, 0.72)
	_jewel.albedo_color = tint.lightened(0.26)
	_last = index


func sample(time: float, lift: float, selected: int, camera: Camera3D) -> void:
	if selected != _last:
		_light(selected)
	_sparkle.begin()
	_glow.begin()
	_headwear(time, lift, selected)
	for i: int in range(4):
		var flag: WorldPiece = _hall.flags[i]
		var phase: float = time * 1.8 + i
		flag.rotation.x = 0.041 + 0.051 * sin(phase)
		_staff[i].set_shader_parameter("phase", phase)
		var table: SortingTable = _hall.tables[i]
		table.face_camera(camera, time)
		_banquet(table, time, i == selected)
	_glow.end()
	_sparkle.end()


func _headwear(time: float, lift: float, selected: int) -> void:
	var bend: float = 0.34 + 0.19 * sin(2.61 * time) + lift * 0.43
	_velvet.set_shader_parameter("bend", bend)
	_velvet.set_shader_parameter("magic", lift)
	_hall.charm.position = _tip + CURL * bend
	_hall.charm.rotation.z = 0.19 * sin(time * 2.61 - 0.8)
	_hall.charm.rotation.y = 0.36 * sin(time * 1.83)
	_shade.transparency = lift
	_shade.visible = lift < 0.98
	var tint: Color = _tints[selected] if selected >= 0 else _gold
	tint.a = 0.46 + 0.12 * sin(time * 3.1) + lift * 0.36
	_glow.put(_hall.jewel.to_global(Vector3(0, 0, 0.032)), 0.72, tint)
	var count: int = 51 if lift > 0 else 19
	for i: int in range(count):
		var t: float = fposmod(time * (0.216 + i % 7 * 0.009) + 0.318 * i, 1.0)
		var orbit: float = i * 2.35 + time * 0.63 + t
		var radius: float = 0.77 + 0.14 * sin(i * 12.0) - 0.58 * t
		tint.a = sin(PI * t) * (1.0 if i < 19 else lift)
		var point: Vector3 = Vector3(sin(orbit) * radius, 0.024 + t * 1.14, cos(orbit) * radius)
		_sparkle.put(_hall.hat.to_global(point), 0.068 + lift * 0.061, tint)


func _banquet(table: SortingTable, time: float, active: bool) -> void:
	var clock: float = time + table.position.z + signf(table.position.x)
	var tint: Color = _tints[table.house]
	for i: int in range(21):
		var t: float = fposmod(time * 0.289 + i * 0.381, 1.0)
		var angle: float = clock * 0.71 + i * 6.79
		tint.a = sin(t * PI) * (1.0 if active else 0.54)
		var position_on_table: Vector3 = Vector3(
			0.301 * sin(angle), 1.08 + 1.134 * t, 1.68 * cos(angle)
		)
		_sparkle.put(table.to_global(position_on_table), 0.174 if active else 0.083, tint)
