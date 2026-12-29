@tool
class_name VarnishedSurface
extends WorldPiece

## Материалы полированного дерева копируются для каждой плоскости.
## Поэтому золото, подложка и пол в другой комнате могут отличаться.
@export_group("Лак и инкрустация")
## Шероховатость деревянной подложки. Полированный металл немного глаже.
@export_range(0.15, 0.85, 0.01) var roughness: float = 0.41:
	set(value):
		roughness = value
		_finish()
## Блики от окружающих светильников.
@export_range(0.0, 1.0, 0.01) var sheen: float = 0.62:
	set(value):
		sheen = value
		_finish()
## Сила отражения окон, книжных полок и фигур в лаке.
@export_range(0, 2.4, 0.01) var reflection: float = 1.0:
	set(value):
		reflection = value
		_finish()


func _ready() -> void:
	appearance_changed.connect(_finish)
	super._ready()


func _finish() -> void:
	if not art:
		return
	for child: Node in art.get_children():
		var surface: GeometryInstance3D = child as GeometryInstance3D
		if not surface or not surface.layers & PlanarReflection.POLISHED:
			continue
		var paint: ShaderMaterial = surface.material_override as ShaderMaterial
		if paint:
			paint.set_shader_parameter("varnish_roughness", roughness)
			paint.set_shader_parameter("varnish_sheen", sheen)
			paint.set_shader_parameter("reflectivity", reflection)
