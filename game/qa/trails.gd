extends SchoolProbe


## Validate the actual compass and the party on the same roads measured
## by the headless clearance test. In co-op the two visitors pass each other.
class Walk:
	var view: PlayerScreen
	var stage: Stage
	var walker: Traveller
	var paths: SchoolPaths
	var target: Vector2
	var fork: Vector2
	var title: String
	var previous: Vector3
	var maximum: float = 0
	var missed: float = 0
	var closest: float = INF
	var collisions: int = 0
	var hidden: int = 0
	var stuck: int = 0
	var duration: float = 0
	var done: bool = false
	var peak: Vector2

	func _init(player: PlayerScreen, goal: String, junction: Vector2) -> void:
		view = player
		stage = player.world
		walker = stage.traveller
		paths = walker.paths
		title = goal
		fork = junction
		previous = stage.camera.global_position
		view.command("to/" + goal)
		target = SchoolPaths.flat(School.point(paths.site(goal)))
		view.controls.keys[&"guide"] = true

	func advance(dt: float) -> void:
		var before: Vector2 = walker.point
		view.tick(dt)
		if done:
			return
		duration += dt
		var point: Vector2 = walker.point
		var remaining: float = point.distance_to(target)
		if remaining > 0.62 and before.distance_to(point) < 0.001:
			stuck += 1
		if not paths.can_step(point, walker.secret_mask):
			collisions += 1
		var eye: Vector3 = stage.camera.global_position
		if paths.layout.blocked(SchoolPaths.flat(eye), eye.y, true, 0, walker.secret_mask):
			hidden += 1
		var speed: float = eye.distance_to(previous) / dt
		if speed > maximum:
			maximum = speed
			peak = point
		previous = eye
		closest = minf(closest, fork.distance_to(point))
		if point.y >= 63:
			var gap: float = INF
			for road: TrailGuide.Line in paths.trails.routes.values():
				gap = minf(gap, road.nearest(point).y)
			missed = maxf(missed, gap)
		done = walker.destination.is_empty()
		if done:
			view.controls.clear()


func exercise() -> void:
	var left: PlayerScreen = pupil()
	var first: EstateTrail = _lane(left)
	var branch: EstateTrail = _fork(left)
	var main: TrailGuide.Line = left.world.context.paths.trails.routes[EstateTrail.Role.MEADOW]
	_expect(
		first.strip and first.strip.dots.size() > 300 and first.strip.border.instance_count > 300,
		"paved track with separate stones"
	)
	_expect(first._grass.visible and not first._ice.visible, "autumn vegetation")
	_expect(main.points[0].distance_to(Vector2(0, 63)) < 0.01, "start at stone circle")
	var join: Vector2 = SchoolPaths.flat(branch.strip.dots[0])
	_put(left, "stones", PI)
	if game.players.size() == 2:
		var right: PlayerScreen = pupil(1)
		right.save.change_day(24)
		right.world.sync_season()
		_put(right, "forest", -PI / 2)
		var other: EstateTrail = _lane(right)
		_expect(
			first.strip == other.strip and first._paint != other._paint,
			"shared mesh, two seasonal surfaces"
		)
		_expect(
			not other._grass.visible and other._ice.visible and not first._ice.visible,
			"snow beside just one path"
		)
		await _run_trail(
			[Walk.new(left, "forest", join), Walk.new(right, "stones", join)], "meeting"
		)
		return
	await _run_trail([Walk.new(left, "forest", join)], "gate")
	await _run_trail([Walk.new(left, "meadow", join)], "slope")
	var pitch: EstateTrail = left.world.valley.get_node("Тракт/Поворот к стадиону") as EstateTrail
	var pitch_fork: Vector2 = SchoolPaths.flat(pitch.strip.dots[0])
	await _run_trail([Walk.new(left, "pitch", pitch_fork)], "field")


func _put(player: PlayerScreen, id: String, yaw: float) -> void:
	var walker: Traveller = player.world.traveller
	walker.place(SchoolPaths.flat(School.point(walker.paths.site(id))), yaw)
	simulate(player, 0.68)


func _lane(player: PlayerScreen) -> EstateTrail:
	return player.world.valley.get_node("Тракт/Дальние луга") as EstateTrail


func _fork(player: PlayerScreen) -> EstateTrail:
	return player.world.valley.get_node("Тракт/Поворот к лесу") as EstateTrail


func _run_trail(party: Array[Walk], id: String) -> void:
	var rate: int = 30
	var encounter: float = INF
	var meeting: bool = false
	var cross: bool = false
	for i: int in range(rate * 49):
		var complete: bool = true
		for visit: Walk in party:
			visit.advance(1.0 / rate)
			complete = complete and visit.done
		if party.size() > 1:
			var left: Walk = party[0]
			var right: Walk = party[1]
			left.stage.refresh_partner(right.stage)
			right.stage.refresh_partner(left.stage)
			var gap: float = left.walker.point.distance_to(right.walker.point)
			encounter = minf(gap, encounter)
			if not meeting and gap < 6:
				await _capture("trail_neighbours")
				meeting = true
		var point: Vector2 = party[0].walker.point
		if not cross and party[0].fork.distance_to(point) < 2.64:
			await _capture("fork_" + id)
			cross = true
		if i in [138, 427] and id in ["gate", "meeting"]:
			await _capture("road_%s%d" % [id, i])
		if complete:
			break
	for visit: Walk in party:
		print(
			"TRAIL ",
			visit.title,
			" duration ",
			visit.duration,
			" to fork ",
			visit.closest,
			" from paving ",
			visit.missed,
			" blocked ",
			visit.collisions,
			" stopped ",
			visit.stuck,
			" lens ",
			visit.hidden,
			" max speed ",
			visit.maximum,
			" near ",
			visit.peak
		)
		_expect(
			visit.done and visit.walker.point.distance_to(visit.target) < 0.18,
			"finish " + visit.title
		)
		_expect(visit.collisions == 0 and visit.stuck == 0, "clear passage " + visit.title)
		_expect(visit.closest < 0.18 and visit.missed < 0.63, "follow branch " + visit.title)
		_expect(visit.hidden == 0, "clear camera " + visit.title)
		_expect(visit.maximum < 24.05, "smooth camera " + visit.title)
	if party.size() > 1:
		_expect(meeting and encounter < 0.48, "meet while walking in opposite directions")
	await _capture("arrival_" + id)
