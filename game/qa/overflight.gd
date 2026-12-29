extends SchoolProbe


## Hold descent and sprint while crossing real peaks on a known course.
## Measurements include the moving camera and every intermediate frame.
func exercise() -> void:
	var player: PlayerScreen = pupil()
	var paths: SchoolPaths = player.world.context.paths
	var other: PlayerScreen = pupil(1) if game.players.size() > 1 else null
	var gate: WorldPiece = (
		player.world.court.get_node("Architecture/SouthWall/WestTower") as WorldPiece
	)
	var west: Vector2 = SchoolPaths.flat(gate.global_position)
	var start: Vector2 = west + Vector2.DOWN * 29
	if other:
		var belfry: Node3D = other.world.court.get_node("Architecture/Belfry") as Node3D
		var second: Vector2 = SchoolPaths.flat(belfry.global_position)
		var aim: Vector2 = second + Vector2.RIGHT * 32
		_takeoff(other, aim, PI * 0.5)
		_takeoff(player, start, 0)
		var left: float = INF
		var right: float = INF
		for i: int in range(168):
			for current: PlayerScreen in [player, other]:
				current.tick(1.0 / 60)
			left = minf(left, SchoolPaths.flat(player.world.flight.at).distance_to(west))
			right = minf(right, SchoolPaths.flat(other.world.flight.at).distance_to(second))
			if i in [31, 69, 99]:
				await _capture("spires_pair%d" % i)
		_expect(left < 0.24 and right < 0.24, "cross two different towers at once")
		return
	_takeoff(player, start, 0)
	var pilot: Pilot = player.world.flight
	var departure: Vector3 = pilot.at
	for rate: int in [15, 30, 60, 120]:
		pilot.at = departure
		pilot.velocity = Vector2.ZERO
		pilot.momentum = 0
		pilot.climb = 0
		pilot.age = 2
		pilot.target_height = departure.y
		var minimum: float = INF
		var over: float = INF
		var nearest: float = INF
		var quiet: int = 0
		var worst_motion: float = 0
		var hit: bool = false
		var before: Vector3 = departure
		var duration: float = 0
		var previous: Vector3 = player.world.camera.position
		var crossing: int = 0
		for i: int in range(4 * rate):
			player.tick(1.0 / rate)
			duration += 1.0 / rate
			var at: Vector2 = SchoolPaths.flat(pilot.at)
			var lens: Vector3 = player.world.camera.position
			if i > 3:
				worst_motion = maxf(worst_motion, lens.distance_to(previous) * rate)
			previous = lens
			hit = hit or paths.layout.blocked(SchoolPaths.flat(lens), lens.y, true, 0.12)
			var gap: float = west.distance_to(at)
			if nearest > gap:
				nearest = gap
				over = pilot.at.y
			if gap < 12:
				minimum = minf(minimum, pilot.at.y - paths.altitude(at))
				if SchoolPaths.flat(before).distance_to(at) < 0.001:
					quiet += 1
			if rate == 60 and i in [25, 56, 83]:
				await _capture("crossing%d" % i)
			before = pilot.at
			if at.y < west.y - 5:
				crossing = i
				break
		print(
			"FLIGHT ",
			rate,
			" Hz minimum ",
			minimum,
			" over ",
			over,
			" horizontal pauses ",
			quiet,
			" max camera m/s ",
			worst_motion,
			" eyes blocked ",
			hit,
			" crossing ",
			duration
		)
		_expect(crossing > 0 and nearest < 13.0 / rate, "cross the finial at %d Hz" % rate)
		_expect(not hit and worst_motion < 42, "camera clears the tower at %d Hz" % rate)
		_expect(minimum > -0.07 and quiet == 0, "continuous ascent at %d Hz" % rate)


func _takeoff(player: PlayerScreen, at: Vector2, yaw: float) -> void:
	var stage: Stage = player.world
	stage.traveller.place(at, yaw)
	simulate(player, 0.63)
	player.press(&"griffin", true)
	simulate(player, 1.94)
	_expect(stage.flight.active, "lift from " + str(at))
	player.controls.keys[&"up"] = true
	player.controls.keys[&"cast"] = true
	player.controls.keys[&"sprint"] = true
