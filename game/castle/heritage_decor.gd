class_name HeritageDecor
extends Node3D

## A sector's local axes follow its authored doors and furnishings. Build
## the brasswork only when a pupil reaches that sector. Both views reuse
## the same meshes, but have their own clock and visibility.
const GALLERY: Array[String] = ["floor0", "floor14", "main_stairs"]
const TOWERS: Array[String] = ["hall", "bells", "stars"]
const SUBJECTS: Dictionary[String, String] = {
	"class0": "garden",
	"class1": "quill",
	"class2": "orbit",
	"class3": "kite",
	"class18": "owl",
	"class19": "shield",
	"class20": "moon",
	"class21": "flask",
}
const STEADY: int = 0
const SWAY: int = 1
const FLY: int = 2
const SPIN: int = 3

static var _models: Dictionary[String, ArrayMesh] = {}
var _stage: Stage
var _key: String
var _previous: Vector3 = Vector3.INF
var _room: SchoolSector
var _motion: Array[Mobile] = []
var _finish: StandardMaterial3D


class Mobile:
	var node: MeshInstance3D
	var anchor: Vector3
	var turn: Basis
	var phase: float
	var movement: int

	func animate(time: float) -> void:
		var beat: float = time + phase
		match movement:
			SWAY:
				node.basis = turn * Basis(Vector3.FORWARD, 0.075 * sin(beat * 1.4))
			FLY:
				node.position = anchor + turn * Vector3(
					0.33 * sin(beat * 0.92), 0.16 * sin(beat * 1.58), 0.17 * cos(beat)
				)
				node.basis = turn * Basis(Vector3.BACK, 0.19 * cos(beat * 1.9))
			SPIN:
				node.basis = turn * Basis(Vector3.UP, beat * 0.21)


func setup(stage: Stage) -> void:
	_stage = stage
	name = "HeritageDecor"
	hide()


func _process(_delta: float) -> void:
	var hero: Traveller = _stage.traveller
	if hero.hero.global_position.distance_squared_to(_previous) > 0.08:
		_previous = hero.hero.global_position
		var place: String = ""
		if hero.paths == _stage.context.paths:
			place = hero.paths.zone(hero.point, hero.secret_mask)
		if place in GALLERY:
			place = "gallery"
		if place != _key:
			_enter(place)
	if not _room:
		return
	visible = _room.is_visible_in_tree() and not _stage.flight.active and not _stage.depths.active
	if visible:
		for item: Mobile in _motion:
			item.animate(_stage.time)


func _enter(place: String) -> void:
	_key = place
	_room = null
	hide()
	_motion.clear()
	for node: Node in get_children():
		remove_child(node)
		node.queue_free()
	if place.is_empty():
		return
	var campus: Campus = _stage.court if place in TOWERS else _stage.academy
	_room = campus.sector(place)
	if not _room:
		return
	global_transform = _room.global_transform
	if SUBJECTS.has(place):
		_classroom(SUBJECTS[place])
	elif place in TOWERS:
		_rotunda(place)
	elif place.begins_with("keep_"):
		_keep(place)
	else:
		_upper(place)


func _mount(
	design: String,
	point: Vector3,
	size: float = 1.0,
	yaw: float = 0.0,
	movement: int = STEADY
) -> void:
	if not _models.has(design):
		var smith: Goldsmith = Goldsmith.new()
		_models[design] = smith.cast_piece(design)
	if not _finish:
		_finish = FacetModel.paint() as StandardMaterial3D
		_finish.roughness = 0.34
		_finish.metallic = 0.18
	var piece: MeshInstance3D = MeshInstance3D.new()
	piece.name = design.capitalize()
	piece.mesh = _models[design]
	piece.material_override = _finish
	piece.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	piece.layers = PlanarReflection.INTERIOR
	piece.visibility_range_begin = 2.3
	piece.transform = Transform3D(Basis(Vector3.UP, yaw).scaled(Vector3.ONE * size), point)
	add_child(piece)
	if movement == STEADY:
		return
	var item: Mobile = Mobile.new()
	item.node = piece
	item.anchor = point
	item.turn = piece.basis
	item.phase = _motion.size() * 2.4
	item.movement = movement
	_motion.append(item)


func _classroom(art: String) -> void:
	match art:
		"garden", "quill", "orbit", "kite":
			for side: int in [-1, 1]:
				_mount("garland", Vector3(3.21 * side, 4.65, -11.55), 0.87)
				_mount(art, Vector3(3.17 * side, 4.29, -11.28), 0.77, -0.17 * side, SWAY)
				_mount(art, Vector3(3.12 * side, 3.84, -7.65), 0.55, -0.55 * side, FLY)
		"owl", "shield":
			_mount("garland", Vector3(0, 5.3, -12.58), 1.41)
			_mount(art, Vector3(0, 4.78, -12.22), 1.18, 0, SWAY)
			for side: int in [-1, 1]:
				_mount(art, Vector3(3.86 * side, 3.93, -8.13), 0.71, -0.59 * side, FLY)
		"moon":
			_mount("stars", Vector3(0, 4.48, 0), 0.72, 0, SPIN)
			_mount(art, Vector3(0, 4.11, -5.43), 1.32, 0, SWAY)
		"flask":
			for side: int in [-1, 1]:
				_mount("flask", Vector3(1.63 + 1.03 * side, 3.1, -9.93), 0.83, 0, FLY)
			_mount("garland", Vector3(1.63, 3.7, -10.41), 1.22)
			_mount("moon", Vector3(-2.39, 3.38, -10.6), 0.98, 0, SWAY)


func _rotunda(place: String) -> void:
	match place:
		"hall":
			_mount("library", Vector3.UP * 5.61, 1.0, 0, SPIN)
			for side: int in [-1, 1]:
				_mount("owl", Vector3(3.9 * side, 4.73, -7.68), 1.16, -0.42 * side, SWAY)
		"stars":
			_mount("stars", Vector3.UP * 4.92, 1.13, 0, SPIN)
			for side: int in [-1, 1]:
				_mount("moon", Vector3(side * 5.66, 3.87, -4.81), 1.3, -0.72 * side, SWAY)
		"bells":
			_mount("song", Vector3.UP * 4.47, 1.04, 0, SPIN)
			for side: int in [-1, 1]:
				_mount("lyre", Vector3(side * 4.76, 3.82, -4), 1.02, -0.52 * side, SWAY)


func _keep(place: String) -> void:
	match place:
		"keep_east", "keep_west":
			var east: bool = place == "keep_east"
			var side: int = 1 if east else -1
			for floor_index: int in range(4):
				var height: float = floor_index * 5.0 - 2.46
				for corner: int in [-1, 1]:
					var anchor: Vector3 = Vector3(4.22 * side, height, 4.52 * corner)
					_mount("glass" if east else "compass", anchor, 1.57, -PI / 3 * side, SWAY)
		"keep_centre":
			for floor_index: int in range(4):
				var height: float = floor_index * 5.0 - 4.65
				for side: int in [-1, 1]:
					_mount("glass", Vector3(1.89 * side, height, -5.43), 0.98, 0, SWAY)
		"keep_parlour":
			_mount("garland", Vector3(0, 1.06, 0), 1.94, PI)
			for i: int in range(3):
				_mount("kite", Vector3(i * 2.68 - 2.68, 0.87, 0.35), 0.83, PI, SWAY)


func _upper(place: String) -> void:
	match place:
		"gallery":
			for step: Vector3 in [Vector3(0, 4.13, -3.1), Vector3(0, 9.16, -19.2), Vector3(0, 14.08, -33.7)]:
				_mount("garland", step)
				for side: int in [-1, 1]:
					_mount("compass", step + Vector3(1.63 * side, -0.27, 0.1), 0.62, 0, SWAY)
		"atrium":
			_mount("stars", Vector3.UP * 4.62, 0.92, 0, SPIN)
			for side: int in [-1, 1]:
				_mount("orbit", Vector3(5.12 * side, 4.56, -5.5), 1.21, -0.47 * side, FLY)
		"aurora":
			_mount("aurora", Vector3.UP * 6.01, 1.18, 0, SPIN)
			for side: int in [-1, 1]:
				_mount("moon", Vector3(4.4 * side, 4.21, -6.87), 1.17, -0.36 * side, SWAY)
		"class4":
			for side: int in [-1, 1]:
				_mount("garden", Vector3(3.31 * side, 4.38, -3.66), 1.02, -0.49 * side, SWAY)
			_mount("butterflies", Vector3.UP * 5.08, 0.89, 0, SPIN)
		"spiral":
			_mount("stars", Vector3.UP * 9.1, 1.52, 0, SPIN)


## Carved page edges, hammered foil and folded enamel all share one
## vertex-colour surface. This keeps a complete orbit to a single draw.
class Goldsmith extends FacetModel:
	const CREAM: Color = Color("fff3ca")
	const PALE: Color = Color("ffd87c")
	const WINE: Color = Color("a52442")
	const TEAL: Color = Color("108b81")
	const BLUE: Color = Color("214377")
	const PLUM: Color = Color("6c285f")
	const VIOLET: Color = Color("9781eb")

	func cast_piece(design: String) -> ArrayMesh:
		tool.begin(Mesh.PRIMITIVE_TRIANGLES)
		match design:
			"garland":
				_garland()
			"garden":
				_blossom()
			"quill":
				_quills()
			"orbit":
				_planet()
			"kite":
				_kite()
			"owl":
				_owl()
			"shield":
				_shield()
			"moon":
				_crescent()
			"flask":
				_bottle()
			"glass":
				_hourglass()
			"lyre":
				_lyre()
			"compass":
				_compass()
			_:
				_orbit(design)
		tool.generate_normals()
		return tool.commit()

	func _band(center: Vector3, radius: float, width: float, orientation: Basis, tint: Color, corners: int = 20) -> void:
		var axis: Vector3 = orientation.x * radius
		for i: int in range(corners):
			var next: Vector3 = axis.rotated(orientation.z, TAU / corners)
			_quad(center + axis, center + next, center + next * (1 - width), center + axis * (1 - width), tint)
			axis = next

	func _star(center: Vector3, size: float, tone: Color, count: int = 4) -> void:
		var axis: Vector3 = Vector3.UP * size
		for i: int in range(count):
			var half: Vector3 = axis.rotated(Vector3.BACK, PI / count) * 0.36
			var next: Vector3 = axis.rotated(Vector3.BACK, TAU / count)
			var crown: Vector3 = center + Vector3.BACK * size * 0.36
			_face(center + axis, center + half, crown, tone)
			_face(center + half, center + next, crown, tone.lerp(BRASS, 0.42))
			axis = next

	func _garland() -> void:
		for side: int in [-1, 1]:
			var last: Vector3 = Vector3.ZERO
			for i: int in range(1, 10):
				var t: float = i / 9.0
				var next: Vector3 = Vector3(side * 2.06 * t, 0.12 - 0.42 * sin(PI * t + 0.29), 0)
				_rod(last, next, 0.029, 0.029, PALE, 4)
				var drop: float = 0.17 + 0.13 * sin(t * PI)
				var end: Vector3 = next - Vector3.UP * drop
				_rod(next, end, 0.011, 0.011, BRASS, 3)
				_star(end, 0.103 if i % 2 else 0.06, CREAM if i % 2 else GOLD)
				last = next

	func _blossom() -> void:
		for i: int in range(10):
			var axis: Basis = Basis(Vector3.BACK, i * PI / 5)
			_leaf(Vector3.ZERO, axis.y * 0.96, axis.x * 0.18, Vector3.BACK * 0.16, MOSS if i % 2 else TEAL)
			_leaf(Vector3.ZERO, axis.y * 0.64, axis.x * 0.23, Vector3.BACK * 0.28, SHELL if i % 2 else WINE)
		_ball(Vector3.BACK * 0.18, Vector3.ONE * 0.22, PALE, 8, 4)
		_band(Vector3.ZERO, 0.75, 0.049, Basis.IDENTITY, GOLD)

	func _quills() -> void:
		for side: int in [-1, 1]:
			var top: Vector3 = Vector3(0.82 * side, 0.7, 0)
			var root: Vector3 = Vector3(-0.49 * side, -0.57, 0)
			_rod(root, top, 0.026, 0.012, BRASS, 5)
			for i: int in range(8):
				var at: Vector3 = root.lerp(top, 0.32 + i * 0.08)
				var width: float = 0.34 - i * 0.024
				for dir: int in [-1, 1]:
					var tip: Vector3 = at + Vector3(0.31 + dir * width, 0.31 - dir * width, 0) * Vector3(side, 1, 1)
					_leaf(at, tip, Vector3(side, 1, 0) * 0.074, Vector3.BACK * 0.03, CREAM if dir == 1 else GOLD)
		_star(Vector3.BACK * 0.18, 0.28, PALE, 5)

	func _planet() -> void:
		_ball(Vector3.ZERO, Vector3.ONE * 0.4, BLUE, 10, 5)
		for index: int in range(3):
			var frame: Basis = Basis(Vector3.BACK, 0.38) * Basis(Vector3.RIGHT, 1.33)
			_band(Vector3.ZERO, 0.58 + index * 0.125, 0.14, frame, PALE if index == 1 else GOLD)
		_star(Vector3(0.5, 0.51, 0), 0.17, CREAM)
		_star(Vector3(-0.55, -0.46, 0), 0.11, CREAM)

	func _kite() -> void:
		var top: Vector3 = Vector3.UP * 0.73
		var foot: Vector3 = Vector3.DOWN * 0.45
		var ridge: Vector3 = Vector3(0, 0.22, 0.23)
		for side: int in [-1, 1]:
			var corner: Vector3 = Vector3(side * 0.57, 0.22, 0)
			_face(top, ridge, corner, TEAL)
			_face(foot, ridge, corner, GOLD if side == 1 else WINE)
			_rod(top, corner, 0.025, 0.024, PALE, 4)
			_rod(corner, foot, 0.026, 0.022, PALE, 4)
			var end: Vector3 = Vector3(0.32 * side, -0.95, 0.1)
			_leaf(foot, end, Vector3.RIGHT * 0.11, Vector3.BACK * 0.12, SHELL)
		_star(ridge, 0.15, CREAM)

	func _owl() -> void:
		_ball(Vector3.ZERO, Vector3(0.44, 0.51, 0.26), BRASS, 9, 5)
		for side: int in [-1, 1]:
			for i: int in range(5):
				var stem: Vector3 = Vector3(0.26 * side, 0.2, 0.04)
				var tip: Vector3 = Vector3((1.04 - 0.09 * i) * side, 0.51 - i * 0.22, 0.1)
				_leaf(stem, tip, Vector3.UP * 0.14, Vector3.BACK * 0.09, GOLD if i % 2 else CREAM)
			var eye: Vector3 = Vector3(0.19 * side, 0.19, 0.23)
			_ball(eye, Vector3.ONE * 0.169, CREAM, 7, 4)
			_ball(eye + Vector3.BACK * 0.099, Vector3.ONE * 0.089, BLUE, 7, 4)
			_leaf(eye, eye + Vector3(side * 0.27, 0.48, 0), Vector3.RIGHT * 0.17, Vector3.BACK * 0.07, BRASS)
		_leaf(Vector3(0, 0.16, 0.38), Vector3(0, -0.1, 0.34), Vector3.RIGHT * 0.14, Vector3.BACK * 0.08, PALE)

	func _shield() -> void:
		var crest: PackedVector3Array = [
			Vector3(0, 0.69, 0), Vector3(0.51, 0.47, 0), Vector3(0.46, -0.31, 0),
			Vector3(0, -0.74, 0), Vector3(-0.46, -0.31, 0), Vector3(-0.51, 0.47, 0),
		]
		for i: int in range(6):
			var p: Vector3 = crest[i]
			var q: Vector3 = crest[(i + 1) % 6]
			_face(p, q, Vector3.BACK * 0.14, WINE if i % 2 else PLUM)
			_rod(p, q, 0.043, 0.043, GOLD, 5)
		_star(Vector3.BACK * 0.16, 0.34, PALE, 6)

	func _crescent() -> void:
		var previous: Vector3 = Vector3(-0.32, 0.62, 0)
		for i: int in range(1, 17):
			var phi: float = lerpf(2.04, TAU - 2.04, i / 16.0)
			var next: Vector3 = Vector3(cos(phi), sin(phi), 0) * 0.7
			_rod(previous, next, 0.18 * sin(PI * (i - 1) / 16), 0.18 * sin(PI * i / 16), PALE, 6)
			previous = next
		_star(Vector3(0.11, 0.15, 0), 0.36, GOLD)
		_star(Vector3(0.48, -0.34, 0), 0.14, CREAM)

	func _bottle() -> void:
		_rod(Vector3.DOWN * 0.44, Vector3.UP * 0.14, 0.45, 0.134, TEAL, 11)
		_rod(Vector3.UP * 0.14, Vector3.UP * 0.44, 0.134, 0.134, ICE, 8)
		_rod(Vector3.UP * 0.39, Vector3.UP * 0.52, 0.2, 0.2, GOLD, 9)
		_rod(Vector3.DOWN * 0.52, Vector3.DOWN * 0.42, 0.39, 0.46, GOLD, 11)
		_star(Vector3(0, -0.19, 0.36), 0.18, CREAM)
		for i: int in range(4):
			var point: Vector3 = Vector3(0.15 * cos(i * 3.9), 0.65 + 0.16 * i, 0)
			_ball(point, Vector3.ONE * (0.036 + i * 0.012), MOSS, 6, 3)

	func _hourglass() -> void:
		for side: int in [-1, 1]:
			_rod(Vector3.ZERO, Vector3.UP * 0.46 * side, 0.056, 0.31, ICE, 8)
			_rod(Vector3.UP * 0.46 * side, Vector3.UP * 0.56 * side, 0.41, 0.39, GOLD, 9)
			var at: Vector3 = Vector3.RIGHT * side * 0.33
			_rod(at - Vector3.UP * 0.54, at + Vector3.UP * 0.54, 0.035, 0.035, BRASS)
		_star(Vector3(0, -0.28, 0.22), 0.14, PALE)

	func _lyre() -> void:
		for side: int in [-1, 1]:
			var a: Vector3 = Vector3.RIGHT * 0.58 * side
			_rod(Vector3.DOWN * 0.53, a, 0.088, 0.063, BRASS)
			_rod(a, a + Vector3(-0.16 * side, 0.59, 0), 0.063, 0.042, GOLD)
		_rod(Vector3(-0.5, 0.41, 0), Vector3(0.5, 0.41, 0), 0.04, 0.04, BRASS)
		for i: int in range(-2, 3):
			var x: float = i * 0.13
			_rod(Vector3(x, absf(x) - 0.51, 0), Vector3(x, 0.41, 0), 0.011, 0.011, PALE, 4)

	func _compass() -> void:
		_band(Vector3.ZERO, 0.6, 0.11, Basis.IDENTITY, BRASS)
		_band(Vector3.ZERO, 0.51, 0.044, Basis.IDENTITY, PALE)
		_star(Vector3.ZERO, 0.72, GOLD, 8)
		_leaf(Vector3(-0.21, -0.29, 0.26), Vector3(0.37, 0.53, 0.26), Vector3.RIGHT * 0.13, Vector3.BACK * 0.09, WINE)

	func _orbit(design: String) -> void:
		var radius: float = 4.41
		var plane: Basis = Basis(Vector3.RIGHT, PI / 2)
		if design == "library":
			radius = 5.49
		_band(Vector3.ZERO, radius, 0.022, plane, BRASS, 40)
		for i: int in range(12):
			var turn: Basis = Basis(Vector3.UP, TAU * i / 12)
			var anchor: Vector3 = turn.z * radius
			var drop: float = 0.57 + 0.33 * cos(3.8 * i)
			var end: Vector3 = anchor - Vector3.UP * drop
			if design == "library":
				_book(end, turn, i)
				continue
			_rod(anchor, end, 0.014, 0.014, BRASS, 4)
			match design:
				"aurora":
					var crystal: Color = [TEAL, ICE, VIOLET][i % 3]
					_rod(end, end - Vector3.UP * 0.65, 0.19, 0, crystal, 6)
				"stars":
					_star(end, 0.29 if i % 2 == 0 else 0.18, PALE, 5)
					_ball(end, Vector3.ONE * 0.1, CREAM, 6, 3)
				"song":
					var stem: Vector3 = end + turn.x * 0.26
					_ball(end, Vector3(0.14, 0.09, 0.12), GOLD, 6, 3)
					_rod(end, end + Vector3.UP * 0.4, 0.027, 0.027, PALE, 4)
					_leaf(end + Vector3.UP * 0.4, stem + Vector3.UP * 0.19, Vector3.UP * 0.11, turn.z * 0.07, PALE)
				"butterflies":
					for side: int in [-1, 1]:
						var tip: Vector3 = end + turn.x * 0.51 * side + Vector3.UP * 0.21
						_leaf(end, tip, Vector3.UP * 0.23, turn.z * 0.16, VIOLET if side == 1 else SHELL)

	func _book(center: Vector3, turn: Basis, i: int) -> void:
		var ink: Color = [WINE, BLUE, TEAL][i % 3]
		for side: int in [-1, 1]:
			var tip: Vector3 = turn.x * 0.49 * side + Vector3.UP * 0.18
			var depth: Vector3 = (Vector3.UP * 0.68 - turn.z * 0.73) * 0.38
			_quad(center - depth, center + depth, center + depth + tip, center - depth + tip, ink)
			var page: Vector3 = center + Vector3.UP * 0.045
			_quad(page - depth * 0.9, page + depth * 0.9, page + depth * 0.9 + tip * 0.9, page - depth * 0.9 + tip * 0.9, CREAM)
			var bookmark: Vector3 = center + tip * 0.6
			_rod(bookmark - depth, bookmark + depth, 0.016, 0.016, GOLD, 4)
