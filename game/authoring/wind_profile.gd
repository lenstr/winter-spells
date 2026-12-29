@tool
class_name WindProfile
extends Resource

## A single weather front runs across both cameras and their reflection
## and shadow passes. Density and season remain local to each player.
## Направление движения потока от +X к +Z, в градусах.
@export_range(-180, 180, 0.01) var heading: float = 35.75:
	set(value):
		heading = value
		emit_changed()
## Сила изгиба травы и крон. Ноль оставляет растительность неподвижной.
@export_range(0, 2, 0.01) var strength: float = 1.0:
	set(value):
		strength = value
		emit_changed()


func parameters(phase: float = -1) -> Vector4:
	var breeze: Vector2 = Vector2.from_angle(deg_to_rad(heading))
	return Vector4(breeze.x, breeze.y, strength, phase)


func apply(phase: float = -1) -> void:
	RenderingServer.global_shader_parameter_set(&"valley_wind", parameters(phase))
