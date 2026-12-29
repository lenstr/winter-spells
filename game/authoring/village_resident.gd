@tool
class_name VillageResident
extends WaterResident

## A villager with a home and errands of their own. The curve is a round
## through the points where they work. The tilt of a point sets the bearing
## at that stop, so the whole routine can be edited in the 3D view.
enum Villager { MARTA, ASTER, MELISSA, BUSINKA, KAP, PROSHKA, PANZIR, MIRTA, BURUN, FITIL, NEVOD }
const PUPPETS: Array[String] = [
	"marta",
	"aster",
	"melissa",
	"businka",
	"kap",
	"proshka",
	"panzir",
	"mirta",
	"burun",
	"fitil",
	"nevod"
]
const FIRST_ROLE: int = 6

@export var neighbour: Villager = Villager.MARTA:
	set(value):
		neighbour = value
		if is_inside_tree():
			_build()
## The floor zone of this villager's home, used by the notice board.
@export var home: String
## Topics below the first question. Questions and answers share an order.
@export var topics: PackedStringArray = []
@export var replies: PackedStringArray = []
## Seconds spent at each point of the round.
@export_range(0, 20, 0.1) var dwell: float = 4.0
## Height of the eyes above the joint of the head.
@export_range(-0.5, 1, 0.01) var face: float = 0
## Distance factor of the portrait. A small child needs a closer camera.
@export_range(0.4, 2, 0.01) var portrait: float = 1.08

## The guest of honour can be led away from the usual round.
var summoned: Vector3 = Vector3.INF
## Joints rest while the villager is outside of the picture.
var awake: bool = true
var _stops: PackedFloat32Array = []
var _next: int = 0
var _wait: float = 0
var _age: float = 0


func species() -> SeaFigure.Kind:
	match neighbour:
		Villager.MARTA:
			return SeaFigure.Kind.OCTOPUS
		Villager.PROSHKA:
			return SeaFigure.Kind.HERMIT
		Villager.PANZIR:
			return SeaFigure.Kind.TURTLE
		Villager.FITIL:
			return SeaFigure.Kind.ANGLER
	return SeaFigure.Kind.MERFOLK


func _make() -> SeaFigure:
	var body: SeaFigure = SeaFigure.new(species(), PUPPETS[neighbour], neighbour)
	body.holding = neighbour == Villager.NEVOD
	return body


func _build() -> void:
	if role != FIRST_ROLE + neighbour:
		# The setter rebuilds the figure once the role is in place.
		role = FIRST_ROLE + neighbour
		return
	if figure:
		figure.model.hide()
		figure.model.queue_free()
	figure = _make()
	add_child(figure.model)
	_stops.clear()
	if curve:
		for i: int in range(curve.point_count):
			_stops.append(curve.get_closest_offset(curve.get_point_position(i)))
	_next = 1 if _stops.size() > 1 else 0
	_wait = dwell
	_preview()


func _preview() -> void:
	if not figure:
		return
	distance = 0
	if curve and curve.point_count > 0:
		distance = preview_distance * curve.get_baked_length()
		figure.model.position = curve.sample_baked(distance, true)
		figure.model.rotation.y = curve.get_point_tilt(0)
	figure.animate(8 * preview_distance, 0, false)


func aim() -> Vector3:
	return figure.joint(&"head") + Vector3.UP * face


func portrait_yaw() -> float:
	return figure.model.global_rotation.y


func badge_height() -> float:
	return aim().y - position_now().y + 0.86


func portrait_scale() -> float:
	return portrait


func summon(at: Vector3) -> void:
	summoned = at


func release() -> void:
	summoned = Vector3.INF


func go_home() -> void:
	distance = 0
	_next = 1 if _stops.size() > 1 else 0
	_wait = dwell
	_preview()


func advance(delta: float, t: float, visitor: Vector3, _gate: float) -> void:
	var away: Vector3 = position_now() - visitor
	var gap: float = Vector2(away.x, away.z).length()
	figure.model.visible = gap < 38
	visiting = talking or gap < reach + (0.6 if visiting else 0.0)
	_age = _age + delta if visiting else 0.0
	figure.wave = lerpf(figure.wave, 1 if visiting and _age < 2.1 else 0, 1 - exp(-delta * 6))
	var bearing: float = figure.model.rotation.y
	var moving: float = 0
	if talking or (visiting and not summoned.is_finite()):
		bearing = _towards(to_local(visitor))
	elif summoned.is_finite():
		var goal: Vector3 = to_local(summoned)
		var step: Vector3 = goal - figure.model.position
		if step.length() > 0.08:
			moving = 1
			bearing = _towards(goal)
			figure.model.position = figure.model.position.move_toward(goal, delta * 2.6)
		else:
			bearing = _towards(to_local(visitor))
	elif _stops.size() > 1 and speed > 0:
		if _wait > 0:
			_wait -= delta
			bearing = curve.get_point_tilt(_next - 1 if _next > 0 else _stops.size() - 1)
		else:
			moving = 1
			bearing = _stroll(delta)
	elif _stops.size() == 1:
		bearing = curve.get_point_tilt(0)
	figure.pace = lerpf(figure.pace, moving, 1 - exp(-delta * 5))
	var turn: float = angle_difference(figure.model.rotation.y, bearing)
	figure.model.rotation.y += turn * (1 - exp(-delta * 5.5))
	figure.bank = lerpf(figure.bank, clampf(turn, -0.2, 0.2) * moving, 1 - exp(-delta * 5))
	if figure.model.visible and (awake or talking):
		figure.animate(t, delta, talking)


func _towards(at: Vector3) -> float:
	var diff: Vector3 = figure.model.position - at
	return atan2(diff.x, diff.z)


func _stroll(delta: float) -> float:
	var length: float = maxf(0.01, curve.get_baked_length())
	var goal: float = _stops[_next]
	if goal <= distance:
		goal = length
	distance += speed * delta
	if distance >= goal:
		distance = 0.0 if goal >= length else goal
		_next = (_next + 1) % _stops.size()
		_wait = dwell
	var before: Vector3 = figure.model.position
	figure.model.position = curve.sample_baked(distance, true)
	var way: Vector3 = before - figure.model.position
	if Vector2(way.x, way.z).length() < 0.0001:
		return figure.model.rotation.y
	return atan2(way.x, way.z)
