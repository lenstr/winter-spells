class_name WindMagic
extends Glints

const DURATION: float = 20.0
const QUICKEN: float = 1.65
const SPRING: float = 9.6
const STREAM: int = 22
const RAYS: int = 8

var _world: Stage
var _remaining: Dictionary[String, float] = {}
var _wake: PackedVector3Array = []
var _star: MeshInstance3D


static func cast(player: PlayerScreen, id: String) -> void:
	var world: Stage = player.world
	var walker: Traveller = world.traveller
	if not allowed(world):
		player.ui.toast("Эти чары действуют на суше под открытым небом")
		return
	if not walker.wind:
		walker.wind = WindMagic.new()
		world.add_child(walker.wind)
		walker.wind.setup(2 * STREAM + 3 * RAYS, 1.44, 0.39, 0.12)
		walker.wind._world = world
	walker.wind._remaining[id] = DURATION
	world.effects.burst(walker.hero.position + Vector3.UP * 0.38, Spellbook.tint(id), 39, 0.94)
	world.sound.play("lift" if id == "tailwind" else "star", 0.71, 1.19)
	player.ui.toast(Spellbook.TITLES[id] + " · " + Spellbook.NOTES[id], 3.3)


static func allowed(world: Stage) -> bool:
	var walker: Traveller = world.traveller
	if (
		world.depths.active
		or world.assembly
		or world.in_dialogue()
		or world.finale.active
		or world.flight.active
		or world.airschool.active
		or world.cup.playing
		or world.cup.stands.seated
		or world.clock.current
		or world.errands.lake.active
		or walker.form
		or walker.swimming > 0.1
		or walker.hero.seated > 0
	):
		return false
	if world.clouds and world.clouds.active:
		return true
	return (
		world.rail.place == RailJourney.Place.GROUNDS
		and walker.paths == world.context.paths
		and (walker.area & SchoolPaths.SKY) != 0
		and (walker.area & (SchoolPaths.INSIDE | SchoolPaths.LAKE | SchoolPaths.PIER)) == 0
		and not walker.paths.on_field(walker.point)
	)


func left(id: String) -> float:
	return _remaining.get(id, 0.0) / DURATION


func grants(id: String) -> bool:
	return _remaining.has(id) and allowed(_world)


func dispel() -> void:
	_remaining.clear()
	_wake.clear()
	hide()


func advance(delta: float) -> void:
	if _remaining.is_empty():
		return
	for id: String in _remaining.keys():
		_remaining[id] -= delta
		if _remaining[id] <= 0:
			_remaining.erase(id)
	if _remaining.is_empty() or not allowed(_world):
		dispel()
		return
	show()
	begin()
	var walker: Traveller = _world.traveller
	if _remaining.has("tailwind"):
		_current(walker, _remaining["tailwind"])
	else:
		_wake.clear()
	if _remaining.has("starstep"):
		_constellation(walker, _remaining["starstep"])
	elif _star:
		_star.hide()
	end()


## Two curls of wind. Record distance instead of frames so the streamers
## have the same length at different frame rates, and bend round corners.
func _current(walker: Traveller, remaining: float) -> void:
	var here: Vector3 = walker.hero.position
	if _wake.is_empty():
		_wake.resize(STREAM)
		_wake.fill(here)
	var distance: float = here.distance_to(_wake[0])
	if distance > 2.7:
		_wake.fill(here)
	else:
		while here.distance_to(_wake[0]) >= 0.12:
			_wake.insert(0, _wake[0].move_toward(here, 0.12))
			_wake.resize(STREAM)
	var pace: float = smoothstep(0.1, 5.2, walker.velocity.length())
	var right: Vector3 = Vector3.RIGHT.rotated(Vector3.UP, walker.heading)
	var t: float = DURATION - remaining
	var fade: float = smoothstep(0, 0.95, remaining) * smoothstep(0, 0.39, t)
	for i: int in range(STREAM):
		var u: float = float(i) / STREAM
		var wave: float = u * TAU - t * 5.0
		var angle: float = lerpf(wave * 0.85, 0, pace)
		var side: Vector3 = right.rotated(Vector3.UP, angle) * (0.45 + 0.16 * sin(wave))
		var at: Vector3 = here.lerp(_wake[i], pace)
		at.y += 0.32 + 0.76 * u + 0.16 * cos(wave)
		var strength: float = (1 - u) * fade
		var size: float = (0.39 if i % 5 == 0 else 0.26) * (1 - u * 0.5)
		put(at + side, size, Color("7ffff3", strength))
		put(at - side, size, Color("9bf0ff", strength))


## A compass rose opens beneath the shoes in the air. Make the geometry
## once and animate only its scale, rotation and the sparks at each tip.
func _constellation(walker: Traveller, remaining: float) -> void:
	if not _star:
		_make_star()
	_star.show()
	var t: float = DURATION - remaining
	var fade: float = smoothstep(0, 0.95, remaining) * smoothstep(0, 0.39, t)
	var lift: float = smoothstep(0, 1.3, walker.jump_height)
	var radius: float = (0.57 + 0.47 * lift + 0.04 * sin(t * 3.9)) * fade
	_star.position = walker.hero.position + Vector3.UP * (0.045 - 0.09 * lift)
	_star.rotation.y = t * 0.82
	_star.scale = Vector3.ONE * maxf(0.001, radius)
	for i: int in range(RAYS):
		var tip: Vector3 = _star.transform * _tip(i)
		put(tip, 0.41, Color("ffd668", fade))
		for j: int in range(2):
			var age: float = fposmod(t * 0.93 + i * 0.37 + j * 0.5, 1.0)
			var mote: Vector3 = tip + Vector3.UP * age * (0.82 - 1.86 * lift)
			var shine: float = fade * sin(age * PI)
			put(mote, 0.23 + 0.16 * shine, Color("efd6ff", shine))


func _tip(index: int) -> Vector3:
	var spoke: Vector3 = Vector3.RIGHT.rotated(Vector3.UP, index * TAU / RAYS)
	return spoke * (1.0 if index % 2 == 0 else 0.81)


func _make_star() -> void:
	var shape := FacetModel.new()
	shape.tool.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i: int in range(RAYS):
		var a: Vector3 = _tip(i)
		var b: Vector3 = _tip(i + 1)
		var notch: Vector3 = (a + b).normalized() * 0.57
		shape._quad(a, a * 0.81, notch * 0.89, notch, Color("ffce66"))
		shape._quad(b, b * 0.81, notch * 0.89, notch, Color("fff5be"))
	_star = MeshInstance3D.new()
	_star.mesh = shape.tool.commit()
	_star.material_override = FacetModel.light(Color.WHITE)
	_star.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_star)
