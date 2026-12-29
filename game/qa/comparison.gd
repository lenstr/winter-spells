extends SchoolProbe

## Comparable to the supplied tests/profileScene.ts. Simulate one explicit
## input step per draw. Keep the two controllers and cameras independent.
const SINGLE: Array[String] = [
	"yard", "hall", "bells", "lake", "forest", "harbour", "reef", "flight"
]
const DOUBLE: Array[String] = [
	"yard+yard",
	"gate+forest",
	"hall+yard",
	"lake+bells",
	"forest+harbour",
	"reef+hall",
	"flight+flight"
]

var _crossing: bool = false
var _turn: int = 0
var _count: int = 360
var _season: int = 0


func exercise() -> void:
	var pair: bool = game.players.size() == 2
	var names: Array[String] = DOUBLE if pair else SINGLE
	for arg: String in OS.get_cmdline_user_args():
		if arg.begins_with("--groups="):
			names = []
			names.assign(arg.trim_prefix("--groups=").split(",", false))
		if arg.begins_with("--season="):
			_season = School.SEASONS.find(arg.trim_prefix("--season="))
		if arg.begins_with("--frames="):
			_count = clampi(arg.trim_prefix("--frames=").to_int(), 1, 7200)
	_expect(_season >= 0, "known calendar in the benchmark")
	if _season < 0:
		return
	for i: int in range(game.players.size()):
		var player: PlayerScreen = pupil(i)
		player.save.muted = true
		player.save.change_day(_season * 21)
		player.world.sync_season()
		player.ui.visible = "--hud" in OS.get_cmdline_user_args()
	await _frames(1)
	print("READY ", Time.get_ticks_msec())
	for label: String in names:
		var list: PackedStringArray = label.split("+")
		_expect(list.size() == game.players.size(), "one route per camera")
		if list.size() != game.players.size():
			continue
		_crossing = label.begins_with("flight")
		_turn = 0
		if "--trace-load" in OS.get_cmdline_user_args():
			LoadTrace.begin_route(label)
		var began: int = Time.get_ticks_usec()
		for i: int in range(list.size()):
			_place(game.players[i], list[i])
		print("COMPARISON_PREPARE ", label, " ", (Time.get_ticks_usec() - began) * 0.001)
		await _measure(label.replace("+", "_"), true)
		if "--geometry" in OS.get_cmdline_user_args():
			_geometry(label, pupil().world)
		LoadTrace.dump()
		if _crossing:
			for player: PlayerScreen in game.players:
				_expect(
					(
						not player.world.flight.active
						and player.world.rail.place == RailJourney.Place.TOWN
						and player.world.rail.town == 1
					),
					"land in the harbour"
				)
		for player: PlayerScreen in game.players:
			var view: Camera3D = player.world.camera
			print(
				"COMPARISON_END ",
				label,
				" ",
				player.save.player,
				" ",
				player.world.traveller.point,
				" camera ",
				view.position,
				" facing ",
				-view.global_basis.z
			)


func _place(player: PlayerScreen, id: String) -> void:
	var stage: Stage = player.world
	var walker: Traveller = stage.traveller
	if stage.depths.below:
		stage.depths.leave()
		simulate(player, 1.67)
		_expect(not stage.depths.active, "back above water")
	if stage.rail.place == RailJourney.Place.TOWN:
		stage.rail.visit.depart()
		stage.rail.place = RailJourney.Place.GROUNDS
		walker.paths = game.session.paths
	stage.flight.reset()
	player.controls.clear()
	player.save.friendship = "dive" if id == "reef" else ""
	stage.friends.refresh()
	match id:
		"yard", "flight":
			walker.home()
		"hall", "bells", "lake":
			var site: Dictionary = game.session.paths.site(id)
			walker.place(SchoolPaths.flat(School.point(site)), School.number(site.angle))
		"forest":
			walker.place(Vector2(-47, 267), 1.94)
		"gate":
			walker.place(Vector2(0, 28), 0)
		"field":
			walker.place(Vector2(-12, 31), -0.45)
		"harbour":
			stage.rail.place = RailJourney.Place.TOWN
			stage.rail.town = 1
			stage.rail.visit.arrive(1)
		"reef":
			_dive_profile(player)
		_:
			_expect(false, "unknown route " + id)
			return
	var room: bool = id in ["hall", "bells"]
	walker.distance = 4.97 if room else 4.814
	if id != "reef":
		walker.tilt = 0.02 if room else 0.207
	for i: int in range(30):
		player.tick(1.0 / 30)
	if id == "flight":
		_expect(stage.skyway.fly(1), "start the flight on the estate")
	if id == "reef":
		_expect(stage.depths.below, "remain on the reef")


func _warmup() -> void:
	if not _crossing:
		for i: int in range(65):
			await _frames(1)
			_drive(i)
	await _frames(1)


func _drive(index: int) -> void:
	if LoadTrace.streaming:
		LoadTrace.frame = index
	if not _crossing:
		var orbit: Vector2 = Vector2(2.4 * cos(_turn / 27.0), 0.39 * sin(_turn / 19.0))
		for player: PlayerScreen in game.players:
			player.world.traveller.orbit(orbit)
	_turn += 1
	game._process(0.08 if _crossing else 1.0 / 60)


func _finished(frame: int) -> bool:
	if not _crossing:
		return frame >= _count
	if frame > 2000:
		_expect(false, "maximum time for the journey")
		return true
	for player: PlayerScreen in game.players:
		if player.world.flight.active:
			return false
	return frame > 0


func _geometry(label: String, stage: Stage) -> void:
	var totals: Dictionary[String,int] = {}
	var calls: Dictionary[String,int] = {}
	var planes: Array[Plane] = stage.camera.get_frustum()
	for node: Node in stage.find_children("*", "GeometryInstance3D", true, false):
		var part: GeometryInstance3D = node as GeometryInstance3D
		if not part.is_visible_in_tree() or not (part.layers & stage.camera.cull_mask):
			continue
		var rect: AABB = part.global_transform * part.get_aabb()
		var outside: bool = false
		for plane: Plane in planes:
			if plane.is_point_over(rect.get_support(-plane.normal)):
				outside = true
				break
		if outside:
			continue
		var mesh: Mesh
		var count: int = 1
		if part is MeshInstance3D:
			mesh = (part as MeshInstance3D).mesh
		elif part is MultiMeshInstance3D:
			var group: MultiMesh = (part as MultiMeshInstance3D).multimesh
			if group:
				mesh = group.mesh
				count = (
					group.visible_instance_count
					if group.visible_instance_count >= 0
					else group.instance_count
				)
		if not mesh or not count:
			continue
		var name: String = str(part.get_parent().name)
		if part.get_parent().has_meta("archive"):
			var pack: ArtPack = part.get_parent().get_meta("archive")
			name = pack.id + "/" + name
		var triangles: int = 0
		for index: int in range(mesh.get_surface_count()):
			var vertices: PackedVector3Array = mesh.surface_get_arrays(index)[Mesh.ARRAY_VERTEX]
			var size: int = vertices.size()
			var indices: Variant = mesh.surface_get_arrays(index)[Mesh.ARRAY_INDEX]
			if indices is PackedInt32Array:
				var elements: PackedInt32Array = indices
				size = elements.size()
			triangles += roundi(size * count / 3.0)
		totals[name] = totals.get(name, 0) + triangles
		calls[name] = calls.get(name, 0) + 1
	for key: String in totals:
		print("TRIS ", label, " ", totals[key], " ", calls[key], " ", key)
