class_name SpellSigil
extends Node3D

## A curved shield, a charging circle, a light and one sampled spell trail.
## The tip and wake lie on the same arc at every frame rate.
var shield: Node3D
var circle: Node3D
var source: OmniLight3D
var stars: Glints
var halo: Glints
var shade: Color
var _shield_ink: ShaderMaterial
var _circle_ink: ShaderMaterial


func _ready() -> void:
	stars = Glints.new()
	stars.setup(60, 1.88, 0.28)
	add_child(stars)
	halo = Glints.new()
	halo.setup(3, 1.46, 0.017)
	add_child(halo)
	source = OmniLight3D.new()
	source.omni_range = 3.63
	source.omni_attenuation = 1.37
	add_child(source)
	circle = _symbol("sigil")
	shield = _symbol("counter")
	_circle_ink = _ink(circle)
	_shield_ink = _ink(shield)
	hide()


func _symbol(id: String) -> Node3D:
	var model: Node3D = ArtPack.get_pack("grove").make(id)
	add_child(model)
	return model


func _ink(model: Node3D) -> ShaderMaterial:
	var ink: ShaderMaterial = ShaderMaterial.new()
	ink.shader = preload("res://game/shaders/sigil.gdshader")
	var mesh: MeshInstance3D = model.get_child(0) as MeshInstance3D
	var paper: ShaderMaterial = mesh.material_override as ShaderMaterial
	ink.set_shader_parameter("seal", paper.get_shader_parameter("paint"))
	mesh.material_override = ink
	return ink


func project(
	time: float, start: Vector3, target: Vector3, charge: float, travel: float, guard: float
) -> void:
	visible = travel >= 0 or guard > 0 or charge > 0
	if not visible:
		return
	var axis: Vector3 = start.direction_to(target)
	var across: Vector3 = axis.cross(Vector3.UP).normalized()
	var vertical: Vector3 = across.cross(axis)
	circle.position = start + axis * 0.46
	circle.visible = charge > 0
	if circle.visible:
		circle.look_at(target, Vector3.UP, true)
		circle.rotate_object_local(Vector3.BACK, time * 0.87)
		circle.scale = Vector3.ONE * (0.31 + charge * 0.51)
		_circle_ink.set_shader_parameter("tint", shade)
		_circle_ink.set_shader_parameter("opacity", sqrt(charge))
	shield.visible = guard > 0
	if shield.visible:
		shield.position = target - axis * 0.62
		shield.look_at(start, Vector3.UP, true)
		shield.rotate_object_local(Vector3.BACK, -time * 1.24)
		shield.scale = Vector3.ONE * (1.37 - guard * 0.32)
		_shield_ink.set_shader_parameter("opacity", guard)
	halo.begin()
	stars.begin()
	var center: Vector3 = circle.position
	if travel >= 0:
		for i: int in range(54):
			var age: float = i / 54.0
			var fraction: float = travel - age * 0.57
			if fraction < 0:
				break
			var at: Vector3 = circle.position.lerp(target, fraction)
			at.y += 0.32 * sin(fraction * PI)
			var spread: float = age * (0.18 + 0.12 * cos(i * 5))
			var angle: float = 2.4 * i + time * 6
			at += (across * cos(angle) + vertical * sin(angle)) * spread
			if not i:
				center = at
			stars.put(at, 0.21 * (1.2 - age), Color(shade, 1 - age))
	var spark: float = (1.0 if travel >= 0 else charge) * (1 + 0.07 * sin(time * 9))
	if spark > 0:
		halo.put(center, 1.35 * spark, shade)
		stars.put(center, 0.57 * spark, Color("ffffdf"))
		halo.put(center, 0.54 * spark, Color.WHITE)
	halo.end()
	stars.end()
	source.position = shield.position if guard > 0.1 else center
	source.light_color = Color("69e3ff") if guard > 0.1 else shade
	source.light_energy = (spark + guard) * 2.22
