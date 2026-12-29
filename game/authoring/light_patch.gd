@tool
class_name LightPatch
extends Marker3D

## Мягкий свет на земле и на проходящих мимо персонажах. Выберите
## один центр в этом узле или повторите пятно под огнями родителя.
enum Tone { AMBER, ICE, SHADE }
const GROUP: StringName = &"light_patches"
const RECEIVERS: StringName = &"ground_light_maps"

@export var tone: Tone = Tone.AMBER:
	set(value):
		tone = value
		_changed()
## Радиусы по местным X и Z в метрах.
@export var radii: Vector2 = Vector2(3.2, 3.2):
	set(value):
		radii = value
		_changed()
@export_range(0, 1, 0.01) var strength: float = 0.8:
	set(value):
		strength = value
		_changed()
@export_flags("Осень", "Зима", "Весна", "Лето") var seasons: int = 15:
	set(value):
		seasons = value
		_changed()
## Положение маркера становится смещением относительно каждой лампы.
@export var from_fixtures: bool = false:
	set(value):
		from_fixtures = value
		_changed()
## Действует в локальных координатах модели. Например, можно подсветить
## фонари на колоннах, сохранив отдельное свечение гирлянды над аркой.
@export var fixture_height: Vector2 = Vector2(-60, 60):
	set(value):
		fixture_height = value
		_changed()


func _enter_tree() -> void:
	add_to_group(GROUP)
	set_notify_transform(true)
	var piece: WorldPiece = get_parent() as WorldPiece
	if piece:
		piece.appearance_changed.connect(_changed)
		piece.illumination_changed.connect(_changed)
	_changed()


func _exit_tree() -> void:
	var piece: WorldPiece = get_parent() as WorldPiece
	if piece:
		piece.appearance_changed.disconnect(_changed)
		piece.illumination_changed.disconnect(_changed)
	_changed()
	remove_from_group(GROUP)


func _notification(what: int) -> void:
	if what == NOTIFICATION_TRANSFORM_CHANGED or what == NOTIFICATION_VISIBILITY_CHANGED:
		_changed()


func _changed() -> void:
	if is_inside_tree():
		get_tree().call_group(RECEIVERS, &"invalidate", get_viewport())


func centres() -> PackedVector2Array:
	var result: PackedVector2Array = []
	if not is_visible_in_tree() or strength <= 0 or radii.x <= 0 or radii.y <= 0:
		return result
	var piece: WorldPiece = get_parent() as WorldPiece
	if piece:
		if (seasons & (1 << piece.preview_season)) == 0:
			return result
		if not piece.art:
			if (
				not piece.get_parent() is BatchedScenery
				or piece.model_for(piece.preview_season).is_empty()
			):
				return result
		elif not piece.art.visible:
			return result
	if not from_fixtures:
		result.append(Vector2(global_position.x, global_position.z))
	elif piece:
		for id: int in piece.fixtures:
			var lamp: Vector3 = piece.pack.lights[id]
			if lamp.y < fixture_height.x or lamp.y > fixture_height.y:
				continue
			if tone == Tone.SHADE or piece.bulb_lit(id):
				var point: Vector3 = piece.to_global(position + lamp)
				result.append(Vector2(point.x, point.z))
	return result


func footprint() -> Transform2D:
	var along: Vector3 = global_basis.x * radii.x
	var across: Vector3 = global_basis.z * radii.y
	return Transform2D(Vector2(along.x, along.z), Vector2(across.x, across.z), Vector2.ZERO)


func channels() -> Color:
	match tone:
		Tone.AMBER:
			return Color(strength, 0, 0)
		Tone.ICE:
			return Color(0, strength, 0)
		_:
			return Color(0, 0, strength)
