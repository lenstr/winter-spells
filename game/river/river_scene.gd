@tool
class_name RiverScene
extends Campus

## The river beside the farms. Its bed, plants and signs are laid out along
## one curve. Everything else is an ordinary node with ordinary collisions.
## The mist is opaque at this distance, so nothing further has to be drawn.
const FAR: float = 66.0
const NEAR: float = 62.0

var course: RiverCourse
var bed: RiverBed
var water: Submerged
var reaches: Array[RiverReach] = []
var residents: Array[RiverResident] = []
var crabs: Array[RiverCrab] = []
var critters: Array[ReefCritter] = []
var signs: Array[RiverSign] = []
var wheels: Array[RiverWheel] = []
var homes: Array[ReefHome] = []
var spots: Dictionary[String, WorldAnchor] = {}
var cauldron: BrewKettle
var _shell: MeshInstance3D
var _surface: ShaderMaterial
var _halos: Glints
var _lamps: PackedVector3Array = []
var _tint: PackedColorArray = []


func _ready() -> void:
	super._ready()
	for node: Node in find_children("*", "", true, false):
		if node is RiverBed:
			bed = node as RiverBed
		elif node is Submerged:
			water = node as Submerged
		elif node is RiverReach:
			reaches.append(node as RiverReach)
		elif node is RiverResident:
			residents.append(node as RiverResident)
		elif node is RiverCrab:
			crabs.append(node as RiverCrab)
		elif node is ReefCritter:
			critters.append(node as ReefCritter)
		elif node is RiverSign:
			signs.append(node as RiverSign)
		elif node is RiverWheel:
			wheels.append(node as RiverWheel)
		elif node is ReefHome:
			homes.append(node as ReefHome)
		elif node is BrewKettle:
			cauldron = node as BrewKettle
		elif node is WorldAnchor:
			var anchor: WorldAnchor = node
			if anchor.key:
				spots[anchor.key] = anchor
	reaches.sort_custom(func(a: RiverReach, b: RiverReach) -> bool: return a.from < b.from)
	course = bed.survey(bed.global_position)
	bed.build(reaches)
	if Engine.is_editor_hint():
		_plant.call_deferred()
		return
	# Both halves of a split screen may be in different reaches.
	water.water = water.water.duplicate() as Environment
	_enclose()
	_place_glows()
	var finish: float = distance_of(spots["nymphadora"])
	for post: RiverSign in signs:
		post.measure(maxf(0, finish - distance_of(post)))
	for piece: WorldPiece in pieces:
		if piece.visible_within == 0:
			piece.visible_within = NEAR


func distance_of(node: Node3D) -> float:
	return course.locate(SchoolPaths.flat(node.global_position)).x


func resident(puppet: String) -> RiverResident:
	for person: RiverResident in residents:
		if person.puppet == puppet:
			return person
	return null


## Plants keep clear of houses and paths, so they grow once those are known.
func _plant() -> void:
	plant(RiverPaths.new(self))


func plant(paths: RiverPaths) -> void:
	for node: Node in find_children("*", "RiverGrowth", true, false):
		(node as RiverGrowth).grow(course, paths.layout)
	for crab: RiverCrab in crabs:
		crab.settle(paths)


func _enclose() -> void:
	_surface = ShaderMaterial.new()
	_surface.shader = preload("res://game/shaders/river_water.gdshader")
	_surface.set_shader_parameter("ceiling", course.ceiling())
	var drum: SphereMesh = SphereMesh.new()
	drum.radius = NEAR - 2
	drum.height = drum.radius * 2
	drum.radial_segments = 32
	drum.rings = 12
	_shell = MeshInstance3D.new()
	_shell.mesh = drum
	_shell.material_override = _surface
	_shell.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_shell)


func _place_glows() -> void:
	for piece: WorldPiece in pieces:
		if piece.model == "lamp_shell":
			_glow(piece.to_global(Vector3(0, 2.36, 0)), Color("ffd48a"))
		elif piece.model == "arrow":
			_glow(piece.to_global(Vector3(0.02, 3.55, 0.04)), Color("ffcf7a"))
		elif piece.model == "chevron":
			_glow(piece.to_global(Vector3(0, 0.12, -0.5)), Color("7ff0dc", 0.6))
	_halos = Glints.new()
	_halos.setup(40, 1.0, 0.05, 0.05)
	_halos.shader.set_shader_parameter("lens_bias", 0.6)
	_halos.shader.set_shader_parameter("softness", 0.3)
	add_child(_halos)


func _glow(at: Vector3, tint: Color) -> void:
	_lamps.append(at)
	_tint.append(tint)


## Mist, light and the colour of the surface follow the swimmer from one
## reach to the next.
func tune(s: float, lens: Camera3D, seconds: float) -> void:
	var now: RiverReach = reaches[0]
	var haze: Color = now.haze
	var ambience: Color = now.ambience
	var daylight: Color = now.daylight
	var clarity: float = now.clarity
	for reach: RiverReach in reaches:
		var share: float = smoothstep(reach.from - 14, reach.from + 14, s)
		haze = haze.lerp(reach.haze, share)
		ambience = ambience.lerp(reach.ambience, share)
		daylight = daylight.lerp(reach.daylight, share)
		clarity = lerpf(clarity, reach.clarity, share)
	var air: Environment = water.water
	air.fog_light_color = haze
	air.background_color = haze
	air.ambient_light_color = ambience
	air.fog_depth_end = clarity
	_surface.set_shader_parameter("haze", haze)
	_surface.set_shader_parameter("daylight", daylight)
	_surface.set_shader_parameter("reach", clarity)
	_shell.global_position = lens.global_position
	_halos.begin()
	for i: int in range(_lamps.size()):
		if _lamps[i].distance_squared_to(lens.global_position) < 1600:
			var tint: Color = _tint[i]
			tint.a *= 0.72 + 0.1 * sin(seconds * 2.3 + i * 1.7)
			_halos.put(to_local(_lamps[i]), 1.9, tint)
	_halos.end()
	for wheel: RiverWheel in wheels:
		wheel.turn(seconds)
