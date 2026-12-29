@tool
class_name TownMotion
extends WorldPiece

enum Movement {
	ROTOR,
	SPRAY,
	MOON,
	BEAM,
	BOAT,
	PEARL,
	MOTES,
	CRYSTALS,
	STEAM,
	ORBITS,
	BUNCH,
	FLEET,
	BASKET,
	LAUNCH,
	WINDMILL
}
var steam_origin: Vector3

@export var movement: Movement = Movement.ROTOR
@export_range(0, 20, 0.01) var preview_time: float = 0:
	set(value):
		preview_time = value
		if Engine.is_editor_hint():
			animate(value)


func _ready() -> void:
	super._ready()
	if Engine.is_editor_hint():
		animate(preview_time)


func animate(seconds: float) -> void:
	if not art:
		return
	var t: float = seconds * speed
	match movement:
		Movement.WINDMILL:
			art.rotation.z = t + phase
		Movement.ROTOR:
			art.rotation.z = t * 0.32 + phase
		Movement.SPRAY:
			art.rotation.y = t * 0.47 + phase
			art.position.y = sin(t * 1.6 + phase) * 0.16
		Movement.MOON:
			art.rotation.y = 0.49 * sin(t * 0.49)
			art.position.y = 0.138 * cos(t * 1.1)
		Movement.BEAM:
			art.rotation.y = t * 0.38 + phase
		Movement.BOAT:
			art.position.y = 0.16 * sin(t * 1.53 + phase * 2.1)
			art.rotation.z = 0.037 * cos(t * 1.4 + phase * 1.7)

		Movement.PEARL:
			art.position.y = 0.21 * sin(t * 1.72)
		Movement.MOTES:
			art.position.y = 0.28 * sin(t * 1.32)
		Movement.CRYSTALS:
			art.rotation.y = t * 0.46
		Movement.STEAM, Movement.ORBITS:
			art.rotation.y = t * (1.86 if movement == Movement.STEAM else 0.61)
			var offset: Vector3 = steam_origin if movement == Movement.STEAM else Vector3.ZERO
			art.position = offset + Vector3.UP * (0.078 * sin(t * 1.42))

		Movement.BUNCH:
			var breeze: float = 0.078 if preview_season == 0 else 0.053
			art.rotation = Vector3(
				sin(t * 1.06 + 0.8) * breeze, cos(t * 0.63) * 0.18, sin(t * 1.41) * breeze
			)
		Movement.FLEET:
			art.position.y = 1.91 * sin(t * 0.39 + phase * 2.0) / scale.y
			art.rotation.y = 0.128 * t + phase * 0.8
		Movement.BASKET:
			art.position.y = 0.15 * sin(t * 1.6)


func portable() -> bool:
	return movement == Movement.LAUNCH


func bulb_key(index: int) -> Vector3:
	var route: TourRoute = get_parent() as TourRoute
	if movement == Movement.LAUNCH and route:
		return route.to_global(route.curve.get_point_position(0) + pack.lights[index])
	return super.bulb_key(index)
