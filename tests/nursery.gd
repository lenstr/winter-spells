extends SceneTree

const STEP: float = 1.0 / 60
const GAPS: Array[float] = [0.05, 0.3, 0.2, 0.3, 0.1]
var failures: int = 0
var checks: int = 0


func _initialize() -> void:
	_run.call_deferred()


func _run() -> void:
	_shared_time()
	_mushrooms()
	_colours()
	_hiding()
	_turtles()
	_stars()
	_shapes()
	await _room()
	print("Garden toys, checks ", checks, ", failures ", failures)
	quit(0 if failures == 0 else 1)


func _expect(condition: bool, label: String) -> void:
	checks += 1
	if not condition:
		failures += 1
		print("FAIL ", label)


func _shared_time() -> void:
	var play: Playtime = Playtime.new()
	for frame: int in range(120):
		play.tick(0, STEP, true)
		play.tick(1, STEP, true)
	_expect(absf(play.time - 2) < STEP, "two screens, one clock %f" % play.time)
	_expect(play.ear(0) and not play.ear(1), "first screen is heard")
	for frame: int in range(120):
		play.tick(1, STEP, true)
	_expect(absf(play.time - 4) < STEP * 1.5, "the other pupil goes on")
	_expect(not play.present(0) and play.ear(1), "a paused screen is silent")
	play.tick(0, STEP, true)
	_expect(play.time - 4 < STEP * 1.6, "no jump after a pause")
	for frame: int in range(60):
		play.tick(0, STEP, false)
		play.tick(1, STEP, true)
	_expect(absf(play.time - 5) < STEP * 2.1, "together again %f" % play.time)
	_expect(play.ear(1), "a muted pupil leaves the sound to the other")
	play.leave(1)
	for frame: int in range(60):
		play.tick(0, STEP, true)
	_expect(absf(play.time - 6) < STEP * 3.1, "one leaves the room %f" % play.time)


func _mushrooms() -> void:
	var order: Array[int] = []
	for beat: int in range(MushroomTune.COUNT * 2):
		order.append(MushroomTune.place(beat))
	_expect(order.slice(0, 8) == [0, 1, 2, 3, 4, 5, 6, 7], "there")
	_expect(order.slice(8) == [7, 6, 5, 4, 3, 2, 1, 0], "and back")
	var tune: MushroomTune = MushroomTune.new()
	var heard: Array[int] = []
	tune.rang.connect(func(index: int, level: int) -> void: heard.append(index * 10 + level))
	tune.advance(5)
	_expect(heard.is_empty() and not tune.playing, "silence before the first touch")
	tune.touch(3)
	tune.touch(6)
	tune.touch(6)
	heard.clear()
	for frame: int in range(ceili(MushroomTune.BEAT * 16 / STEP)):
		tune.advance(STEP)
	_expect(heard == [31, 62, 62, 31], "a round of two notes %s" % [heard])
	for index: int in [3, 6]:
		while tune.levels[index] > 0:
			tune.touch(index)
	tune.advance(MushroomTune.BEAT * 1.1)
	_expect(not tune.playing and tune.awake() == 0, "the frog falls asleep")


func _colours() -> void:
	var results: Dictionary[int, bool] = {}
	for first: int in range(3):
		for second: int in range(3):
			var color: int = CaterpillarSpell.mix(first, second)
			_expect(color == CaterpillarSpell.mix(second, first), "order does not matter")
			_expect(
				CaterpillarSpell.needs(color, first) and CaterpillarSpell.needs(color, second),
				"recipe of %d" % color
			)
			results[color] = true
	_expect(results.size() == CaterpillarSpell.COLORS.size(), "every colour can be mixed")
	var spell: CaterpillarSpell = CaterpillarSpell.new()
	_expect(not spell.knock(), "nothing to knock on")
	for round_now: int in range(CaterpillarSpell.LIMIT + 2):
		var chosen: Array[int] = []
		for part: int in range(CaterpillarSpell.PARTS):
			# Every other caterpillar gets exactly the colours it dreams of.
			var target: int = spell.wish if round_now % 2 else (part + round_now) % 6
			for paint: int in _recipe(target):
				_expect(spell.pour(paint), "pour")
			_expect(not spell.pour(0), "two drops are enough")
			spell.advance(CaterpillarSpell.MIXING + 0.01)
			_expect(spell.parts.size() == part + 1 and spell.parts[part] == target, "mixed")
			chosen.append(target)
		spell.advance(0.9)
		spell.advance(CaterpillarSpell.SPINNING + 0.01)
		_expect(spell.phase == CaterpillarSpell.Phase.COCOON, "cocoon")
		if round_now == 2:
			spell.advance(CaterpillarSpell.PATIENCE + 0.1)
		else:
			for i: int in range(3):
				spell.knock()
		var born: CaterpillarSpell.Butterfly = spell.butterflies[-1]
		_expect(born.colors.size() == 5, "five colours")
		for i: int in range(5):
			_expect(born.colors[i] == CaterpillarSpell.COLORS[chosen[i]], "wing %d" % i)
		if round_now % 2:
			_expect(born.golden, "a golden butterfly for five wishes")
		spell.advance(CaterpillarSpell.HATCHING + 0.01)
		spell.advance(1.0)
		_expect(spell.parts.is_empty() and spell.granted == 0, "a new caterpillar")
	spell.advance(5)
	_expect(spell.butterflies.size() == CaterpillarSpell.LIMIT, "older butterflies fly away")


func _recipe(color: int) -> Array[int]:
	for first: int in range(3):
		for second: int in range(3):
			if CaterpillarSpell.mix(first, second) == color:
				return [first, second]
	return []


func _hiding() -> void:
	var visited: Dictionary[int, bool] = {}
	for game_now: int in range(20):
		var hiding: DragonHide = DragonHide.new()
		_expect(hiding.knock(2) and hiding.phase == DragonHide.Phase.NAP, "lids open any time")
		_expect(not hiding.knock(2), "an open lid is left alone")
		hiding.advance(2)
		_expect(hiding.wake() and not hiding.wake(), "the game starts once")
		var last: int = -1
		for count: int in range(DragonHide.GOAL):
			hiding.advance(DragonHide.DASHING + 0.01)
			_expect(hiding.phase == DragonHide.Phase.HIDDEN, "hidden")
			_expect(hiding.spot != last, "always a new place")
			_expect(not hiding.tail_shown(), "no hint at first")
			visited[hiding.spot] = true
			hiding.knock((hiding.spot + 1) % DragonHide.SPOTS)
			_expect(hiding.phase == DragonHide.Phase.HIDDEN, "wrong place")
			for frame: int in range(ceili(DragonHide.TAIL / 0.1) + 1):
				hiding.advance(0.1)
			_expect(hiding.tail_shown(), "the tail appears")
			last = hiding.spot
			hiding.knock(last)
			_expect(hiding.count == count + 1, "found")
			hiding.advance(DragonHide.REJOICE + 0.01)
		_expect(hiding.phase == DragonHide.Phase.PARTY, "party")
		hiding.advance(DragonHide.PARTYING + 0.01)
		_expect(hiding.phase == DragonHide.Phase.NAP and hiding.wake(), "and again")
		_expect(hiding.count == 0, "stars are out for a new game")
	_expect(visited.size() == DragonHide.SPOTS, "all places are used %d" % visited.size())


func _turtles() -> void:
	var tower: TurtleTower = TurtleTower.new()
	for round_now: int in range(3):
		_swing(tower, 0.65, true)
		_expect(tower.drop() and not tower.drop(), "one at a time")
		tower.advance(TurtleTower.FALLING + 0.01)
		_expect(tower.phase == TurtleTower.Phase.TUMBLE, "missed")
		tower.advance(TurtleTower.TUMBLING + 0.01)
		_expect(tower.offsets.is_empty(), "a miss takes nothing away")
		for i: int in range(TurtleTower.GOAL):
			_swing(tower, GAPS[i], false)
			tower.drop()
			tower.advance(TurtleTower.FALLING + 0.01)
			_expect(tower.offsets.size() == i + 1, "stacked %d" % i)
			_expect(absf(tower.top()) < TurtleTower.REACH, "still within reach")
			tower.advance(TurtleTower.SETTLING + 0.01)
		_expect(tower.phase == TurtleTower.Phase.PARTY, "up to the moon")
		tower.advance(TurtleTower.PARTYING + 0.01)
		tower.advance(TurtleTower.LEAVING + 0.01)
		_expect(tower.phase == TurtleTower.Phase.SWING and tower.offsets.is_empty(), "again")


func _swing(tower: TurtleTower, gap: float, far: bool) -> void:
	for frame: int in range(1200):
		var distance: float = absf(tower.swing() - tower.top())
		if distance > gap if far else distance < gap:
			return
		tower.advance(STEP)
	_expect(false, "a chance to drop every swing")


func _stars() -> void:
	var bells: MoonStars = MoonStars.new()
	for i: int in range(MoonStars.COUNT):
		_expect(bells.touch() and bells.lit == i + 1, "star %d" % i)
	_expect(not bells.touch(), "all awake")
	bells.advance(MoonStars.SHINE + 0.1)
	_expect(bells.lit == 0 and bells.touch(), "asleep, then again")


## Front faces must point outwards, or a toy turns inside out in the game.
func _shapes() -> void:
	var cup: TurnedMesh = TurnedMesh.new()
	cup.profile = [Vector2(0, 0), Vector2(0.4, 0.1), Vector2(0.3, 0.6), Vector2(0, 0.7)]
	var ribs: TurnedMesh = cup.duplicate() as TurnedMesh
	ribs.lobes = 5
	ribs.pointed = true
	var tail: StemMesh = StemMesh.new()
	tail.path = [Vector3.ZERO, Vector3(0.1, 0.3, 0), Vector3(0.4, 0.4, 0.2)]
	var shapes: Dictionary[String, MouldedMesh] = {
		"cup": cup, "star": ribs, "tail": tail, "leaf": PetalMesh.new()
	}
	for id: String in shapes:
		var shape: MouldedMesh = shapes[id]
		var data: Array = shape.surface_get_arrays(0)
		var points: PackedVector3Array = data[Mesh.ARRAY_VERTEX]
		var normals: PackedVector3Array = data[Mesh.ARRAY_NORMAL]
		var order: PackedInt32Array = data[Mesh.ARRAY_INDEX]
		var volume: float = 0
		var agreement: int = 0
		var faces: int = 0
		for i: int in range(0, order.size(), 3):
			var a: Vector3 = points[order[i]]
			var b: Vector3 = points[order[i + 1]]
			var c: Vector3 = points[order[i + 2]]
			# Godot draws clockwise faces.
			var facing: Vector3 = (c - a).cross(b - a)
			volume += a.dot(facing) / 6.0
			if facing.length_squared() < 0.0000000001:
				continue
			faces += 1
			var sum: Vector3 = normals[order[i]] + normals[order[i + 1]] + normals[order[i + 2]]
			agreement += int(sum.dot(facing) > 0)
		_expect(volume > 0, "%s encloses a volume %f" % [id, volume])
		_expect(agreement > faces * 0.97, "%s normals %d of %d" % [id, agreement, faces])


func _room() -> void:
	var scene: PackedScene = load("res://game/rooms/glasshouse.tscn")
	var room: Node3D = scene.instantiate() as Node3D
	root.add_child(room)
	await process_frame
	var games: Dictionary[String, bool] = {}
	for node: Node in room.get_children():
		if node is PlaySpot:
			var spot: PlaySpot = node
			games[spot.game] = true
			_expect(spot.reach != null and not spot.greeting.is_empty(), "described " + spot.name)
	_expect(games.size() == 5, "five different games")
	var triangles: int = 0
	var models: int = 0
	for node: Node in room.find_children("*", "", true, false):
		if node is ToyModel:
			var model: ToyModel = node
			model.cast()
			models += 1
			var size: int = model.body.mesh.get_faces().size()
			_expect(size > 0, "cast " + str(model.get_path()))
			triangles += int(size / 3.0)
	_expect(room.find_children("*", "ToyPart", true, false).is_empty(), "parts are released")
	print("Toys, models ", models, ", triangles ", triangles, ", meshes ", ToyModel._casts.size())
	_expect(triangles < 240000, "triangle budget")
	room.free()
	var paths: SchoolPaths = SchoolPaths.new()
	var stop: Vector2 = SchoolPaths.flat(School.point(paths.stop(4)))
	var hall: Vector2 = SchoolPaths.flat(School.point(paths.site("hall")))
	_expect(not paths.route(hall, stop).is_empty(), "the way from the hall")
	var origin: Vector2 = stop - Vector2(0, 0.6)
	for at: Vector2 in [
		Vector2(-2.5, 1.2),
		Vector2(2.45, 0.95),
		Vector2(-2.75, 3.4),
		Vector2(2.35, 3.1),
		Vector2(0, 1.4),
		Vector2(-3.7, -1.1),
		Vector2(3.8, -0.95),
		Vector2(0, 5.9)
	]:
		_expect(not paths.route(stop, origin + at).is_empty(), "room to walk to %s" % at)
