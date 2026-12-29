extends SceneTree

var failures: int = 0
var goals: Array[Vector3] = []
var lineup: Array[Transform3D] = []


func _expect(condition: bool, message: String) -> void:
	if not condition:
		print("FAIL ", message)
		failures += 1


func _initialize() -> void:
	var stadium: Node3D = preload("res://game/places/pitch.tscn").instantiate()
	for child: Node in stadium.get_node("Goals").get_children():
		var ring: PitchHoop = child as PitchHoop
		var marker: Marker3D = ring.get_node("Center")
		_expect(ring.end * 3 + ring.lane == goals.size(), "ordered goal posts")
		goals.append(ring.transform * marker.position)
	lineup = CupStart.lineup(stadium)
	_expect(lineup.size() == 14, "positions authored on the field")
	var guest: Node3D = stadium.get_node("Состав/Гости")
	guest.position.z = 3.0
	_expect(CupStart.lineup(stadium)[8].origin.z == 3.0, "guest riders follow their formation")
	stadium.free()
	_calendar()
	_roster()
	_attack()
	_defence()
	_catch()
	for rate: int in [12, 30, 60, 120]:
		_automatic(rate)
	print("Tournament rules, saves, passes, catch and AI, failures ", failures)
	quit(1 if failures else 0)


func _advance(fixture: CupMatch, seconds: float) -> void:
	for i: int in range(roundi(seconds * 60)):
		fixture.advance(1.0 / 60)


func _roster() -> void:
	var fixture: CupMatch = CupMatch.new(7, goals, lineup)
	_expect(fixture.riders.size() == 14 and fixture.balls.size() == 4, "two complete teams")
	var first: int = fixture.join(0, CupMatch.Position.SEEKER, 0)
	var second: int = fixture.join(1, CupMatch.Position.SEEKER, 0)
	_expect(CupMatch.team(first) != CupMatch.team(second), "no duplicate seekers")
	var shown: int = 0
	for rider: CupMatch.Rider in fixture.riders:
		if rider.visible:
			shown += 1
	_expect(shown == 12, "seats taken by players")
	fixture.leave(0)
	_expect(
		(
			fixture.owner() == 1
			and fixture.riders[first].visible
			and not fixture.riders[second].visible
		),
		"handover"
	)
	fixture.leave(1)
	first = fixture.join(0, CupMatch.Position.CHASER, 1)
	second = fixture.join(1, CupMatch.Position.CHASER, 1)
	_expect(first == 8 and second == 9, "two chasers on the same side")


func _attack() -> void:
	var fixture: CupMatch = CupMatch.new(7, goals, lineup)
	var first: int = fixture.join(0, CupMatch.Position.CHASER, 0)
	var second: int = fixture.join(1, CupMatch.Position.CHASER, 1)
	_expect(
		fixture.action(second).contains("ближе") and fixture.carrier == first, "interception range"
	)
	fixture.riders[second].position = fixture.riders[first].position
	fixture.action(second)
	_expect(fixture.carrier == second and not fixture.riders[first].carrying, "take the ball")
	fixture.riders[second].position.x = 16
	fixture.action(second)
	_expect(fixture.carrier == -1, "ball follows receiver")
	_advance(fixture, 1.3)
	var players_with_ball: int = 0
	for rider: CupMatch.Rider in fixture.riders:
		if rider.carrying:
			players_with_ball += 1
	_expect(fixture.carrier == 9 and players_with_ball == 1, "one receiver")


func _defence() -> void:
	for blocked: bool in [true, false]:
		var fixture: CupMatch = CupMatch.new(7, goals, lineup)
		var rider: int = fixture.join(0, CupMatch.Position.CHASER, 0)
		fixture.riders[rider].position = Vector3(18, 6, 0)
		fixture.advance(1.0 / 60)
		var guard: CupMatch.Rider = fixture.riders[13]
		guard.position = fixture.aim(rider) - Vector3.UP
		if not blocked:
			guard.position.z += 8
		fixture.action(rider)
		_expect(fixture.score == [0, 0], "no goal before arrival")
		_advance(fixture, 0.5)
		_expect(fixture.score == [0 if blocked else 10, 0], "goal or save")
		_expect(fixture.saves == int(blocked) and not fixture.finished(), "keeper can save")
	var moved: Array[Vector3] = goals.duplicate()
	moved[4] += Vector3(1, 2, -0.7)
	var edited: CupMatch = CupMatch.new(3, moved, lineup)
	_expect(edited.aim(1) == moved[4], "aim at the edited ring")


func _catch() -> void:
	var fixture: CupMatch = CupMatch.new(3, goals, lineup)
	var rider: int = fixture.join(1, CupMatch.Position.SEEKER, 1)
	_advance(fixture, 1.2)
	fixture.score[0] = 160
	fixture.riders[rider].position = fixture.balls[3] - Vector3.UP
	fixture.advance(0.01)
	_expect(fixture.caught_by == rider and fixture.finished(), "catch ends match")
	_advance(fixture, 10)
	_expect(fixture.score == [160, 150], "catcher may still lose")


func _automatic(fps: int) -> void:
	var fixture: CupMatch = CupMatch.new(7, goals, lineup)
	var start: Vector3 = fixture.riders[4].position
	for i: int in range(110 * fps):
		fixture.advance(1.0 / fps)
		if fixture.finished():
			break
	var hits: int = 0
	for rider: CupMatch.Rider in fixture.riders:
		hits += rider.hits
	_expect(fixture.riders[4].position.distance_to(start) > 1, "active beaters")
	_expect(hits > 0 and fixture.finished(), "hits and catch at %d" % fps)
	_expect(
		(
			maxi(fixture.score[0], fixture.score[1]) >= 150
			and fixture.score[0] + fixture.score[1] > 150
		),
		"goals and catch"
	)
	print(
		"Cup at ",
		fps,
		" FPS ended after ",
		snappedf(fixture.elapsed, 0.1),
		" s with ",
		fixture.score,
		" and ",
		hits,
		" hits"
	)


func _calendar() -> void:
	var fixtures: int = 0
	for day: int in range(School.YEAR):
		var expected: bool = day == 3 or (day > 0 and day % 7 == 0)
		_expect(HouseCup.morning(day, 0) == expected, "match day")
		_expect(HouseCup.morning(day, 299.999) == expected, "end of morning")
		_expect(not HouseCup.morning(day, 300) and not HouseCup.morning(day, -1), "closed")
		if expected:
			fixtures += 1
	_expect(
		fixtures == 12 and HouseCup.next_day(77) == 3 and HouseCup.next_day(3) == 7, "next round"
	)
	var save: Progress = Progress.decode({"caught":[],"seals":[],"cupWins": [3, 7, 7, -1, 1, "21", 300]}, 0)
	_expect(save.cup_wins == [3, 7] and save.reset().cup_wins.is_empty(), "victories by match date")
