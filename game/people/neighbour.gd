class_name Neighbour
extends RefCounted

var post: ResidentPost
var actor: SchoolActor
var walk: Stroll
var _season: String = ""
var _bubbles: SoapBubbles
var _step: Vector2
var _age: float = -10
var _next_line: int = 0
var evening: bool = false
var service: TeaService


func _init(site: ResidentPost) -> void:
	post = site


func show_actor(world: Stage) -> void:
	actor = SchoolActor.new()
	actor.name = post.full_name
	post.add_child(actor)
	actor.top_level = true
	actor.global_transform = post.global_transform.orthonormalized()
	actor.offset = post.identity * 1.67
	if not post.service_set.is_empty():
		var counter: TeaSet = post.get_node_or_null(post.service_set) as TeaSet
		if counter:
			service = TeaService.new(counter)
	if post.bubbles:
		_bubbles = SoapBubbles.new()
		actor.add_child(_bubbles)
	var location: Node = post.get_parent()
	if location is WalkStop:
		location = location.get_parent()
	if location is Outing:
		var plan: Outing = location
		var network: SchoolPaths = (
			world.skyway.paths if post.archive == "farmers" else world.traveller.paths
		)
		walk = Stroll.new(plan, network, actor)


func label() -> String:
	return "Поговорить · " + post.full_name


func spoken(greeting: bool = false) -> String:
	if walk:
		return walk.line()
	if evening and greeting and not post.evening_line.is_empty():
		return post.evening_line
	if post.lines.is_empty():
		return ""
	var line: String = post.lines[_next_line]
	_next_line = (_next_line + 1) % post.lines.size()
	return line


func update(stage: Stage, delta: float, allow: bool) -> float:
	var walker: Traveller = stage.traveller
	var here: Vector3 = walker.hero.position
	var gap: float = post.global_position.distance_to(here)
	if not actor:
		return INF
	if gap > post.visible_distance and not walk:
		actor.hide()
		_age = -10
		return INF
	evening = stage.context.clock >= post.evening_at
	if _season != walker.season:
		_season = walker.season
		actor.show_model(post.archive, "%d_%s" % [post.identity, _season])
		actor.scale = Vector3.ONE * post.stature
		actor._teacher = post.adult
	actor.show()
	if _bubbles:
		_bubbles.drift(stage.time)
	if stage.in_dialogue() and stage._guest == actor:
		return INF
	if walk:
		if gap > post.visible_distance + 44 and actor.global_position.distance_to(here) > 90:
			actor.hide()
			return INF
		walk.advance(delta, here, _season == "winter", stage.context.clock, allow, walker.doors)
		gap = actor.global_position.distance_to(here)
	else:
		_idle(stage, here, delta, gap)
	if not allow or gap > post.reach or absf(here.y - actor.global_position.y) > 1.65:
		return INF
	if not post.can_serve(here) or not stage._in_sight(here, actor.global_position):
		return INF
	return gap


func _idle(stage: Stage, hero: Vector3, delta: float, gap: float) -> void:
	var at: Vector3 = post.global_position
	if gap < 1.4 and not post.stationary:
		if _step.is_zero_approx():
			_step = Vector2(hero.z - at.z, at.x - hero.x).normalized()
		var offset: float = 0.93 * (1 - smoothstep(0.42, 1.4, gap))
		var goal: Vector2 = SchoolPaths.flat(at) + _step * offset
		if stage.traveller.paths.can_step(goal):
			at = stage.traveller.paths.ground(goal)
	else:
		_step = Vector2.ZERO
	if not service:
		actor.global_position = actor.global_position.lerp(at, 1 - exp(-delta * 9))
	if gap < 4.2:
		actor.target = hero + Vector3.UP * 1.4
		var distance: Vector3 = at - hero
		var face: float = atan2(distance.x, distance.z)
		actor.global_rotation.y = lerp_angle(actor.global_rotation.y, face, 1 - exp(-delta * 4.8))
		if _age < 0:
			_age = 0
	else:
		actor.target = post.focus_point() if evening else Vector3.INF
		var goal: float = post.global_rotation.y
		if actor.target.is_finite():
			var sight: Vector3 = actor.global_position - actor.target
			goal = atan2(sight.x, sight.z)
			if post.stationary:
				var idle: float = post.global_rotation.y
				goal = idle + clampf(angle_difference(idle, goal), -0.64, 0.64)
		actor.rotation.y = lerp_angle(actor.rotation.y, goal, 1 - exp(-delta * 2.48))
		_age = -10
	if _age >= 0:
		_age += delta
	actor.greet = smoothstep(0, 0.26, _age) * (1 - smoothstep(1.05, 1.65, _age))
	actor.speech = -1
	actor.gesture = "inspect" if post.adult else "listen"
	if evening and post.evening_gesture != "default":
		actor.gesture = post.evening_gesture
	var rest: float = sin((stage.time + actor.offset) * 0.63)
	actor.resting = 0.0 if gap < 4.2 else smoothstep(0.33, 1, rest)
	if service:
		service.serve(actor, post, delta)
	actor.animate(delta)
	if service:
		service.feet(actor, stage.traveller.paths, delta)
