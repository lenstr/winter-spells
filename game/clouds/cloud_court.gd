class_name CloudCourt
extends Node3D

## The king and his flock live on the island, not on the school map below.
const THRONE: Vector3 = Vector3(0, 0, -15)
const GATE: Vector3 = Vector3(0, 0, 23)
const ROOSTS: Array[Vector3] = [
	Vector3(-8, 0, 8), Vector3(8, 0, 8), Vector3(-8, 0, -7), Vector3(8, 0, -7)
]
const NAMES: Array[String] = ["Снежинка", "Гром", "Искра", "Сумерки"]
const GOLD: Color = Color("ffc362")
const PEARL: Color = Color("fff7de")
const BLUE: Color = Color("285893")

var paths: SchoolPaths
var palace: CloudPalace
var king: Node3D
var flock: Array[SchoolActor] = []
var _head: MeshInstance3D
var _signs: Array[Label3D] = []
var _halo: MeshInstance3D


func build() -> void:
	palace = CloudPalace.new()
	add_child(palace)
	palace.build()


func populate() -> void:
	if king:
		return
	king = Node3D.new()
	add_child(king)
	king.position = THRONE
	king.rotation.y = PI
	NorthArt.make(king, "cloud_robe", _robe)
	_head = NorthArt.make(king, "cloud_owl", _face)
	_sign(THRONE + Vector3.UP * 3.48, "Воздушный король")
	_sign(GATE + Vector3.UP * 3.3, "К грифону")
	for i: int in range(10):
		var bird := SchoolActor.new()
		add_child(bird)
		bird.show_model("mounts", "twilight" if i % 2 else "frost")
		bird.offset = i * 0.63
		if i < ROOSTS.size():
			bird.position = ROOSTS[i]
			bird.rotation.y = signf(bird.position.x) * 2.21
			bird.scale = Vector3.ONE * (0.65 if i == 0 else 0.82)
			_sign(bird.position + Vector3.UP * 2.85, NAMES[i])
		else:
			bird.riding = 1.0
		flock.append(bird)
	for i: int in range(CloudPalace.SITES.size()):
		_sign(CloudPalace.SITES[i] + Vector3.UP * 3.05, SkyRiddles.TITLES[i])
	_halo = NorthArt.make(self, "cloud_spark", _beacon, true)
	_map()


func _sign(at: Vector3, text: String) -> void:
	var signpost := Label3D.new()
	signpost.text = text
	signpost.font = SpellPage.BOLD
	signpost.font_size = 48
	signpost.pixel_size = 0.0065
	signpost.position = at
	signpost.outline_size = 10
	signpost.modulate = PEARL
	signpost.outline_modulate = Color("16234b")
	signpost.billboard = BaseMaterial3D.BILLBOARD_ENABLED
	add_child(signpost)
	_signs.append(signpost)


func _map() -> void:
	# Separate survey at the actual height of the court. No column of air
	# beneath the island becomes a wall, a destination or a landing spot.
	var plan := Node3D.new()
	plan.position.y = Pilot.CEILING
	var floor_piece := FloorRegion.new()
	floor_piece.zone = "cloud_court"
	floor_piece.location = "Воздушный замок"
	plan.add_child(floor_piece)
	NorthPlan._box(floor_piece, Vector3.ZERO, Vector3(51, 0.1, 49))
	var solid := StaticBody3D.new()
	solid.collision_layer = 1
	plan.add_child(solid)
	for site: Vector3 in CloudPalace.SITES:
		NorthPlan._box(solid, site + Vector3.UP, Vector3(2.6, 2, 2.6))
	for bird: Vector3 in ROOSTS:
		NorthPlan._box(solid, bird + Vector3.UP, Vector3(2.1, 2, 2.3))
	NorthPlan._box(solid, THRONE + Vector3(0, 1, -1.6), Vector3(3.1, 2, 5))
	paths = SchoolPaths.new(null, null, plan, 0.5)
	plan.free()


func advance(world: Stage, delta: float) -> void:
	var t: float = world.time
	var hero: Vector3 = to_local(world.traveller.hero.position)
	var facing: float = atan2(-hero.x, THRONE.z - hero.z)
	king.rotation.y = lerp_angle(king.rotation.y, facing, 1.0 - exp(-delta * 5))
	_head.position.y = 1.82 + sin(t * 2.7) * 0.026
	_head.rotation.z = 0.06 * sin(t * 2.4)
	if world.in_dialogue():
		_head.rotation.x = sin(t * 11) * 0.042
	var unsolved: int = CloudPalace.SITES.size() - world.save.cloud_seals.size()
	var awaiting: bool = (
		not world.save.met_sky_king
		or (unsolved <= 3 and not world.save.knows("tailwind"))
		or (unsolved == 0 and not world.save.knows("starstep"))
	)
	_halo.visible = awaiting and not world.in_dialogue()
	_halo.position = THRONE + Vector3.UP * (4.38 + sin(t * 2.2) * 0.13)
	_halo.rotation.y = t * 1.32
	for i: int in range(_signs.size()):
		var label: Label3D = _signs[i]
		var gap: float = hero.distance_to(label.position)
		label.visible = not world.in_dialogue() and (gap < 16 or i == 0)
		if i >= 6:
			label.modulate = GOLD if (i - 6) in world.save.cloud_seals else PEARL
	for i: int in range(flock.size()):
		var bird: SchoolActor = flock[i]
		if i < ROOSTS.size():
			var near: bool = hero.distance_to(bird.position) < 6
			var home: float = signf(bird.position.x) * 2.21
			var diff: Vector3 = bird.position - hero
			var aim: float = atan2(diff.x, diff.z) if near else home
			bird.rotation.y = lerp_angle(bird.rotation.y, aim, 1 - exp(-delta * 3))
		else:
			var a: float = i * 2.4 + t * (0.18 + i * 0.008)
			var radius: float = 27.0 + (i % 3) * 6
			bird.position = Vector3(cos(a) * radius, 10 + i + sin(a * 3) * 2.8, sin(a) * radius)
			bird.rotation = Vector3(0.13 * cos(a * 3), PI - a, 0.19)
		bird.animate(delta)


static func _beacon(art: NorthArt) -> void:
	art._star(Vector3.ZERO, Basis.IDENTITY, 0.56, GOLD)
	art._star(Vector3.ZERO, Basis(Vector3.UP, PI / 2), 0.56, PEARL)


static func _robe(art: NorthArt) -> void:
	art._rod(Vector3.UP * 0.16, Vector3.UP * 1.48, 0.73, 0.4, BLUE, 16)
	art._rod(Vector3.UP * 0.15, Vector3.UP * 0.23, 0.75, 0.74, GOLD, 16)
	art._ball(Vector3(0, 1.05, -0.21), Vector3(0.52, 0.56, 0.42), PEARL)
	for side: int in [-1, 1]:
		var radius := Vector3(0.29, 0.33, 0.3)
		art._ball(Vector3(side * 0.49, 1.26, 0), radius, Color("5f91ce"))
		art._ball(Vector3(side * 0.32, 0.15, -0.51), Vector3(0.17, 0.12, 0.25), GOLD)
		for j: int in range(5):
			var root := Vector3(side * 0.46, 1.42, 0.12 - j * 0.07)
			var tip := Vector3(side * (0.86 - j * 0.065), 0.26 + j * 0.1, 0.1 - j * 0.13)
			art._rod(root, tip, 0.22, 0.035, BLUE.lightened(0.1 * j))
	art._ring(Vector3.UP * 1.4, Basis(Vector3.RIGHT, PI / 2), 0.57, 0.085, GOLD)
	art._star(Vector3(0, 1.25, -0.65), Basis.IDENTITY, 0.27, GOLD)
	art._ball(Vector3(0, 1.25, -0.68), Vector3(0.1, 0.14, 0.09), Color("37e8f4"))


static func _face(art: NorthArt) -> void:
	var night := Color("162349")
	art._ball(Vector3.ZERO, Vector3(0.67, 0.61, 0.59), Color("92bce0"), 16, 10)
	for side: int in [-1, 1]:
		var eye := Vector3(0.245 * side, 0.01, -0.51)
		var tuft := Vector3(side * 0.42, 0.25, -0.14)
		art._rod(tuft, tuft + Vector3(0.3 * side, 0.42, 0.16), 0.22, 0.0, PEARL)
		art._ball(eye, Vector3(0.34, 0.35, 0.19), PEARL, 14)
		art._ring(eye + Vector3.FORWARD * 0.17, Basis.IDENTITY, 0.212, 0.034, GOLD)
		art._ball(eye + Vector3.FORWARD * 0.17, Vector3(0.18, 0.2, 0.085), night, 14)
		art._ball(eye + Vector3(-0.049, 0.074, -0.25), Vector3.ONE * 0.054, Color.WHITE)
	art._rod(Vector3(0, -0.11, -0.63), Vector3(0, -0.31, -0.84), 0.135, 0.014, GOLD)
	art._rod(Vector3.UP * 0.41, Vector3.UP * 0.6, 0.4, 0.42, GOLD, 12)
	for i: int in range(8):
		var at: Vector3 = Vector3.FORWARD.rotated(Vector3.UP, i * PI / 4) * 0.38 + Vector3.UP * 0.54
		var tip: Vector3 = at + Vector3.UP * (0.38 if i % 2 == 0 else 0.25)
		art._rod(at, tip, 0.14, 0.016, GOLD)
		art._ball(tip, Vector3.ONE * 0.055, PEARL)
	art._ball(Vector3(0, 0.57, -0.414), Vector3(0.12, 0.15, 0.066), Color("38eaff"))
