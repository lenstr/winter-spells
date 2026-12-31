class_name ForbiddenForest
extends RefCounted

var residents: Array[Centaur] = []
var nearest: Centaur
var shade: float = 0
var lights: ForestLights
var _stage: Stage


func _init(world: Stage) -> void:
	_stage = world
	lights = ForestLights.new(world)
	for piece: WorldPiece in world.valley.pieces:
		if piece is ForestKeeper:
			var keeper: ForestKeeper = piece
			residents.append(Centaur.new(keeper))


func advance(delta: float) -> void:
	lights.advance(delta)
	var hero: Vector3 = _stage.traveller.hero.position
	var paths: SchoolPaths = _stage.context.paths
	nearest = null
	shade = 0
	for grove: ForestGlade.Grove in paths.woodland:
		shade = maxf(shade, grove.shade(hero))
	var closest: float = INF
	for actor: Centaur in residents:
		if not actor.piece.is_visible_in_tree():
			continue
		var distance: float = actor.update(delta, hero, paths)
		if (
			distance < actor.piece.speaking_radius
			and distance < closest
			and _stage._in_sight(hero, actor.piece.global_position)
		):
			nearest = actor
			closest = distance


func use(player: PlayerScreen) -> bool:
	if lights.touch(player):
		return true
	if not nearest:
		return false
	if nearest.index >= 3:
		ForestDuel.new(player, nearest)
	else:
		var words: String = nearest.say()
		player.controls.clear()
		player.world.talk(-1, nearest.rig, Vector3(0, 2.354, -0.634), 1.22)
		player.sound.play("pages", 0.51)
		player.menu.open("glade", nearest.name, "Хранитель леса", words)
		player.menu.conversation = true
		player.menu.add("glade", "Расскажи ещё", "conversation", "", true)
		player.menu.add("close", "До встречи", "right")
	return true


func guide(player: PlayerScreen) -> void:
	lights.guide(player)


func hint() -> String:
	return lights.hint()


func journal(menu: SchoolMenu) -> void:
	lights.journal(menu)
