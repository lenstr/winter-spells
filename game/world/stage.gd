class_name Stage
extends Node3D

signal notice(text: String)
signal advice(text: String, seconds: float)
signal admitted
signal collected(index: int)

var context: SchoolSession
var save: Progress
var traveller: Traveller
var sound: Soundscape
var lights: Lanterns
var bounce: GroundLight = GroundLight.new()
var effects: Conjuring
var spells: Spellbook
var clock: LunarClock
var garden: FireflyGarden
var playroom: Playroom
var studios: Workshops
var keep: KeepLife
var seals: SpellSeals
var lodging: HouseLife
var reflections: PlanarReflection = PlanarReflection.new()
var contact: ContactShadows = ContactShadows.new()
var assembly: Procession
var attending: bool = false
var finale: SevenLights = SevenLights.new()
var lens: FocusLens = FocusLens.new()
var penumbra: Penumbra = Penumbra.new()
var time: float = 0.0
var people: Array[SchoolActor] = []
var pupils: Classmates
var reachable: Dictionary[int,bool] = {}
var _welcomed: Dictionary[int,float] = {}
var _homes: Array[WorldAnchor] = []
var stars: Array[Node3D] = []
var _constellation: SchoolTrigger
var pixel_scale: float = 1.0
var guided_star: int = -1
var _lookout: Vector2 = Vector2.INF
var target: int = -1
var talking: int = -1
var _guest: Node3D
var _portrait_parts: Dictionary[int, float] = {}
var _gaze: Vector3
var _portrait_scale: float
var partner: SchoolActor
var partner_pet: SchoolActor
var partner_tracks: MultiMeshInstance3D
var _season: String
var court: Campus
var valley: Campus
var academy: Campus
var wings: Campus
var zones: Array[Campus] = []
var _star_anchors: Array[WorldAnchor] = []
var _south: WorldAnchor
var _bridge_shadows: bool = false
var _hour: Node3D
var _minute: Node3D
var lake: MoonLake
var errands: ValleyErrands
var forest: ForbiddenForest
var friends: FriendshipStory
var depths: LakeDive
var chime: ChimeStory
var flight: Pilot
var cup: HouseCup
var airschool: AirSchool
var wildlife: Wildlife
var skyway: Skyway
var rail: RailJourney
var locals: Neighbourhood
var partner_mount: SkyRider
var buildings: ValleyBuildings
var _partner_model: String
var _conversation: float = 0
var _eye: Transform3D
var _speech_start: float = 0
var _fov: float
var _portrait_light: OmniLight3D
var _from_portrait: Transform3D
var _portrait_fov: float
var _returning: float = 0
var _portrait_yaw: float = 0
var _portrait_reach: int = 10
var _portrait_offset: float = 0
var _focus_distance: float = 0
var _focus_weight: float = 0
var _roof_influence: float = 0
var _crowd_elapsed: PackedFloat32Array = []
var _sight_refresh: Dictionary[int,float] = {}
var _sight_clear: Dictionary[int,bool] = {}
var _lamps_elapsed: float = 0
var _previous_school_point: Vector3 = Vector3.INF
var _school_elapsed: float = 0
var _aurora: float = 0

@onready var camera: Camera3D = $Camera
@onready var weather: WeatherField = $"Погода"
@onready var lighting: SchoolLighting = $Light
@onready var ambiance: WorldEnvironment = $Light/Sky
@onready var sun: DirectionalLight3D = $Light/Sun
@onready var rim: DirectionalLight3D = $Light/Rim


func setup_steps(
	session: SchoolSession, record: Progress, input: Controls, music: Soundscape
) -> Array[Callable]:
	context = session
	save = record
	sound = music
	return [
		_setup_court,
		_setup_valley,
		_setup_school,
		_setup_people.bind(input),
		_setup_activities,
		_setup_season,
	]


func _setup_court() -> void:
	spells = Spellbook.new(self)
	lighting.quality(save.economy)
	HeroView.bind(camera, save.player)
	camera.add_child(lens)
	camera.add_child(penumbra)
	lights = Lanterns.new()
	add_child(lights)
	add_child(reflections)
	add_child(contact)
	lights.setup(context)
	bounce.slot = save.player
	add_child(bounce)
	effects = Conjuring.new()
	add_child(effects)
	court = context.court_scene.instantiate() as Campus
	LoadTrace.mark("court_nodes")
	add_child(court)
	LoadTrace.mark("court_art")
	add_child(finale)
	finale.setup(self)


func _setup_valley() -> void:
	valley = preload("res://game/scenes/valley.tscn").instantiate() as Campus
	LoadTrace.mark("valley_nodes")
	add_child(valley)
	valley.link_trails(court)
	LoadTrace.mark("valley_art")


func _setup_school() -> void:
	academy = preload("res://game/scenes/academy.tscn").instantiate() as Campus
	add_child(academy)
	wings = preload("res://game/scenes/wings.tscn").instantiate() as Campus
	add_child(wings)
	LoadTrace.mark("school")


func _setup_people(input: Controls) -> void:
	zones.assign([court, academy, valley, wings])
	garden = FireflyGarden.new(academy)
	studios = Workshops.new(wings)
	keep = KeepLife.new(self)
	for piece: WorldPiece in court.pieces:
		if piece.model == "hour":
			_hour = piece
		elif piece.model == "minute":
			_minute = piece
	traveller = Traveller.new()
	add_child(traveller)
	for sector: Campus in zones:
		traveller.doors.append_array(sector.doors)
	lights.doors = traveller.doors
	if PhoneGraphics.enabled:
		for anchor: WorldAnchor in court.anchors:
			if anchor.kind == WorldAnchor.Kind.PASSAGE and anchor.key == "south":
				_south = anchor
				break
	traveller.setup(context, save, input, camera)
	LoadTrace.mark("traveller")
	seals = SpellSeals.new(self)
	spells.answer(seals.answer)
	lodging = HouseLife.new(self)
	traveller.footstep.connect(_step)
	traveller.form_changed.connect(_transformed)
	traveller.landed.connect(_landed)
	for index: int in range(School.inhabitants.size()):
		_crowd_elapsed.append(0)
		var actor: SchoolActor = SchoolActor.new()
		actor.name = str(School.inhabitants[index].name)
		people.append(actor)
		var home: WorldAnchor
		for sector: Campus in zones:
			home = sector.find(WorldAnchor.Kind.RESIDENT, index)
			if home:
				break
		_homes.append(home)
		add_child(actor)
	pupils = Classmates.new(self)
	_constellation = court.get_node_or_null("Stars/CastingArea") as SchoolTrigger
	LoadTrace.mark("people")


func _setup_activities() -> void:
	var magic: ArtPack = ArtPack.get_pack("magic")
	for i: int in range(9):
		var star: Node3D = magic.make("star")
		var anchor: WorldAnchor = court.find(WorldAnchor.Kind.STAR, i)
		_star_anchors.append(anchor)
		star.position = anchor.global_position if anchor else Vector3.ZERO
		add_child(star)
		stars.append(star)
	clock = LunarClock.new()
	add_child(clock)
	clock.setup(self)
	lake = MoonLake.new(self)
	errands = ValleyErrands.new(self)
	buildings = ValleyBuildings.new(self)
	forest = ForbiddenForest.new(self)
	LoadTrace.mark("interiors")
	chime = ChimeStory.new(self)
	flight = Pilot.new(self)
	cup = HouseCup.new(self)
	airschool = AirSchool.new(self)
	wildlife = Wildlife.new(valley, context.paths)
	rail = RailJourney.new(self)
	locals = Neighbourhood.new(self)
	locals.attach(valley)
	locals.attach(wings)
	skyway = Skyway.new(self)
	LoadTrace.mark("towns")
	friends = FriendshipStory.new(self)
	depths = LakeDive.new(self)
	playroom = Playroom.new(self)
	add_child(playroom)


func _setup_season() -> void:
	sync_season()
	skyway.prime()
	# Residents can request a long route on the very first walking frame.
	# Restore the exported grid once, shared by both players, before that frame.
	if PhoneGraphics.enabled and not OS.has_feature("editor"):
		context.paths.prepare()
	LoadTrace.mark("country")
	ShaderWarmup.prepare(camera)
	LoadTrace.mark("season")
	_disperse()
	_update_stars()
	LoadTrace.mark("stage")


## The same rising note for a new shape, a lower one for coming back.
func _transformed(id: String) -> void:
	if traveller.hero.guise.changing:
		sound.play("lift", 0.5, 0.94 if id.is_empty() else 1.32)


func _step(snow: bool) -> void:
	var paw: float = traveller.habit().step
	if traveller.form and paw == 0:
		return
	var ice: bool = _season == "winter" and (traveller.area & SchoolPaths.LAKE) != 0
	sound.step(snow, ice, false, paw)


func _landed(point: Vector3) -> void:
	if (
		lake
		and lake.water
		and traveller.area & SchoolPaths.LAKE
		and not traveller.area & SchoolPaths.PIER
		and traveller.immersion(traveller.point) > 0.1
	):
		lake.land(self, point)
		sound.splash(true, 1)
		return
	effects.burst(
		point, Color("d4ebff") if _season == "winter" else Color("f6c486"), 18, 0.64, 0.41
	)
	var ice: bool = _season == "winter" and (traveller.area & SchoolPaths.LAKE) != 0
	sound.step(_season == "winter" and not ice and traveller.room.is_empty(), ice, true)


func _art(parent: Node3D, pack: ArtPack, component: String) -> Node3D:
	var root: Node3D = pack.make(component)
	parent.add_child(root)
	lights.add_pack(pack)
	return root


func morning() -> void:
	sync_season()
	_weather(0)
	_light()


func sync_season() -> void:
	var season: String = School.season(save.day)
	traveller.dress()
	effects.tint(save.house)
	if friends:
		friends.refresh()
	if season == _season:
		return
	_season = season
	reflections.invalidate()
	for sector: Campus in zones:
		sector.set_season(School.SEASONS.find(season))
		lights.sync_scene(sector)
	if skyway:
		skyway.season_changed()
	if rail and rail.coach:
		rail.coach.room.set_season(School.SEASONS.find(season))
		lights.sync_scene(rail.coach.room)
	if rail and rail.visit.street:
		rail.visit.street.set_season(School.SEASONS.find(season))
		lights.sync_scene(rail.visit.street)
	for i: int in range(School.inhabitants.size()):
		people[i].resident(i, season)
	pupils.dress()
	_light(0)


func _light(delta: float = 0) -> void:
	penumbra.update(
		traveller.hero,
		lights.fires,
		save.economy or flight.active or in_dialogue() or assembly != null
	)
	HeroView.follow(
		traveller.hero,
		save.player,
		traveller.hero.is_visible_in_tree() and not flight.active and not assembly
	)
	var weight: float = 1.0 - exp(-delta * 3.1) if delta > 0 else 1.0
	var under_roof: bool = traveller.area & SchoolPaths.INSIDE != 0
	if weather.roof and not under_roof:
		under_roof = weather.roof.height(traveller.point) > traveller.hero.position.y + 1.54
	var shelter: float = 1 if under_roof and not flight.active else 0
	_roof_influence = lerpf(_roof_influence, shelter, weight)
	var windows: float = clock.room.window_light if clock and clock.room else 0.0
	lighting.windows = lerpf(lighting.windows, windows, weight)
	_aurora = lerpf(_aurora, 1.0 if save.aurora else 0.0, weight)
	var in_town: bool = rail.place == RailJourney.Place.TOWN
	if lake and lake.water:
		lighting.lake_mist = lake.water.haze_at(camera.global_position) * (1.0 - _roof_influence)
	lighting.apply(
		School.SEASONS.find(_season),
		context.clock,
		forest.shade,
		camera.global_position.y,
		_roof_influence,
		in_town,
		_aurora
	)
	if PhoneGraphics.enabled:
		var env: Environment = ambiance.environment
		var air: Color = env.ambient_light_color * (env.ambient_light_energy + 0.32)
		var ray: Vector3 = sun.global_basis.z
		RenderingServer.global_shader_parameter_set(
			&"phone_left" if save.player == 0 else &"phone_right",
			Vector4(air.r, air.g, air.b, _roof_influence)
		)
		RenderingServer.global_shader_parameter_set(
			&"phone_key_left" if save.player == 0 else &"phone_key_right",
			Vector4(ray.x, ray.y, ray.z, sun.light_energy)
		)
	if lake and lake.water:
		lake.water.illuminate(lighting)


func quality() -> void:
	lighting.quality(save.economy)
	if PhoneGraphics.enabled and wings and _bridge_shadows != (not save.economy):
		_bridge_lighting(not save.economy)
	if depths and depths.below:
		camera.far = depths.view_range(save.economy)
	elif PhoneGraphics.enabled and traveller and flight and rail:
		_phone_view()
	_light(0)


func _bridge_lighting(enabled: bool) -> void:
	# Only the gallery masonry receives the two moving torch shadows.
	# The mobile preset keeps the cheap unshaded shader and never creates
	# the lit variant. Duplicate materials only for the changing view.
	_bridge_shadows = enabled
	var plain: Shader = ArtPack._shader("both", false)
	var lit: Shader = ArtPack._shader("both", false, false, true)
	for piece: WorldPiece in wings.pieces:
		if not piece.art or piece.pack.id != "skywalks" or not piece.model.ends_with("Walk"):
			continue
		for child: Node in piece.art.get_children():
			var part: GeometryInstance3D = child as GeometryInstance3D
			if not part:
				continue
			var paint: ShaderMaterial = part.material_override as ShaderMaterial
			if not paint or paint.shader != (plain if enabled else lit):
				continue
			var local: ShaderMaterial = paint.duplicate() as ShaderMaterial
			local.shader = lit if enabled else plain
			part.material_override = local


func _invitation() -> void:
	if rail.place != RailJourney.Place.GROUNDS or traveller.air_time > 0:
		return
	if traveller.destination:
		if traveller.destination != "yard":
			attending = false
		return
	attending = false
	var yard: Vector2 = SchoolPaths.flat(School.point(context.paths.site("yard")))
	if not save.house and save.day == 0 and traveller.point.distance_to(yard) < 0.93:
		sort()


func sort() -> void:
	flight.reset()
	lodging.reset()
	errands.lake.cancel()
	clock.cancel()
	if assembly:
		return
	traveller.home()
	assembly = Procession.new()
	add_child(assembly)
	assembly.completed.connect(_finish_welcome)
	assembly.selected.connect(_choose_house)
	court.set_banquet(true)
	lights.sync_scene(court)
	for star: Node3D in stars:
		star.hide()
	if partner:
		partner.hide()
		partner_pet.hide()
	assembly.start(self)
	if PhoneGraphics.enabled:
		_phone_view()


func _choose_house(id: String) -> void:
	effects.tint(id)
	context.ledger.store()


func _finish_welcome() -> void:
	assembly.queue_free()
	assembly = null
	if PhoneGraphics.enabled:
		_phone_view()
	court.set_banquet(false)
	lights.sync_scene(court)
	_disperse()
	traveller.home()
	_update_stars()
	context.ledger.store()
	admitted.emit()


func _disperse() -> void:
	pupils.dress()
	for i: int in range(people.size()):
		var actor: SchoolActor = people[i]
		var marker: WorldAnchor = _homes[i] if i < _homes.size() else null
		if not marker or pupils.has(i):
			actor.hide()
			continue
		actor.position = marker.global_position
		actor.rotation.y = marker.global_rotation.y
		actor.visible = true
		actor.pace = 0.0
		actor.seated = 0.0
		actor.greet = 0.0
		actor.resting = 0.0
		actor.target = Vector3.INF
		actor.animate(0)


func _crowd(delta: float) -> void:
	var hero: Vector3 = traveller.hero.position
	target = -1
	reachable.clear()
	var closest: float = INF
	var free: bool = (
		not flight.active
		and not clock.current
		and not errands.lake.active
		and traveller.swimming <= 0.7
	)
	pupils.advance(delta, free)
	for i: int in range(_homes.size()):
		var spot: MeetingSpot = friends.meeting(i)
		if pupils.has(i) and not spot:
			continue
		var person: SchoolActor = people[i]
		var home: WorldAnchor = _homes[i]
		if not home:
			person.hide()
			continue
		var elapsed: float = delta
		if PhoneGraphics.enabled:
			# Keep visible motion in sync with the camera. Only batch a
			# distant resident's route while they are outside the shot.
			_crowd_elapsed[i] += delta
			if (
				_crowd_elapsed[i] < 0.16
				and person.position.distance_squared_to(hero) > 18.0 * 18.0
				and not camera.is_position_in_frustum(person.position + Vector3.UP)
			):
				continue
			elapsed = _crowd_elapsed[i]
			_crowd_elapsed[i] = 0
		if spot:
			friends.waiting(spot, person, hero, elapsed)
		else:
			_stationary(i, person, home, hero, elapsed)
		if not person.visible:
			continue
		var gap: float = person.position.distance_to(hero)
		# A pupil may have a separate conversation radius while waiting at
		# the pier. The distant on-screen badge keeps its own visibility limit.
		var radius: float = spot.radius if spot else home.radius
		if gap > maxf(8.5, radius) or absf(person.position.y - hero.y) > 1.65 or not free:
			continue
		if not _sighted(i, hero):
			continue
		reachable[i] = true
		if gap <= radius and gap < closest:
			target = i
			closest = gap
	if not free or target >= 0:
		return
	# Teachers and the story come first. Then anybody who is close by.
	for guest: Classmates.Guest in pupils.around(hero):
		var index: int = guest.pupil.entry.index
		if not _sighted(index, hero):
			continue
		reachable[index] = true
		# The circle at the first stop of an authored walk belongs to its pupil.
		var home: WorldAnchor = _homes[index] if index < _homes.size() else null
		if target < 0 and guest.gap <= (home.radius if home else Classmates.LOOK):
			target = index


func _sighted(index: int, hero: Vector3) -> bool:
	if not PhoneGraphics.enabled:
		return _in_sight(hero, people[index].position)
	if time >= _sight_refresh.get(index, 0.0):
		_sight_clear[index] = _in_sight(hero, people[index].position)
		_sight_refresh[index] = time + 0.087 + 0.01 * (index % 3)
	return _sight_clear[index]


func _in_sight(from: Vector3, to: Vector3) -> bool:
	var steps: int = ceili(from.distance_to(to) / 0.28)
	var nearby: Array[SchoolDoor] = []
	for door: SchoolDoor in traveller.doors:
		if door.amount >= 0.91:
			continue
		var local: Vector3 = door.to_local(from)
		var other: Vector3 = door.to_local(to)
		# A segment wholly on one side cannot meet either moving leaf.
		var reach: float = door.opening * 0.6
		if minf(local.z, other.z) > reach or maxf(local.z, other.z) < -reach:
			continue
		if minf(local.x, other.x) > reach or maxf(local.x, other.x) < -reach:
			continue
		nearby.append(door)
	for i: int in range(1, steps - 2):
		var mid: Vector3 = from.lerp(to, float(i) / steps) + Vector3.UP * 1.22
		if traveller.paths.lens_blocked(mid, traveller.secret_mask):
			return false
		for door: SchoolDoor in nearby:
			if door.blocks(mid):
				return false
	return true


## A clear view from the hero, for things that may hide behind a gallery.
func sees(at: Vector3) -> bool:
	var from: Vector3 = traveller.hero.position + Vector3.UP * 1.4
	return not traveller.paths.layout_at(traveller.point).crosses(
		from, at, SceneLayout.LENS, traveller.secret_mask
	)


func _stationary(
	id: int, person: SchoolActor, home: WorldAnchor, hero: Vector3, delta: float
) -> void:
	var gap: float = person.position.distance_to(hero)
	person.visible = gap < (34 if PhoneGraphics.enabled else 76)
	if not person.visible:
		return
	# The hero may slip into the class. The lesson stops at the lectern only.
	var subject: int = PupilTimetable.room_of(id)
	var lesson: bool = subject >= 0 and pupils.life.table.held(subject, pupils.life.clock)
	var near: bool = gap < (3.6 if lesson else 5.2)
	var facing: float = home.global_rotation.y
	person.target = hero + Vector3.UP * 1.41 if near else Vector3.INF
	if near:
		var diff: Vector3 = person.position - hero
		facing = atan2(diff.x, diff.z)
		if not _welcomed.has(id):
			_welcomed[id] = time
	elif gap > 7.5:
		_welcomed.erase(id)
	var age: float = time - _welcomed.get(id, time - 7.0)
	person.greet = smoothstep(0, 0.37, age) * (1 - smoothstep(1.18, 1.78, age))
	person.rotation.y = lerp_angle(person.rotation.y, facing, 1 - exp(-delta * 3.1))
	person.sad = id == 14 and save.chime in ["bells", "stones"]
	person.speech = -1
	if lesson and not near and gap < 30 and pupils.teach(subject, person):
		person.animate(delta)
		return
	if not near and id != 14:
		person.gesture = (
			"lookout" if context.night() else ("inspect" if id in [2, 3, 15, 16] else "listen")
		)
		var moment: float = fposmod(time * (0.62 if context.night() else 0.41) + id, 9.3)
		person.resting = smoothstep(0, 0.98, moment) * (1 - smoothstep(2.4, 3.8, moment))
	else:
		person.resting = maxf(0, person.resting - delta * 4.0)
	person.animate(delta)


func name_of(index: int) -> String:
	return pupils.title(index) if pupils.has(index) else str(School.inhabitants[index].name)


func in_dialogue() -> bool:
	return talking >= 0 or _guest != null


func talk(
	index: int, guest: Node3D = null, offset: Vector3 = Vector3.ZERO, scale_now: float = 1.0
) -> void:
	if not assembly and not in_dialogue():
		talking = index
		_guest = guest
		if PhoneGraphics.enabled:
			_focus_model(people[index] if index >= 0 else guest)
		_gaze = offset
		_portrait_scale = scale_now
		_returning = 0
		_focus_weight = 0
		for star: Node3D in stars:
			star.hide()
		if not _portrait_light:
			_portrait_light = OmniLight3D.new()
			_portrait_light.name = "Portrait"
			_portrait_light.light_color = Color("ffe6c3")
			_portrait_light.light_cull_mask = PlanarReflection.INTERIOR
			_portrait_light.omni_range = 3.8
			add_child(_portrait_light)
		_portrait_light.light_energy = 0.0
		_portrait_light.show()
		if not pupils.has(index) and not guest is SchoolActor:
			traveller.cancel()
		traveller.velocity = Vector2.ZERO
		_conversation = 0
		_speech_start = 0
		_eye = camera.transform
		_fov = camera.fov
		traveller.hero.hide()
		traveller.pet.hide()
		effects.show_wand = false


func _focus_model(subject: Node3D) -> void:
	# Framing and screen height vary in portrait and split screen. Use
	# the original face for the whole conversation, including the turn.
	if not subject:
		return
	# A change of season may have left yesterday's uniform in the tree
	# until the end of the frame. Only light the current skeleton.
	if subject is SchoolActor and (subject as SchoolActor).rig:
		subject = (subject as SchoolActor).rig
	for node: Node in subject.find_children("*", "MeshInstance3D", true, false):
		var part: MeshInstance3D = node as MeshInstance3D
		if part.get_parent() is Skeleton3D:
			_portrait_parts[part.get_instance_id()] = part.lod_bias
			_portrait_detail(part, 64.0, true)


func _portrait_detail(part: MeshInstance3D, bias: float, active: bool) -> void:
	part.lod_bias = bias
	# GPU skins have their own material. Never change a shared material
	# belonging to the other player or to an instance of the same model.
	if part.get_parent() is PosePalette:
		var paint: ShaderMaterial = part.material_override as ShaderMaterial
		if paint:
			paint.set_shader_parameter("portrait_fill", active)


func reply() -> void:
	_speech_start = _conversation


func close_talk() -> void:
	if not in_dialogue():
		return
	for id: int in _portrait_parts:
		var part: MeshInstance3D = instance_from_id(id) as MeshInstance3D
		if part:
			_portrait_detail(part, _portrait_parts[id], false)
	_portrait_parts.clear()
	if talking >= 0:
		people[talking].speech = -1
	if _guest is SchoolActor:
		var guest: SchoolActor = _guest
		guest.speech = -1
	_guest = null
	_portrait_light.hide()
	if depths.below:
		lens.hide()
	_from_portrait = camera.transform
	_portrait_fov = camera.fov
	_returning = 0.38
	talking = -1
	traveller.hero.show()
	traveller.pet.show()
	effects.show_wand = true
	camera.transform = _eye
	camera.projection = Camera3D.PROJECTION_PERSPECTIVE
	camera.fov = _fov
	if depths.below:
		depths.end_talk()
		return
	_update_stars()


func _back_to_path(delta: float) -> void:
	if _returning <= 0:
		return
	_returning = maxf(0, _returning - delta)
	var fraction: float = 1 - School.smooth(0, 0.38, _returning)
	camera.transform = _from_portrait.interpolate_with(camera.transform, fraction)
	camera.fov = lerpf(_portrait_fov, camera.fov, fraction)
	_frame_dialogue(_portrait_offset * (1 - fraction))
	lens.focus(_focus_distance, _focus_weight * (1 - fraction))


func _frame_dialogue(offset: float) -> void:
	if absf(offset) < 0.0001:
		camera.projection = Camera3D.PROJECTION_PERSPECTIVE
		return
	var aspect: float = camera.get_viewport().get_visible_rect().size.aspect()
	var span: float = 2 * camera.near * tan(deg_to_rad(camera.fov) * 0.5)
	camera.set_frustum(span, Vector2(offset * span * aspect, 0), camera.near, camera.far)


## Over the books on a desk and between two rows of chairs.
func _over_table(person: SchoolActor, gaze: Vector3, yaw: float) -> Vector3:
	var size_now: float = person.scale.y
	var distance: float = lerpf(1.77, 2.3, person.rug) * size_now
	var forward: Vector3 = Vector3.FORWARD.rotated(Vector3.UP, yaw)
	return gaze + forward * distance + Vector3.UP * 0.4 * size_now


## Of the possible angles prefer the one with the most room for the camera.
## Somebody at a desk turns the head and shoulders, not the chair.
func _roomy_view(person: SchoolActor, wanted: float) -> float:
	var size_now: float = person.scale.y
	var gaze: Vector3 = (
		person.global_position
		+ Vector3.UP * (size_now * 1.48 + (person.perch - 0.56 * size_now) * person.seated)
	)
	# The wings of an armchair stand between the neighbour and the camera.
	var place: PupilPlaces.Spot = pupils.find(talking).place
	var legs: float = place.at.distance_to(place.access) * person.seated + 0.12
	_portrait_reach = clampi(ceili(legs / 1.8 * 20), 6, 18)
	var middle: float = person.bearing if person.bearing != INF else wanted
	var best: float = middle
	var most: float = -INF
	var turns: int = 3 if person.bearing != INF else 6
	for step: int in range(-turns, turns + 1):
		var yaw: float = middle + step * 0.3
		var eye: Vector3 = _over_table(person, gaze, yaw)
		if person.bearing == INF:
			eye = gaze + Vector3.FORWARD.rotated(Vector3.UP, yaw) * 2.68 * size_now
		var free: float = 1.0
		for i: int in range(_portrait_reach, 21):
			if traveller.paths.lens_blocked(gaze.lerp(eye, i / 20.0), traveller.secret_mask):
				free = (i - 1) / 20.0
				break
		var value: float = free - 0.08 * absf(angle_difference(yaw, wanted))
		if value > most:
			best = yaw
			most = value
	return best


func _portrait(delta: float) -> void:
	_conversation += delta
	var person: SchoolActor = people[talking] if talking >= 0 else _guest as SchoolActor
	var counter: TeaService
	if person and locals.speaking and locals.speaking.actor == person:
		counter = locals.speaking.service
		if counter:
			counter.greet(person, locals.speaking.post, delta)
	var subject: Node3D = person if person else _guest
	var size_now: float = person.scale.y if person else _portrait_scale
	var origin: Vector3 = subject.global_position
	var toward: Vector3 = traveller.hero.position - origin
	var yaw: float = atan2(-toward.x, -toward.z)
	if talking >= 0 and pupils.has(talking) and not friends.meeting(talking):
		if _conversation <= delta:
			_portrait_yaw = _roomy_view(person, yaw)
		yaw = _portrait_yaw
	else:
		_portrait_reach = 10
	if depths.speaker:
		yaw = depths.speaker.portrait_yaw()
	var blend: float = School.smooth(0, 0.44, _conversation)
	var gaze: Vector3 = (
		origin + Vector3.UP * (size_now * 1.48 + (person.perch - 0.56 * size_now) * person.seated)
		if person
		else subject.to_global(_gaze)
	)
	var side: float = 0.16 * sin(_conversation * 0.39 + 0.58)
	var eye: Vector3 = gaze + Vector3.FORWARD.rotated(Vector3.UP, yaw + side) * 2.68 * size_now
	if person and person.bearing != INF:
		eye = _over_table(person, gaze, yaw + side * 0.5)
	if counter:
		eye = counter.view_from(gaze, eye)
		yaw = atan2(gaze.x - eye.x, gaze.z - eye.z)
	for i: int in range(_portrait_reach, 21):
		var mid: Vector3 = gaze.lerp(eye, i / 20.0)
		if traveller.paths.lens_blocked(mid, traveller.secret_mask):
			eye = gaze.lerp(eye, (i - 1) / 20.0)
			break
	pupils.clear_lens(gaze, eye)
	if person:
		var turn: float = (1 - exp(-delta * 7)) * (1 - person.grasp)
		var facing: float = yaw
		if person.bearing != INF:
			facing = lerp_angle(person.bearing, yaw, 0.35)
		person.rotation.y = lerp_angle(person.rotation.y, facing, turn)
	_portrait_light.position = (
		gaze.lerp(eye, 0.62) + Vector3(0.55, 0.52, 0).rotated(Vector3.UP, yaw)
	)
	_portrait_light.light_energy = blend * 1.49 * clampf(gaze.distance_to(eye) / 2.3, 0.46, 1.08)
	if person:
		person.target = eye
		person.speech = _conversation - _speech_start
		person.pace = lerpf(person.pace, 0, 1.0 - exp(-delta * 12))
		person.greet = maxf(0, person.greet - delta * 3.6)
		person.resting = maxf(0, person.resting - delta * 2.7)
		person.animate(delta)
	var extent: Vector2 = camera.get_viewport().get_visible_rect().size
	var narrow: bool = extent.aspect() < 1
	var beside: bool = DialogueBar.beside(extent)
	var low: bool = DialogueBar.short_view(extent)
	var focus: Vector3 = (
		gaze
		- Vector3.UP * size_now * (0.24 if beside else 0.82 if low else 0.62 if narrow else 0.36)
	)
	var end: Transform3D = Transform3D(Basis.IDENTITY, eye).looking_at(focus)
	camera.transform = _eye.interpolate_with(end, blend)
	var framing: float = 1.48 if narrow or low else 1.08
	var close_fov: float = rad_to_deg(
		2 * atan(framing * size_now / maxf(0.7, gaze.distance_to(eye)))
	)
	camera.fov = lerpf(_fov, minf(close_fov, 77), blend)
	_portrait_offset = 0.247 * blend if beside else 0.0
	_frame_dialogue(_portrait_offset)
	_focus_distance = gaze.distance_to(eye)
	_focus_weight = 0 if save.economy else 0.87 * blend
	lens.focus(_focus_distance, _focus_weight)


func _create_partner(index: int) -> void:
	partner = SchoolActor.new()
	partner.name = "Partner"
	partner_pet = SchoolActor.new()
	partner_pet.name = "Companion"
	add_child(partner)
	add_child(partner_pet)
	partner_tracks = MultiMeshInstance3D.new()
	partner_tracks.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(partner_tracks)
	partner_mount = SkyRider.new()
	add_child(partner_mount)
	partner_mount.setup(index == 1, null)


func _dress_partner(other: Stage) -> void:
	var companion: Traveller = other.traveller
	var current: String = (
		companion.hero.model_key + str(other.save.profile.colour if other.save.profile else 0)
	)
	if _partner_model == current:
		return
	_partner_model = current
	partner.outfit(other.save, companion.season)
	partner_pet.show_model("mounts", ("cat_" if other.save.player else "fox_") + companion.season)


func _hide_partner() -> void:
	if lake:
		lake.detach_guest()
	if not partner:
		return
	partner.hide()
	partner_pet.hide()
	partner_tracks.hide()
	partner_mount.hide()


func _waiting_partner(other: Stage) -> void:
	_hide_partner()
	_dress_partner(other)
	partner.global_transform = assembly.hall.partner.global_transform
	partner.target = assembly.hall.hover.global_position
	partner.time = assembly.time
	partner.animate(0)
	partner.show()


func refresh_partner(other: Stage) -> void:
	if rail.visit.trip:
		rail.visit.trip.mirror(null, false)
	flight.neighbouring_griffin = Vector3.INF
	if other and not partner:
		_create_partner(other.save.player)
	if not PartnerView.together(self, other):
		_hide_partner()
		return
	if assembly:
		_waiting_partner(other)
		return
	var companion: Traveller = other.traveller
	var distance: float = companion.hero.position.distance_to(traveller.hero.position)
	var range_limit: float = 116.0 if other.flight.active else 57.0
	if distance > range_limit:
		_hide_partner()
		return
	if lake:
		lake.guest(self, other)
	if other.flight.active and not other.flight.broom and not other.flight.eagle:
		# Independent of screen culling, even while the other mount is
		# between the camera and its owner during simultaneous take-off.
		flight.neighbouring_griffin = other.flight.mount.griffin.position
	if rail.visit.trip:
		rail.visit.trip.mirror(other.rail.visit.trip, true)
	partner_tracks.visible = (
		_season == "winter" and companion.season == "winter" and companion.snow.visible
	)
	if partner_tracks.visible and partner_tracks.multimesh != companion.snow.multimesh:
		partner_tracks.multimesh = companion.snow.multimesh
		partner_tracks.material_override = companion.snow.material_override
	var stance: Vector3 = companion.hero.global_position + Vector3.UP * 1.04
	var crowded: bool = distance < 0.92 or PartnerView.blocks_view(self, stance, 0.6)
	partner.visible = not crowded
	var mounted: bool = other.flight.active and not other.flight.eagle
	partner_mount.mirror(other.flight.mount, partner.visible and mounted)
	var pet_at: Vector3 = companion.pet.global_position + Vector3.UP * 0.316
	partner_pet.visible = (
		partner.visible
		and companion.pet.visible
		and distance < 31
		and not PartnerView.blocks_view(self, pet_at, 0.34)
	)
	if not partner.visible:
		return
	_dress_partner(other)
	_copy_pose(partner, companion.hero)
	if partner_pet.visible:
		_copy_pose(partner_pet, companion.pet)


func _copy_pose(actor: SchoolActor, other: SchoolActor) -> void:
	actor.transform = other.transform
	if actor.coat and other.fabric:
		other.fabric.apply(actor.coat)
	for i: int in range(other.rig.get_bone_count()):
		actor.rig.set_bone_pose(i, other.rig.get_bone_pose(i))
	if other.guise:
		actor.disguise().mirror(other.guise)


func _update_stars() -> void:
	for i: int in range(stars.size()):
		var star: Node3D = stars[i]
		star.visible = _star_anchors[i] != null and i not in save.caught and court.visible
		if not star.visible:
			continue
		var point: Vector3 = _star_anchors[i].global_position
		star.position = point + Vector3.UP * 0.134 * sin(time * 2.2 + i)
		var distance: float = star.position.distance_to(camera.position)
		var weight: float = smoothstep(0.42, 3.54, distance)
		star.basis = camera.basis.rotated(camera.basis.z, 0.15 * sin(1.7 * time + i))
		star.scale = Vector3.ONE * maxf(0.001, weight) * (1.32 if guided_star == i else 1.0)


func lookout(index: int) -> Vector2:
	var anchor: WorldAnchor = _star_anchors[index]
	if not anchor:
		return Vector2.INF
	var marker: Marker3D = anchor.get_node_or_null("Lookout") as Marker3D
	var site: Vector3 = marker.global_position if marker else anchor.global_position
	return context.paths.nearest(SchoolPaths.flat(site))


func mark_star() -> bool:
	var closest: float = INF
	guided_star = -1
	for i: int in range(stars.size()):
		if not _star_anchors[i] or i in save.caught:
			continue
		var point: Vector2 = lookout(i)
		var gap: float = traveller.point.distance_to(point)
		if gap < closest:
			closest = gap
			_lookout = point
			guided_star = i
	if guided_star == -1:
		return false
	var star: Vector3 = _star_anchors[guided_star].global_position
	var gap: Vector2 = _lookout - SchoolPaths.flat(star)
	var angle: float = atan2(gap.x, gap.y) + 0.29
	var eye_y: float = context.paths.height(_lookout, traveller.secret_mask) + 2.16
	var tilt: float = atan2(star.y - eye_y, gap.length() + 5.25)
	if closest < 0.24:
		traveller.cancel()
		return true
	if traveller.guide("star", "Звёздная россыпь", _lookout, angle, tilt):
		return true
	guided_star = -1
	return false


func near_star() -> bool:
	return (
		guided_star >= 0
		and not traveller.destination
		and traveller.point.distance_to(_lookout) <= 0.72
	)


func collect_star() -> void:
	var index: int = guided_star
	if index in save.caught:
		mark_star()
	else:
		fire(stars[index].position, Conjuring.AMBER, catch_star.bind(index))


func catch_star(i: int) -> void:
	if i < 0 or i in save.caught:
		return
	save.caught.append(i)
	sound.play("star", 0.58, 1.0 + 0.06 * (save.caught.size() % 3))
	if save.caught.size() == 9:
		if guided_star >= 0:
			traveller.cancel()
			guided_star = -1
		errands.award("stars", Belongings.TITLES.stars)
	else:
		context.ledger.store()
	collected.emit(i)


func fire(at: Vector3, color: Color, arrived: Callable = Callable()) -> void:
	sound.play("wand", 0.62, randf_range(0.92, 1.06))
	effects.cast(traveller.hero, at, color, arrived)


func project(point: Vector3, extent: Vector2) -> Vector2:
	if camera.is_position_behind(point):
		return Vector2.INF
	return camera.unproject_position(point) * extent / camera.get_viewport().get_visible_rect().size


func can_aim() -> bool:
	return (
		not assembly
		and not finale.active
		and not in_dialogue()
		and not flight.active
		and not depths.active
		and not rail.seated()
		and not cup.stands.seated
		and not rail.visit.touring()
	)


func pick(cursor: Vector2, assist: bool) -> WandAim:
	var aim: WandAim = WandAim.new(camera, cursor, assist, pixel_scale)
	if not can_aim():
		return aim
	if errands.lake.active:
		errands.lake.consider(aim)
		return aim
	if clock.room:
		clock.room.consider(aim, clock.current)
	elif _constellation and _constellation.contains(traveller.hero.global_position):
		for index: int in range(stars.size()):
			var star: Node3D = stars[index]
			if star.is_visible_in_tree() and index not in save.caught and _star_anchors[index]:
				aim.offer(
					WandAim.Target.STAR, index, star.global_position, _star_anchors[index].radius
				)
	if not clock.current:
		keep.consider(aim)
		friends.consider(aim)
		lights.consider(aim)
		playroom.consider(aim)
	return aim


func _charm(hit: WandAim) -> void:
	var lamp: Lanterns.Lamp = lights.lights[hit.index]
	var color: Color = Conjuring.BLUE if lamp.active else Conjuring.AMBER
	fire(lamp.at, color, context.toggle_lamp.bind(lamp.key))


func cast(cursor: Vector2, assist: bool) -> void:
	if depths.active:
		if depths.depth == 1:
			depths.cast(cursor, assist)
		return
	if not can_aim():
		return
	cast_at(pick(cursor, assist))


func cast_at(hit: WandAim) -> void:
	var cursor: Vector2 = hit.cursor
	var assist: bool = hit.assisted
	if hit.kind == WandAim.Target.LAMP and not assist:
		_charm(hit)
		return
	if errands.lake.active:
		errands.lake.strike(hit)
		return
	if errands.cast(cursor, assist):
		return
	if playroom.cast(hit):
		return
	if assist and near_star() and guided_star not in save.caught:
		collect_star()
		return
	if clock.lift():
		return
	if clock.current and (clock.current.demonstration > 0 or clock.current.finished):
		return
	match hit.kind:
		WandAim.Target.PROP:
			clock.strike_target(hit.index)
		WandAim.Target.LAMP:
			_charm(hit)
		WandAim.Target.STAR:
			fire(hit.point, Conjuring.AMBER, catch_star.bind(hit.index))
		WandAim.Target.MINUTE:
			fire(hit.point, Conjuring.AMBER, keep.catch_minute.bind(hit.index))
		_:
			var strike: SpellImpact = free_cast(cursor)
			sound.play("wand", 0.62, randf_range(0.92, 1.06))
			effects.cast(
				traveller.hero, strike.hotspot(), effects.wand_color, Callable(), 0.45, strike
			)


func free_cast(cursor: Vector2) -> SpellImpact:
	var eye: Vector3 = camera.global_position
	var ray: Vector3 = camera.project_ray_normal(cursor)
	var visible: SpellImpact = Sightline.spell(self, eye, eye + ray * 11)
	var tip: Vector3 = traveller.hero.joint(&"arm_1_tip")
	var possible: SpellImpact = Sightline.spell(self, tip, visible.hotspot())
	var hit: SpellImpact = possible if possible.has_surface() else visible
	hit.arc_limit = Sightline.arc_limit(self, tip, hit.hotspot())
	return hit


func _weather(delta: float) -> void:
	weather.visible = not depths.active and not rail.riding() and not finale.active
	if not weather.visible:
		return
	var paths: SchoolPaths = traveller.paths
	if paths == rail.platform:
		paths = context.paths
	weather.set_roof(paths.layout_at(traveller.point).shelter())
	weather.animate(
		delta,
		traveller.hero.global_position,
		School.SEASONS.find(_season),
		context.dark(),
		save.economy,
		forest.shade
	)


func advance(delta: float) -> void:
	time += delta
	if PhoneGraphics.enabled and not depths.active:
		_phone_view()
	_weather(delta)
	keep.turn(delta)
	traveller.snow.advance(delta)
	var angle: float = time * TAU / 180.0
	if _hour:
		_hour.rotation.z = 1.063 - angle / 12.0 if save.seals.size() < 3 else 0.0
	if _minute:
		_minute.rotation.z = -0.959 - angle if save.seals.size() < 3 else 0.0
	if finale.active:
		finale.advance(delta)
		court.animate(time)
		clock.advance(delta)
		effects.advance(delta, traveller.hero)
		contact.update(self)
		lights.around(camera.position - camera.basis.z * 4.05, time, save.economy)
		_light(delta)
		return
	if depths.active:
		penumbra.retire()
		depths.advance(delta)
		depths.arrows.advance(self, delta)
		contact.update(self)
		effects.advance(delta, traveller.hero)
		return
	rail.advance(delta)
	if assembly:
		assembly.advance(delta)
	elif in_dialogue():
		if talking >= 0 and not rail.away():
			pupils.advance(delta, false)
		_portrait(delta)
	elif cup.stands.seated:
		cup.stands.advance(delta)
		_crowd(delta)
		_update_stars()
	elif flight.active:
		flight.advance(delta)
		if not rail.away():
			_crowd(delta)
			_update_stars()
	elif rail.away():
		target = -1
		reachable.clear()
		flight.idle(delta)
		_back_to_path(delta)
	else:
		traveller.walk(delta)
		if guided_star >= 0 and traveller.destination != "star":
			if traveller.destination or traveller.controls.movement().length_squared() > 0.01:
				guided_star = -1
		if attending:
			_invitation()
			if assembly:
				contact.update(self)
				return
		finale.on_approach()
		if finale.active:
			contact.update(self)
			return
		flight.idle(delta)
		_back_to_path(delta)
		_crowd(delta)
		_update_stars()
	if not assembly:
		skyway.advance(delta)
		friends.advance(delta)
		lodging.advance(delta)
		keep.advance(delta)
		_stream_school(delta)
		for sector: Campus in zones:
			sector.animate(time)
		clock.advance(delta)
		garden.advance(delta)
		playroom.advance(delta)
		studios.advance(self, delta)
		seals.advance()
		if not rail.away():
			lake.update(self, delta)
		errands.advance(delta)
		buildings.update(delta)
		wildlife.advance(time, delta, traveller.hero.position, _season)
		forest.advance(delta)
		chime.walk()
	airschool.advance(delta)
	locals.update(delta)
	contact.update(self)
	effects.advance(delta, traveller.hero)
	var focus: Vector3 = camera.position - camera.basis.z * 4.05
	_lamps_elapsed += delta
	if not PhoneGraphics.enabled or _lamps_elapsed >= 0.05 or not save.economy:
		lights.around(focus, time, save.economy)
		_lamps_elapsed = 0
	_light(delta)


func _stream_school(delta: float) -> void:
	_school_elapsed += delta
	var point: Vector3 = traveller.hero.position
	var moved: bool = point.distance_squared_to(_previous_school_point) > 0.012
	if PhoneGraphics.enabled and not moved and _school_elapsed < 0.075:
		return
	_school_elapsed = 0
	_previous_school_point = point
	var deadline: int = 0
	if context.streaming_usec >= 0:
		deadline = Time.get_ticks_usec() + context.streaming_usec
	if PhoneGraphics.enabled and moved and deadline > Time.get_ticks_usec():
		_prefetch_ahead(point, deadline)
	for sector: Campus in zones:
		if sector.stream(point, 3, deadline):
			lights.sync_scene(sector)
	if deadline:
		context.streaming_usec = maxi(0, deadline - Time.get_ticks_usec())


func _prefetch_ahead(point: Vector3, deadline: int) -> void:
	# Give the next doorway first use of the shared time slice. Iterating
	# in scene order alone can spend the entire approach on a side tower.
	var motion: Vector2 = traveller.velocity
	if motion.length_squared() < 0.25 or flight.active or rail.away():
		return
	var heading: Vector3 = Vector3(motion.x, 0, motion.y).normalized()
	var first: SchoolSector
	var nearest: float = INF
	for zone: Campus in zones:
		for room: SchoolSector in zone.sectors:
			var distance: float = room.entry_distance(point, heading)
			if distance < nearest:
				first = room
				nearest = distance
	if first:
		first.stream(point, 3, deadline)


func _phone_view() -> void:
	var view: Camera3D = camera
	var scene: Traveller = traveller
	var ground: bool = (
		not flight.active
		and not rail.away()
		and not assembly
		and not finale.active
		and save.economy
	)
	# Only use castle distances when the camera is inside a ground-level
	# room or the walled court. Keep views from bridges and flights open.
	var floor_piece: SceneLayout.Shape = scene.paths.surface(scene.point, scene.secret_mask)
	var school: bool = ground and floor_piece and scene.paths == context.paths
	var courtyard: bool = school and floor_piece.zone == "yard"
	var sheltered: bool = (
		(school and scene.area & SchoolPaths.INSIDE != 0 and not floor_piece.open_sides)
		or (assembly != null and save.economy)
	)
	var dense: bool = ground and forest.shade > 0.87
	var landscape: bool = not sheltered
	if courtyard and _south:
		# The arch is always open. Retain the valley whenever its mouth
		# can be seen, including at the edge of a wide camera.
		var at: Vector3 = _south.global_position + Vector3.UP
		var side: Vector3 = _south.global_basis.x * _south.radius
		landscape = (
			_south.to_local(view.global_position).z > -1
			or view.is_position_in_frustum(at)
			or view.is_position_in_frustum(at - side)
			or view.is_position_in_frustum(at + side)
		)
	var mask: int = view.cull_mask
	var wanted: int = mask | PhoneGraphics.VALLEY if landscape else mask & ~PhoneGraphics.VALLEY
	if wanted != mask:
		view.cull_mask = wanted
	var reach: float = 380
	if assembly and save.economy:
		# The opening camera looks across the entire courtyard. Keep the
		# clock tower, rear wings and roofline in the shot.
		reach = 96
	elif sheltered:
		# The hall looks into the long gallery. The two round towers also
		# have open arches with trees visible behind the window frames.
		if floor_piece.zone in ["floor0", "floor14", "atrium", "main_stairs"]:
			reach = 64
		elif floor_piece.zone in ["class0", "class1", "class2", "class3"]:
			# From the lectern both open doors lead to a wall 46 m away.
			reach = 54
		elif floor_piece.zone.begins_with("keep") or floor_piece.zone in ["aurora", "summit_stairs"]:
			reach = 60
		else:
			reach = 54 if scene.room == "hall" else (42 if not scene.room.is_empty() else 31)
	elif dense:
		reach = 43
	elif courtyard and not landscape:
		reach = 72
	if not is_equal_approx(view.far, reach):
		view.far = reach
