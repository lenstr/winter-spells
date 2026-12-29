@tool
class_name ReefCritter
extends Path3D

## Small lake dwellers who mind their own business. A closed curve is their
## round. With no curve they stay in place and only react to a visitor.
const PUPPETS: Dictionary[int,String] = {
	SeaFigure.Kind.PERIWINKLE: "periwinkle",
	SeaFigure.Kind.RAY: "ray",
	SeaFigure.Kind.PUFFER: "puffer",
}

@export_enum(
	"Морской конёк:5",
	"Рыбка:6",
	"Рыба-ёж:7",
	"Улитка:8",
	"Скат:9",
	"Анемон:10"
)
var species: int = 6:
	set(value):
		species = value
		if is_inside_tree():
			_build()
## Colour variety. Seahorses have three, fish two and anemones four.
@export_range(0, 3) var variety: int = 0:
	set(value):
		variety = value
		if is_inside_tree():
			_build()
@export_range(0.2, 4, 0.01) var magnitude: float = 1.0:
	set(value):
		magnitude = value
		if figure:
			figure.model.scale = Vector3.ONE * magnitude
@export_range(0, 6, 0.01) var speed: float = 0.8
## Seconds into the animation, so that a pair never moves in unison.
@export_range(0, 60, 0.1) var phase: float = 0
@export_range(0, 1, 0.01) var start: float = 0:
	set(value):
		start = value
		if figure and Engine.is_editor_hint():
			_place()
## Distance at which it notices a swimmer. Zero never pays attention.
## An anemone only minds a hasty one and opens again beside a calm guest.
@export_range(0, 6, 0.05) var shy: float = 1.9
@export_range(4, 60, 0.5) var visible_distance: float = 24

var figure: SeaFigure
var distance: float = 0
var _hurry: float = 0
var _seen: Vector3 = Vector3.INF
var _rush: float = 0


func _ready() -> void:
	_build()
	if Engine.is_editor_hint():
		curve_changed.connect(_place)


func _build() -> void:
	if figure:
		figure.model.hide()
		figure.model.queue_free()
	var puppet: String = PUPPETS.get(species, "")
	if species == SeaFigure.Kind.SEAHORSE:
		puppet = "seahorse%d" % (variety % 3)
	elif species == SeaFigure.Kind.FISH:
		puppet = "tang" if variety % 2 else "clown"
	elif species == SeaFigure.Kind.ANEMONE:
		puppet = "anemone%d" % variety
	figure = SeaFigure.new(species as SeaFigure.Kind, puppet, variety)
	figure.model.scale = Vector3.ONE * magnitude
	add_child(figure.model)
	_place()


func _place() -> void:
	if curve and curve.point_count > 1:
		distance = start * curve.get_baked_length()
		figure.model.position = curve.sample_baked(distance, true)
		var ahead: Vector3 = curve.sample_baked(
			fposmod(distance + 0.1, curve.get_baked_length()), true
		)
		var way: Vector3 = figure.model.position - ahead
		figure.model.rotation.y = atan2(way.x, way.z)
	figure.animate(phase, 0, false)


func position_now() -> Vector3:
	return figure.model.global_position


## An animal behind the camera keeps swimming but does not flex its joints.
func advance(delta: float, t: float, visitor: Vector3, awake: bool = true) -> void:
	var gap: float = position_now().distance_to(visitor + Vector3.UP * 0.8)
	var pace: float = _seen.distance_to(visitor) / delta if _seen.is_finite() and delta > 0 else 0.0
	_seen = visitor
	_rush = lerpf(_rush, minf(pace, 8), 1 - exp(-delta * 5))
	figure.model.visible = gap < visible_distance
	if not figure.model.visible:
		return
	var noticed: bool = shy > 0 and gap < shy
	if species == SeaFigure.Kind.ANEMONE:
		noticed = noticed and _rush > 1.6
	var rate: float = 7.0 if noticed else 1.3
	figure.startled = lerpf(figure.startled, 1 if noticed else 0, 1 - exp(-delta * rate))
	if curve and curve.point_count > 1 and speed > 0:
		var pokey: bool = species == SeaFigure.Kind.PERIWINKLE or species == SeaFigure.Kind.PUFFER
		_hurry = lerpf(_hurry, 0.0 if pokey else 2.2, 1 - exp(-delta * 4)) if noticed else (
			lerpf(_hurry, 1, 1 - exp(-delta * 1.4))
		)
		var length: float = curve.get_baked_length()
		distance = fposmod(distance + speed * _hurry * delta, length)
		var next: Vector3 = curve.sample_baked(distance, true)
		var way: Vector3 = next - curve.sample_baked(fposmod(distance + 0.16, length), true)
		var turn: float = angle_difference(figure.model.rotation.y, atan2(way.x, way.z))
		figure.model.position = next
		figure.model.rotation.y += turn * (1 - exp(-delta * 5))
		figure.pace = clampf(_hurry * 0.6, 0, 1)
		figure.bank = lerpf(figure.bank, clampf(turn * 1.6, -0.45, 0.45), 1 - exp(-delta * 3))
	if awake:
		figure.animate(t + phase, delta, false)
