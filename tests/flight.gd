extends SceneTree

var failures: int = 0


func _expect(condition: bool, label: String) -> void:
	if not condition:
		print("FAIL ", label)
		failures += 1


func _initialize() -> void:
	var paths: SchoolPaths = SchoolPaths.new()
	var old: Vector2 = Vector2(29, 146)
	_expect(not paths.can_step(old), "solid west pole")
	_expect(paths.on_field(old), "pole on field")
	_expect(not paths.landing(old + Vector2.RIGHT * 1.1), "leave room beside hoops")
	_expect(paths.takeoff(SchoolPaths.flat(paths.spawns[0])), "open launch zone")
	_expect(not paths.takeoff(Vector2(-12.2, 0)), "avoid gallery")
	_expect(not paths.landing(Vector2(30, 42)), "no water landing")
	var near: Vector2 = paths.nearest(Vector2.ZERO, 60, true)
	_expect(near.is_finite() and paths.landing(near), "nearest launch strip")
	for heading: float in [0.0, 0.83, 1.4, -1.7, -2.7]:
		var next: Vector2 = paths.dismount(near, heading)
		_expect(paths.can_step(next) and paths.clear_segment(near, next), "walk after dismount")
	_move_field(paths)
	_course()
	print("Flight clearances, moved hoops and stadium, failures ", failures)
	quit(1 if failures else 0)


func _move_field(paths: SchoolPaths) -> void:
	var scene: PackedScene = preload("res://game/places/pitch.tscn")
	var stadium: BroomStadium = scene.instantiate() as BroomStadium
	stadium.position = Vector3(-39, 0, 152)
	stadium.rotation.y = PI / 2
	var ring: PitchHoop = stadium.get_node("Goals/West2")
	var old: Vector2 = SchoolPaths.flat(stadium.transform * ring.position)
	ring.position.z += 3.1
	var now: Vector2 = SchoolPaths.flat(stadium.transform * ring.position)
	var snap: PackedScene = PackedScene.new()
	_expect(snap.pack(stadium) == OK, "save rotated stadium")
	var rebuilt: SchoolPaths = SchoolPaths.new(null, snap)
	_expect(rebuilt.on_field(now) and not paths.on_field(now), "arena follows root")
	_expect(rebuilt.can_step(Vector2(29, 146)), "no previous poles")
	_expect(rebuilt.can_step(old) and not rebuilt.can_step(now), "new pole position")
	var point: Vector2 = SchoolPaths.flat(School.point(rebuilt.site("pitch")))
	_expect(point.is_equal_approx(Vector2(-39, 183)), "rotated entry")
	_expect(rebuilt.pitch.flat(rebuilt.pitch.local(now)).is_equal_approx(now), "field transform")
	stadium.free()


func _course() -> void:
	var template: PackedScene = preload("res://game/places/race.tscn")
	var course: Node = template.instantiate()
	var numbers: Array[int] = []
	for child: Node in course.get_children():
		var marker: WorldAnchor = child as WorldAnchor
		_expect(marker.kind == WorldAnchor.Kind.RING and marker.radius > 3.5, "editable gate")
		numbers.append(marker.index)
	numbers.sort()
	_expect(numbers == range(9), "gate order")
	course.free()
