extends SchoolProbe


## Test the displayed road, the actors in front of the camera, and the same
## interactive route on the other side of the arch, with normal game shaders.
func exercise() -> void:
	var left: PlayerScreen = pupil()
	var right: PlayerScreen = pupil(1) if game.players.size() == 2 else null
	_position(left, 0)
	if right:
		_position(right, 1)
	await _capture("gate")
	await _eyes(left)
	if right:
		await _eyes(right)
		_expect(_road(left).strip == _road(right).strip, "two seasons share the same paving")
		_expect(_road(left)._paint != _road(right)._paint, "independent snow for both players")
		var first: MeadowGrass = left.world.valley.fields[0]
		var second: MeadowGrass = right.world.valley.fields[0]
		_expect(first.grass.multimesh == second.grass.multimesh, "one grass mesh across views")
		_expect(first.grass.visible and not second.grass.visible, "independent snow cover")
	else:
		_position(left, 1)
		await _capture("frozen")
		_position(left, 0)
	await _follow(left)
	if right:
		await _follow(right)


func _road(player: PlayerScreen) -> EstateTrail:
	return player.world.valley.get_node("Тракт/Через ворота")


func _position(player: PlayerScreen, month: int) -> void:
	var stage: Stage = player.world
	player.ui.hide()
	player.save.change_day(month * 21)
	stage.sync_season()
	stage.traveller.place(Vector2(0, 28), 0)
	stage.traveller.tilt = 0.207
	stage.traveller.distance = 4.814
	simulate(player, 1.27)
	var gate: WallPassage = stage.court.get_node("Architecture/SouthWall/Arch")
	var entry: WorldAnchor = gate.get_node("Threshold")
	var road: EstateTrail = _road(player)
	_meadow(stage, month)
	_expect(
		(
			not gate is SchoolDoor
			and stage.traveller.paths.can_step(SchoolPaths.flat(entry.global_position))
		),
		"open arch for an arriving pupil"
	)
	_expect(
		road.strip.dots[0].distance_to(entry.global_position) < 0.001,
		"paved up to the actual threshold"
	)
	var lanes: int = 0
	var sparks: int = 0
	var drifts: int = 0
	var grass: int = 0
	var leaves: int = 0
	for track: EstateTrail in stage.valley.trails:
		if track.role not in [EstateTrail.Role.LANE, EstateTrail.Role.STATION]:
			continue
		lanes += 1
		var lights: DancingMotes = track.get_node("Искры")
		var count: int = lights.stars.multimesh.instance_count
		var length: float = track.guide_curve(track.global_transform).get_baked_length()
		_expect(
			count == ceili(length / 0.6) + 1 and count > 20, "motes every 60 cm on " + track.name
		)
		sparks += count
		_expect(
			(
				track._litter.visible == (month != 1)
				and track._winter_edges[0].visible == (month == 1)
			),
			"shoulders match the current season on " + track.name
		)
		drifts += track.strip.banks.instance_count
		leaves += track.strip.litter.instance_count
		grass += track.strip.grass.instance_count
	print(
		"LANES ",
		lanes,
		" sparks ",
		sparks,
		" drifts ",
		drifts,
		" leaves ",
		leaves,
		" stems ",
		grass
	)
	_expect(
		lanes == 9 and sparks >= 835 and grass > 6400 and drifts > 500 and leaves > 500,
		"full valley borders"
	)
	_groups(stage, month)


func _meadow(stage: Stage, month: int) -> void:
	_expect(stage.valley.fields.size() == 1, "one local grass patch")
	if stage.valley.fields.is_empty():
		return
	var field: MeadowGrass = stage.valley.fields[0]
	var verge: TrailVerge = field.get_parent() as TrailVerge
	var blades: MultiMeshInstance3D = field.grass
	var material: ShaderMaterial = blades.material_override as ShaderMaterial
	var plot: MultiMesh = blades.multimesh
	_expect(blades.visible == (month != 1), "hide the meadow grass in snow")
	_expect(plot.mesh.get_faces().size() >= 15, "tuft has separate blades")
	_expect(
		plot.instance_count > 1000 and (not PhoneGraphics.enabled or plot.instance_count < 2000),
		"bounded grass instance count"
	)
	var cover: Texture2D = material.get_shader_parameter("trail_cover")
	_expect(cover and cover == verge.cover, "grass avoids the current path layout")
	var water: Node3D = field.get_node(field.lake)
	var house: Node3D = field.get_node(field.cottage)
	var lake_pose: Transform3D = material.get_shader_parameter("water_space")
	var cottage_pose: Transform3D = material.get_shader_parameter("house_space")
	_expect(lake_pose == water.global_transform.affine_inverse(), "lake clearing follows the water")
	_expect(
		cottage_pose == house.global_transform.affine_inverse(),
		"house clearing follows the cottage"
	)
	for lane: EstateTrail in stage.valley.trails:
		if lane.role != EstateTrail.Role.WOODLAND:
			continue
		var soil: Texture2D = lane._paint.get_shader_parameter("soil")
		var snow: bool = lane._paint.get_shader_parameter("snow")
		_expect(soil == SurfaceFinish.SOIL, "woodland soil on " + lane.name)
		_expect(snow == (month == 1), "season on " + lane.name)


func _groups(stage: Stage, season: int) -> void:
	var beds: BatchedScenery
	for group: BatchedScenery in stage.valley.groups:
		if group.name == "Подлесок":
			beds = group
	if not beds:
		_expect(false, "low plants are grouped")
		return
	var hits: Dictionary[Vector3i,int] = {}
	var count: int = 0
	for child: Node in beds._batches.get_children():
		var bed: MultiMeshInstance3D = child as MultiMeshInstance3D
		count += 1
		for i: int in range(bed.multimesh.instance_count):
			var pose: Transform3D = bed.global_transform * bed.multimesh.get_instance_transform(i)
			var key: Vector3i = Vector3i((pose.origin * 100).round())
			hits[key] = hits.get(key, 0) + 1
	var attached: int = 0
	var missing: int = 0
	for bed: WorldPiece in beds.sources:
		if bed.model_for(season).is_empty():
			continue
		attached += 1
		if not hits.has(Vector3i((bed.global_position * 100).round())) or bed.art:
			missing += 1
	print("BEDS season ", season, " objects ", attached, " meshes ", count, " missing ", missing)
	_expect(attached >= 119 and missing == 0, "all grouped plantings at their edited positions")
	_expect(count < attached, "fewer material groups than individual plantings")


func _eyes(player: PlayerScreen) -> void:
	var stage: Stage = player.world
	var camera: Camera3D = stage.camera
	var pupil_near: SchoolActor = stage.people[9]
	var before: Vector3 = pupil_near.position
	var saved: Transform3D = camera.global_transform
	stage.weather.hide()
	var centre: Vector3 = pupil_near.position + Vector3.UP * 1.25
	camera.global_position = centre + Vector3.BACK * 1.23
	camera.look_at(centre)
	await _frames(3)
	var clear: Image = player.viewport.get_texture().get_image()
	pupil_near.hide()
	await _frames(3)
	var empty: Image = player.viewport.get_texture().get_image()
	pupil_near.show()
	HeroView.follow(stage.traveller.hero, player.save.player, false)
	await _frames(3)
	var close: Image = player.viewport.get_texture().get_image()
	var pixels: int = _different(clear, empty)
	var crowded: int = _different(close, empty)
	print("LANE portrait at boom ", pixels, " control ", crowded)
	_expect(crowded > 7000 and pixels < crowded * 0.02, "nearby walker leaves the lens clear")
	HeroView.follow(stage.traveller.hero, player.save.player, true)
	camera.global_transform = saved
	stage.weather.show()
	_expect(
		pupil_near.position == before and stage.reachable.has(9),
		"Yan keeps walking and remains reachable"
	)
	player.ui.show()
	player.conversation(9)
	simulate(player, 0.84)
	_expect(
		stage.in_dialogue() and pupil_near.visible and not stage.traveller.hero.visible,
		"an intentional portrait still reaches the camera"
	)
	await _capture("talk" + str(player.save.player))
	player.command("close")
	player.ui.hide()
	simulate(player, 0.78)


func _different(a: Image, b: Image) -> int:
	var pixels: int = 0
	var centre: Vector2i = a.get_size() / 2
	for x: int in range(centre.x - 77, centre.x + 77):
		for y: int in range(centre.y - 65, centre.y + 65):
			var delta: Color = a.get_pixel(x, y) - b.get_pixel(x, y)
			if absf(delta.r) + absf(delta.g) + absf(delta.b) > 0.21:
				pixels += 1
	return pixels


func _follow(player: PlayerScreen) -> void:
	var stage: Stage = player.world
	stage.traveller.home()
	var path: SchoolPaths = stage.context.paths
	var target: Vector2 = SchoolPaths.flat(School.point(path.site("hut")))
	var lanes: PackedVector2Array = path.trails.bends(
		stage.traveller.point, target, path.destinations, false
	)
	_expect(lanes.size() >= 4, "route via the arch and the cottage fork")
	if not journey(player, "to/hut"):
		_expect(false, "walk to the moved road at the cottage")
		return
	simulate(player, 0.58)
	await _capture("hut" + str(player.save.player))
	_expect(journey(player, "to/yard"), "walk back through the arch")
	simulate(player, 1.31)
	var gate: WallPassage = stage.court.get_node("Architecture/SouthWall/Arch")
	_expect(gate.visible and not gate is SchoolDoor, "the way back remains open")
