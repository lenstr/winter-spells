extends SchoolProbe


func exercise() -> void:
	var first: PlayerScreen = pupil()
	if game.players.size() == 2:
		var second: PlayerScreen = pupil(1)
		_expect(_meet(first, 6), "meet Nika")
		_expect(_meet(second, 7), "meet Alt")
		first.press(&"use", true)
		second.press(&"use", true)
		simulate(first, 0.82)
		simulate(second, 0.91)
		await _capture("two_portraits")
		_expect(first.world.talking == 6 and second.world.talking == 7, "independent portraits")
		first.command("ask")
		second.command("close")
		_expect(first.menu.conversation and not second.menu.visible, "finish independently")
		simulate(second, 0.45)
		_expect(
			first.world.lens.visible and not second.world.lens.visible, "separate portrait focus"
		)
		return
	var stage: Stage = first.world
	var school: Classmates = stage.pupils
	var walks: Dictionary[int, PupilPlaces.Walk] = game.session.paths.pupils.walks
	_expect(walks.size() == 8, "eight pupils with their own walks")
	for id: int in [6, 7, 11, 12, 13, 9, 8, 10]:
		var person: Pupil = school.find(id)
		var label: String = str(School.inhabitants[id].name)
		_expect(_visit(first, person), "a stop of " + label)
		_expect(person.place in walks[id].chain(false), "authored stop of " + label)
		_expect(_meet(first, id), "talk to " + label)
		if stage.target != id:
			print("Unexpected target ", stage.target, " ", stage.traveller.point, " ", person.at)
			continue
		var point: Vector2 = person.at
		if id in [6, 11]:
			var key: String = "person/%d" % id
			await _capture("approach_" + str(id))
			_expect(first.ui.hits.has(key), "visible badge " + label)
			if not first.ui.hits.has(key):
				continue
			var pointer: Vector2 = first.ui.hits[key].get_center()
			first.pointer_down(-1, pointer, false)
			first.pointer_up(-1, pointer)
		else:
			first.press(&"use", true)
		simulate(first, 0.81)
		_expect(
			stage.talking == id and first.menu.description == person.place.line,
			"line from the stop " + label
		)
		_expect(first.menu.has_action("ask"), "question " + label)
		_expect(first.menu.has_action("pupil-plans"), "plans " + label)
		_expect(stage.lens.visible != first.save.economy, "focus on " + label)
		await _capture("portrait_" + str(id))
		if id == 10:
			await _emotion(first, stage.people[id])
		first.press(&"use", true)
		simulate(first, 0.51)
		_expect(
			first.menu.description == walks[id].reply and not first.menu.has_action("ask"),
			"answer " + label
		)
		_expect(point == person.at and stage.talking == id, "pause without losing steps")
		first.command("close")
		_expect(stage.talking < 0 and not first.menu.visible, "leave dialogue")
		simulate(first, 0.45)
		_expect(not stage.lens.visible, "no portrait focus outside the conversation")
	# If nobody answers a greeting, the errand must continue.
	var nika: Pupil = school.find(6)
	_visit(first, nika)
	var before: PupilPlaces.Spot = nika.place
	_clock(first, nika.current().until + 1)
	_pass(first, 1.5)
	_expect(nika.moving(), "Nika goes to the next stop")
	var ahead: Vector2 = Vector2(-sin(nika.heading), -cos(nika.heading))
	stage.traveller.place(nika.at + ahead * 1.9, nika.heading + PI)
	_pass(first, 1.2)
	_expect(nika.speed < 0.4 and stage.target == 6, "stop and greet")
	var point: Vector2 = nika.at
	_pass(first, 9)
	_expect(nika.at.distance_to(point) > 0.42, "resume walk")
	_pass(first, 24)
	_expect(nika.place != before and nika.place.line != before.line, "new stop new story")
	first.save.change_day(24)
	stage.sync_season()
	_clock(first, 2)
	var emma: Pupil = school.find(10)
	for step: int in range(80):
		if emma.skating:
			break
		_pass(first, 1)
	_expect(emma.skating, "winter itinerary")
	_expect(_meet(first, 10), "meet on ice")
	await _capture("skating")
	_clock(first, School.DAY)
	var late: Pupil
	for id: int in walks:
		var person: Pupil = school.find(id)
		var watch: bool = person.place == walks[id].evening(true)
		var home: bool = person.place.venue and person.place.venue.private()
		_expect(watch or home, "evening of " + person.entry.title)
		if watch and person.place.evening_line:
			late = person
	_expect(late != null, "somebody watches the evening school")
	if late:
		_expect(_meet(first, late.entry.index), "find evening stop")
		first.press(&"use", true)
		simulate(first, 0.71)
		await _capture("evening")
		_expect(first.menu.description == late.place.evening_line, "evening line")


func _clock(player: PlayerScreen, clock: float) -> void:
	game.session.clock = clock
	simulate(player, 0.3)


## The first long stop of the walk, between two lessons.
func _visit(player: PlayerScreen, person: Pupil) -> bool:
	var walk: PupilPlaces.Walk = game.session.paths.pupils.walks[person.entry.index]
	for visit: PupilDay.Visit in person.day.visits:
		if visit.spot in walk.stops and visit.until - visit.from > 9:
			# Nobody vanishes in front of the hero. Look away before the jump.
			var away: Vector2 = Vector2(0, -66)
			if person.at.distance_to(away) < 30:
				away = Vector2(0, 12)
			player.world.traveller.place(away, 0)
			simulate(player, 0.1)
			_clock(player, visit.from + 1)
			return person.resting()
	return false


func _pass(player: PlayerScreen, seconds: float) -> void:
	for step: int in range(ceili(seconds * 60)):
		player.tick(1.0 / 60)
		game.session.tick(1.0 / 60)


func _meet(player: PlayerScreen, id: int) -> bool:
	var stage: Stage = player.world
	var walker: Traveller = stage.traveller
	var person: Pupil = stage.pupils.find(id)
	for i: int in range(16):
		var angle: float = person.heading + PI + i * TAU / 16
		var at: Vector2 = person.at + Vector2(sin(angle), cos(angle)) * 2.21
		if not walker.paths.clear_segment(person.at, at):
			continue
		walker.place(at, angle)
		simulate(player, 0.25)
		if stage.target == id:
			simulate(player, 0.46)
			return true
	return false


func _emotion(player: PlayerScreen, actor: SchoolActor) -> void:
	var rig: Skeleton3D = actor.rig
	var smile: int = rig.find_bone("normal")
	var frown: int = rig.find_bone("sad")
	var jaw: int = rig.find_bone("jaw")
	var mouth: int = rig.find_bone("mouth")
	_expect(mini(mini(smile, frown), mini(jaw, mouth)) >= 0, "two expressions share one head")
	for sad: bool in [true, false]:
		actor.sad = sad
		player.world.reply()
		var gap: float = 0
		for i: int in range(19):
			simulate(player, 1.0 / 60)
			var active: int = jaw if sad else mouth
			gap = maxf(gap, rig.get_bone_pose_position(active).length())
		var visible: int = frown if sad else smile
		var hidden: int = smile if sad else frown
		_expect(
			rig.get_bone_pose_scale(visible).x > 0.98 and rig.get_bone_pose_scale(hidden).x < 0.01,
			"one visible mouth"
		)
		_expect(gap > 0.014, "jaw follows speech")
		var palette: PosePalette = rig as PosePalette
		var calls: int = palette.uploaded if palette else 0
		await _capture("sad" if sad else "happy")
		if ArtPack.gpu_skin:
			_expect(palette != null and palette.uploaded > calls, "upload animated pose")
			var chosen: int = jaw if sad else mouth
			var pose: Transform3D = (
				rig.get_bone_global_pose(chosen) * rig.get_bone_global_rest(chosen).affine_inverse()
			)
			await _sample_palette(palette, chosen, pose.origin)


func _sample_palette(palette: PosePalette, bone: int, expected: Vector3) -> void:
	# A WebGL colour buffer may clamp float texture readback. Perform
	# the comparison in shader precision and read an ordinary colour.
	var probe: SubViewport = SubViewport.new()
	probe.size = Vector2i(16, 16)
	probe.disable_3d = true
	probe.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	var test: ColorRect = ColorRect.new()
	test.size = Vector2(16, 16)
	var shader: Shader = new_shader()
	var mat: ShaderMaterial = ShaderMaterial.new()
	mat.shader = shader
	var part: MeshInstance3D = palette.get_child(0) as MeshInstance3D
	var actual: ShaderMaterial = part.material_override as ShaderMaterial
	mat.set_shader_parameter("matrices", actual.get_shader_parameter("matrices"))
	mat.set_shader_parameter("bone", bone)
	mat.set_shader_parameter("expected", expected)
	test.material = mat
	probe.add_child(test)
	game.add_child(probe)
	await _frames(3)
	var match_pixel: Color = probe.get_texture().get_image().get_pixel(7, 7)
	_expect(
		match_pixel.g > 0.95 and match_pixel.r < 0.05 and match_pixel.b < 0.05,
		"GPU matrix matches live jaw"
	)
	probe.queue_free()


func new_shader() -> Shader:
	var shader: Shader = Shader.new()
	shader.code = """
shader_type canvas_item;
render_mode unshaded;
uniform sampler2D matrices : filter_nearest, repeat_disable;
uniform int bone;
uniform vec3 expected;
void fragment() {
	vec3 at = vec3(
		texelFetch(matrices, ivec2(0, bone), 0).a,
		texelFetch(matrices, ivec2(1, bone), 0).a,
		texelFetch(matrices, ivec2(2, bone), 0).a
	);
	COLOR = distance(at,expected)<0.0001 ? vec4(0.,1.,0.,1.) : vec4(1.,0.,0.,1.);
}
"""
	return shader
