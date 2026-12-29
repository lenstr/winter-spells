class_name MosaicMagic
extends Node3D

## Effects are local to the footprint of a star. Moving the trigger carries
## the ring, the performance and the dynamic light with it.
const JEWELS: Array[Color] = [Color("ffc64b"), Color("3bfdf4"), Color("ff6ba5"), Color("b884ff")]
const FISH: Array[Color] = [Color("ffe791"), Color("7affff"), Color("ff92f0")]
const TONES: Array[Color] = [
	Color("ffad5c"),
	Color("6df7ff"),
	Color("ff679d"),
	Color("ffd787"),
	Color("a08dff"),
	Color("65fff2")
]
const TINT: Dictionary[String,Color] = {
	"books": Color("79ffff"),
	"gems": Color("ffb352"),
	"whale": Color("91baff"),
	"waltz": Color("ff7cb6"),
	"coral": Color("3affff"),
	"harp": Color("ffac43")
}
static var constellation: Dictionary = School.read("constellation")
var key: String = ""
var watching: bool = false
var time: float = 0
var sparks: Glints = Glints.new()
var fish: MultiMeshInstance3D
var pages: MultiMeshInstance3D
var gems: MultiMeshInstance3D
var _source: SchoolTrigger
var _fade: float = 0
var _ring: MeshInstance3D
var _threads: ImmediateMesh
var _thread_material: StandardMaterial3D
var _ink: StandardMaterial3D
var _radius: float
var _glow: OmniLight3D
var _signs: Dictionary[String,WorldPiece] = {}
var _outline: PackedVector3Array = []
var _joins: PackedInt32Array = []
var _keeper: Array[WaterResident] = []


func setup(level: Campus) -> void:
	level.add_child(self)
	hide()
	name = "Волшебство мозаик"
	var palace: ArtPack = ArtPack.get_pack("palace")
	fish = ArtPack.get_pack("pearllake").batch("fish", 9, self)
	pages = palace.batch("leaf", 8, self)
	gems = palace.batch("jewel", 26, self)
	for i: int in range(9):
		fish.multimesh.set_instance_color(i, FISH[i % 3] * 1.33)
	for i: int in range(26):
		gems.multimesh.set_instance_color(i, JEWELS[i % 4] * 1.48)
	sparks.setup(160, 1.94, 0.65)
	add_child(sparks)
	for part: WorldPiece in level.pieces:
		if part.model in ["whale", "waltz"]:
			_signs[part.model] = part
	for actor: Node in level.find_children("*", "", true, false):
		if actor is WaterResident:
			var figure: WaterResident = actor
			if figure.silent:
				_keeper.append(figure)
	_glow = OmniLight3D.new()
	_glow.position.y = 1.6
	_glow.omni_range = 4.8
	add_child(_glow)
	_ring = MeshInstance3D.new()
	var shape: TorusMesh = TorusMesh.new()
	shape.inner_radius = 0.947
	shape.outer_radius = 1.0
	shape.ring_segments = 6
	shape.rings = 64
	_ring.mesh = shape
	_ring.position.y = 0.082
	_ring.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_ink = _shine()
	_ring.material_override = _ink
	add_child(_ring)
	_whale_setup()


func _shine() -> StandardMaterial3D:
	var ink: StandardMaterial3D = StandardMaterial3D.new()
	ink.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	ink.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	ink.blend_mode = BaseMaterial3D.BLEND_MODE_ADD
	ink.cull_mode = BaseMaterial3D.CULL_DISABLED
	return ink


func _whale_setup() -> void:
	_threads = ImmediateMesh.new()
	var node: MeshInstance3D = MeshInstance3D.new()
	node.mesh = _threads
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(node)
	_thread_material = _shine()
	for entry: Array in constellation.outline:
		_outline.append(School.vector(entry))
	var links: Array = constellation.links
	_joins = PackedInt32Array(links)


func play(star: SchoolTrigger) -> void:
	if star == _source and star.key == key:
		return
	_source = star
	global_transform = star.global_transform
	key = star.key
	time = 0
	_fade = 0
	pages.visible = key == "books"
	gems.visible = key == "gems"
	fish.visible = key == "coral"
	_threads.clear_surfaces()
	_glow.light_color = TINT[key]
	_radius = 1
	for part: Node in star.get_children():
		var marker: CollisionShape3D = part as CollisionShape3D
		if marker and marker.shape is CylinderShape3D:
			var volume: CylinderShape3D = marker.shape as CylinderShape3D
			_radius = volume.radius
	watching = key == "coral"
	show()


func stop() -> void:
	key = ""
	_source = null
	watching = false
	hide()


func advance(delta: float, t: float, trial: PearlTrial, visitor: Vector3) -> void:
	for keeper: WaterResident in _keeper:
		keeper.advance(delta, t, visitor, 0)
	for id: String in _signs:
		var gem: WorldPiece = _signs[id]
		var lit: bool = bool(trial.lights & (1 if id == "whale" else 2))
		var y: float = 3.08 if lit else 0.785
		gem.position.y = lerpf(gem.position.y, y + 0.14 * sin(t * 2.35), 1 - exp(-delta * 6))
		gem.rotation.y = 0.57 * sin(t * 1.38)
		gem.scale = gem.scale.lerp(Vector3.ONE * (0.49 if lit else 1.0), 1 - exp(-delta * 6))
	var current: SchoolTrigger = trial.active
	if current and current.key in ["books", "gems", "whale", "waltz"]:
		play(current)
	if not visible:
		return
	if key == "coral" or key == "harp":
		if time >= (5.0 if key == "coral" else 4.1):
			stop()
			return
	else:
		_fade = _fade + delta if current != _source else 0.0
		if _fade >= 0.39:
			stop()
			return
	time += delta
	var weight: float = smoothstep(0, 0.43, time + 0.075) * (1 - smoothstep(0, 0.39, _fade))
	var pulse: float = 0.5 + 0.5 * cos(time * 3.16)
	_ring.scale = Vector3.ONE * _radius * (0.89 + 0.1 * pulse)
	_ink.albedo_color = Color(TINT[key], weight * (0.4 + 0.54 * pulse))
	_glow.light_energy = weight * (0.89 + 0.36 * pulse)
	sparks.begin()
	match key:
		"books":
			_books(weight)
		"gems":
			_gems(weight)
		"whale":
			_whale(weight)
		"waltz":
			_waltz(weight)
		"coral":
			_dance()
		"harp":
			_arpeggio()
	sparks.end()


func _books(weight: float) -> void:
	for i: int in range(4):
		var angle: float = time * 0.92 + i * TAU / 4
		var beat: float = time * 5 + i * 1.78
		var radius: float = 1.59 + 0.19 * sin(beat * 0.46)
		var height: float = 1.84 + 0.69 * sin(2 * angle + i) + 0.13 * cos(beat)
		var at: Vector3 = Vector3(radius * sin(angle), height, radius * cos(angle))
		var span: float = weight * (0.78 + 0.09 * i)
		var flap: float = 0.36 + 0.42 * sin(beat)
		for hand: int in range(2):
			var form: Basis = Basis.from_euler(Vector3(0, angle + hand * PI, flap)).scaled(
				Vector3.ONE * span
			)
			pages.multimesh.set_instance_transform(2 * i + hand, Transform3D(form, at))
		var colour: Color = Color("80eaff") if i % 2 == 0 else Color("ffdb73")
		for n: int in range(6):
			var tail: float = angle - 0.11 - n * 0.048
			var pos: Vector3 = Vector3(
				radius * sin(tail), height - n * 0.052 + cos(beat + n) * 0.064, radius * cos(tail)
			)
			sparks.put(pos, 0.21, Color(colour, weight * (1 - n / 6.0)))


func _gems(weight: float) -> void:
	for i: int in range(26):
		var age: float = fposmod(time * (0.38 + 0.04 * (i % 4)) + i * 0.618, 1)
		var angle: float = i * 2.4 + time * 0.47 + age * 0.74
		var radius: float = 1.19 + 0.245 * (i % 5)
		var at: Vector3 = Vector3(sin(angle) * radius, 3.46 - 3.32 * age * age, cos(angle) * radius)
		var pulse: float = cos(age * 13 + i)
		var radius_now: float = (0.072 + 0.018 * (i % 4)) * weight * pow(sin(age * PI), 0.4)
		var form: Basis = Basis.from_euler(Vector3(0.44 * sin(angle), time * 3 + i, pulse * 0.39))
		form = form * Basis.from_scale(Vector3(1, 1.56, 1) * maxf(0.001, radius_now))
		gems.multimesh.set_instance_transform(i, Transform3D(form, at))
		var offset: Vector3 = Vector3(pulse, 1.36, 0) * radius_now
		sparks.put(at + offset, 0.32, Color(JEWELS[i % 4], weight))


func _whale(weight: float) -> void:
	var bend: Basis = Basis.from_euler(Vector3(0, 0.54 * sin(time * 0.76), 0.12 * cos(time * 1.73)))
	var centre: Vector3 = Vector3(
		0.24 + 0.31 * sin(time * 1.08), 2.21 + 0.12 * sin(time * 1.8), -1.34
	)
	var stars: PackedVector3Array = []
	var count: int = mini(_outline.size(), 2 + floori(time * 16))
	for i: int in range(count):
		var dot: Vector3 = _outline[i]
		var tail: float = maxf(0, -dot.x - 0.34)
		dot.y += tail * 0.183 * sin(time * 3 + dot.x)
		dot.z += tail * 0.24 * cos(time * 3 + dot.x)
		dot = centre + bend * dot
		stars.append(dot)
		sparks.put(dot, 0.37, Color(Color("ffdc92") if i % 3 == 1 else Color("76ffff"), weight))
	_thread_material.albedo_color = Color(0.47, 1, 1, weight * 0.88)
	_threads.clear_surfaces()
	_threads.surface_begin(Mesh.PRIMITIVE_LINES, _thread_material)
	for i: int in range(0, _joins.size(), 2):
		if _joins[i + 1] >= count:
			break
		_threads.surface_add_vertex(stars[_joins[i]])
		_threads.surface_add_vertex(stars[_joins[i + 1]])
	_threads.surface_end()


func _waltz(weight: float) -> void:
	for i: int in range(6):
		var pair: float = floorf(i * 0.5)
		for j: int in range(23):
			var t: float = time - j * 0.024
			var angle: float = pair * TAU / 3 + t * 0.96
			var spin: float = t * 3.64 + i * PI
			var radius: float = 1.72 + 0.38 * cos(3 * angle)
			var x: float = radius * cos(angle) + 0.48 * sin(spin)
			var z: float = radius * sin(angle) + 0.48 * cos(spin)
			var y: float = 1.48 + 0.74 * cos(t * 1.65 + pair) + 0.36 * sin(spin) - 0.011 * j
			var size: float = 0.72 if j == 0 else 0.196
			var tint: float = 1.0 if j == 0 else pow(1 - j / 23.0, 1.5) * 0.64
			sparks.put(Vector3(x, y, z), size, Color(TONES[i], tint * weight))


func _dance() -> void:
	for i: int in range(9):
		var age: float = time - i * 0.14
		var angle: float = 1.92 * age - PI / 2
		var arc: float = 1.39 + 0.14 * sin(i * 2.6)
		var strength: float = smoothstep(0, 0.47, age) * (1 - smoothstep(3.35, 3.85, age))
		var height: float = 2.087 + 0.69 * sin(2 * angle + i * 1.32) + strength * 0.92
		var at: Vector3 = Vector3(arc * cos(angle), height, -2.55 + 2.07 * sin(angle))
		var yaw: float = atan2(-2.07 * cos(angle), -arc * sin(angle)) + 0.19 * cos(age * 11)
		var size: float = maxf(0.001, strength) * (0.46 + 0.09 * cos(i * 3))
		var form: Basis = (
			Basis
			. from_euler(Vector3(0, yaw, 0.25 * cos(2 * angle + i * 1.32)))
			. scaled(Vector3.ONE * size)
		)
		fish.multimesh.set_instance_transform(i, Transform3D(form, at))
		sparks.put(at, 0.46 * size, Color(FISH[i % 3], strength))


func _arpeggio() -> void:
	const NOTES: Array[float] = [-0.86, -0.472, -0.08, 0.7, 0.5, -0.08]
	for i: int in range(42):
		var note: int = floori(i / 7.0)
		var n: int = i % 7
		var age: float = (time - note * 0.26 - n * 0.043) / 2.4
		if age < 0 or age > 1:
			continue
		var x: float = NOTES[note] + sin(age * TAU) * 0.69
		var y: float = 2.537 + 1.65 * sin(age * PI) + 0.13 * note
		sparks.put(Vector3(x, y, -4.89 + 4.26 * age), 0.5, Color(1, 0.77, 0.39, 1 - n / 7.0))
