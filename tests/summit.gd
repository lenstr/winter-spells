extends SceneTree

## The upper floors, the tower and the cellar without a picture. Every way
## to a class stays free of seals, and no hidden floor lies under a new room.
const CLASSES: Dictionary[int, String] = {
	18: "class18", 19: "class19", 20: "class20", 21: "class21"
}
## Height of the floor in the world.
const LEVELS: Dictionary[String, float] = {
	"atrium": 14, "aurora": 19, "class18": 19, "class19": 19, "class20": 24, "class21": 0.1
}
const ROOMS: Array[String] = [
	"atrium",
	"aurora",
	"class18",
	"class19",
	"class20",
	"class21",
	"nook0",
	"nook1",
	"nook2",
	"nook3",
	"spiral",
	"summit_stairs",
	"cellar"
]
const SECTORS: Dictionary[String, Vector3] = {
	"atrium": Vector3(0, 14, -90.96), "aurora": Vector3(0, 19, -120.36)
}
var paths: SchoolPaths
var failures: int = 0
var ways: Array[PackedVector2Array] = []


func _expect(ok: bool, text: String) -> void:
	if not ok:
		failures += 1
		print("FAIL ", text)


func _initialize() -> void:
	var started: int = Time.get_ticks_msec()
	paths = SchoolPaths.new()
	_routes()
	_alone()
	_seals()
	print("Upper floors, failed ", failures, ", ", Time.get_ticks_msec() - started, " ms")
	quit(1 if failures else 0)


func _place(index: int) -> Vector2:
	return SchoolPaths.flat(School.point(paths.stop(index)))


func _routes() -> void:
	var ends: Dictionary[String, Vector2] = {
		"hall": SchoolPaths.flat(School.point(paths.site("hall"))), "garden": _place(4)
	}
	for index: int in CLASSES:
		var goal: Vector2 = _place(index)
		var name: String = CLASSES[index]
		_expect(paths.zone(goal) == name, "stop inside " + name)
		_expect(absf(paths.height(goal) - LEVELS[name]) < 0.2, "%s floor %.2f" % [name, paths.height(goal)])
		ends[name] = goal
	for first: String in ends:
		for second: String in ends:
			if first == second:
				continue
			var way: PackedVector2Array = paths.route(ends[first], ends[second])
			var label: String = first + " to " + second
			if way.is_empty() or way[-1].distance_to(ends[second]) > 0.001:
				_expect(false, "route " + label)
				continue
			way.insert(0, ends[first])
			_climb(way, label)
			ways.append(way)


## No step of a route may be taller than a stair.
func _climb(way: PackedVector2Array, label: String) -> void:
	for i: int in range(1, way.size()):
		_expect(paths.clear_segment(way[i - 1], way[i]), "clear " + label)
		var count: int = ceili(way[i - 1].distance_to(way[i]) / 0.25)
		var last: float = paths.height(way[i - 1])
		for j: int in range(1, count + 1):
			var level: float = paths.height(way[i - 1].lerp(way[i], float(j) / count))
			if absf(level - last) > 0.45:
				_expect(false, "%s jumps %.2f at %s" % [label, level - last, way[i]])
				return
			last = level


## Outside the keep each point has one floor, also behind the house doors.
func _alone() -> void:
	var masks: Dictionary[int, bool] = {}
	var found: Dictionary[String, int] = {}
	for tile: SceneLayout.Shape in paths.layout._shapes:
		masks[tile.required_mask] = true
	for x: int in range(-60, 34):
		for z: int in range(-156, -30):
			var at: Vector2 = Vector2(x + 0.31, z + 0.27)
			var name: String = paths.zone(at)
			if name not in ROOMS:
				continue
			found[name] = found.get(name, 0) + 1
			for mask: int in masks:
				if paths.zone(at, mask) != name:
					_expect(false, "%s hides under mask %d at %s" % [name, mask, at])
					return
	for name: String in ROOMS:
		_expect(found.has(name) and found[name] > 3, "floor of " + name)


func _seals() -> void:
	var spells: Array[String] = []
	for key: String in SECTORS:
		var scene: Node3D = (load("res://game/rooms/%s.tscn" % key) as PackedScene).instantiate()
		var group: Node = scene.get_node("Seals")
		for seal: SpellSeal in group.get_children():
			spells.append(seal.spell)
			var pose: Transform3D = seal.transform.translated(SECTORS[key])
			var front: Vector2 = SchoolPaths.flat(pose * Vector3(0, 0, 1.6))
			var back: Vector2 = SchoolPaths.flat(pose * Vector3(0, 0, -1.6))
			_expect(paths.zone(front) == key, seal.spell + " seal faces the hall")
			_expect(paths.zone(back).begins_with("nook"), seal.spell + " seal closes a side room")
			_expect(paths.clear_segment(front, back), seal.spell + " arch has no wall in it")
			_expect(
				absf(paths.height(front) - pose.origin.y) < 0.05, seal.spell + " seal on the floor"
			)
			for s: int in [-1, 1]:
				var side: Vector2 = SchoolPaths.flat(pose * Vector3(s * (seal.opening * 0.5 + 0.12), 0, 0))
				_expect(not paths.can_step(side), seal.spell + " seal leaves no gap")
			var from: Vector2 = SchoolPaths.flat(pose * Vector3(-seal.opening, 0, 0))
			var to: Vector2 = SchoolPaths.flat(pose * Vector3(seal.opening, 0, 0))
			for way: PackedVector2Array in ways:
				for i: int in range(1, way.size()):
					if Geometry2D.segment_intersects_segment(way[i - 1], way[i], from, to) != null:
						_expect(false, seal.spell + " seal stands on a required way")
		scene.free()
	spells.sort()
	_expect(spells == ["eagle", "mouse", "shield", "vision"], "four different seals")
