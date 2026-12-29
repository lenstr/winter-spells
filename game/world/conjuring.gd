class_name Conjuring
extends Node3D

const AMBER: Color = Color("ffac43")
const BLUE: Color = Color("51e7ff")
const ROSE: Color = Color("ff79bf")
const COLORS: Array[Color] = [AMBER, BLUE, ROSE]
const MAX_FLASHES: int = 3

var wand_color: Color = AMBER
var show_wand: bool = true
var traces: SpellTraces = SpellTraces.new()
var pulse: SurfaceFlash = SurfaceFlash.new()
var _flashes: Array[SurfaceFlash] = []
var _sparks: Array[Spark] = []
var _spells: Array[Flight] = []
var _lights: Glints = Glints.new()
var _bits: Glints = Glints.new()
var _torch: OmniLight3D
var _flash: float = 0
var _time: float = 0


class Spark:
	var at: Vector3
	var velocity: Vector3
	var gravity: float
	var life: float
	var total: float
	var size: float
	var tint: Color
	var surface: SpellImpact

	func advance(delta: float) -> void:
		life -= delta
		at += velocity * delta
		velocity.y -= gravity * delta
		if surface and surface.has_surface():
			var gap: float = (at - surface.point()).dot(surface.normal)
			if gap < 0.014:
				at += surface.normal * (0.014 - gap)
				if velocity.dot(surface.normal) < 0:
					velocity = velocity.bounce(surface.normal) * 0.46
					life = minf(life, 0.28)


class Flight:
	var start: Vector3
	var end: Vector3
	var elapsed: float = 0
	var duration: float
	var color: Color
	var arrived: Callable
	var surface: SpellImpact
	var arc: float = 0

	func follow(tip: Vector3) -> void:
		start = tip
		arc = minf(1.48, start.distance_to(end) * 0.125)
		if surface:
			arc = minf(arc, surface.arc_limit)
			if surface.normal.y < -0.22:
				# Don't let a high arcing cast enter the vault from above.
				arc = minf(arc, maxf(0, (end.y - start.y) * 0.25))

	func sample(t: float) -> Vector3:
		return start.lerp(end, t) + Vector3.UP * arc * sin(t * PI)


func _ready() -> void:
	_lights.setup(88, 1.42, 0.2)
	_bits.setup(660, 2.1, 1.0)
	add_child(_lights)
	add_child(_bits)
	add_child(traces)
	add_child(pulse)
	_flashes.append(pulse)
	_torch = OmniLight3D.new()
	_torch.omni_range = 5.2
	_torch.omni_attenuation = 1.31
	_torch.light_energy = 0
	add_child(_torch)


func tint(house: String) -> void:
	wand_color = AMBER if house.is_empty() else School.color(School.house(house).tint)


func burst(
	at: Vector3,
	color: Color,
	count: int = 45,
	spread: float = 1.6,
	seconds: float = 0.85,
	scale_factor: float = 1.0,
	surface: SpellImpact = null
) -> void:
	for i: int in range(mini(count, 540 - _sparks.size())):
		var spark: Spark = Spark.new()
		var random: Vector3 = Vector3(randfn(0, 1), randfn(0, 1), randfn(0, 1)).normalized()
		spark.at = at
		spark.tint = color.lerp(Color.WHITE, randf_range(0, 0.68))
		spark.velocity = (random + Vector3.UP * 0.32) * randf_range(0.37, 1.6) * spread / seconds
		spark.surface = surface
		if surface and surface.has_surface():
			if spark.velocity.dot(surface.normal) < 0:
				spark.velocity = spark.velocity.bounce(surface.normal)
			spark.velocity += surface.normal * randf_range(0.026, 0.62)
		spark.gravity = spread * 1.8 / (seconds * seconds)
		spark.size = randf_range(0.035, 0.21) * scale_factor
		spark.life = randf_range(0.36, 1.18) * seconds
		spark.total = spark.life
		_sparks.append(spark)


func celebrate(at: Vector3) -> void:
	for color: Color in COLORS:
		burst(at + Vector3.UP * 1.9, color, 76, 2.31, 1.56)


func cast(
	actor: SchoolActor,
	at: Vector3,
	color: Color,
	arrived: Callable = Callable(),
	duration: float = 0.45,
	surface: SpellImpact = null
) -> void:
	actor.spell = duration + 0.13
	actor.target = at
	var flight: Flight = Flight.new()
	flight.end = at
	flight.surface = surface
	flight.follow(actor.joint(&"arm_1_tip"))
	flight.color = color
	flight.duration = duration
	flight.arrived = arrived
	_spells.append(flight)


func advance(delta: float, actor: SchoolActor) -> void:
	_time += delta
	for flash: SurfaceFlash in _flashes:
		flash.advance(delta)
	_lights.begin()
	_bits.begin()
	traces.begin()
	_flash = maxf(0, _flash - delta * 3.2)
	# An animal has no wand. Its spells gather at the tip of the nose.
	var bare: bool = actor.guise and actor.guise.rig and actor.spell <= 0
	if show_wand and actor.visible and actor.rig and not bare:
		actor.point_wand()
		var tip: Vector3 = actor.joint(&"arm_1_tip")
		_lights.put(tip, 0.86 + sin(_time * 4.5) * 0.055, wand_color)
		_bits.put(tip, 0.36, Color("fff3bf"))
	for index: int in range(_spells.size() - 1, -1, -1):
		_advance_flight(index, delta, actor)
	traces.end()
	for i: int in range(_sparks.size() - 1, -1, -1):
		var spark: Spark = _sparks[i]
		spark.advance(delta)
		if spark.life <= 0:
			_sparks.remove_at(i)
			continue
		var alpha: float = spark.life / spark.total
		_bits.put(spark.at, spark.size * (0.6 + alpha), Color(spark.tint, minf(1, alpha * 2)))
	_bits.end()
	_lights.end()
	_torch.light_energy = 3.2 * _flash
	_torch.visible = _flash > 0


func _advance_flight(index: int, delta: float, actor: SchoolActor) -> void:
	var flight: Flight = _spells[index]
	flight.elapsed += delta
	var fraction: float = minf(1, flight.elapsed / flight.duration)
	if fraction < 0.26:
		flight.follow(actor.joint(&"arm_1_tip"))
	var point: Vector3 = flight.sample(fraction)
	traces.put(flight.start, flight.end, fraction, flight.arc, flight.color, flight.elapsed)
	_tail(flight, fraction)
	_lights.put(point, 1.42, flight.color)
	_bits.put(point, 0.53, Color.WHITE)
	_torch.position = point
	_torch.light_color = flight.color
	var impact: bool = flight.surface and flight.surface.has_surface()
	_flash = 0.66 + 0.93 * pow(fraction, 5)
	_torch.omni_range = 5.2
	if impact:
		# As the orb makes contact, the surface pulse takes over from the
		# moving light. Limit its final reach through the back of a wall.
		var gap: float = maxf(0, (point - flight.surface.point()).dot(flight.surface.normal))
		_torch.omni_range = clampf(0.1 + gap * 1.56, 0.28, 5.2)
		_flash *= 1 - smoothstep(0.86, 1.0, fraction)
	if fraction >= 1:
		_spells.remove_at(index)
		if impact:
			_impact(flight)
		burst(point, flight.color, 48, 1.6, 0.85, 1, flight.surface)
		if flight.arrived.is_valid():
			flight.arrived.call()


## Fast taps can land before the previous wave has faded. Keep a small
## per-view pool. Reuse an expired flash first, then the oldest one.
func _impact(flight: Flight) -> void:
	var oldest: SurfaceFlash = _flashes[0]
	for flash: SurfaceFlash in _flashes:
		if flash.age > oldest.age:
			oldest = flash
	if oldest.visible and _flashes.size() < MAX_FLASHES:
		oldest = SurfaceFlash.new()
		add_child(oldest)
		_flashes.append(oldest)
	pulse = oldest
	pulse.strike(flight.surface, flight.color)


func _tail(flight: Flight, fraction: float) -> void:
	var axis: Vector3 = flight.start.direction_to(flight.end)
	var side: Vector3 = axis.cross(Vector3.UP).normalized()
	var up: Vector3 = side.cross(axis)
	for j: int in range(16):
		var phase: float = fraction - j * 0.024
		if phase <= 0:
			break
		var strength: float = 1.0 - j / 16.0
		var spin: float = 0.76 * j + _time * 18.0
		var centre: Vector3 = flight.sample(phase)
		var scatter: Vector3 = (side * sin(spin) + up * cos(spin)) * 0.168 * (1 - strength)
		_lights.put(centre, strength * 0.27, Color(flight.color, 0.37 * strength))
		_bits.put(centre + scatter, strength * 0.143, flight.color.lerp(Color.WHITE, 0.42))
