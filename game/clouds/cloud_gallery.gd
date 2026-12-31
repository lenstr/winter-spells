class_name CloudGallery
extends CloudOrnaments

## Each gallery has a different craft on display. The player can navigate
## by ceilings, inlaid floors and wall reliefs without opening the map.
enum Motif { KITES, STARS, CLOCK, LEAVES, KEYS, PIPE, SAIL, WINGS, PEARLS }
const SILKS: Array[Color] = [
	Color("d15186"), Color("8545ad"), Color("27849a"),
	Color("209b73"), Color("156cab"), Color("c06546"),
	Color("55509f"), Color("996134"), Color("0d9589")
]
const NAMES: Array[String] = [
	"Галерея змеев", "Звёздный коридор", "Галерея часов",
	"Зимний сад", "Зал золотых ключей", "Органный зал",
	"Зал парусов", "Галерея крыльев", "Грот жемчуга"
]


static func region(at: Vector3) -> int:
	var wing: int = 0 if at.x < -33 else 2 if at.x > 33 else 1
	var band: int = 0 if at.z > -76 else 2 if at.z < -126 else 1
	return band * 3 + wing


func decorate(parent: Node3D, walls: Array[Transform3D]) -> void:
	for id: int in range(SILKS.size()):
		var carvings: Array[Transform3D] = []
		for i: int in range(walls.size()):
			var pose: Transform3D = walls[i]
			if region(pose.origin) != id:
				continue
			# Keep some of the windows open. The opposite face has its own
			# relief, so turning around can reveal a new landmark.
			var count: int = 2 if i % 4 == 0 else 1
			for side: int in range(count):
				var flip := Basis(Vector3.UP, PI if (side + i) % 2 else 0.0)
				carvings.append(Transform3D(pose.basis * flip, pose.origin))
		if carvings:
			var group: MultiMeshInstance3D = repeat("relief%d" % id, _relief.bind(id), carvings)
			group.visibility_range_end = 107
			parent.add_child(group)
	# A suspended armillary sphere in each of the three post galleries.
	var rings: Array[Transform3D] = []
	for i: int in range(3):
		rings.append(Transform3D(Basis.IDENTITY, CloudPalace.TREASURES[i]))
	parent.add_child(repeat("armillary", _armillary, rings))


func _relief(id: int) -> void:
	var cloth: Color = SILKS[id]
	var at := Vector3(0, 3.78, 0.61)
	var width := Vector3.RIGHT * 2.21
	var high := at + Vector3.UP * 2.54
	var low := at + Vector3.DOWN * 1.91
	var tip := low + Vector3.DOWN * 1.13
	_quad(high - width, high + width, low + width, low - width, cloth)
	_face(low - width, low + width, tip, cloth)
	_rod(high - width * 1.19, high + width * 1.19, 0.09, 0.13, GOLD, 5)
	for side: int in [-1, 1]:
		_rod(high + width * side, low + width * side, 0.064, 0.062, GOLD, 4)
		_rod(low + width * side, tip, 0.075, 0.12, GOLD, 4)
	at.z += 0.05
	var up := Vector3.UP
	var right := Vector3.RIGHT
	match id:
		Motif.KITES:
			_quad(at - right * 1.47, at + up * 1.91, at + right * 1.47, at - up * 1.57, SUNLIGHT)
			_spark(at + Vector3.BACK * 0.06, 1.37, AZURE, 4)
			for i: int in range(3):
				var point := at - up * (1.72 + i * 0.38)
				_face(point, point + Vector3(-0.49, 0.19, 0), point + Vector3(-0.49, -0.19, 0), MILK)
				_face(point, point + Vector3(0.49, 0.19, 0), point + Vector3(0.49, -0.19, 0), MILK)
		Motif.STARS:
			_spark(at, 1.98, SUNLIGHT, 8)
			for i: int in range(4):
				var corner := Vector3(1.51, 1.51, 0).rotated(Vector3.BACK, i * PI / 2)
				_spark(at + corner, 0.38, FROST, 4)
		Motif.CLOCK:
			_circle(at, 1.84, 0.136, SUNLIGHT, true)
			for i: int in range(12):
				var hand := up.rotated(Vector3.BACK, i * TAU / 12)
				_rod(at + hand * 1.33, at + hand * 1.58, 0.07, 0.07, MILK, 4)
			_rod(at, at + Vector3(-1, 0.35, 0), 0.17, 0.02, GOLD, 4)
			_rod(at, at + Vector3(0.63, 1.32, 0), 0.17, 0.02, GOLD, 4)
		Motif.LEAVES:
			_rod(at - up * 2, at + up * 1.65, 0.16, 0.08, GOLD, 4)
			for i: int in range(6):
				var root := at - up * (1.74 - 0.51 * i)
				var leaf := Vector3(1.6 if i % 2 else -1.6, 1.18, 0)
				_leaf(root, root + leaf, up * 0.47, Vector3.BACK * 0.1, SUNLIGHT if i % 2 else FROST)
		Motif.KEYS:
			_circle(at + up, 0.91, 0.23, SUNLIGHT, true)
			_rod(at + up * 0.21, at - up * 1.98, 0.22, 0.19, GOLD, 6)
			for i: int in range(2):
				var tooth := at - up * (1 + 0.68 * i)
				_rod(tooth, tooth + right * 1.01, 0.24, 0.24, SUNLIGHT, 4)
		Motif.PIPE:
			for i: int in range(-3, 4):
				var base := at + Vector3(0.45 * i, -1.72, 0)
				var top := base + up * (3.77 - 0.61 * absf(i))
				_rod(base, top, 0.19, 0.17, GOLD, 5)
				_rod(top, top + up * 0.24, 0.22, 0.22, SUNLIGHT, 5)
		Motif.SAIL:
			_face(at - right * 1.81, at + right * 1.81, at - up * 1.44, SUNLIGHT)
			_face(at + up * 2.08, at + up * 0.21, at + Vector3(-1.5, 0.21, 0), MILK)
			_face(at + up * 1.51, at + Vector3(1.28, 0.21, 0), at + Vector3(0.15, 0.21, 0), WATER)
		Motif.WINGS:
			for side: int in [-1, 1]:
				for i: int in range(5):
					var root := at - up * (i * 0.38)
					var wing := root + Vector3(side * (1.91 - 0.18 * i), 1.77 - 0.27 * i, 0)
					_leaf(root, wing, up * 0.36, Vector3.BACK * 0.12, FROST if i else SUNLIGHT)
		Motif.PEARLS:
			var foot := at - up * 1.52
			for i: int in range(-4, 5):
				var shell: Vector3 = up.rotated(Vector3.BACK, i * 0.31) * 2.61
				_rod(foot, foot + shell, 0.04, 0.43, SHELL if i % 2 else GOLD, 4)
			_ball(at + Vector3(0, 0.04, 0.24), Vector3.ONE * 0.73, MILK, 7, 4)


func _armillary() -> void:
	var hub := Vector3.UP * 5.94
	_rod(hub, Vector3.UP * 8.44, 0.07, 0.2, GOLD, 5)
	_ball(hub, Vector3.ONE * 0.59, WATER, 8, 5)
	for i: int in range(3):
		var radius: float = 1.06 + i * 0.38
		var axis := Vector3.BACK.rotated(Vector3.RIGHT, i * PI / 3)
		var prev := hub + Vector3.UP * radius
		for j: int in range(1, 25):
			var next := hub + Vector3.UP.rotated(axis, j * TAU / 24) * radius
			_rod(prev, next, 0.049, 0.049, SUNLIGHT if i == 1 else GOLD, 4)
			if j == 6 or j == 18:
				_ball(next, Vector3.ONE * 0.24, SHELL if i % 2 else ICE, 6, 4)
			prev = next
	_circle(Vector3.UP * 0.033, 3.64, 0.12, GOLD)
	_circle(Vector3.UP * 0.034, 3.18, 0.12, AZURE)
