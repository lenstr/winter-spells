extends SceneTree

## The rules of the bracelet story without a renderer: every riddle has a
## solution, every wrong answer can be corrected, old saves stay valid and
## the authored places can be reached on foot.
var _errors: int = 0


func expect(condition: bool, label: String) -> void:
	if not condition:
		_errors += 1
		push_error(label)


func _initialize() -> void:
	await process_frame
	_records()
	_melody()
	_pantry()
	_pipes()
	_oven()
	_texts()
	var paths: SchoolPaths = SchoolPaths.new()
	_tracks(paths)
	_mirrors(paths)
	_kitchen(paths)
	print("Friendship story failures ", _errors)
	quit(_errors)


func _records() -> void:
	for stage: String in ["sonya", "bakery", "rolls", "amulet", "dive"]:
		var old: Progress = Progress.decode(
			{"caught": [], "seals": [], "friendship": stage, "day": 21}, 0
		)
		expect(old.friendship == stage and old.deeds.is_empty(), "keep an old save at " + stage)
	var save: Progress = Progress.new(0)
	save.friendship = "bakery"
	save.deeds = ["asked", "song", "note2", "jars"]
	var data: Dictionary = save.encode()
	expect(Progress.decode(data, 0).deeds == save.deeds, "remember solved parts")
	data.friendDeeds = ["jars", "jars", "treasure", 4]
	var clean: Array[String] = ["jars"]
	expect(Progress.decode(data, 0).deeds == clean, "drop unknown parts")
	data.friendDeeds = "jars"
	expect(Progress.decode(data, 0).deeds.is_empty(), "malformed parts")
	data.friendship = ""
	data.friendDeeds = ["jars"]
	expect(Progress.decode(data, 0).deeds.is_empty(), "no parts before the story")
	expect(save.reset().deeds.is_empty(), "new year")


func _melody() -> void:
	var song: FriendMelody = FriendMelody.new()
	for bell: int in [0, 1, 0, 2]:
		expect(song.strike(bell) == FriendMelody.Outcome.NEXT, "next note")
	expect(song.line() == 3, "the heart line has two strikes")
	expect(song.strike(1) == FriendMelody.Outcome.WRONG and song.broken == 3, "name the line")
	expect(song.place == 0 and song.misses == 1, "start again")
	song.strike(0)
	expect(song.strike(0) == FriendMelody.Outcome.WRONG and song.place == 1, "a fresh first line")
	for bell: int in [1, 0, 2]:
		song.strike(bell)
	expect(song.strike(2) == FriendMelody.Outcome.DONE, "whole song")
	expect(song.strike(1) == FriendMelody.Outcome.DONE, "already sung")


func _pantry() -> void:
	for variant: int in range(2):
		var riddle: PantryRiddle = PantryRiddle.new(variant)
		var answers: Array[Array] = riddle.solutions()
		expect(answers.size() == 1, "one order fits all notes")
		expect(not riddle.solved(riddle.start), "jars start in disorder")
		var shelf: Array[int] = []
		shelf.assign(answers[0])
		expect(riddle.broken(shelf).is_empty(), "nothing broken in the answer")
		for a: int in range(PantryRiddle.SIZE):
			for b: int in range(a):
				var swapped: Array[int] = shelf.duplicate()
				swapped[a] = shelf[b]
				swapped[b] = shelf[a]
				expect(not riddle.broken(swapped).is_empty(), "say which note a swap breaks")
		shelf[4] = -1
		expect(not riddle.solved(shelf), "a gap is not an answer")
		# Leaving out any note must leave more than one answer.
		for note: int in range(riddle.notes.size()):
			var partial: PantryRiddle = PantryRiddle.new(variant)
			partial.notes.remove_at(note)
			expect(partial.solutions().size() > 1, "every note matters")


func _pipes() -> void:
	for variant: int in range(PipeMaze.LEVELS.size()):
		var maze: PipeMaze = PipeMaze.new(variant)
		expect(maze.kinds.size() == PipeMaze.COLUMNS * PipeMaze.ROWS, "full panel")
		expect(not maze.solved(), "pipes start twisted")
		expect(not maze.leaks.is_empty(), "steam shows the first gap")
		var help: PipeMaze = PipeMaze.new(variant)
		var turns: int = 0
		while help.advice() >= 0 and turns < 60:
			help.rotate(help.advice())
			turns += 1
		expect(help.solved() and turns >= 7 and turns < 30, "hints alone finish level %d" % variant)
		var start: Array[int] = maze.turns.duplicate()
		for i: int in range(4):
			maze.rotate(3)
		expect(maze.turns == start, "four turns come back")
		maze.complete()
		expect(maze.solved() and maze.lit.count(true) == 3, "authored answer %d" % variant)
		maze.rotate(PipeMaze.index_of(Vector2i(0, maze.inlet)))
		expect(not maze.solved(), "one wrong pipe is enough")


func _oven() -> void:
	for bun: int in range(3):
		var oven: BunOven = BunOven.new(bun)
		oven.shut()
		var seconds: float = 0
		while oven.judge() == BunOven.Outcome.PALE:
			oven.advance(1 / 60.0)
			seconds += 1 / 60.0
		expect(seconds > 1.8 and seconds < 9, "time to look")
		var window: float = 0
		while oven.judge() == BunOven.Outcome.READY:
			oven.advance(1 / 60.0)
			window += 1 / 60.0
		expect(window > 1.5, "a child has time to react")
		expect(oven.pull() == BunOven.Outcome.DARK and oven.failures == 1, "too dark")
		oven.fresh()
		oven.shut()
		oven.advance(0.4)
		expect(oven.pull() == BunOven.Outcome.PALE and oven.failures == 1, "pale is no failure")
		var before: float = oven.brown
		oven.advance(3)
		expect(oven.brown == before, "nothing browns outside")
		oven.shut()
		expect(oven.advance(30) and oven.judge() == BunOven.Outcome.BURNT, "coal")


func _texts() -> void:
	var text: Dictionary = School.read("friendship")
	var routes: Dictionary = text.guide
	var pages: Dictionary = text.pages
	var steps: Dictionary = text.steps
	for stage: String in Progress.FRIENDSHIP:
		expect(routes.has(stage), "guide " + stage)
		expect(pages.has("emma_" + stage) and pages.has("sonya_" + stage), stage)
	for key: String in [
		"asked",
		"song",
		"trail",
		"paw0",
		"paw1",
		"paw2",
		"baker",
		"notes",
		"jars",
		"heat",
		"buns",
		"ready",
		"rolls",
		"shell",
		"light",
		"amulet",
		"dive",
		"initial"
	]:
		var step: Dictionary = steps.get(key, {})
		var hints: Array = step.get("hints", [])
		expect(not hints.is_empty() and str(step.get("task", "")).length() < 28, "task " + key)


func _tracks(paths: SchoolPaths) -> void:
	var scene: PackedScene = load("res://game/friendship/kitten_trail.tscn")
	var trail: KittenTrail = scene.instantiate() as KittenTrail
	root.add_child(trail)
	expect(trail.crossings.size() == 3, "three crossings")
	for place: PawCrossing in trail.crossings:
		var right: int = 0
		var starts: Vector2 = SchoolPaths.flat(place.global_position)
		for walk: PawTrail in place.trails():
			right += int(walk.home)
			expect(walk.home or (walk.find and walk.lesson), "explain " + walk.name)
			expect(walk.length() > 5, "a trail to follow")
			var along: float = 0
			while along < walk.length():
				var at: Vector2 = SchoolPaths.flat(walk.to_global(walk.curve.sample_baked(along)))
				expect(paths.can_step(at), "%s blocked at %s" % [walk.name, at])
				along += 0.4
			var end: Vector2 = SchoolPaths.flat(walk.finish())
			expect(not paths.route(starts, end).is_empty(), "walk to the end of " + walk.name)
			# Ends stay apart, otherwise one step could answer twice.
			for other: PawTrail in place.trails():
				if other != walk:
					expect(end.distance_to(SchoolPaths.flat(other.finish())) > 3, "separate ends")
		expect(right == 1, "one kitten at " + place.name)
	expect(trail.escape() != null, "the last dash")
	trail.free()


func _mirrors(paths: SchoolPaths) -> void:
	var scene: PackedScene = load("res://game/friendship/moon_garden.tscn")
	var garden: MoonGarden = scene.instantiate() as MoonGarden
	root.add_child(garden)
	var mirrors: Array[MoonMirror] = garden.mirrors()
	expect(mirrors.size() == 3, "three mirrors")
	var blue: int = 0
	var white: int = 0
	var states: int = 1
	for mirror: MoonMirror in mirrors:
		states *= mirror.notches.size()
		var spot: Vector2 = SchoolPaths.flat(mirror.global_position)
		var near: bool = false
		for i: int in range(12):
			var side: Vector2 = spot + Vector2.from_angle(i * TAU / 12) * 1.7
			if paths.can_step(side) and paths.immersion(side) < 0.1:
				near = near or not paths.route(Vector2(18, 38.8), side).is_empty()
		expect(near, "dry way to " + mirror.name)
		expect(not paths.can_step(spot), "solid pedestal " + mirror.name)
	var source: Vector2 = SchoolPaths.flat(garden.stone())
	for state: int in range(states):
		var rest: int = state
		var glass: Array[MoonPath.Mirror] = []
		var begins: bool = true
		for mirror: MoonMirror in mirrors:
			var notch: int = rest % mirror.notches.size()
			rest = floori(rest / float(mirror.notches.size()))
			begins = begins and notch == mirror.notch
			glass.append(
				MoonPath.Mirror.new(SchoolPaths.flat(mirror.global_position), mirror.normal(notch))
			)
		var beam: MoonPath.Beam = MoonPath.trace(
			source,
			source.direction_to(glass[0].at),
			glass,
			SchoolPaths.flat(garden.ring().global_position),
			MoonChapter.RING,
			SchoolPaths.flat(garden.bowl())
		)
		expect(beam.touched[0] == 0, "the stone lights the first mirror")
		if beam.arrived:
			expect(not begins, "not solved from the start")
			if beam.blue():
				blue += 1
				var order: Array[int] = [0, 1, 2]
				expect(beam.touched == order, "blue light uses all mirrors")
			else:
				white += 1
	expect(blue == 1 and white >= 2, "%d blue ways, %d misleading ones" % [blue, white])
	garden.free()


func _kitchen(paths: SchoolPaths) -> void:
	var stop: Dictionary = paths.stop(12)
	var door: Vector2 = SchoolPaths.flat(School.point(stop))
	var scene: PackedScene = load("res://game/friendship/bakery_corner.tscn")
	var corner: BakeryCorner = scene.instantiate() as BakeryCorner
	var origin: Vector2 = door
	var notes: int = 0
	for child: Node in corner.get_children():
		if not child is RecipeNote:
			continue
		notes += 1
		var paper: RecipeNote = child
		var at: Vector2 = origin + SchoolPaths.flat(paper.position)
		var beside: Vector2 = paths.nearest(at)
		expect(beside.distance_to(at) < BakeryChapter.NOTE_REACH - 0.3, "reach " + paper.name)
		expect(not paths.route(door, beside).is_empty(), "walk to " + paper.name)
	expect(notes == 3, "three notes")
	for path: String in ["Полка", "Трубы", "Поднос"]:
		var node: Node3D = corner.get_node(path)
		var front: Vector2 = origin + Vector2(node.position.x, 0)
		var gap: float = front.distance_to(origin + SchoolPaths.flat(node.position))
		var open: bool = paths.can_step(front) and not paths.route(door, front).is_empty()
		expect(open, "stand by " + path)
		expect(gap < corner.reach + 0.3, "%s within reach (%.2f)" % [path, gap])
	corner.free()
