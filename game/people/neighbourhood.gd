class_name Neighbourhood
extends RefCounted

var residents: Array[Neighbour] = []
var nearest: Neighbour
var speaking: Neighbour
var _stage: Stage


func _init(world: Stage) -> void:
	_stage = world


func attach(campus: Campus) -> void:
	for origin: ResidentPost in campus.posts:
		residents.append(Neighbour.new(origin))


func detach(campus: Campus) -> void:
	for i: int in range(residents.size() - 1, -1, -1):
		var neighbour: Neighbour = residents[i]
		if campus.is_ancestor_of(neighbour.post):
			if nearest == neighbour:
				nearest = null
			if speaking == neighbour:
				speaking = null
			residents.remove_at(i)


func update(delta: float) -> void:
	if _stage.in_dialogue() or _stage.assembly:
		return
	speaking = null
	nearest = null
	var closest: float = INF
	var next: Neighbour
	var unseen: float = INF
	var walker: Traveller = _stage.traveller
	var free: bool = (
		not _stage.rail.visit.touring()
		and not _stage.flight.active
		and not _stage.clock.current
		and not _stage.errands.lake.active
	)
	for resident: Neighbour in residents:
		if not resident.post.is_visible_in_tree():
			continue
		if not resident.actor:
			var gap: float = resident.post.global_position.distance_to(walker.hero.position)
			if gap < resident.post.visible_distance and gap < unseen:
				unseen = gap
				next = resident
			continue
		var distance: float = resident.update(_stage, delta, free)
		if distance < closest:
			closest = distance
			nearest = resident
	if next:
		next.show_actor(_stage)
		if next.update(_stage, delta, free) < closest:
			nearest = next


func open(player: PlayerScreen) -> bool:
	if not nearest or not nearest.actor or not nearest.actor.is_visible_in_tree():
		return false
	speaking = nearest
	player.controls.clear()
	_stage.talk(-1, nearest.actor, Vector3.UP * 1.48, nearest.post.stature)
	if nearest.post.tale and _stage.friends.converse(player, nearest.post):
		return true
	_page(player, nearest.spoken(true), true)
	return true


func again(player: PlayerScreen) -> void:
	if not speaking or player.menu.page != "local":
		return
	_stage.reply()
	if speaking.walk:
		_page(player, speaking.walk.plan.reply, false)
	else:
		_page(player, speaking.spoken(), true)


func _page(player: PlayerScreen, line: String, more: bool) -> void:
	player.sound.play("pages", 0.48, 1.14)
	player.menu.open("local", speaking.post.full_name, speaking.post.occupation, line)
	player.menu.conversation = true
	if more:
		var ask: String = speaking.walk.plan.question if speaking.walk else "Расскажи ещё"
		player.menu.add("local-next", ask, "conversation", "", true)
	player.menu.add("close", "До встречи!", "right")
