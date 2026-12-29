extends SceneTree

## The village has to stay open on every side. A home that cannot be entered,
## a resident behind the furniture or a wall across the lane fails here.
const HOMES: Array[String] = [
	"tea", "stargazer", "snail", "nautilus", "boat", "workshop", "garden", "bell"
]
var failures: int = 0
var paths: SchoolPaths


func _initialize() -> void:
	call_deferred("_test")


func _expect(condition: bool, label: String) -> void:
	if not condition:
		print("FAIL ", label)
		failures += 1


func _walk(a: Vector2, b: Vector2, label: String) -> void:
	var path: PackedVector2Array = paths.route(a, b, 1)
	_expect(path.size() > 0, "route " + label)
	for point: Vector2 in path:
		_expect(paths.clear_segment(a, point, 1), "solid route %s at %s" % [label, point])
		a = point


func _place(key: String) -> Vector2:
	return SchoolPaths.flat(School.point(paths.waypoints[key]))


## A free spot from which the visitor can reach and also see the target.
func _beside(from: Vector2, at: Vector3, reach: float) -> Vector2:
	var middle: Vector2 = SchoolPaths.flat(at)
	var zone: String = paths.zone(middle)
	for step: int in range(3, 12):
		var gap: float = step * 0.25
		if gap > reach:
			break
		for i: int in range(24):
			var spot: Vector2 = middle + Vector2.from_angle(i * TAU / 24) * gap
			if paths.zone(spot) != zone or not paths.can_step(spot, 1):
				continue
			var eye: Vector3 = paths.ground(spot, 1) + Vector3.UP * 1.4
			# The target may carry a solid base of its own.
			var face: Vector3 = Vector3(at.x, eye.y, at.z).move_toward(eye, 0.6)
			if paths.layout.crosses(eye, face, SceneLayout.LENS, 1):
				continue
			if not paths.route(from, spot, 1).is_empty():
				return spot
	return Vector2.INF


func _test() -> void:
	var level: Campus = preload("res://game/scenes/depths.tscn").instantiate() as Campus
	level.position = Vector3.ZERO
	root.add_child(level)
	paths = SchoolPaths.new(null, null, level, 0.5)
	paths.prepare()
	var landing: Vector2 = _place("landing")
	for key: String in HOMES:
		var seat: Vector2 = _place(key)
		_expect(paths.zone(seat) == key, "home and its waypoint share a name " + key)
		_walk(landing, seat, "from the landing to " + key)
		_walk(seat, _place("steps"), "from %s to the palace" % key)
		_walk(seat, landing, "from %s to the landing" % key)
	for i: int in range(HOMES.size()):
		_walk(_place(HOMES[i]), _place(HOMES[(i + 1) % HOMES.size()]), "next door " + HOMES[i])
	var people: Array[VillageResident] = []
	var houses: Array[ReefHome] = []
	for node: Node in level.find_children("*", "", true, false):
		if node is VillageResident:
			people.append(node as VillageResident)
		elif node is ReefHome:
			houses.append(node as ReefHome)
	_expect(people.size() == 11 and houses.size() == 6, "eleven villagers and six new homes")
	_scenery(level, landing)
	_residents(people, landing)
	_homes(houses)
	_schools(level, houses)
	level.free()
	print("Village failures ", failures)
	quit(failures)


func _scenery(level: Campus, landing: Vector2) -> void:
	var lamps: Array[int] = []
	var paper: Array[int] = []
	var fits: int = 0
	var hides: int = 0
	for node: Node in level.find_children("*", "", true, false):
		var spatial: Node3D = node as Node3D
		if node is ReefLantern:
			var lamp: ReefLantern = node
			_expect(lamp.fixtures.size() == 1, "lamp fixture " + str(lamp.name))
			if lamp.swinging:
				var path: Vector3 = paths.ground(SchoolPaths.flat(lamp.global_position), 1)
				var tassel: float = lamp.global_position.y - 0.6
				_expect(tassel > path.y + DiveLens.MAX_EYE_HEIGHT, "paper lantern clears the lens")
				paper.append(lamp.index)
				continue
			lamps.append(lamp.index)
			_visit(landing, spatial, 4.5)
		elif node is HidingPlace:
			var place: HidingPlace = node
			hides += 1
			_expect(place.riddle.length() > 10, "riddle " + str(place.name))
			_visit(landing, spatial, 1.8)
		elif node is ShellStand:
			var stand: ShellStand = node
			fits += int(stand.suitable)
			_expect(stand.suitable or stand.verdict.length() > 10, "verdict " + stand.shell)
			_visit(landing, spatial, 1.4)
		elif node is WorldAnchor and (node as WorldAnchor).key.begins_with("village_"):
			var spot: WorldAnchor = node
			_expect(spot.caption.length() > 3, "caption " + spot.key)
			_visit(landing, spatial, spot.radius)
	lamps.sort()
	paper.sort()
	_expect(lamps == [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], "ten street lamps in order")
	_expect(paper == [0, 1, 2, 3, 4, 5], "six lights on the garland")
	_expect(fits == 1 and hides >= 6, "one shell fits and enough hiding places")


func _visit(from: Vector2, target: Node3D, reach: float) -> void:
	var spot: Vector2 = _beside(from, target.global_position, reach)
	_expect(spot.is_finite(), "approach to " + str(target.name))
	if spot.is_finite():
		_walk(from, spot, "to " + str(target.name))


func _residents(people: Array[VillageResident], landing: Vector2) -> void:
	var names: Array[String] = []
	for person: VillageResident in people:
		_expect(person.call_name not in names, "unique name " + person.call_name)
		names.append(person.call_name)
		_expect(person.topics.size() == 2 and person.replies.size() == 2, "topics " + person.name)
		_expect(person.home.is_empty() or person.home in HOMES, "home of " + person.name)
		var lines: PackedStringArray = [person.greeting, person.answer]
		lines.append_array(person.replies)
		for line: String in lines:
			_expect(line.length() > 20 and line.length() < 175, "length of a line " + line)
		_expect(person.figure.model.get_bone_count() > 8, "articulated " + person.name)
		_visit(landing, person.figure.model, person.reach - 0.1)
		_routine(person)


## A villager works at each stop, faces a guest and then goes on.
func _routine(person: VillageResident) -> void:
	var home: Vector3 = person.position_now()
	var last: Vector3 = home
	var travelled: float = 0
	for i: int in range(1800):
		person.advance(1.0 / 30, i / 30.0, Vector3(0, 0, 200), 0)
		var now: Vector3 = person.position_now()
		var step: float = now.distance_to(last)
		travelled += step
		if step > 0.07 or not paths.can_step(SchoolPaths.flat(now), 1):
			_expect(false, "free routine %s at %s" % [person.name, now])
			return
		last = now
	_expect(travelled > 5 or person.curve.point_count == 1, "moves about " + person.name)
	var guest: Vector3 = last + Vector3(1.2, 0, 0.9)
	for i: int in range(60):
		person.advance(1.0 / 30, 60 + i / 30.0, guest, 0)
	var ahead: Vector3 = -person.figure.model.global_basis.z.normalized()
	var toward: Vector3 = (guest - person.position_now()) * Vector3(1, 0, 1)
	_expect(ahead.dot(toward.normalized()) > 0.9, "turns to a guest " + person.name)
	person.summon(last + Vector3(0, 0, 3))
	for i: int in range(90):
		person.advance(1.0 / 30, 62 + i / 30.0, Vector3(0, 0, 200), 0)
	_expect(
		person.position_now().distance_to(last + Vector3(0, 0, 3)) < 0.2, "summon " + person.name
	)
	person.release()
	person.go_home()
	_expect(person.position_now().distance_to(home) < 0.01, "back home " + person.name)


func _homes(houses: Array[ReefHome]) -> void:
	for house: ReefHome in houses:
		_expect(house.room != null and not house.room.visible, "unlit far room " + house.key)
		house.approach(house.global_position + Vector3(0, 0, 9))
		_expect(house.room.visible, "room near a visitor " + house.key)
		house.approach(house.global_position + Vector3(0, 0, 60))
		_expect(not house.room.visible, "room is put away " + house.key)


func _schools(level: Campus, houses: Array[ReefHome]) -> void:
	var roofs: Array[Vector4] = []
	for house: ReefHome in houses:
		var at: Vector3 = house.global_position
		roofs.append(Vector4(at.x, at.y + house.roof, at.z, house.girth))
	for node: Node in level.find_children("*", "", true, false):
		if not node is Shoals:
			continue
		var shoals: Shoals = node
		shoals.pass_over(roofs)
		for i: int in range(50):
			shoals.animate(i * 1.7)
			for fish: Vector3 in shoals.positions():
				for roof: Vector4 in roofs:
					var inside: bool = (
						Vector2(fish.x - roof.x, fish.z - roof.z).length() < roof.w - 0.4
						and fish.y < roof.y
					)
					if inside:
						_expect(false, "fish above the roof %s" % fish)
						return
