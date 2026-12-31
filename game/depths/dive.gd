class_name LakeDive
extends RefCounted

## Each camera owns a separate reef, patrols and passage seals. A trip back
## to the surface leaves the solved stars in memory until the next session.
const CROSSING: float = 0.94
## Waypoints on the map in the chart hall, with their names and icons.
const ROOMS: Dictionary[String,String] = {
	"room_terrace": "Висячие сады",
	"room_garden": "Сад медуз",
	"room_balcony": "Балкон над воротами",
	"room_box": "Королевская ложа",
	"room_gallery": "Галерея приливов"
}
const ROOM_ICONS: Dictionary[String,String] = {
	"room_terrace": "star8",
	"room_garden": "waves",
	"room_balcony": "shell",
	"room_box": "amulet",
	"room_gallery": "map"
}
var level: Campus
var paths: DepthPaths
var ride: LiftRide = LiftRide.new()
var whale: GlassWhale
var trial: PearlTrial
var magic: MosaicMagic
var mission: MoonRescue
var village: VillageLife
var arrest: RoyalArrest
var arrows: RouteArrows
var captivity: Captivity
var river: RiverJourney
## The king's scene owns the camera and the controls. Menus stay available.
var staged: bool:
	get:
		return arrest != null and arrest.active
var captive: bool:
	get:
		return below and captivity != null and captivity.inside
## The pupil has escaped and swims in the river beside the farms.
var rafting: bool:
	get:
		return below and river != null and river.inside
## The story holds the pupil here. The lake is not just a swim away.
var away: bool:
	get:
		return captive or rafting
var battling: bool:
	get:
		return below and mission != null and mission.battle != null
var organ: WorldAnchor
var water: Submerged
var inhabitants: Array[WaterResident] = []
var contacts: Array[WaterResident] = []
var nearest: WaterResident
var speaker: WaterResident
var king: WaterResident
var below: bool = false
var sinking: bool = false
var depth: float = 0
var active: bool:
	get:
		return sinking or depth > 0
var _walker: Traveller
var _stage: Stage
var _save: Progress
var _camera: DiveLens
var _shoals: Shoals
var _beams: Glints
var _shells: Array[OmniLight3D] = []
var _rooftop: Array[Node3D] = []
var _domes: Array[WorldPiece] = []
var _bubbles: AirBubbles
var _breath: AirBubbles
var _veil: ColorRect
var _overlay: ShaderMaterial
var _surface: Vector2
var _from_farms: bool = false
var _secret_exit: bool = false
var _heading: Vector3
var _mask: int
var _afloat: float
var _speech_time: float = 0
var _surface_culling: bool = false


func _init(stage: Stage) -> void:
	_stage = stage
	_save = stage.save
	_walker = stage.traveller
	captivity = Captivity.new(stage)
	river = RiverJourney.new(stage)


func prepare() -> void:
	if level:
		return
	var before: int = Time.get_ticks_usec()
	var trap: ThroneTrap
	var zone: PackedScene = load("res://game/scenes/depths.tscn")
	level = zone.instantiate() as Campus
	level.hide()
	_stage.add_child(level)
	var villagers: Array[WaterResident] = []
	for node: Node in level.find_children("*", "", true, false):
		if node is WaterResident:
			var resident: WaterResident = node
			if resident.silent:
				continue
			if resident is VillageResident:
				villagers.append(resident)
				continue
			inhabitants.append(resident)
			if resident.role == 3:
				king = resident
		elif node is OmniLight3D and node.name == "Отблеск":
			_shells.append(node as OmniLight3D)
		elif node is Shoals:
			_shoals = node as Shoals
		elif node is GlassWhale:
			whale = node as GlassWhale
		elif node is Node3D and node.is_in_group(&"rooftop"):
			_rooftop.append(node as Node3D)
		elif node is WorldPiece and (node as WorldPiece).model.begins_with("dome_"):
			_domes.append(node as WorldPiece)
		elif node is MoonGrotto:
			mission = MoonRescue.new(_stage, node as MoonGrotto)
		elif node is ThroneTrap:
			trap = node as ThroneTrap
		elif node is Submerged:
			water = node as Submerged
	inhabitants.append_array(villagers)
	if PhoneGraphics.detailed:
		_screen_palace()
	paths = DepthPaths.new(level)
	trial = PearlTrial.new(_stage, level)
	magic = MosaicMagic.new()
	magic.setup(level)
	for marker: WorldAnchor in level.anchors:
		if marker.key == "organ":
			organ = marker
	_camera = DiveLens.new(_walker, level, paths, trial.gates, king)
	arrest = RoyalArrest.new(_stage, trap)
	village = VillageLife.new(_stage)
	arrows = RouteArrows.new()
	_stage.add_child(arrows)
	_beams = Glints.new()
	_beams.setup(96, 0.94, 0.042)
	level.add_child(_beams)
	_bubbles = AirBubbles.new(205, false)
	_breath = AirBubbles.new(12, true)
	level.add_child(_bubbles)
	level.add_child(_breath)
	_veil = ColorRect.new()
	_veil.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_overlay = ShaderMaterial.new()
	_overlay.shader = preload("res://game/shaders/depth_veil.gdshader")
	_veil.material = _overlay
	_veil.hide()
	_stage.add_child(_veil)
	_veil.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	if "--profile" in OS.get_cmdline_user_args():
		print("REEF_LOAD ", (Time.get_ticks_usec() - before) * 0.001)


## A sheet inside each wall or slab follows the actual model, including its
## visibility and local pivot. Never screen a doorway or a distant decoration.
func _screen_palace() -> void:
	var archive: ArtPack = ArtPack.get_pack("citadel")
	var screens: Dictionary = archive.header.get("occluders", {})
	var shapes: Dictionary[String, ArrayOccluder3D] = {}
	for piece: WorldPiece in level.pieces:
		if piece.pack != archive or not piece.art or piece.visible_within > 0:
			continue
		if not screens.has(piece.model):
			continue
		if not shapes.has(piece.model):
			var coordinates: Array = screens[piece.model]
			shapes[piece.model] = _sheet(coordinates)
		var screen: OccluderInstance3D = OccluderInstance3D.new()
		screen.occluder = shapes[piece.model]
		piece.art.add_child(screen)


static func _sheet(coordinates: Array) -> ArrayOccluder3D:
	var faces: PackedVector3Array = []
	var indices: PackedInt32Array = []
	for i: int in range(0, coordinates.size(), 3):
		var x: float = coordinates[i]
		var y: float = coordinates[i + 1]
		var z: float = coordinates[i + 2]
		indices.append(faces.size())
		faces.append(Vector3(x, y, z))
	var sheet: ArrayOccluder3D = ArrayOccluder3D.new()
	sheet.set_arrays(faces, indices)
	return sheet


func lens_blocked(at: Vector3) -> bool:
	if rafting:
		return river.lens.obstructed(at)
	return captivity.obstructed(at) if captive else _camera.obstructed(at)


func view_range(economy: bool) -> float:
	if rafting:
		return river.reach(economy)
	return (captivity.scene.water if captive else water).quality(economy)


func can_enter() -> bool:
	return (
		not active
		and _save.friendship == "dive"
		and not _stage.flight.active
		and (
			_stage.rail.place == RailJourney.Place.GROUNDS
			or (_walker.highroad and _save.river_step == "surfaced")
		)
		and not _stage.errands.lake.active
		and _walker.air_time == 0
		and _walker.immersion(_walker.point) >= 0.56
	)


## The next dive after the arrest starts in the cell, in the river or in the
## open lake.
func enter(story: bool = false) -> void:
	if not can_enter():
		return
	prepare()
	_save.captive = (
		story and _save.rescue == "prison" and _save.river_step != "surfaced"
	)
	if _save.captive:
		_stage.context.ledger.store()
	_from_farms = _walker.highroad
	_surface = _walker.point
	_heading = Vector3(_walker.tilt, _walker.yaw, _walker.heading)
	_mask = _walker.secret_mask
	_walker.cancel()
	_walker.velocity = Vector2.ZERO
	_walker.controls.clear()
	sinking = true
	_veil.show()
	_stage.sound.play("lift", 0.46, 0.79)


## The passage out of the dungeon. The cell calls this once the pupil has
## taken off the shape of a mouse. The checkpoint comes before the scene.
func escape_to_river() -> void:
	if not below or rafting:
		return
	_save.rescue = "prison"
	_save.captive = true
	if _save.river_step not in RiverJourney.STEPS:
		_save.river_step = "current"
		_save.river_distance = 0
		_save.river_crabs.clear()
	_stage.context.ledger.store()
	captivity.leave()
	river.enter()


## Loading a game that was closed in the dungeon wakes the hero up there.
func resume() -> void:
	if active or not _save.captive:
		return
	prepare()
	_from_farms = false
	_surface = SchoolPaths.flat(_stage.friends.pool.global_position)
	_heading = Vector3(_walker.tilt, -1.86, -1.86)
	_mask = _walker.secret_mask
	_walker.cancel()
	_walker.controls.clear()
	sinking = true
	depth = 1
	_veil.show()
	_cross()


func leave() -> void:
	if staged:
		return
	if rafting and _save.river_step == "brewed":
		_save.river_letter = "waiting"
		river.checkpoint("surfaced")
	elif rafting and not _from_farms:
		river.checkpoint()
	if away:
		_save.captive = false
		_stage.context.ledger.store()
	sinking = false
	_walker.cancel()
	_walker.controls.clear()
	_stage.sound.play("lift", 0.46, 1.22)


## The old sluice bypasses the river and opens beside Emma's jetty.
func leave_palace() -> void:
	_secret_exit = true
	leave()


## Nothing underwater may stay selected when the scene changes around it.
func quiet() -> void:
	ride.stop()
	nearest = null
	contacts.clear()
	trial.active = null
	trial.caught = 0
	magic.stop()
	# A portrait that is still closing would pull the new camera back.
	_stage._returning = 0
	_stage.camera.projection = Camera3D.PROJECTION_PERSPECTIVE


func settle() -> void:
	_afloat = 0
	_walker.swimming = 0


func _cross() -> void:
	below = not below
	# Only the fish keeps its shape across the surface. The story still
	# needs a human visitor when it resumes in the cell.
	if _walker.form != "fish" or _save.captive:
		_walker.restore()
	_walker.hero.disguise().submerged = below
	if PhoneGraphics.detailed:
		var view: Viewport = _stage.camera.get_viewport()
		if below:
			_surface_culling = view.use_occlusion_culling
		view.use_occlusion_culling = below or _surface_culling
	level.visible = below and not _save.captive
	_stage.sun.visible = not below
	_stage.rim.visible = not below
	_stage.lights.visible = not below
	_stage.camera.environment = water.water if below else null
	_stage.camera.far = view_range(_save.economy) if below else 380.0
	_walker.pet.visible = not below
	_stage.reachable.clear()
	_stage.target = -1
	_stage.reflections.invalidate()
	if below and _from_farms:
		river.enter()
	elif below and _save.captive and RiverJourney.waiting(_save):
		river.enter()
	elif below and _save.captive:
		captivity.enter()
		captivity.explain()
	elif below:
		_walker.paths = paths
		var point: Dictionary = paths.waypoints.landing
		var at: Vector2 = SchoolPaths.flat(School.point(point))
		if _stage.context.ledger.duo:
			at += (
				Vector2.RIGHT.rotated(-School.number(point.angle))
				* (0.78 if _save.player else -0.78)
			)
		_walker.place(at, School.number(point.angle))
		magic.stop()
		_walker.swimming = 1
		_afloat = 1
		_camera.reset()
		ride.stop()
		trial.arrived()
		mission.arrive()
		_stage.guided_star = -1
	else:
		mission.exit()
		captivity.leave()
		var afar: bool = river.inside and _save.river_step == "surfaced"
		river.leave()
		village.rest()
		if _secret_exit:
			_secret_exit = false
			_surface = SchoolPaths.flat(_stage.friends.pool.global_position)
			_heading = Vector3(0, -1.86, -1.86)
			_return_to_opening()
			_stage.skyway.advance(0)
			_stage.notice.emit("Верни браслет Эмме у пристани")
		elif _from_farms:
			_return_to_opening()
		elif afar:
			_come_ashore()
		else:
			_return_to_opening()
		_stage.quality()


func _return_to_opening() -> void:
	if _from_farms:
		_stage.skyway.take_paths()
	else:
		_walker.paths = _stage.context.paths
	_walker.secret_mask = _mask
	_walker.place(_surface, _heading.y)
	_walker.tilt = _heading.x
	_walker.heading = _heading.z
	_walker.swimming = _walker.immersion(_surface)
	_stage.notice.emit("Река у ферм" if _from_farms else "Лунное озеро")


## Where the pupil comes up once the potion is on the fire.
func _come_ashore() -> void:
	_walker.secret_mask = _mask
	_stage.skyway.come_ashore()
	_stage.notice.emit("Река у ферм")


func advance(delta: float) -> void:
	depth = clampf(depth + delta / CROSSING * (1 if sinking else -1), 0, 1)
	var fade: float = smoothstep(0, 1, depth)
	if (fade >= 0.5) != below:
		_cross()
	_overlay.set_shader_parameter("depth", fade)
	var crossing: float = 1 - smoothstep(0.105, 0.44, absf(fade - 0.5))
	_overlay.set_shader_parameter("crossing", crossing)
	_overlay.set_shader_parameter("bubbles", ride.cover() if below else 0.0)
	_overlay.set_shader_parameter("seconds", _stage.time)
	_overlay.set_shader_parameter("danger", sin(PI * trial.caught / 0.72) if below else 0)
	if not below:
		_walker.walk(delta)
		_stage.camera.position.y -= fade * 2.7
		_stage.lake.update(_stage, delta)
		_stage.friends.advance(delta)
		if depth == 0:
			_veil.hide()
		return
	if staged:
		arrest.advance(delta)
		_scenery(false)
		if captive:
			captivity.advance(delta)
		else:
			_shoals.animate(_stage.time, _stage.camera)
			_radiance()
		return
	if captive:
		_imprisoned(delta)
		return
	if rafting:
		_drift(delta)
		return
	var visiting: bool = _stage.in_dialogue()
	mission.prepare(delta, depth == 1 and not visiting)
	if not visiting:
		_walk(delta)
		if (
			depth == 1
			and not ride.active
			and trial.storey == 0
			and arrest.ready_for(_walker.hero.position)
		):
			arrest.start()
			return
	trial.advance(delta, _stage.time, not visiting)
	magic.advance(delta, _stage.time, trial, _walker.hero.position)
	_people(delta)
	if visiting:
		_speech_time += delta
		_stage._portrait(delta)
	elif not battling:
		_camera.follow(delta, trial.active)
		_roof()
		_stage._back_to_path(delta)
	village.advance(delta, visiting or battling or depth < 1)
	mission.advance(delta, _stage.time)
	_shoals.animate(_stage.time, _stage.camera)
	if whale:
		whale.animate(delta, _stage.time, trial.whale_awake())
	_radiance()
	_scenery(not visiting)


## Photo mode freezes the simulation while the camera is free to orbit.
func show_all_shoals() -> void:
	if below and _shoals:
		_shoals.animate(_stage.time)


## Bubble columns rise under the hero on every storey, including the cell.
func _scenery(breathing: bool) -> void:
	var hero: Vector3 = _walker.hero.position
	var base: float = level.to_global(Vector3(0, -10.39, 0)).y
	var bottom: float = base + maxf(0, _walker.floor_y + 6.6)
	_bubbles.global_position = Vector3(
		hero.x, _walker.floor_y + 0.05 if captive else bottom, hero.z
	)
	_bubbles.material.set_shader_parameter("seconds", _stage.time)
	_breath.global_position = hero + Vector3.UP * 1.41 - _walker.hero.basis.z * 0.36
	if _walker.form:
		_breath.global_position = _walker.hero.joint(&"head")
	_breath.visible = breathing
	_breath.material.set_shader_parameter("seconds", _stage.time)


func _imprisoned(delta: float) -> void:
	_walk(delta)
	captivity.follow(delta)
	captivity.advance(delta)
	_scenery(true)


func _drift(delta: float) -> void:
	var visiting: bool = _stage.in_dialogue()
	if not visiting:
		_walk(delta)
	river.advance(delta, visiting)
	if visiting or _stage.in_dialogue():
		_speech_time += delta
		_stage._portrait(delta)
	else:
		river.follow(delta)
		_stage._back_to_path(delta)
	river.scenery()


## Domes and gardens above a closed roof are never seen from the rooms.
## Glass domes let the sun into the halls and only shade the terrace.
func _roof() -> void:
	for garden: Node3D in _rooftop:
		garden.visible = not _camera.under_roof
	var shaded: bool = trial.storey == 2
	for dome: WorldPiece in _domes:
		if dome.sun_shadow != shaded:
			dome.sun_shadow = shaded


func _nearby(at: Vector2) -> Vector2:
	for resident: WaterResident in inhabitants:
		var place: Vector3 = resident.position_now()
		if resident.role == 3 or absf(place.y - _walker.floor_y) > 4.0:
			continue
		var centre: Vector2 = SchoolPaths.flat(place)
		var span: float = resident.clearance + 0.46
		var gap: float = at.distance_to(centre)
		if gap < span:
			var away: Vector2 = centre.direction_to(at) if gap > 0 else Vector2.DOWN
			at = paths.slide(at, away * (span - gap), trial.access())
	return at


## Board the nearest current. The camera and both compasses keep working.
func board(lift: BubbleLift) -> void:
	ride.begin(lift, trial.storey)
	_walker.velocity = Vector2.ZERO
	_stage.sound.play("lift", 0.5, 1.12 if ride.target > trial.storey else 0.94)


func _ride(delta: float) -> void:
	_walker.orbit(_walker.controls.look() * Vector2(445, 340) * delta)
	if ride.advance(delta):
		trial.move_to(ride.target)
		_camera.reset()
	var centre: Vector2 = SchoolPaths.flat(ride.lift.global_position)
	_walker.point = _walker.point.lerp(centre, 1 - exp(-9 * delta))
	_walker.velocity = Vector2.ZERO
	_walker.update_location()
	_afloat = lerpf(_afloat, 0.35, 1 - exp(-delta * 6))
	_walker.swimming = _afloat
	var hero: SchoolActor = _walker.hero
	hero.swimming = _afloat
	hero.pace = lerpf(hero.pace, 0, 1 - exp(-delta * 9))
	hero.rotation.y = lerp_angle(hero.rotation.y, _walker.yaw, 1 - exp(-delta * 5))
	_walker.heading = hero.rotation.y
	hero.position = Vector3(_walker.point.x, ride.height(), _walker.point.y)
	hero.animate(delta)
	if ride.time >= 1:
		ride.stop()


## An automatic route rides the currents by itself.
func _transfer() -> bool:
	if paths.rides.is_empty():
		return false
	var next: BubbleLift = paths.rides[0]
	if not next.serves(trial.storey) or not next.covers(_walker.point):
		return false
	if _walker.point.distance_to(SchoolPaths.flat(next.global_position)) > 0.2:
		return false
	paths.rides.remove_at(0)
	board(next)
	return true


func _walk(delta: float) -> void:
	if ride.active:
		_ride(delta)
		return
	_walker.secret_mask = 0 if away else trial.access()
	var input: Controls = _walker.controls
	var old: Vector2 = _walker.point
	var guided: bool = false
	var fast: bool = input.held(&"sprint") or input.stick.length() > 0.91
	if battling:
		_walker.restore()
		mission.steer(delta)
	elif rafting and river.brew.active:
		river.brew.steer(delta)
	elif trial.caught > 0 or depth < 1:
		_walker.velocity = Vector2.ZERO
	else:
		if magic.watching:
			if (
				input.look().length_squared() > 0.01
				or input.movement().length_squared() > 0.01
				or input.held(&"guide")
			):
				magic.watching = false
			else:
				_walker.yaw = lerp_angle(
					_walker.yaw,
					trial.active.global_rotation.y if trial.active else 0.0,
					1 - exp(-7 * delta)
				)
				_walker.tilt = lerpf(_walker.tilt, 0, 1 - exp(-9 * delta))
		_walker.orbit(input.look() * Vector2(445, 340) * delta)
		guided = _walker.guidance(delta)
		if not guided:
			var wish: Vector2 = input.movement().rotated(-_walker.yaw)
			var speed: float = (6.7 if fast else 4.15) * _walker.form_speed(1.0)
			_walker.velocity = _walker.velocity.lerp(wish * speed, 1 - exp(-delta * 11))
	var next: Vector2
	if captive:
		next = captivity.move(old, _walker.velocity, delta)
	elif rafting:
		next = river.move(old, _walker.velocity, delta, guided)
	else:
		next = trial.move(old, _walker.velocity, delta)
		if not guided:
			next = _nearby(next)
	_walker.point = next
	if not away:
		trial.climb(next)
	_walker.update_location()
	if not away and guided and _transfer():
		return
	var travel: Vector2 = next - old
	var stroke: bool = battling or ((fast or guided) and travel.length() > 0.001)
	mission.combat = 1.0 if battling else move_toward(mission.combat, 0, delta * 1.52)
	# A mouse scurries along the bottom, low enough for a crack in the wall.
	var floating: bool = _walker.form == "fish" or (stroke and _walker.form != "mouse")
	_afloat = lerpf(_afloat, 1 if floating else 0, 1 - exp(-delta * 7.5))
	if absf(_afloat - roundf(_afloat)) < 0.002:
		_afloat = roundf(_afloat)
	_walker.swimming = _afloat
	var hero: SchoolActor = _walker.hero
	hero.swimming = _afloat
	hero.glide = 0
	hero.jump = 0
	hero.landing = 0
	var pace: float = minf(1, travel.length() / maxf(0.001, delta * 4.68))
	hero.pace = lerpf(hero.pace, pace, 1 - exp(-delta * 12))
	if travel.length_squared() > 0.000002:
		_walker.heading = atan2(-travel.x, -travel.y)
	if hero.spell > 0.1 and hero.target.is_finite():
		_walker.heading = atan2(next.x - hero.target.x, next.y - hero.target.z)
	elif hero.spell <= 0:
		hero.target = Vector3.INF
	hero.rotation.y = lerp_angle(hero.rotation.y, _walker.heading, 1 - exp(-delta * 12))
	# Swim lower under a lintel and below the lamps of a small room.
	var rise: float = lerpf(1.85, 0.72, river.lens.shelter(next) if rafting else _camera.shelter(next))
	var height: float = _walker.floor_y + _afloat * (rise + 0.038 * sin(_stage.time * 3))
	hero.position = Vector3(
		next.x, lerpf(height, mission.combat_y, School.smooth(0, 1, mission.combat)), next.y
	)
	hero.animate(delta)


func _people(delta: float) -> void:
	var best: float = INF
	var room: String = paths.zone(_walker.point, trial.access())
	nearest = null
	contacts.clear()
	var gate: float = trial.tide_gate.amount if trial.tide_gate else 0.0
	for person: WaterResident in inhabitants:
		person.talking = person == speaker and _speech_time < 6
		person.advance(delta, _stage.time, _walker.hero.position, gate)
		var position: Vector3 = person.position_now()
		var gap: float = _walker.point.distance_to(SchoolPaths.flat(position))
		if gap > 8.5 or absf(position.y - _walker.hero.position.y) > 4.5:
			continue
		if (
			person == king
			and (
				room != "throne"
				or person.to_local(_walker.hero.position).z <= 0
			)
		):
			continue
		if not trial.clear(_walker.hero.position, position):
			continue
		contacts.append(person)
		var reach: float = person.reach
		# A cottage arrival is just inside the door. Let the host welcome
		# a visitor there, without talking through walls or across the street.
		if person is VillageResident:
			var host: VillageResident = person
			if host.home == room and paths.zone(SchoolPaths.flat(position)) == room:
				reach = maxf(reach, 5.4)
		if gap < best and gap < reach:
			best = gap
			nearest = person
	if room == "basin":
		if nearest:
			_walker.location = nearest.place
		elif contacts:
			_walker.location = contacts[0].place


func hint() -> String:
	if can_enter():
		return "Нырнуть к Нимфадоре" if _walker.highroad else "Нырнуть"
	if captive and not staged:
		return captivity.hint()
	if not below or depth < 1 or staged or captive or ride.active or battling or trial.caught > 0:
		return ""
	if rafting:
		return river.hint()
	var errand: String = village.hint()
	if errand:
		return errand
	if nearest:
		return "Поговорить · " + nearest.call_name
	if at_organ():
		return organ.caption
	var lift: BubbleLift = near_lift()
	if lift:
		return "Подняться" if lift.other(trial.storey) > trial.storey else "Спуститься"
	if trial.shell:
		return "Послушать раковину"
	if trial.bell:
		return "Позвонить в колокол"
	if at_chart():
		return "Рассмотреть карту"
	if trial.active:
		match trial.active.key:
			"harp":
				return "Сыграть на арфе"
			"coral":
				return "" if magic.key == "coral" else "Позвать рыбок"
	return "Всплыть"


func near_lift() -> BubbleLift:
	return paths.lift_at(_walker.point, trial.storey)


func at_chart() -> bool:
	return trial.chart != null and trial.chart.contains(_walker.hero.position)


func at_organ() -> bool:
	return (
		organ
		and absf(organ.global_position.y - _walker.floor_y) < 3
		and _walker.point.distance_to(SchoolPaths.flat(organ.global_position)) < organ.radius
		and trial.clear(
			_walker.hero.position, organ.global_position.lerp(_walker.hero.position, 0.67)
		)
	)


func use(player: PlayerScreen) -> void:
	if staged:
		return
	if captive:
		captivity.use(player)
		return
	if not active:
		if _save.rescue == "prison" and _save.river_step != "surfaced":
			_choose(player.menu)
		else:
			enter()
	elif rafting:
		if depth == 1:
			river.use(player)
	elif depth == 1 and below and trial.caught <= 0 and not ride.active:
		if village.use(player):
			return
		if nearest:
			talk(player, nearest)
		elif at_organ():
			Recital.new(player, false)
			player.menu.subtitle = "Бальный зал"
		elif near_lift():
			_walker.cancel()
			board(near_lift())
		elif trial.shell:
			trial.sing()
		elif trial.bell:
			trial.ring(trial.bell)
		elif at_chart():
			_directory(player.menu)
		elif trial.active and trial.active.key == "harp":
			Recital.new(player, true)
			player.menu.subtitle = "Зал золотой арфы"
			magic.play(trial.active)
		elif trial.active and trial.active.key == "coral":
			if magic.key != "coral":
				magic.play(trial.active)
				_walker.cancel()
				_walker.controls.clear()
				_walker.velocity = Vector2.ZERO
				_walker.heading = trial.active.global_rotation.y
				_stage.sound.play("star", 0.75, 0.91)
		else:
			leave()


func _choose(menu: SchoolMenu) -> void:
	menu.open("reef-choice", "Лунное озеро", "Куда нырнуть?")
	var note: String = "Вернуться в темницу Нерея"
	if RiverJourney.waiting(_save):
		note = "Вернуться в подводную реку"
	menu.add("reef-story", "Продолжить историю", "shell", note, true)
	menu.add("reef-roam", "Исследовать озеро", "waves", "Деревня и дворец открыты")
	menu.add("close", "Остаться на берегу", "left")


## The big model of the palace doubles as a guide to its rooms.
func _directory(menu: SchoolMenu) -> void:
	_walker.velocity = Vector2.ZERO
	_walker.controls.clear()
	menu.open(
		"chart", "Карта глубин", "Жемчужный дворец", "Куда проложить путь? Удерживай «Плыть»."
	)
	if _save.heist in PalaceHeist.WINGS:
		menu.add("reef-heist", "Тайный ход в новые покои", "amulet", "", true)
	for room: String in ROOMS:
		menu.add("reef-room/" + room, ROOMS[room], ROOM_ICONS[room])
	menu.add("close", "Плыть самому", "right")


func _visit(room: String) -> void:
	var stop: Dictionary = paths.waypoints.get(room, {})
	if stop.is_empty():
		return
	var at: Vector2 = SchoolPaths.flat(School.point(stop))
	paths.aim(at, DepthPaths.storey_at(School.number(stop.y)))
	if not _walker.guide("room", ROOMS[room], at, School.number(stop.angle)):
		_stage.notice.emit("Здесь препятствие. Подплыви ближе к проходу")


## A spell rings the tide bell from a distance.
func cast(cursor: Vector2, assist: bool) -> void:
	if captive or staged or ride.active:
		return
	if rafting:
		river.cast(cursor, assist)
		return
	if village.cast(cursor, assist):
		return
	var lens: Camera3D = _stage.camera
	var ray: Vector3 = lens.project_ray_normal(cursor)
	var target: SchoolTrigger = trial.aim_bell(lens.position, ray, assist)
	if target:
		var at: Vector3 = target.global_position + Vector3.UP * 1.5
		_stage.fire(at, Conjuring.AMBER, trial.ring.bind(target))
	else:
		_stage.fire(lens.position + ray * 8.0, Conjuring.BLUE)


func talk(player: PlayerScreen, resident: WaterResident) -> void:
	if resident not in contacts or not below or depth < 1 or _stage.in_dialogue():
		return
	if resident == king and _save.rescue == "return":
		arrest.start()
		return
	address(player, resident)
	if rafting:
		river.converse(player, resident)
		return
	if resident is VillageResident:
		village.converse(player, resident as VillageResident)
		return
	if resident == king and _save.rescue:
		_audience(player.menu)
		return
	var ask: bool = resident == king and _save.rescue.is_empty()
	_page(player.menu, resident.greeting)
	player.menu.add(
		"reef-bracelet" if ask else "reef-ask",
		"Спросить про браслет Эммы" if ask else resident.question,
		"waves",
		"",
		true
	)
	village.offer(player.menu, resident)
	_bye(player.menu)


## Turn the portrait camera to somebody. The words come from the caller.
func address(player: PlayerScreen, resident: WaterResident) -> void:
	speaker = resident
	var origin: Vector3 = resident.figure.model.to_local(resident.aim())
	_stage.talk(-1, resident.figure.model, origin, resident.portrait_scale())
	player.controls.clear()


## Everybody who can answer in the water around the hero.
func locals() -> Array[WaterResident]:
	if not rafting:
		return inhabitants
	var people: Array[WaterResident] = []
	people.assign(river.scene.residents)
	return people


## Marked with an exclamation point.
func calls(resident: WaterResident) -> bool:
	if rafting:
		return river.calls(resident)
	return resident == king and _save.rescue in ["", "return"]


func speaking() -> bool:
	return _speech_time < 6


func _audience(menu: SchoolMenu) -> void:
	match _save.rescue:
		"crabs":
			_page(
				menu,
				"Пещера за дворцом. Попади палочкой по каждому крабу дважды. Когда все трое отступят, откроется решётка."
			)
			menu.add("reef-track", "К пещере", "waves", "", true)
		"shark":
			_page(
				menu,
				"Путь за решётку открыт. Смотри в оба! Акула прячется в расщелинах. Как увидишь её, щёлкни прямо по ней."
			)
			menu.add("reef-track", "К акуле", "waves", "", true)
		"prison":
			if _save.heist in ["return", "done"]:
				_page(
					menu,
					"Я настоящий Нерей. Пока самозванец носил мою корону, я был узником зеркала. Спасибо за свободу! Стража уже увела Симфиниуса."
				)
				_bye(menu)
				return
			if _save.river_step == "surfaced":
				_page(menu, "Что ты здесь делаешь? Ступай. Сегодня я никого не принимаю.")
				_bye(menu)
				return
			_page(
				menu,
				"А, это снова ты! Ладно, плавай пока на свободе, сегодня я добрый. Но дверь темницы для тебя всегда открыта. Ха-ха-ха!"
			)
			menu.add("reef-story", "Продолжить историю", "shell", "", true)
			menu.add("close", "Поплаваю ещё", "waves")
			return
		"pearl":
			_page(
				menu,
				"В озере снова тихо. Лира говорит, что узнала бы звон этих двух колокольчиков среди тысячи других!"
			)
			menu.add("reef-ask", king.question, "waves", "", true)
	_bye(menu)


func _page(menu: SchoolMenu, line: String) -> void:
	_speech_time = 0
	menu.open("reef", speaker.call_name, speaker.place, line)
	menu.conversation = true


func _bye(menu: SchoolMenu) -> void:
	menu.add("close", "До встречи!", "right")
	menu.add("reef-exit", "Всплыть", "waves")


func end_talk() -> void:
	if not speaker:
		return
	speaker.talking = false
	speaker = null
	_walker.pet.hide()


func command(player: PlayerScreen, key: String) -> void:
	if key == "reef-heist":
		if (
			below and depth == 1 and not staged and not captive
			and _save.heist in PalaceHeist.WINGS and player.menu.has_action(key)
			and (
				(rafting and speaker == river.scene.resident("nimfadora"))
				or (not rafting and player.menu.page == "chart" and at_chart())
			)
		):
			player.command("close")
			PalaceHeist.new(player)
		return
	if key == "reef-track":
		player.command("close")
		if _save.heist == "done":
			player.command("inventory")
		elif _save.heist == "return":
			if below:
				leave_palace()
			else:
				player.command("to/lake")
				player.ui.toast("Эмма ждёт на пристани")
		elif _save.river_letter == "arrived":
			river.messenger.open(player)
		elif rafting:
			river.track()
		elif captive:
			captivity.explain()
		elif _save.river_step == "surfaced":
			if below:
				player.ui.toast("Всплыви, чтобы вернуться к реке у ферм")
			elif _walker.highroad and can_enter():
				player.ui.toast("Нажми «Нырнуть», чтобы попасть к Нимфадоре")
			elif not _stage.skyway.river_route():
				player.ui.toast("Подойди к воде у фермы и нырни")
		elif _save.rescue == "pearl":
			player.command("inventory")
		elif not below:
			player.command("to/lake")
		else:
			mission.track()
		return
	if key in ["reef-story", "reef-roam"]:
		if key == "reef-story" and _save.river_step == "surfaced":
			return
		if not player.menu.has_action(key):
			return
		player.command("close")
		if below and not away:
			if RiverJourney.waiting(_save):
				escape_to_river()
			else:
				arrest.imprison()
		else:
			enter(key == "reef-story")
		return
	if key == "reef-skip":
		player.command("close")
		if staged:
			arrest.skip()
		return
	if not below or depth < 1 or staged:
		return
	if captive and key != "reef-postpone":
		return
	if rafting:
		_river_command(player, key)
		return
	match key.get_slice("/", 0):
		"reef-postpone":
			player.command("close")
			if captive:
				leave()
		"reef-room":
			player.command("close")
			_visit(key.get_slice("/", 1))
		"reef-v":
			village.command(player, key.trim_prefix("reef-v/"))
		"reef-exit":
			player.command("close")
			leave()
		"reef-person":
			var i: int = key.get_slice("/", 1).to_int()
			if i >= 0 and i < inhabitants.size():
				talk(player, inhabitants[i])
		"reef-ask":
			if speaker:
				_page(player.menu, speaker.answer)
				_bye(player.menu)
		"reef-bracelet":
			if speaker == king and king:
				_page(
					player.menu,
					"Браслет с двумя колокольчиками? Я слышал звон в пещере за дворцом. На нас напала акула, а вход охраняют крабы. Поможешь нам отбиться?"
				)
				player.menu.add("reef-accept", "Принять задание", "amulet", "", true)
				player.menu.add("close", "Отказаться", "right")
		"reef-accept":
			if speaker == king and king and player.menu.has_action(key):
				player.command("close")
				mission.accept()


func _river_command(player: PlayerScreen, key: String) -> void:
	match key.get_slice("/", 0):
		"reef-postpone":
			player.command("close")
			leave()
		"reef-exit":
			player.command("close")
			if _save.river_step in ["brewed", "surfaced"] and not river.brew.active:
				leave()
		"reef-person":
			var i: int = key.get_slice("/", 1).to_int()
			var people: Array[WaterResident] = locals()
			if i >= 0 and i < people.size() and not river.brew.active:
				talk(player, people[i])
		"reef-w":
			river.command(player, key.trim_prefix("reef-w/"))


func _radiance() -> void:
	_beams.begin()
	for shell: OmniLight3D in _shells:
		var tint: Color = Color(1.0, 0.83, 0.52, 0.74 + 0.12 * sin(_stage.time * 1.21))
		_beams.put(level.to_local(shell.global_position), 3.12, tint)
	for door: RoyalGate in trial.gates:
		if door.kind in [RoyalGate.Kind.ENTRY, RoyalGate.Kind.THRONE, RoyalGate.Kind.REAR]:
			var tint: Color = (
				Color("89fffc") if door.kind == RoyalGate.Kind.ENTRY else Color("ffcd92")
			)
			var alpha: float = 0.52 + 0.21 * sin(_stage.time * 2.6) + 0.23 * door.amount
			for i: int in [-1, 1]:
				for side: int in [-1, 1]:
					for y: float in [-6.1, -3.84, -1.58]:
						var p: Vector3 = door.to_global(
							Vector3(side * (door.half_width + 0.16), y, 0.37 * i)
						)
						_beams.put(level.to_local(p), 1.42, Color(tint, alpha))
	for i: int in range(_shoals.pearls().instance_count):
		var spot: Transform3D = _shoals.pearls().get_instance_transform(i)
		var pulse: float = pow(maxf(0, cos(_stage.time * 2.7 - floorf(i * 0.5) * 0.67)), 8)
		_beams.put(
			level.to_local(_shoals.to_global(spot.origin)),
			1.18 + pulse * 0.19,
			Color(0.52, 0.98, 1, 0.58 + pulse)
		)
	_beams.end()
