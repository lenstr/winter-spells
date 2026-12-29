@tool
extends "fixture.gd"

const Studies = preload("studies.gd")

const COURT: String = "res://game/scenes/courtyard.tscn"
const TARGETS: Dictionary[String,Vector3] = {
	"Benches/West1": Vector3(-0.2, 0, 6.6),
	"Lanterns/West1": Vector3(2.95, 0, 10.1),
	"Architecture/SouthWall/Arch": Vector3(4.75, 0, 0),
}


func _enter_tree() -> void:
	set_process(false)
	if "--edit-copy" in OS.get_cmdline_user_args() and FileAccess.file_exists("res://fixture-only"):
		_last_frame = Time.get_ticks_msec()
		set_process(true)
		get_tree().create_timer(300).timeout.connect(_abort)
		exercise.call_deferred()


func _pose() -> void:
	var camera: Camera3D = EditorInterface.get_editor_viewport_3d().get_camera_3d()
	if camera:
		camera.position = Vector3(1.82, 5.48, 15.56)
		camera.look_at(Vector3(0, 1.52, 6.85))


func exercise() -> void:
	await _frames(12)
	await _open(COURT)
	var root: Node = EditorInterface.get_edited_scene_root()
	_check(root != null and root.scene_file_path == COURT, "open courtyard in 3D")
	if not root or root.scene_file_path != COURT:
		get_tree().quit(1)
		return
	var selection: EditorSelection = EditorInterface.get_selection()
	RenderingServer.frame_pre_draw.connect(_pose)
	await _frames(5)
	for path: String in TARGETS:
		var actor: Node3D = root.get_node(path)
		selection.clear()
		selection.add_node(actor)
		EditorInterface.edit_node(actor)
		await _frames(3)
		_check(selection.get_selected_nodes().has(actor), "select " + path)
		var art: Node3D = actor.get("art")
		_check(art != null and art.get_child_count() > 0, "preview " + path)
		if path.begins_with("Benches"):
			await _capture("before")
			actor.rotation.y = 0.0
		actor.position = TARGETS[path]
	await _duplicate_examples(root)
	_move_towers(root)
	selection.clear()
	EditorInterface.mark_scene_as_unsaved()
	await _frames(6)
	_check(EditorInterface.save_scene() == OK, "save")
	await _open(COURT, true)
	root = EditorInterface.get_edited_scene_root()
	for path: String in TARGETS:
		var actor: Node3D = root.get_node(path)
		_check(actor.position.is_equal_approx(TARGETS[path]), "reload " + path)
	var lamp: Node3D = root.get_node("Lanterns/West1")
	selection.add_node(lamp)
	EditorInterface.edit_node(lamp)
	await _frames(10)
	await _capture("after")
	await _light_map(root as SchoolDistrict, lamp)
	RenderingServer.frame_pre_draw.disconnect(_pose)
	await _inspect_towers(root)
	await _pond()
	await _low_planting()
	await _roads()
	await _braziers()
	await _orchard()
	await _locations()
	await _reef()
	await _watch()
	await _counter()
	await _performance()
	await _sorting()
	var studies: Studies = Studies.new(self)
	await studies.run()
	await _frames(8)
	print(
		"EDITOR frames ",
		Engine.get_frames_drawn(),
		" elapsed ",
		Time.get_ticks_msec(),
		" ms requested ",
		_forced
	)
	print("WINTER_EDITOR_RESULT ", errors)
	get_tree().quit(0 if errors == 0 else 1)


func _light_map(district: SchoolDistrict, lamp: Node3D) -> void:
	var field: GroundLight = district._light.get_node("Рассеянный свет")
	_check(
		field != null and not field.owner and field.revision > 0,
		"generated light map in the 3D editor"
	)
	if not field:
		return
	var initial: Vector3 = lamp.global_position
	# In autumn a nearby pumpkin casts light on the post's former paving.
	var gourd: WorldPiece = district.get_node("Урожай/Под клёном")
	var old: Vector3 = Vector3(-5.9, 0, 8.5)
	var autumn: Color = field.weights_at(old)
	gourd.hide()
	await _frames(5)
	var prior: Color = field.weights_at(old)
	gourd.show()
	await _frames(5)
	var now: Color = field.weights_at(initial)
	print("Editor light map ", prior, " / pumpkin ", autumn, " -> ", now)
	_check(
		prior.r < 0.015 and prior.b < 0.045 and autumn.r - prior.r > 0.11,
		"no old glow after hiding pumpkin"
	)
	_check(now.r > 0.76 and now.b > 0.69, "warm pool and contact shadow after reload")
	var mark: LightPatch = lamp.get_node("Свет у подножия")
	var before: float = mark.strength
	mark.strength = 0
	await _frames(6)
	var off: Color = field.weights_at(initial)
	_check(now.r - off.r > 0.52 and absf(now.b - off.b) < 0.025, "edit only the warm light")
	await _capture("light_off")
	mark.strength = before
	await _frames(5)
	var again: Color = field.weights_at(initial)
	_check(again.is_equal_approx(now), "edit reflected light without rebaking assets")


func _braziers() -> void:
	var path: String = "res://game/rooms/bridge_grove.tscn"
	await _open(path)
	var passage: Node = EditorInterface.get_edited_scene_root()
	var torch: WallTorch = passage.get_node("Левый факел")
	RenderingServer.frame_pre_draw.connect(_cup_pose)
	await _frames(5)
	_check(
		torch.light.shadow_enabled and torch.bracket.mesh and torch.fire.mesh,
		"flame and forged support in 3D preview"
	)
	var twin: WallTorch = passage.get_node("Правый факел")
	_check(
		(
			torch.bracket.mesh == twin.bracket.mesh
			and torch.fire.material_override != twin.fire.material_override
		),
		"shared geometry and individual flames"
	)
	var selection: EditorSelection = EditorInterface.get_selection()
	selection.clear()
	selection.add_node(torch)
	EditorInterface.edit_node(torch)
	await _frames(8)
	var before: Vector3 = torch.target()
	torch.position += Vector3(0, 0.22, 0.031)
	torch.height = 1.27
	torch.reach = 6.15
	torch.embers = 31
	torch.softness = 2.15
	torch.preview_lit = false
	await _frames(4)
	_check(not torch.wick.visible and twin.wick.visible, "inspector extinguishes one torch")
	torch.preview_lit = true
	EditorInterface.mark_scene_as_unsaved()
	await _frames(8)
	_check(EditorInterface.save_scene() == OK, "save edited torch")
	await _open(path, true)
	passage = EditorInterface.get_edited_scene_root()
	torch = passage.get_node("Левый факел")
	var offset: Vector3 = torch.target() - before
	print("Editor flame moved ", offset)
	_check(
		offset.distance_to(Vector3(0, 0.2821, 0.031)) < 0.002,
		"wick target follows pole and flame height"
	)
	_check(
		(
			torch.burning
			and absf(torch.light.omni_range - 6.15) < 0.001
			and torch.ash.multimesh.visible_instance_count == 31
		),
		"torch properties after reload"
	)
	selection.clear()
	selection.add_node(torch)
	EditorInterface.edit_node(torch)
	await _frames(7)
	await _capture("torch")
	RenderingServer.frame_pre_draw.disconnect(_cup_pose)


func _cup_pose() -> void:
	var lens: Camera3D = EditorInterface.get_editor_viewport_3d().get_camera_3d()
	if lens:
		lens.position = Vector3(0.1, 2.52, -6.98)
		lens.look_at(Vector3(-1.32, 2.14, -8))


func _orchard() -> void:
	var route: String = "res://game/country/trees0.tscn"
	await _open(route)
	var root: Node = EditorInterface.get_edited_scene_root()
	var tree: Node3D = root.get_node("Ель2")
	var selection: EditorSelection = EditorInterface.get_selection()
	selection.clear()
	selection.add_node(tree)
	EditorInterface.edit_node(tree)
	var old: Vector3 = tree.position
	var next: Vector3 = Vector3(-104.29, -0.23, 20.0)
	_check(root.call("blocks", old, 0.2) == true, "original trunk")
	_check(root.call("blocks", next, 0.2) == false, "original path free")
	tree.position = next
	tree.rotation.y += 0.7
	EditorInterface.mark_scene_as_unsaved()
	await _frames(7)
	_check(
		root.call("blocks", old, 0.2) == false and root.call("blocks", next, 0.2) == true,
		"redraw after moving tree"
	)
	_check(EditorInterface.save_scene() == OK, "save orchard")
	await _open(route, true)
	root = EditorInterface.get_edited_scene_root()
	tree = root.get_node("Ель2")
	_check(
		tree.position.is_equal_approx(next) and root.call("blocks", next, 0.2) == true,
		"reload moved tree"
	)


func _locations() -> void:
	for path: String in [
		"res://game/scenes/flowers.tscn",
		"res://game/scenes/harbour.tscn",
		"res://game/scenes/country.tscn"
	]:
		await _open(path)
		var root: Node = EditorInterface.get_edited_scene_root()
		_check(root != null and root.scene_file_path == path, "open " + path)
		if path.ends_with("country.tscn"):
			var first: Node3D = root.get_node("Хутора/Ферма244")
			EditorInterface.get_selection().clear()
			EditorInterface.get_selection().add_node(first)
			EditorInterface.edit_node(first)
			RenderingServer.frame_pre_draw.connect(_farm_pose)
			await _frames(8)
			await _capture("farm")
			RenderingServer.frame_pre_draw.disconnect(_farm_pose)


func _farm_pose() -> void:
	var camera: Camera3D = EditorInterface.get_editor_viewport_3d().get_camera_3d()
	if camera:
		camera.position = Vector3(187, 24, 16)
		camera.look_at(Vector3(235, 6, 25))


func _reef() -> void:
	var path: String = "res://game/scenes/depths.tscn"
	await _open(path)
	var root: Node = EditorInterface.get_edited_scene_root()
	_check(root.scene_file_path == path, "open underwater kingdom")
	var visitor: Path3D = root.get_node("Лира")
	var curve: Curve3D = visitor.curve
	var old: Vector3 = curve.get_point_position(2)
	var move: Vector3 = Vector3(0.52, 0.12, 0.22)
	EditorInterface.get_selection().clear()
	EditorInterface.get_selection().add_node(visitor)
	EditorInterface.edit_node(visitor)
	RenderingServer.frame_pre_draw.connect(_reef_pose)
	await _frames(10)
	await _capture("pearl")
	curve.set_point_position(2, old + move)
	visitor.set("preview_distance", 0.38)
	EditorInterface.mark_scene_as_unsaved()
	await _frames(7)
	_check(EditorInterface.save_scene() == OK, "save swimming path")
	await _open(path, true)
	root = EditorInterface.get_edited_scene_root()
	visitor = root.get_node("Лира")
	_check(visitor.curve.get_point_position(2).is_equal_approx(old + move), "reload swimming path")
	_check(visitor.get_child_count() == 1, "single preview skeleton")
	await _capture("swimmer")
	RenderingServer.frame_pre_draw.disconnect(_reef_pose)


func _reef_pose() -> void:
	var camera: Camera3D = EditorInterface.get_editor_viewport_3d().get_camera_3d()
	if camera:
		var reef: Node3D = EditorInterface.get_edited_scene_root() as Node3D
		camera.position = reef.to_global(Vector3(3.21, -6.8, 27.5))
		camera.look_at(reef.to_global(Vector3(0, -4.18, 7.36)))


func _performance() -> void:
	var path: String = "res://game/places/finale.tscn"
	await _open(path)
	var root: Node = EditorInterface.get_edited_scene_root()
	_check(root.scene_file_path == path, "open seven lights")
	var actor: Marker3D = root.get_node("Players/Visitor")
	var ring: Marker3D = root.get_node("Constellation")
	_check(
		actor.get_child_count() == 1 and ring.get_child_count() == 7, "cast and seven star previews"
	)
	var old: Vector3 = actor.global_position
	var next: Vector3 = old + Vector3(0.52, 0, 0.2)
	actor.global_position = next
	root.set("preview_season", 1)
	EditorInterface.get_selection().clear()
	EditorInterface.get_selection().add_node(actor)
	EditorInterface.edit_node(actor)
	EditorInterface.mark_scene_as_unsaved()
	await _frames(9)
	_check(EditorInterface.save_scene() == OK, "save winter cast")
	await _open(path, true)
	root = EditorInterface.get_edited_scene_root()
	actor = root.get_node("Players/Visitor")
	_check(
		actor.global_position.is_equal_approx(next) and root.get("preview_season") == 1,
		"reload visitor mark"
	)
	_check(actor.get_child_count() == 1, "preview does not duplicate on reload")
	var child: Node3D = actor.get_child(0)
	_check(child.global_position.is_equal_approx(next), "actor follows mark")
	RenderingServer.frame_pre_draw.connect(_performance_pose)
	await _frames(9)
	await _capture("finale")
	RenderingServer.frame_pre_draw.disconnect(_performance_pose)


func _performance_pose() -> void:
	var camera: Camera3D = EditorInterface.get_editor_viewport_3d().get_camera_3d()
	if camera:
		camera.position = Vector3(-1.22, 1.9, 5.27)
		camera.look_at(Vector3(0, 1.22, 10.36))


func _sorting() -> void:
	var path: String = "res://game/places/sorting.tscn"
	await _open(path)
	var party: Node = EditorInterface.get_edited_scene_root()
	_check(party.scene_file_path == path, "open sorting")
	var table: Node3D = party.get_node("Tables/Star")
	var seat: Marker3D = table.get_node("Bench/Hero")
	var light: OmniLight3D = table.get_node("Candles")
	var old: Vector3 = seat.global_position
	var glow: Vector3 = light.global_position
	var shift: Vector3 = Vector3(-1.6, 0, 0.42)
	table.position += shift
	_check((table.get_node("Sign") as Node3D).get("model") == "sign2", "matching table sign")
	var actor: Marker3D = party.get_node("Queue/Student1")
	actor.position.x -= 0.5
	var queue: Vector3 = actor.global_position
	EditorInterface.get_selection().clear()
	EditorInterface.get_selection().add_node(table)
	EditorInterface.edit_node(table)
	EditorInterface.mark_scene_as_unsaved()
	await _frames(4)
	_check(EditorInterface.save_scene() == OK, "save seating")
	await _open(path, true)
	party = EditorInterface.get_edited_scene_root()
	table = party.get_node("Tables/Star")
	seat = table.get_node("Bench/Hero")
	light = table.get_node("Candles")
	actor = party.get_node("Queue/Student1")
	_check(actor.global_position.is_equal_approx(queue), "reload pupil")
	_check(seat.global_position.is_equal_approx(old + shift), "bench moved with table")
	_check(light.global_position.is_equal_approx(glow + shift), "candles follow table")
	var route: Curve3D = table.call("path", Vector3.ZERO, 0)
	_check(
		route.sample_baked(route.get_baked_length()).distance_to(old + shift) < 0.02,
		"path ends at moved seat"
	)
	RenderingServer.frame_pre_draw.connect(_pose)
	await _frames(9)
	await _capture("feast")
	await _open(COURT)
	var court: Node = EditorInterface.get_edited_scene_root()
	var site: Marker3D = court.get_node("Distribution")
	court.set("preview_season", 1)
	var garland: Garland = court.get_node("Trees/LanternTree/Гирлянда")
	_check(
		garland.sparkle and garland.sparkle.count == 399 and garland.sparkle.visible,
		"single winter garland after switching editor tabs"
	)
	site.set("preview", true)
	EditorInterface.get_selection().clear()
	EditorInterface.get_selection().add_node(site)
	EditorInterface.edit_node(site)
	await _frames(12)
	_check(site.get_child_count() == 1, "preview the sorting scene in the courtyard")
	_check(garland.sparkle and not garland.sparkle.visible, "no floating lights during banquet")
	await _capture("distribution")
	site.set("preview", false)
	await _frames(4)
	_check(site.get_child_count() == 0, "dismiss temporary scenery")
	_check(garland.sparkle and garland.sparkle.visible, "lights return with the tree")
	court.set("preview_season", 0)
	RenderingServer.frame_pre_draw.disconnect(_pose)


func _watch() -> void:
	var path: String = "res://game/depths/west.tscn"
	await _open(path)
	var root: Node = EditorInterface.get_edited_scene_root()
	_check(root.scene_file_path == path, "open patrol room")
	var actor: Node3D = root.get_node("Дозорный") as Node3D
	var left: Node3D = actor.get_node("Левый край") as Node3D
	var right: Node3D = actor.get_node("Правый край") as Node3D
	RenderingServer.frame_pre_draw.connect(_watch_pose)
	left.position.z = 2.31
	right.position.z = 2.46
	actor.set("reach", 2.41)
	actor.set("start_fraction", 0.23)
	EditorInterface.mark_scene_as_unsaved()
	await _frames(7)
	_check(EditorInterface.save_scene() == OK, "save patrol and reach")
	await _open(path, true)
	root = EditorInterface.get_edited_scene_root()
	actor = root.get_node("Дозорный") as Node3D
	left = actor.get_node("Левый край") as Node3D
	right = actor.get_node("Правый край") as Node3D
	EditorInterface.get_selection().clear()
	EditorInterface.get_selection().add_node(actor)
	EditorInterface.edit_node(actor)
	await _frames(8)
	var figure: TideFigure = actor.get("soldier")
	var shader: ShaderMaterial = actor.get("light")
	var reach: float = shader.get_shader_parameter("reach")
	var spot: Vector3 = left.position.lerp(right.position, 0.23)
	_check(
		absf(left.position.z - 2.31) < 0.001 and absf(right.position.z - 2.46) < 0.001,
		"reload patrol"
	)
	_check(
		absf(figure.model.position.z - spot.z) < 0.001 and absf(reach - 2.41) < 0.001,
		"guard and cone follow the inspector"
	)
	await _capture("watch")
	RenderingServer.frame_pre_draw.disconnect(_watch_pose)


func _watch_pose() -> void:
	var camera: Camera3D = EditorInterface.get_editor_viewport_3d().get_camera_3d()
	if camera:
		camera.position = Vector3(0.34, 4.9, 7.6)
		camera.look_at(Vector3(0, 0.9, 1.4))


func _counter() -> void:
	var path: String = "res://game/rooms/tea_shop.tscn"
	await _open(path)
	var room: Node = EditorInterface.get_edited_scene_root()
	_check(room.scene_file_path == path, "open tea shop")
	var tray: TeaSet = room.get_node("Зал/Прилавок/Чаепитие") as TeaSet
	var move: Vector3 = Vector3(-0.829, 1.06, 0.008)
	tray.position = move
	tray.rotation.y = -0.058
	tray.preview_time = 3.78
	tray.tilt = 20.6
	EditorInterface.mark_scene_as_unsaved()
	await _frames(6)
	_check(EditorInterface.save_scene() == OK, "save rotated counter service")
	await _open(path, true)
	room = EditorInterface.get_edited_scene_root()
	tray = room.get_node("Зал/Прилавок/Чаепитие") as TeaSet
	var post: ResidentPost = room.get_node("Зал/Прилавок/Семён Чабрец") as ResidentPost
	var rig: Skeleton3D = post._dummy as Skeleton3D
	_check(
		tray.position.is_equal_approx(move) and absf(tray.rotation.y + 0.058) < 0.001,
		"reload serving pose"
	)
	_check(
		tray.drink.visible and tray.pot.transform.is_equal_approx(Transform3D.IDENTITY),
		"preview without altering rest pose"
	)
	if rig:
		var hand: Vector3 = rig.to_global(
			rig.get_bone_global_pose(rig.find_bone("arm_0_hand")).origin
		)
		var gap: float = hand.distance_to(tray.hand)
		print("Editor tea grip ", gap)
		_check(gap < 0.035, "merchant grips the relocated teapot")
	else:
		_check(false, "master at moved tea set")
	EditorInterface.get_selection().clear()
	EditorInterface.get_selection().add_node(tray)
	EditorInterface.edit_node(tray)
	RenderingServer.frame_pre_draw.connect(_tea_pose)
	await _frames(10)
	await _capture("tea")
	RenderingServer.frame_pre_draw.disconnect(_tea_pose)
	tray.preview_time = 0.0
	await _frames(6)
	_check(
		not tray.drink.visible and tray.pot.art.transform.is_equal_approx(Transform3D.IDENTITY),
		"put down preview"
	)
	_check(rig and rig.global_position.distance_to(post.global_position) < 0.001, "return to post")


func _tea_pose() -> void:
	var camera: Camera3D = EditorInterface.get_editor_viewport_3d().get_camera_3d()
	if camera:
		camera.position = Vector3(-0.71, 1.98, -3.69)
		camera.look_at(Vector3(-0.99, 1.34, -5.05))


func _move_towers(yard: Node) -> void:
	var wall: Node3D = yard.get_node("Architecture/SouthWall") as Node3D
	var tower: WorldPiece = wall.get_node("WestTower") as WorldPiece
	tower.global_position = Vector3(43, 3.54, 262)
	tower.rotation.y = 0.85
	tower.flight_margin = 5.1
	var copy: WorldPiece = tower.duplicate() as WorldPiece
	copy.name = "HillTower"
	wall.add_child(copy)
	copy.owner = yard
	copy.global_position = Vector3(58, 1.35, 272)
	copy.rotation.y = -0.31
	copy.scale = Vector3.ONE * 0.85


func _inspect_towers(yard: Node) -> void:
	var wall: Node3D = yard.get_node("Architecture/SouthWall") as Node3D
	var first: WorldPiece = wall.get_node("WestTower") as WorldPiece
	var second: WorldPiece = wall.get_node("HillTower") as WorldPiece
	_check(
		(
			first.global_position.distance_to(Vector3(43, 3.54, 262)) < 0.003
			and absf(first.flight_margin - 5.1) < 0.001
		),
		"reopen relocated spire"
	)
	_check(
		(
			second.global_position.distance_to(Vector3(58, 1.35, 272)) < 0.003
			and absf(second.scale.y - 0.85) < 0.001
		),
		"reopen scaled twin"
	)
	var patches: int = 0
	for child: Node in second.get_children():
		if child is LightPatch:
			patches += 1
	_check(
		(
			second.art
			and second.has_node("Стены")
			and patches == 2
			and second.get_child_count(true) == 4
		),
		"single copy of turret art, body, light and shade"
	)
	var district: SchoolDistrict = yard as SchoolDistrict
	var roots: int = yard.get_child_count()
	district.toggle_surroundings()
	await _frames(8)
	var complete: bool = district.previews.size() == 3 and roots == yard.get_child_count()
	for other: Campus in district.previews:
		complete = complete and other.owner == null and not other.pieces.is_empty()
	_check(complete, "three neighbouring districts without extra scene roots")
	district.preview_season = 1
	await _frames(8)
	for other: Campus in district.previews:
		_check(other.preview_season == 1, "winter overlay " + other.name)
	RenderingServer.frame_pre_draw.connect(_tower_pose)
	EditorInterface.get_selection().clear()
	EditorInterface.get_selection().add_node(first)
	EditorInterface.edit_node(first)
	await _frames(8)
	await _capture("towers")
	RenderingServer.frame_pre_draw.disconnect(_tower_pose)
	await _snow(district)
	district.preview_season = 0
	district.toggle_surroundings()
	await _frames(5)
	_check(district.previews.is_empty(), "dismiss neighbouring districts")


func _snow(district: SchoolDistrict) -> void:
	var gate: WallPassage = district.get_node("Architecture/SouthWall/Arch")
	var home: Vector3 = gate.global_position
	var prior: Vector2 = Vector2(home.x, home.z)
	var shifted: Vector2 = prior + Vector2(5.3, 0)
	var roots: int = district.get_child_count()
	RenderingServer.frame_pre_draw.connect(_pose)
	EditorInterface.get_selection().clear()
	EditorInterface.get_selection().add_node(district)
	EditorInterface.edit_node(district)
	district.preview_weather = true
	district.preview_time = 593
	await _frames(12)
	var air: WeatherField = district._air
	var light: SchoolLighting = district._light as SchoolLighting
	_check(
		light and light.darkness > 0.95 and light.preview_season == 1, "winter moonlight preview"
	)
	_check(air != null and air.roof != null and air.season == 1, "weather preview")
	if air and air.roof:
		_check(
			air.particles.multimesh.visible_instance_count > 12000 and air.storm > 0.42,
			"winter storm on GPU"
		)
		_check(
			air.roof.height(prior) > 4 and air.roof.height(shifted) == 0,
			"door roof in its new place"
		)
		_check(air.owner == null and district.get_child_count() == roots, "weather not serialized")
		await _capture("snow")
		gate.global_position += Vector3(5.3, 0, 0)
		var elapsed: int = Time.get_ticks_msec()
		while Time.get_ticks_msec() - elapsed < 1200 and air.roof.height(shifted) < 4:
			await _frames(1)
		_check(
			air.roof.height(prior) == 0 and air.roof.height(shifted) > 4,
			"shelter follows the selected gate"
		)
		gate.global_position = home
		district.preview_time = 97
		district.preview_season = 2
		await _frames(7)
		_check(
			air.season == 2 and air.particles.multimesh.visible_instance_count == 2460,
			"spring petals"
		)
		_check(light and light.day > 0.98 and light.preview_season == 2, "spring daylight preview")
		await _capture("petals")
		await _wind(air)
		district.preview_time = 543
		await _frames(6)
		_check(light.setting > 0.81 and light.darkness < 0.03, "sunset preview")
		await _capture("sunset")
	district.preview_weather = false
	district.preview_time = 0
	RenderingServer.frame_pre_draw.disconnect(_pose)


func _wind(air: WeatherField) -> void:
	var profile: WindProfile = air.wind
	EditorInterface.edit_resource(profile)
	profile.heading = -126.5
	profile.strength = 0.68
	await _frames(5)
	var vector: Vector4 = RenderingServer.global_shader_parameter_get(&"valley_wind")
	_check(vector.distance_to(profile.parameters()) < 0.0001, "shared wind updated by Inspector")
	_check(ResourceSaver.save(profile, profile.resource_path) == OK, "save wind profile")
	var again: WindProfile = (
		ResourceLoader.load(profile.resource_path, "", ResourceLoader.CACHE_MODE_IGNORE)
		as WindProfile
	)
	_check(again and again.parameters().distance_to(vector) < 0.0001, "wind profile reopened")
	await _capture("breeze")


func _tower_pose() -> void:
	var camera: Camera3D = EditorInterface.get_editor_viewport_3d().get_camera_3d()
	if camera:
		camera.position = Vector3(38.1, 17.4, 291.7)
		camera.look_at(Vector3(50.5, 14.4, 267))


func _duplicate_examples(yard: Node) -> void:
	var paths: Array[String] = [
		"Benches/West1",
		"Lanterns/West1",
		"Trees/GateWest2",
		"Architecture/WestWall",
		"Architecture/SouthWall/Arch",
		"People/Эстель Вега"
	]
	for path: String in paths:
		var original: Node3D = yard.get_node(path) as Node3D
		var folder: Node = original.get_parent()
		var count: int = folder.get_child_count()
		var twin: Node3D = original.duplicate() as Node3D
		twin.name = "Временная копия"
		folder.add_child(twin)
		twin.owner = yard
		twin.position += Vector3(-3.23, 0, 0.12)
		twin.rotation.y += 0.38
		await _frames(3)
		var fresh: bool = folder.get_child_count() >= count + 1 or twin is WallPassage
		if twin is WorldPiece:
			var prop: WorldPiece = twin as WorldPiece
			fresh = fresh and prop.art and prop.art != (original as WorldPiece).art
		elif twin is WorldAnchor:
			var marker: WorldAnchor = twin as WorldAnchor
			fresh = fresh and marker.preview and marker.preview != (original as WorldAnchor).preview
		fresh = fresh and twin.get_child_count(true) == original.get_child_count(true)
		_check(fresh, "duplicate and rotate " + path)
		folder.remove_child(twin)
		twin.free()
		await _frames(3)
		_check(
			folder.get_child_count() == count and original.is_inside_tree(), "delete copy " + path
		)


func _low_planting() -> void:
	var path: String = "res://game/places/valley_roads.tscn"
	await _open(path)
	var tree: WorldPiece = EditorInterface.get_edited_scene_root().get_node("Treeline/Maple001")
	tree.position = Vector3(66.42, -0.04, 38.17)
	tree.rotation.y = 1.07
	tree.scale = Vector3.ONE * 0.86
	EditorInterface.mark_scene_as_unsaved()
	await _frames(3)
	_check(EditorInterface.save_scene() == OK, "save moving canopy and plants")
	await _open(path, true)
	tree = EditorInterface.get_edited_scene_root().get_node("Treeline/Maple001")
	var bed: GardenBed = tree.get_node("Подлесок")
	_check(
		(
			bed.art
			and bed.art.global_transform.is_equal_approx(tree.global_transform)
			and tree.position.distance_to(Vector3(66.42, -0.04, 38.17)) < 0.001
		),
		"plants, scattered leaves and trunk together in preview"
	)


func _roads() -> void:
	var path: String = "res://game/scenes/valley.tscn"
	await _open(path)
	var root: Node = EditorInterface.get_edited_scene_root()
	var rows: TrailVerge = root.get_node("Тракт") as TrailVerge
	var main: EstateTrail = rows.get_node("Дальние луга") as EstateTrail
	var fork: EstateTrail = rows.get_node("Поворот к лесу") as EstateTrail
	var branch: EstateTrail = rows.get_node("К дому лесничего")
	var stars: DancingMotes = branch.get_node("Искры")
	var old: Vector3 = main.curve.get_point_position(5)
	var replacement: Vector3 = old + Vector3.RIGHT * 6.7
	var former: Vector3 = main.curve.get_point_position(10)
	var shifted: Vector3 = former + Vector3(3.28, 0, 1.2)
	RenderingServer.frame_pre_draw.connect(_road_pose)
	var selection: EditorSelection = EditorInterface.get_selection()
	selection.clear()
	selection.add_node(main)
	EditorInterface.edit_node(main)
	await _frames(7)
	_check(_cut(rows, old) and not _cut(rows, replacement), "grass cut respects original road")
	await _capture("road_before")
	main.curve.set_point_position(5, replacement)
	main.curve.set_point_position(10, shifted)
	main.width = 3.64
	branch.curve.set_point_position(1, Vector3(-7.49, 0, 36.08))
	stars.spacing = 0.48
	EditorInterface.mark_scene_as_unsaved()
	await _frames(9)
	_check(
		not _cut(rows, old) and _cut(rows, replacement), "repave and cut grass after moving bend"
	)
	_check(fork.strip.dots[0].distance_to(shifted) < 0.004, "branch follows junction in editor")
	_check(EditorInterface.save_scene() == OK, "save landscape curves")
	await _open(path, true)
	root = EditorInterface.get_edited_scene_root()
	rows = root.get_node("Тракт") as TrailVerge
	main = rows.get_node("Дальние луга") as EstateTrail
	fork = rows.get_node("Поворот к лесу") as EstateTrail
	branch = rows.get_node("К дому лесничего")
	stars = branch.get_node("Искры")
	_check(
		(
			branch.curve.get_point_position(1).distance_to(Vector3(-7.49, 0, 36.08)) < 0.001
			and (
				stars.stars.multimesh.instance_count
				== ceili(branch.curve.get_baked_length() / 0.48) + 1
			)
		),
		"rebuild the lane and its sparks after reopen"
	)
	_check(
		fork.strip.dots[0].distance_to(shifted) < 0.004 and absf(main.width - 3.64) < 0.01,
		"reopen connected road"
	)
	_check(not _cut(rows, old) and _cut(rows, replacement), "reload grass opening")
	selection.clear()
	selection.add_node(main)
	EditorInterface.edit_node(main)
	await _frames(7)
	await _capture("road_after")
	RenderingServer.frame_pre_draw.disconnect(_road_pose)
	await _pond_preview(root as SchoolDistrict)


func _cut(verge: TrailVerge, spot: Vector3) -> bool:
	var mask: Image = verge.cover.get_image()
	var unit: Vector2 = (Vector2(spot.x, spot.z) - verge.rectangle.position) / verge.rectangle.size
	var pixel: Vector2i = Vector2i(unit * Vector2(mask.get_size()))
	return mask.get_pixelv(pixel).r > 0.5


func _road_pose() -> void:
	var camera: Camera3D = EditorInterface.get_editor_viewport_3d().get_camera_3d()
	if camera:
		camera.position = Vector3(18, 18, 184.8)
		camera.look_at(Vector3(0, 0.8, 173))


func _pond() -> void:
	var path: String = "res://game/places/lake.tscn"
	await _open(path)
	var water: LakeSurface = EditorInterface.get_edited_scene_root() as LakeSurface
	EditorInterface.edit_node(water)
	var lilies: WorldPiece = water.get_node("LilyPads")
	water.optical_depth = 0.57
	water.wave_strength = 0.21
	water.reflection = 0.89
	water.etching = 0.71
	lilies.position.y += 0.064
	EditorInterface.mark_scene_as_unsaved()
	await _frames(3)
	_check(EditorInterface.save_scene() == OK, "save water settings and lilies")
	await _open(path, true)
	water = EditorInterface.get_edited_scene_root() as LakeSurface
	lilies = water.get_node("LilyPads")
	var depth: float = water.surface.get_shader_parameter("optical_depth")
	_check(
		(
			absf(water.reflection - 0.89) < 0.001
			and absf(depth - 0.57) < 0.001
			and absf(lilies.position.y - 0.064) < 0.001
		),
		"reload water and floating plants"
	)


func _pond_preview(land: SchoolDistrict) -> void:
	RenderingServer.frame_pre_draw.connect(_bank_pose)
	var water: LakeSurface = land.get_node("MoonLake")
	var opening: IceOpening = water.get_node("Pier/Полынья")
	land.preview_routes = false
	var selection: EditorSelection = EditorInterface.get_selection()
	selection.clear()
	land.preview_season = 2
	land.toggle_surroundings()
	EditorInterface.edit_node(water)
	await _frames(14)
	var lane: EstateTrail = land.get_node("Тракт/Через ворота")
	_check(
		lane.strip.dots[0].distance_to(Vector3(4.75, 0, 18.86)) < 0.001,
		"street meets the moved gate across scenes"
	)
	_check(not opening.visible, "no ice opening in spring")
	var wave: float = water.surface.get_shader_parameter("wave_strength")
	var view: PlanarReflection = water._preview
	_check(
		absf(wave - 0.21) < 0.001 and view and view.view and view.view.size.y > 50,
		"first 3D panel reflects the campus"
	)
	if view and view.view:
		var texture: Texture2D = water.surface.get_shader_parameter("reflected")
		var gain: float = water.surface.get_shader_parameter("reflection_level")
		print(
			"Editor pond ",
			view.view.size,
			" reflection ",
			gain,
			" camera ",
			view.lens.global_position
		)
		_check(
			texture == view.view.get_texture() and absf(gain - 0.89) < 0.001,
			"editor reflection gain"
		)
	await _capture("pond")
	land.preview_season = 1
	await _frames(13)
	_check(opening.visible, "winter dive preview")
	opening.preview_dive = false
	await _frames(8)
	_check(not opening.visible, "winter lake before the dive")
	var lines: float = water.surface.get_shader_parameter("etching")
	_check(absf(lines - 0.71) < 0.001, "winter engraving in the inspector")
	await _capture("ice")
	water.preview_reflection = false
	await _frames(8)
	var muted: float = water.surface.get_shader_parameter("reflection_level")
	_check(is_zero_approx(muted), "disable the mirror in the editor")
	water.preview_reflection = true
	RenderingServer.frame_pre_draw.disconnect(_bank_pose)
	RenderingServer.frame_pre_draw.connect(_avenue_pose)
	selection.add_node(lane)
	EditorInterface.edit_node(lane)
	await _frames(8)
	await _capture("avenue")
	RenderingServer.frame_pre_draw.disconnect(_avenue_pose)
	selection.clear()
	land.preview_routes = true
	land.toggle_surroundings()


func _avenue_pose() -> void:
	var camera: Camera3D = EditorInterface.get_editor_viewport_3d().get_camera_3d()
	if camera:
		camera.position = Vector3(10.03, 9.82, 36.18)
		camera.look_at(Vector3(1.48, 1.52, 23.33))


func _bank_pose() -> void:
	var camera: Camera3D = EditorInterface.get_editor_viewport_3d().get_camera_3d()
	if camera:
		camera.position = Vector3(30.44, 1.258, 43.89)
		camera.look_at(Vector3(26.75, 0.91, 40.31))
