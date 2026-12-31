class_name HeroForm
extends Node3D

## The animal a wizard has turned into. It hangs on the hero's actor and
## borrows its position, so doors, cameras and quests keep one address for
## the hero. The human puppet stays posed underneath and is only hidden.
const IDS: Array[String] = ["mouse", "cat", "dog", "eagle", "fox", "fish", "mole"]
const TITLES: Dictionary[String,String] = {
	"mouse": "Мышка", "cat": "Кошка", "dog": "Собака", "eagle": "Орёл", "fox": "Лиса",
	"fish": "Рыба", "mole": "Крот"
}
## Width, height and length of the resting body in metres, whiskers aside.
const SIZE: Dictionary[String,Vector3] = {
	"mouse": Vector3(0.21, 0.27, 0.43),
	"cat": Vector3(0.27, 0.7, 0.78),
	"dog": Vector3(0.39, 0.97, 1.07),
	"eagle": Vector3(0.36, 0.73, 0.62),
	"fox": Vector3(0.3, 0.82, 1.2),
	"fish": Vector3(0.55, 0.55, 1.0),
	"mole": Vector3(0.42, 0.32, 0.66)
}
const MORPH: float = 0.76
const HALF: float = 0.36
const SPARKS: int = 54

static var _habits: Dictionary[String,Habit] = {}
## Keep the shared meshes between two transformations.
static var _pack: ArtPack

## Requested shape. The picture catches up within one transformation.
var id: String = ""
var shown: String = ""
## Pitch of the ground under the paws.
var slope: float = 0
## Below the surface the body floats at the height of a swimmer.
var submerged: bool = false
var soaring: bool = false
## Camera drop in metres and the shorter boom, both eased.
var crouch: float = 0
var closeness: float = 1
## The front paw that has just touched the ground, or -1.
var strike: int = -1
var rig: Skeleton3D
var gait: BeastGait
var changing: bool:
	get:
		return _age < MORPH
var _actor: SchoolActor
var _age: float = MORPH
var _time: float = 0
var _glints: Glints
## Height of the ribbons of stars, following a floating or flying shape.
var _base: float = 0
var _wool: Color = Color("9d3e21")
var _stripe: Color = Color("ce6532")


## How a shape moves through the world, compared to the walking wizard.
class Habit:
	var speed: float = 1
	var spring: float = 1
	var crouch: float
	var closeness: float
	## Depth of the paws below the lake while swimming at the surface.
	var draft: float
	var shadow: float
	## Loudness of a paw compared to a boot. Cats and birds are silent.
	var step: float

	func _init(numbers: Array[float]) -> void:
		speed = numbers[0]
		spring = numbers[1]
		crouch = numbers[2]
		closeness = numbers[3]
		draft = numbers[4]
		shadow = numbers[5]
		step = numbers[6]


static func habit(key: String) -> Habit:
	if _habits.is_empty():
		_habits = {
			"": Habit.new([1.0, 1.0, 0.0, 1.0, 0.79, 1.04, 1.0]),
			"mouse": Habit.new([0.82, 0.74, 0.98, 0.5, 0.075, 0.3, 0.0]),
			"cat": Habit.new([1.06, 1.16, 0.74, 0.68, 0.29, 0.62, 0.0]),
			"dog": Habit.new([1.14, 1.05, 0.52, 0.8, 0.47, 0.88, 0.42]),
			"eagle": Habit.new([1.2, 1.1, 0.6, 0.78, 0.0, 0.62, 0.0]),
			"fox": Habit.new([1.12, 1.12, 0.64, 0.74, 0.37, 0.7, 0.24]),
			"fish": Habit.new([0.75, 0.82, 1.18, 0.65, 0.25, 0.58, 0.0]),
			"mole": Habit.new([0.88, 0.72, 0.94, 0.55, 0.125, 0.46, 0.16])
		}
	return _habits[key]


func bind(actor: SchoolActor) -> void:
	_actor = actor
	name = "Form"


func dye(wool: Color, stripe: Color) -> void:
	_wool = wool
	_stripe = stripe
	_paint()


func become(next: String) -> void:
	if next == id:
		return
	id = next
	if not next.is_empty():
		if not _pack:
			_pack = ArtPack.get_pack("forms")
		# Upload under the first sparks, not in the middle of the leap.
		_pack.prepare(next, 0, Time.get_ticks_usec() + 1_000_000)
	if not _glints:
		_glints = Glints.new()
		_glints.setup(SPARKS + 2, 1.5, 0.35)
		add_child(_glints)
	# Turning back halfway shrinks from the present size, without a jump.
	if not changing:
		_age = 0
	elif _age > HALF:
		_age = HALF * (MORPH - _age) / (MORPH - HALF)
	show()


## Hand the human figure back at once, for a scene that poses its joints.
func drop() -> void:
	soaring = false
	id = ""
	_age = MORPH
	_swap()
	crouch = 0
	closeness = 1
	strike = -1
	if _glints:
		_glints.begin()
		_glints.end()
	_fit()


func body() -> Skeleton3D:
	return rig if rig else _actor.rig


func shadow() -> float:
	return habit(shown).shadow * _growth()


## Human joints asked for by spells, water and badges, in animal terms.
func joint(key: StringName, relative: Vector3) -> Vector3:
	var paw: int = 1 if key.contains("_1_") else 0
	if key == &"arm_1_tip":
		return _at(&"muzzle", Vector3(0, 0, -0.03))
	if key == &"head" or key == &"eyes":
		return _at(&"head", relative * SIZE[shown].y)
	if shown == "fish" and (key.begins_with("arm") or key.begins_with("leg")):
		return _at("fin_%d" % paw, Vector3.ZERO)
	if key.begins_with("arm"):
		return _at("wing_%d_hand" % paw if shown == "eagle" else "leg_%d_foot" % paw, Vector3.ZERO)
	if key.begins_with("leg"):
		return _at("leg_%d_foot" % (paw if shown == "eagle" else paw + 2), Vector3.ZERO)
	return _at(&"body", Vector3.ZERO)


func _at(bone: StringName, relative: Vector3) -> Vector3:
	return rig.global_transform * (rig.get_bone_global_pose(rig.find_bone(bone)) * relative)


## Position of the paw that has just landed, for prints in the snow.
func print_at(paw: int) -> Vector3:
	var at: Vector3 = _at("leg_%d_foot" % paw, Vector3.ZERO)
	at.y = _actor.global_position.y
	return at


## Called after the human pose on every tick, in all scenes alike.
func advance(delta: float) -> void:
	strike = -1
	if id.is_empty() and shown.is_empty() and not changing:
		crouch = 0
		closeness = 1
		return
	_time += delta
	if changing:
		var before: float = _age
		_age = minf(MORPH, _age + delta)
		if before < HALF and _age >= HALF:
			_swap()
	var goal: Habit = habit(id)
	var ease_now: float = 1 - exp(-delta * 7.5)
	var raised: float = gait.lift if gait else 0.0
	crouch = lerpf(crouch, maxf(0, goal.crouch - raised), ease_now)
	closeness = lerpf(closeness, goal.closeness, ease_now)
	if gait:
		gait.advance(_actor, delta, submerged)
		strike = gait.strike
		rig.position.y = gait.lift
		rig.rotation.x = slope
	_fit()
	if changing:
		_base = lerpf(_base, gait.lift if gait else 0.0, ease_now)
		_sparkle()
	elif _glints and _glints.visible:
		_glints.begin()
		_glints.end()
		_glints.hide()


func _swap() -> void:
	if shown == id:
		return
	shown = id
	if rig:
		rig.hide()
		rig.queue_free()
	rig = null
	gait = null
	if shown.is_empty():
		return
	if not _pack:
		_pack = ArtPack.get_pack("forms")
	rig = _pack.make(shown) as Skeleton3D
	add_child(rig)
	# A spread wing or a long tail leaves the box of the resting mesh.
	for part: Node in rig.get_children():
		if part is GeometryInstance3D:
			(part as GeometryInstance3D).extra_cull_margin = 1.6
	_paint()
	match shown:
		"eagle":
			gait = BirdGait.new()
		"fish":
			gait = FishGait.new()
		_:
			gait = BeastGait.new()
	gait.bind(rig, shown)
	gait.advance(_actor, 0, submerged)


func _paint() -> void:
	if not rig:
		return
	for part: Node in rig.get_children():
		var mesh: MeshInstance3D = part as MeshInstance3D
		if not mesh:
			continue
		var paint: ShaderMaterial = mesh.material_override as ShaderMaterial
		paint.set_shader_parameter("tint_hair", true)
		paint.set_shader_parameter("hair", _wool)
		paint.set_shader_parameter("highlights", _stripe)


func _growth() -> float:
	if not changing:
		return 1
	if _age < HALF:
		return lerpf(1.0, 0.1, pow(_age / HALF, 2.2))
	var u: float = (_age - HALF) / (MORPH - HALF)
	return lerpf(0.1, 1.0, smoothstep(0, 0.72, u)) + 0.13 * sin(PI * u) * u


func _fit() -> void:
	var human: bool = shown.is_empty()
	var size: float = _growth()
	var spin: float = 0.0
	if changing:
		var u: float = _age / HALF if _age < HALF else (MORPH - _age) / (MORPH - HALF)
		spin = u * u * (2.2 if _age < HALF else -2.2)
	if _actor.rig:
		_actor.rig.visible = human
		_actor.rig.scale = Vector3.ONE * (size if human else 1.0)
		_actor.rig.rotation.y = spin if human else 0.0
	if rig:
		rig.scale = Vector3.ONE * size
		rig.rotation.y = spin


## Two ribbons of stars wind around the hero and open into a ring.
func _sparkle() -> void:
	_glints.show()
	_glints.begin()
	var u: float = _age / MORPH
	var fade: float = smoothstep(0, 0.12, u) * (1 - smoothstep(0.62, 1, u))
	var high: float = lerpf(1.7, 0.75, smoothstep(0.1, 0.7, u))
	for i: int in range(SPARKS):
		var t: float = fposmod(i / float(SPARKS) + u * 0.9, 1)
		var angle: float = t * TAU * 1.6 + u * 9.5 + (PI if i % 2 else 0.0)
		var wide: float = 0.2 + 0.42 * sin(PI * t) + 0.75 * pow(u, 3)
		var at: Vector3 = Vector3(cos(angle) * wide, _base + t * high, sin(angle) * wide)
		var twinkle: float = 0.65 + 0.35 * sin(_time * 31 + i * 2.4)
		var tint: Color = Color("ffd36a") if i % 3 else Color("8ff3ff")
		if i % 5 == 0:
			tint = _stripe.lightened(0.35)
		_glints.put(at, (0.07 + 0.09 * sin(PI * t)) * twinkle, Color(tint, fade))
	var flash: float = 1 - smoothstep(0, 0.17, absf(_age - HALF))
	_glints.put(Vector3.UP * (_base + high * 0.4), 1.25 * flash, Color("ffe9b0", 0.6 * flash))
	_glints.end()


## The other half of the screen shows the same frame of the same shape.
func mirror(other: HeroForm) -> void:
	if other.id.is_empty() and other.shown.is_empty() and not other.changing:
		if not shown.is_empty() or changing:
			drop()
		return
	id = other.shown
	_swap()
	id = other.id
	_age = other._age
	_time = other._time
	if _wool != other._wool or _stripe != other._stripe:
		dye(other._wool, other._stripe)
	_actor.rig.visible = other._actor.rig.visible
	_actor.rig.scale = other._actor.rig.scale
	_actor.rig.rotation.y = other._actor.rig.rotation.y
	if rig and other.rig:
		rig.transform = other.rig.transform
		for i: int in range(rig.get_bone_count()):
			rig.set_bone_pose(i, other.rig.get_bone_pose(i))
	if changing and not _glints:
		_glints = Glints.new()
		_glints.setup(SPARKS + 2, 1.5, 0.35)
		add_child(_glints)
	if _glints:
		_glints.visible = changing
		if changing:
			_base = other._base
			_sparkle()
