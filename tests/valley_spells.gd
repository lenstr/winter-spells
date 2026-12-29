extends SceneTree

var failures: int = 0
var paths: int = 0
var solutions: int = 0


func _expect(condition: bool, label: String) -> void:
	if not condition:
		print("FAIL ", label)
		failures += 1


func _initialize() -> void:
	_buds()
	for level: int in range(BeaconOptics.PLATES.size()):
		_mirrors(level)
	print(
		"Valley spells, ",
		paths,
		" garden paths, ",
		solutions,
		" flower solutions, failures ",
		failures
	)
	quit(failures)


func _buds() -> void:
	var trail: MoonTrail = MoonTrail.new()
	_expect(trail.visit(7) == MoonTrail.Step.FAR, "no jumping over buds")
	_expect(trail.route == [0], "no progress for a miss")
	for index: int in [1, 4, 6]:
		_expect(trail.visit(index) == MoonTrail.Step.MOVED, "visit connected bud")
	_expect(trail.visit(8) == MoonTrail.Step.EARLY, "rose cannot bloom early")
	_expect(trail.visit(1) == MoonTrail.Step.CLOSED, "cannot reuse a blossom")
	_expect(trail.visit(4) == MoonTrail.Step.REWIND, "undo with previous blossom")
	_expect(trail.route == [0, 1, 4], "undo keeps earlier steps")
	_routes([0])
	_expect(solutions >= 2, "there is a valid route on either side")


func _routes(route: Array[int]) -> void:
	paths += 1
	var trial: MoonTrail = MoonTrail.new()
	trial.route = route.duplicate()
	if trial.complete():
		_expect(route.size() == MoonTrail.BUDS.size(), "all buds have opened")
		_expect(trial.hint() == -1, "no hint after completion")
		solutions += 1
		return
	for bud: int in range(1, MoonTrail.ROSE + 1):
		if bud in route or not trial.touching(route[-1], bud):
			continue
		if bud == MoonTrail.ROSE and route.size() < MoonTrail.ROSE:
			continue
		var extended: Array[int] = route.duplicate()
		extended.append(bud)
		_routes(extended)
	if trial.stuck():
		_expect(trial.hint() == route[-2], "stuck path suggests undo")
	for step: int in range(18):
		if trial.complete():
			break
		_expect(trial.hint() >= 0, "a hint exists for every partial path")
		trial.visit(trial.hint())
	_expect(trial.complete(), "the guide can rescue every path")


func _solve(part: BeaconOptics) -> int:
	for step: int in range(part.mirrors.size() + 1):
		if part.complete():
			return step
		var before: int = part.tilt
		var hint: int = part.hint()
		_expect(part.tilt == before, "preview never rotates the glass")
		_expect(hint >= 0, "a hint exists even after a wrong turn")
		part.turn(hint)
	_expect(false, "unsolvable plate")
	return -1


func _mirrors(level: int) -> void:
	var part: BeaconOptics = BeaconOptics.new(level)
	var moves: int = _solve(part)
	print("Beacon ", level, " shortest guide ", moves, " turns")
	_expect(moves >= level + 3, "more difficult than one click")
	_expect(part.stars.size() == (1 if level == 0 else 2), "all required stars")
	_expect(part.hint() == -1, "no more guidance after success")
	var count: int = 0
	for code: int in range(1 << part.mirrors.size()):
		part.tilt = code
		part.trace()
		if part.complete():
			count += 1
		elif part.mill >= 0:
			var before: bool = part.forward(part.prism)
			part.turn(part.mill)
			_expect(part.forward(part.prism) != before, "mill gear drives the prism")
			part.tilt = code
			part.trace()
		_solve(part)
	_expect(count == 1, "one full alignment")
