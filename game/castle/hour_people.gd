class_name HourPeople
extends RefCounted

const Tales = preload("res://game/castle/hour_people_tales.gd")
const REACH: float = 2.65
const SIDES: Array[Vector3] = [Vector3.LEFT, Vector3.FORWARD, Vector3.RIGHT, Vector3.BACK]
const WARDROBE: Array[String] = ["spring", "summer", "autumn", "winter"]

var nearby: int = -1
var _company: Array[Walker] = []
var _nearest: Walker


class Walker:
	var hall: int
	var room: Node3D
	var voice: Tales.Voice
	var number: int
	var wall: Vector3
	var along: Vector3
	var actor: SchoolActor
	var signpost: Label3D
	var phase: float = 0
	var greeting: float = 0
	var sidestep: float = 0
	var away: float = 0
	var elapsed: float = 0

	func _init(root: Node3D, index: int, role: Tales.Voice, place: int) -> void:
		room = root
		hall = index
		voice = role
		number = index * 3 + place
		# Leave the south door of the very first room free for the exit.
		var first: int = 0 if hall == HourPlan.ENTRY else hall % 4
		var side: int = 1 if place == 2 else place * 2
		wall = SIDES[(first + side) % 4]
		along = wall.cross(Vector3.UP)

	func dress() -> void:
		actor = SchoolActor.new()
		actor.name = voice.title
		room.add_child(actor)
		var season: String = WARDROBE[HourPlan.row(hall)]
		if voice.figure >= 0:
			actor.resident(voice.figure, season)
			actor.gesture = "inspect"
		else:
			var card := PupilCard.new()
			card.hero = 1 if voice.figure == Tales.BOY else 0
			card.house = number % 4
			card.style = hall % 2
			card.hair = (hall + number) % 6
			card.stature = 0.79 + (number % 5) * 0.032
			actor.schoolmate(PupilRoster.Entry.new(card), season)
			card.free()
			actor.stowed = 1.0
			actor.gesture = "listen"
		actor.offset = number * 1.73
		signpost = Label3D.new()
		signpost.text = voice.title
		signpost.position = Vector3.UP * 2.69
		signpost.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		signpost.font = SpellPage.BOLD
		signpost.font_size = 44
		signpost.pixel_size = 0.0065
		signpost.outline_size = 10
		signpost.modulate = Color("fff3bf")
		signpost.outline_modulate = Color("251833")
		actor.add_child(signpost)

	func leave() -> void:
		if actor:
			actor.queue_free()
			actor = null
			signpost = null
			greeting = 0
			sidestep = 0
			away = 0

	# Each walker follows a narrow oval along one wall. At its ends the
	# stride naturally slows for a turn. The centre stays clear for play.
	func walk(hero: Vector3, time: float, delta: float, inside: bool) -> float:
		var speed: float = 0.34 + 0.03 * (number % 5)
		var fresh: bool = not actor
		if fresh:
			dress()
			phase = time * speed + actor.offset
		var point: Vector3 = wall * (6.34 + 0.73 * cos(phase)) + along * (3.4 * sin(phase))
		var velocity: Vector3 = along * (3.4 * cos(phase)) - wall * (0.73 * sin(phase))
		var offset: Vector3 = point - hero
		var distance: float = offset.length()
		var walk_scale: float = smoothstep(2.4, 3.5, distance) if inside else 1.0
		# A conversation advances the clock while the person stays put.
		phase += delta * walk_scale * speed
		if inside and distance < 1.45:
			if away == 0:
				away = -1 if offset.dot(wall) < 0 else 1
		else:
			away = 0
		var step: float = away * (1 - smoothstep(0.35, 1.45, distance))
		sidestep = lerpf(sidestep, step, 1 - exp(-delta * 9))
		actor.position = point + wall * sidestep
		offset = actor.position - hero
		var close: bool = inside and distance < 3.5
		var facing: float = atan2(-velocity.x, -velocity.z)
		if close:
			facing = atan2(offset.x, offset.z)
		var turn: float = 1.0 if fresh else 1.0 - exp(-delta * 6)
		actor.rotation.y = lerp_angle(actor.rotation.y, facing, turn)
		signpost.visible = inside and distance < 9.5
		actor.target = room.global_position + hero + Vector3.UP * 1.4 if close else Vector3.INF
		greeting = greeting + delta if close else 0
		actor.greet = smoothstep(0, 0.32, greeting) * (1 - smoothstep(1.0, 1.58, greeting))
		actor.resting = smoothstep(1.8, 2.6, greeting)
		var gait: float = velocity.length() * speed * walk_scale / (1.49 * actor.scale.y)
		actor.pace = lerpf(actor.pace, minf(gait, 1.0), turn)
		elapsed += delta
		if inside or fresh or elapsed > 0.08:
			actor.animate(elapsed)
			elapsed = 0
		return offset.length()


func populate(root: Node3D, hall: NorthPlan.Room) -> void:
	var cast: Array[Tales.Voice] = Tales.cast_for(hall.id)
	for slot: int in range(cast.size()):
		_company.append(Walker.new(root, hall.id, cast[slot], slot))


func clear() -> void:
	nearby = -1
	_nearest = null
	for walker: Walker in _company:
		walker.leave()


func advance(hero: Vector3, time: float, delta: float) -> void:
	nearby = -1
	_nearest = null
	var nearest_gap: float = REACH
	var fitted: bool = false
	for walker: Walker in _company:
		if not walker.room.visible:
			walker.leave()
			continue
		var local: Vector3 = hero - walker.room.global_position
		# Keep the neighbouring room alive through an arch, with a little
		# hysteresis so crossing the same threshold won't keep dressing it.
		if local.length_squared() > (25 * 25 if walker.actor else 19 * 19):
			walker.leave()
			continue
		var inside: bool = maxf(absf(local.x), absf(local.z)) <= HourPlan.SPAN * 0.5
		if not walker.actor:
			# Stream one new neighbour per frame beyond the current hall.
			if not inside and fitted:
				continue
			fitted = true
		var gap: float = walker.walk(local, time, delta, inside)
		if inside and gap < nearest_gap:
			_nearest = walker
			nearest_gap = gap
			nearby = walker.hall


func hint() -> String:
	return "Поговорить · " + _nearest.voice.title if _nearest else ""


func tap(camera: Camera3D, cursor: Vector2) -> bool:
	if not _nearest:
		return false
	var actor: SchoolActor = _nearest.actor
	var start: Vector3 = camera.project_ray_origin(cursor)
	var end: Vector3 = start + camera.project_ray_normal(cursor) * 32
	var head: Vector3 = actor.global_position + Vector3.UP * actor.scale.y * 2.65
	var points: PackedVector3Array = Geometry3D.get_closest_points_between_segments(
		start, end, actor.global_position, head
	)
	return points[0].distance_to(points[1]) <= 0.62


func _suggest(lights: Array[int]) -> int:
	# The two residents look in opposite directions through the rooms.
	# When the other lights are all lit, they can show the way back out.
	var direction: int = 1 if _nearest.number % 2 == 0 else -1
	for step: int in range(1, HourPlan.NAMES.size()):
		var id: int = posmod(nearby + step * direction, HourPlan.NAMES.size())
		if id not in lights:
			return id
	return HourPlan.ENTRY


func speak(player: PlayerScreen) -> void:
	if not _nearest:
		return
	var voice: Tales.Voice = _nearest.voice
	var lights: Array[int] = player.save.hour_lights
	var line: String = voice.after if nearby in lights else voice.before
	for walker: Walker in _company:
		if walker.signpost:
			walker.signpost.hide()
	player.controls.clear()
	player.world.talk(-1, _nearest.actor)
	var menu: SchoolMenu = player.menu
	menu.open("hour-talk", voice.title, voice.trade, line)
	menu.conversation = true
	var destination: int = _suggest(lights)
	if destination != nearby:
		var title: String = HourPlan.NAMES[destination]
		menu.add("hour-go/%d" % destination, "Показать путь", "map", title)
	menu.add("close", "До встречи!", "right")
