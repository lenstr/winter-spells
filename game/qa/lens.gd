extends SchoolProbe

## Rotate at the speed of a held thumb stick. Count missing heads, blocked
## sight lines, lens collisions and changes in camera velocity, frame by frame.
const STOPS: Dictionary[String,Vector2] = {
	"maple": Vector2(-1.78, 11.02),
	"light": Vector2(-5.4, 8.8),
	"bench": Vector2(11.2, -6.38),
	"threshold": Vector2(0, -22.3),
	"side_arch": Vector2(-15.8, 1.5),
	"west": Vector2(-11.7, 1.5),
	"east": Vector2(11.7, 1.5),
	"entry": Vector2(0, 17.1),
	"outside": Vector2(0, 24),
	"pier": Vector2(21, 39.5),
	"door": Vector2(-19.32, 42),
	"alcove": Vector2(-23.55, 41.72),
	"brew": Vector2(-23.445, 42.47),
	"mill": Vector2(53, -24.72),
	"stones": Vector2(0, 58.5),
	"wood": Vector2(-11, 247),
	"forest": Vector2(-36, 253),
	"stairs": Vector2(0, -3),
	"viaduct": Vector2(0, 103),
	"station": Vector2(25.5, 89.4),
	"cliff": Vector2(-1.49, -33.86)
}


class Record:
	var label: String
	var previous: Transform3D
	var count: int = 0
	var walls: int = 0
	var across: int = 0
	var hidden: int = 0
	var outside: int = 0
	var closed: int = 0
	var speed: float = 0
	var degree: float = 0
	var minimum: float = INF
	var closest: float = INF
	var fastest: Transform3D
	var worst: Transform3D
	var troubled: Vector2
	var jumps: int = 0
	var where: Vector2
	var direction: float = 0
	var first: String = ""

	func _init(id: String, traveller: Traveller) -> void:
		label = id
		previous = traveller.camera.global_transform

	func sample(walker: Traveller, dt: float) -> void:
		var lens: Camera3D = walker.camera
		var placement: Transform3D = lens.global_transform
		var eye: Vector3 = placement.origin
		var gap: float = previous.origin.distance_to(eye) / dt
		var turn: float = (
			rad_to_deg(
				previous.basis.get_rotation_quaternion().angle_to(
					placement.basis.get_rotation_quaternion()
				)
			)
			/ dt
		)
		count += 1
		var fails: int = walls + across + hidden + outside + closed
		var pivot: Vector3 = (
			walker.hero.global_position + Vector3.UP * (1.63 + 0.18 * walker.swimming)
		)
		var paths: SchoolPaths = walker.paths
		var mask: int = walker.secret_mask
		if paths.lens_blocked(eye, mask):
			walls += 1
		if paths.layout_at(walker.point).crosses(previous.origin, eye, SceneLayout.LENS, mask):
			across += 1
		if paths.layout_at(walker.point).crosses(pivot, eye, SceneLayout.LENS, mask):
			hidden += 1
		for door: SchoolDoor in walker.doors:
			if door.blocks(eye):
				closed += 1
		var extent: Rect2 = lens.get_viewport().get_visible_rect()
		var sight: Vector2 = lens.unproject_position(pivot)
		if lens.is_position_behind(pivot) or not extent.grow(-2).has_point(sight):
			outside += 1
		if (
			(gap > 24.06 or turn > 490 or fails < walls + across + hidden + outside + closed)
			and "--spikes" in OS.get_cmdline_user_args()
		):
			var message: String = "SHIFT %s #%d speed %.2f spin %.2f yaw %.2f eye %s prev %s head %s look %s uv %s"
			print(
				(
					message
					% [
						label,
						count,
						gap,
						turn,
						walker.yaw,
						eye,
						previous.origin,
						pivot,
						lens.rotation,
						sight
					]
				)
			)
		if fails == 0 and walls + across + hidden + outside + closed > 0:
			troubled = walker.point
			worst = placement
			first = "pos " + str(troubled) + " eye " + str(eye) + " pivot " + str(pivot)
		minimum = minf(minimum, pivot.distance_to(eye))
		closest = minf(closest, walker.hero.global_position.distance_to(eye))
		if speed < gap:
			speed = gap
			fastest = placement
			where = walker.point
			direction = walker.yaw
		degree = maxf(degree, turn)
		if gap > 35 or turn > 490:
			jumps += 1
		previous = placement

	func report() -> void:
		print(
			"LENS ",
			label,
			" n ",
			count,
			" clipped ",
			walls,
			" swept ",
			across,
			" hidden ",
			hidden,
			" lost ",
			outside,
			" door ",
			closed,
			" min ",
			snappedf(minimum, 0.01),
			" speed ",
			snappedf(speed, 0.1),
			" spin ",
			snappedf(degree, 0.1),
			" jumps ",
			jumps,
			" at ",
			where,
			" yaw ",
			snappedf(direction, 0.01)
		)
		if not first.is_empty():
			print("OCCLUSION ", label, " ", first)


func _rate(usual: int) -> int:
	for arg: String in OS.get_cmdline_user_args():
		if arg.begins_with("--hz="):
			return clampi(arg.trim_prefix("--hz=").to_int(), 15, 144)
	return usual


func exercise() -> void:
	var player: PlayerScreen = pupil()
	var other: PlayerScreen = pupil(1) if game.players.size() > 1 else null
	if "--galleries" in OS.get_cmdline_user_args():
		await _galleries(player)
		return
	if "--branches" in OS.get_cmdline_user_args():
		await _branches(player)
		return
	var run_all: bool = "--routes" in OS.get_cmdline_user_args()
	var normal: bool = not "--routes-only" in OS.get_cmdline_user_args()
	if normal:
		for id: String in STOPS:
			if other:
				other.world.traveller.place(STOPS[id] + Vector2(0.35, 0))
				simulate(other, 0.18)
			await _orbit(player, id)
		await _arch_jump(player)
	if run_all or not normal:
		await _travel(player)
	if normal and "--brief" not in OS.get_cmdline_user_args():
		await _branches(player)


func _galleries(player: PlayerScreen) -> void:
	var walker: Traveller = player.world.traveller
	game.session.clock = 600
	player.save.change_day(21)
	player.world.sync_season()
	player.ui.hide()
	for id: String in ["grove", "star", "tide"]:
		var hall: Node3D = player.world.wings.get_node("Skyways/Bridge_" + id)
		for point: Vector2 in [
			Vector2(0, -1.62),
			Vector2(-0.49, -4),
			Vector2(0, -6.41),
			Vector2(0.55, -8),
			Vector2(0, -10.38)
		]:
			var feet: Vector3 = hall.to_global(Vector3(point.x, 0, point.y))
			await _orbit(player, id + "_" + str(roundi(-point.y * 100)), SchoolPaths.flat(feet))
		var site: Vector3 = hall.to_global(Vector3(0, 0, -6))
		walker.place(SchoolPaths.flat(site), hall.global_rotation.y)
		walker.tilt = 0.207
		simulate(player, 0.61)
		var eye: Vector3 = hall.to_local(walker.camera.position)
		print("APPROACH ", id, " ", eye, " tilt ", walker.camera.rotation.x)
		_expect(absf(eye.x - 0.27) < 0.001, "centred between columns " + id)
		if "--brief" not in OS.get_cmdline_user_args():
			await _capture("view_" + id)
		for side: int in [-1, 1]:
			walker.yaw = hall.global_rotation.y + side * PI / 2
			walker.tilt = 0.02
			for i: int in range(90):
				walker.follow(1.0 / 60)
			var lens: Camera3D = walker.camera
			var pitch: float = lens.rotation.x
			_expect(absf(pitch) < deg_to_rad(13.5), "horizon at side arch " + id)
			print(
				"ACROSS ",
				id,
				" ",
				side,
				" pitch ",
				rad_to_deg(pitch),
				" eye ",
				hall.to_local(lens.position)
			)
			if "--brief" not in OS.get_cmdline_user_args():
				await _capture("bay_" + id + "_" + str(side))


func _orbit(player: PlayerScreen, id: String, position: Vector2 = Vector2.INF) -> void:
	var walker: Traveller = player.world.traveller
	var start: Vector2 = position if position.is_finite() else STOPS[id]
	var site: Vector2 = walker.paths.nearest(start, 3)
	if not site.is_finite():
		_expect(false, "stand by " + id)
		return
	walker.distance = 4.814
	walker.place(site, 0)
	simulate(player, 0.55)
	var sample: Record = Record.new(id, walker)
	var rate: int = _rate(60)
	var turns: int = roundi(TAU / 2.5 * rate)
	for i: int in range(1, turns + 1):
		walker.yaw += TAU / turns
		walker.tilt = 0.02 + 0.24 * sin(TAU * i / turns * 2.0)
		walker.follow(1.0 / rate)
		sample.sample(walker, 1.0 / rate)
	_report(sample)
	if (
		id in ["light", "threshold", "door", "stones", "wood", "cliff"]
		and not "--brief" in OS.get_cmdline_user_args()
	):
		walker.camera.global_transform = sample.worst if sample.first else sample.fastest
		await _capture("lens_" + id)


func _report(sample: Record) -> void:
	sample.report()
	_expect(
		sample.walls + sample.hidden + sample.closed + sample.across == 0,
		"clear view " + sample.label
	)
	_expect(sample.outside == 0, "head inside viewport " + sample.label)
	_expect(sample.jumps == 0, "continuous following " + sample.label)


func _arch_jump(player: PlayerScreen) -> void:
	var walker: Traveller = player.world.traveller
	walker.home()
	simulate(player, 1.3)
	player.command("to/stars")
	player.controls.keys[&"guide"] = true
	var record: Record = Record.new("leap", walker)
	for i: int in range(52):
		if i == 16:
			walker.jump()
		player.tick(1.0 / 25)
		record.sample(walker, 1.0 / 25)
		if i == 23:
			_expect(walker.jump_height > 0.8, "jump by lamp")
			if not "--brief" in OS.get_cmdline_user_args():
				await _capture("leap")
	if not "--brief" in OS.get_cmdline_user_args():
		await _capture("enter_arch")
	player.controls.clear()
	_report(record)
	_expect(record.closest >= 3, "retain three metres during the jump")
	print("LENS_LEAP ", record.closest)


func _travel(player: PlayerScreen) -> void:
	var walker: Traveller = player.world.traveller
	walker.home()
	simulate(player, 0.51)
	var rate: int = _rate(30)
	var dt: float = 1.0 / rate
	for target: String in [
		"stars",
		"bells",
		"hall",
		"yard",
		"hut",
		"brew",
		"mill",
		"lake",
		"stones",
		"station",
		"forest",
		"meadow",
		"pitch",
		"yard"
	]:
		var record: Record = Record.new("to_" + target, walker)
		player.command("to/" + target)
		var goal: Vector2 = walker.goal
		var site: Vector2 = SchoolPaths.flat(School.point(walker.paths.site(target)))
		var allowance: float = 1.24 if target == "pitch" and game.players.size() == 2 else 0.02
		_expect(
			walker.destination != "" and goal.distance_to(site) <= allowance, "marker for " + target
		)
		player.controls.keys[&"guide"] = true
		for i: int in range(rate * 55):
			player.tick(dt)
			record.sample(walker, dt)
			if walker.destination.is_empty():
				break
		_expect(walker.point.distance_to(goal) < 0.6, "reach " + target)
		player.controls.clear()
		_report(record)


## Trunks have collision volumes. Snow-covered branches are alpha cutouts,
## so compare their contribution to the actual hero and door on screen.
func _branches(player: PlayerScreen) -> void:
	var stage: Stage = player.world
	var camera: Camera3D = stage.camera
	var walker: Traveller = stage.traveller
	var tree: WorldPiece = stage.court.get_node("Trees/LanternTree")
	player.save.change_day(21)
	stage.sync_season()
	player.ui.hide()
	walker.place(STOPS.east, -PI / 2)
	walker.tilt = 0.207
	walker.distance = 4.814
	simulate(player, 1.3)
	stage.weather.hide()
	await _capture("clear_belfry")
	var normal: Image = camera.get_viewport().get_texture().get_image()
	var centre: Vector2 = camera.unproject_position(walker.hero.position + Vector3.UP * 1.35)
	tree.art.hide()
	await _frames(3)
	var no_tree: Image = camera.get_viewport().get_texture().get_image()
	var lost: float = _branch_fraction(normal, no_tree, centre)
	tree.art.show()
	# Place the lens behind the same branches to test that the metric
	# detects the occlusion even though no trunk intersects the boom.
	var view: Transform3D = camera.global_transform
	camera.position = walker.hero.position + Vector3(-4.71, 1.38, 1.35)
	# Keep the world lighting of this camera for the control frame.
	HeroView.follow(walker.hero, player.save.player, false)
	await _frames(3)
	var obscured: Image = camera.get_viewport().get_texture().get_image()
	centre = camera.unproject_position(walker.hero.position + Vector3.UP * 1.35)
	tree.art.hide()
	await _frames(3)
	var control: float = _branch_fraction(
		obscured, camera.get_viewport().get_texture().get_image(), centre
	)
	tree.art.show()
	HeroView.follow(walker.hero, player.save.player, true)
	camera.global_transform = view
	stage.weather.show()
	print("BOUGH hero pixels obscured ", lost, " compared to ", control)
	_expect(lost < 0.043 and control > 0.18, "belfry entrance clear of low boughs")
	await _under_fir(player, tree)
	if game.players.size() == 2:
		var other: PlayerScreen = game.players[1]
		other.ui.hide()
		other.save.change_day(21)
		other.world.sync_season()
		# Move the first subject out of range. A shared focus uniform
		# would now reveal the occlusion on the second camera.
		walker.home()
		simulate(player, 0.93)
		var second_tree: WorldPiece = other.world.court.get_node("Trees/LanternTree")
		await _under_fir(other, second_tree)


func _branch_fraction(drawn: Image, clear: Image, centre: Vector2) -> float:
	var span: float = drawn.get_height() * 0.32
	var box: Rect2i = Rect2i(Rect2(centre - Vector2(0.5, 0.7) * span, Vector2(span, 1.21 * span)))
	box = box.intersection(Rect2i(Vector2i.ZERO, drawn.get_size()))
	var total: int = 0
	var covered: int = 0
	for y: int in range(box.position.y, box.end.y, 2):
		for x: int in range(box.position.x, box.end.x, 2):
			total += 1
			var delta: Color = drawn.get_pixel(x, y) - clear.get_pixel(x, y)
			if maxf(absf(delta.r), maxf(absf(delta.g), absf(delta.b))) > 0.149:
				covered += 1
	return float(covered) / maxi(1, total)


func _under_fir(player: PlayerScreen, tree: WorldPiece) -> void:
	var stage: Stage = player.world
	var camera: Camera3D = stage.camera
	var walker: Traveller = stage.traveller
	walker.place(Vector2(8.98, 7.37), PI)
	walker.tilt = 0.207
	walker.distance = 4.814
	simulate(player, 1.3)
	stage.weather.hide()
	var centre: Vector2 = camera.unproject_position(walker.hero.position + Vector3.UP * 1.32)
	await _capture("under_fir" if player == game.players[0] else "under_fir_right")
	var open: Image = camera.get_viewport().get_texture().get_image()
	# Keep the world lighting of this camera for the control frame.
	HeroView.follow(walker.hero, player.save.player, false)
	await _frames(3)
	var before: Image = camera.get_viewport().get_texture().get_image()
	tree.art.hide()
	await _frames(3)
	var clear: Image = camera.get_viewport().get_texture().get_image()
	var control: float = _branch_fraction(before, clear, centre)
	var hidden: float = _branch_fraction(open, clear, centre)
	print("UNDER FIR before ", control, " after ", hidden)
	_expect(control > 0.4 and hidden < 0.08, "see the hero under dense branches")
	tree.art.show()
	HeroView.follow(walker.hero, player.save.player, true)
	stage.weather.show()
