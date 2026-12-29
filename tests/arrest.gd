extends SceneTree

## The marks of the betrayal have to survive edits of the palace around them.
var failures: int = 0


func _expect(condition: bool, label: String) -> void:
	if not condition:
		print("FAIL ", label)
		failures += 1


func _initialize() -> void:
	call_deferred("_test")


func _test() -> void:
	var level: Campus = preload("res://game/scenes/depths.tscn").instantiate() as Campus
	root.add_child(level)
	var paths: SchoolPaths = SchoolPaths.new(null, null, level, 0.5)
	var trap: ThroneTrap
	var king: WaterResident
	for node: Node in level.find_children("*", "", true, false):
		if node is ThroneTrap:
			trap = node as ThroneTrap
		elif node is WaterResident and (node as WaterResident).role == 3:
			king = node as WaterResident
	_expect(trap != null and king != null, "stage and king")
	if trap and king:
		_marks(trap, king, paths)
		_cameras(trap, paths)
		_lines(trap)
	level.free()
	_cell()
	print("Arrest failures ", failures)
	quit(failures)


func _marks(trap: ThroneTrap, king: WaterResident, paths: SchoolPaths) -> void:
	_expect(
		(
			SchoolPaths.flat(king.global_position).distance_to(
				SchoolPaths.flat(trap.global_position)
			)
			< 0.6
		),
		"the stage stands at the throne %s %s" % [king.global_position, trap.global_position]
	)
	for mark: Marker3D in [trap.entry, trap.hide_out, trap.step, trap.turning]:
		var at: Vector2 = SchoolPaths.flat(mark.global_position)
		_expect(paths.zone(at) == "throne" and paths.can_step(at, 3), "walkable " + mark.name)
		_expect(
			absf(paths.height(at, 3) - mark.global_position.y) < 0.03,
			"%s on the floor %.3f" % [mark.name, paths.height(at, 3) - mark.global_position.y]
		)
	var foot: Vector3 = trap.pearl.global_position - trap.step.global_position
	_expect(SchoolPaths.flat(foot).length() < 0.24, "pearl under the foot")
	var audience: Vector3 = School.point(paths.waypoints.king)
	audience.y = trap.step.global_position.y
	_expect(trap.approach.contains(audience), "scene begins before the audience")
	var outside: Vector3 = trap.to_global(Vector3(0, -0.65, 11))
	_expect(not trap.approach.contains(outside), "scene waits behind the gate")


func _cameras(trap: ThroneTrap, paths: SchoolPaths) -> void:
	for shot: CameraCue in trap.shots:
		for aspect: float in [0.46, 0.89, 1.78, 2.16]:
			for i: int in range(21):
				var eye: Vector3 = shot.pose(i / 20.0, aspect).origin
				var at: Vector2 = SchoolPaths.flat(eye)
				_expect(paths.surface(at, 3) != null, "%s over the floor" % shot.name)
				# The body of the throne is one solid block for an ordinary
				# lens. Two shots are taken from the open seat above it.
				var local: Vector3 = trap.to_local(eye)
				var seated: bool = Vector2(local.x, local.z).length() < 1.3 and local.y > 0.4
				_expect(
					seated or not paths.layout.blocked(at, eye.y, true, 0, 3),
					"%s clear of walls at %.2f %s" % [shot.name, i / 20.0, local]
				)
				var field: float = shot.angle(i / 20.0, aspect)
				_expect(field >= 18 and field <= 92, "field of view")


func _lines(trap: ThroneTrap) -> void:
	var beats: Array[int] = []
	var spoken: String = ""
	var boy: String = ""
	for shot: CameraCue in trap.shots:
		beats.append(shot.beat)
		_expect(shot.seconds > 0.5, "length " + shot.name)
		if shot.speaker:
			spoken += shot.text(false) + " "
			boy += shot.text(true) + " "
			var reading: float = shot.seconds - shot.line_delay
			for male: bool in [true, false]:
				var clip: AudioStream = shot.recording(male)
				_expect(clip != null and clip.get_length() > 0.5, "recorded line " + shot.name)
				if clip:
					_expect(clip.get_length() < reading, "entire line fits " + shot.name)
			_expect(shot.line.length() / reading < 15, "time to read " + shot.name)
	_expect(beats == range(8), "order of the story %s" % [beats])
	_expect(
		(
			spoken.strip_edges()
			== "А ведь всё получилось! Ха-ха-ха! Эта глупая девчонка никогда не вернётся и не получит этот браслет! И я буду править подводным королевством! Ха-ха-ха! Кто здесь?! Стража! В темницу! И глаз не спускайте с пленницы!"
		),
		"the words of the king"
	)
	_expect("Этот глупый мальчишка" in boy and "девчонка" not in boy, "words for a boy")
	_expect(RoyalArrest.BLACK >= 2, "two seconds of darkness")


func _cell() -> void:
	var scene: SeaDungeon = (load(Captivity.SCENE) as PackedScene).instantiate() as SeaDungeon
	root.add_child(scene)
	var paths: SchoolPaths = SchoolPaths.new(null, null, scene, 0.5)
	_expect(scene.guards.size() == 3 and scene.reveal != null and scene.water != null, "guarded")
	var origin: Vector2 = SchoolPaths.flat(scene.spawn.global_position)
	for side: float in [-0.78, 0.0, 0.78]:
		var at: Vector2 = origin + Vector2.RIGHT * side
		_expect(paths.zone(at) == "cell" and paths.can_step(at, 0), "place in the cell")
	for i: int in range(48):
		var at: Vector2 = origin
		for step: int in range(400):
			at = paths.slide(at, Vector2.from_angle(TAU * i / 48) * 0.07, 0)
		_expect(paths.zone(at) == "cell", "no way out %d" % i)
	# Palace and village may grow. The dungeon stays far below and beside them.
	var place: Vector3 = scene.global_position
	_expect(place.z > 45 + 20, "clear of the seabed")
	scene.free()
