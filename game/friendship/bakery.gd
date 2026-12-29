class_name BakeryChapter
extends FriendChapter

## A kitten, a mess and three buns. The room itself is authored in
## bakery_corner.tscn, this chapter only moves the loose things in it.
const ZONE: String = "workshop7"
const PITCH: float = 0.5
const JARS: float = 0.64
const NOTE_REACH: float = 1.45
const STAND: float = 1.6
const HAT: Vector3 = Vector3(0, 0.33, 0)
var shelf: WorldPiece
var panel: WorldPiece
var tray: Marker3D
var riddle: PantryRiddle
var maze: PipeMaze
var shelved: Array[int] = [-1, -1, -1, -1, -1]
var jars: Array[Node3D] = []
var buns: Array[Node3D] = []
var cat: SchoolActor
var _corner: BakeryCorner
var _papers: Array[RecipeNote] = []
var _pipes: Array[Node3D] = []
var _spin: PackedFloat32Array = []
var _moulds: Array[Node3D] = []
var _doughs: Array[ShaderMaterial] = []
var _basket: Node3D
var _gift: Node3D
var _hat: Node3D
var _shine: Glints
var _built: bool = false
var _hop: float = 1
var _hop_from: Vector3
var _hop_to: String = ""
var _served: float = 0
var _rounds: int = 0


func _init(owner: FriendshipStory) -> void:
	super(owner)
	var room: SchoolSector = world.wings.sector(ZONE)
	for child: Node in room.get_children():
		if child is BakeryCorner:
			_corner = child
	riddle = PantryRiddle.new(save.player)
	maze = PipeMaze.new(save.player)
	shelf = _corner.piece("Полка")
	panel = _corner.piece("Трубы")
	tray = _corner.mark("Поднос")
	for child: Node in _corner.get_children():
		if child is RecipeNote:
			_papers.append(child as RecipeNote)
	_papers.sort_custom(func(a: RecipeNote, b: RecipeNote) -> bool: return a.index < b.index)


func step() -> String:
	if not done("baker"):
		return "baker"
	if progress() < 3:
		return "notes"
	for deed: String in ["jars", "heat"]:
		if not done(deed):
			return deed
	return "ready" if done("bun0") and done("bun1") and done("bun2") else "buns"


## Notes in hand.
func progress() -> int:
	var count: int = 0
	for i: int in range(3):
		count += int(done("note%d" % i))
	return count


func inside() -> bool:
	var walker: Traveller = world.traveller
	return walker.paths.zone(walker.point, walker.secret_mask) == ZONE


static func slot(index: int, upper: bool) -> Vector3:
	return Vector3((index - 2) * JARS, 1.228 if upper else 0.048, 0.02)


static func cell_place(cell: Vector2i) -> Vector3:
	return Vector3(
		(cell.x - (PipeMaze.COLUMNS - 1) * 0.5) * PITCH,
		((PipeMaze.ROWS - 1) * 0.5 - cell.y) * PITCH,
		0.055
	)


func jar_place(jar: int) -> Vector3:
	var place: int = shelved.find(jar)
	return slot(place, true) if place >= 0 else slot(riddle.start.find(jar), false)


func _build() -> void:
	_built = true
	var pack: ArtPack = ArtPack.get_pack("keepsakes")
	for i: int in range(PantryRiddle.SIZE):
		var jar: Node3D = pack.make("jar%d" % i)
		shelf.add_child(jar)
		jars.append(jar)
		_label(jar, PantryRiddle.SYMBOLS[i])
	var inlet: Node3D = pack.make("inlet")
	panel.add_child(inlet)
	inlet.position = cell_place(Vector2i(-1, maze.inlet)) - Vector3(0.05, 0, 0)
	for i: int in range(PipeMaze.COLUMNS * PipeMaze.ROWS):
		var square: Node3D = Node3D.new()
		square.position = cell_place(PipeMaze.cell(i))
		panel.add_child(square)
		_pipes.append(square)
		_spin.append(0)
	for i: int in range(3):
		for lit: bool in [false, true]:
			var mould: Node3D = pack.make("mould_" + BunOven.SHAPES[i] + ("_lit" if lit else ""))
			mould.position = cell_place(Vector2i(PipeMaze.COLUMNS, i)) + Vector3(0.05, 0, 0)
			panel.add_child(mould)
			_moulds.append(mould)
	var plate: Node3D = pack.make("tray")
	tray.add_child(plate)
	for i: int in range(3):
		var bun: Node3D = pack.make("bun_" + BunOven.SHAPES[i])
		var paint: ShaderMaterial = ShaderMaterial.new()
		paint.shader = preload("res://game/shaders/dough.gdshader")
		for part: Node in bun.get_children():
			(part as GeometryInstance3D).material_override = paint
		_doughs.append(paint)
		tray.add_child(bun)
		buns.append(bun)
	_basket = pack.make("basket")
	_corner.mark("Корзинка").add_child(_basket)
	_gift = pack.make("ribbon")
	_corner.mark("Подарок").add_child(_gift)
	_shine = Glints.new()
	_shine.setup(18, 1.5, 0.5, 0.2)
	_corner.add_child(_shine)
	cat = SchoolActor.new()
	cat.name = "Рыжик"
	cat.show_model("mounts", "cat_autumn")
	cat.scale = Vector3.ONE * 0.91
	_corner.add_child(cat)
	_plumb()
	restore()


func _label(jar: Node3D, symbol: String) -> void:
	var picture: Sprite3D = Sprite3D.new()
	picture.texture = load("res://assets/crests/icon-%s.svg" % symbol) as Texture2D
	picture.pixel_size = 0.17 / maxf(1, picture.texture.get_width())
	picture.modulate = Color("7a3d2b")
	picture.shaded = false
	picture.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	picture.position = Vector3(0, 0.2, 0.272)
	jar.add_child(picture)


func _plumb() -> void:
	var pack: ArtPack = ArtPack.get_pack("keepsakes")
	for i: int in range(_pipes.size()):
		var square: Node3D = _pipes[i]
		for old: Node in square.get_children():
			old.queue_free()
			square.remove_child(old)
		square.add_child(pack.make("pipe_" + maze.kinds[i]))
		var heat: Node3D = pack.make("heat_" + maze.kinds[i])
		square.add_child(heat)
		_spin[i] = maze.turns[i] * PI / 2


## Put the room into the state of the saved chapter.
func restore() -> void:
	if done("jars") or story.found():
		shelved.assign(riddle.solutions()[0])
	if (done("heat") or story.found()) and not maze.solved() and _rounds == 0:
		maze.complete()
	for i: int in range(jars.size()):
		jars[i].position = jar_place(i)
	for i: int in range(_pipes.size()):
		_spin[i] = maze.turns[i] * PI / 2


## A new layout for the baker's extra puzzles.
func shuffle_pipes() -> void:
	_rounds += 1
	maze = PipeMaze.new(save.player + _rounds)
	var inlet: Node3D = panel.get_node("inlet")
	inlet.position = cell_place(Vector2i(-1, maze.inlet)) - Vector3(0.05, 0, 0)
	_plumb()


func turned(index: int) -> void:
	_spin[index] += 0.0001


func advance(delta: float) -> void:
	var hero: Vector3 = world.traveller.hero.position
	if _corner.global_position.distance_squared_to(hero) > 900:
		return
	if not _built:
		_build()
	_dress_baker()
	var here: bool = save.friendship == "bakery"
	_animate_pipes(delta)
	_animate_notes(here)
	_animate_cat(delta, here)
	var baked: bool = here and step() == "ready"
	_basket.visible = baked
	_gift.visible = baked
	if baked:
		_gift.rotation.y = 0.3 * sin(world.time * 1.4)
	_served = maxf(0, _served - delta)
	tray.visible = _served > 0


func _dress_baker() -> void:
	for person: Neighbour in world.locals.residents:
		if person.post.tale != "baker" or not person.actor or not person.actor.rig:
			continue
		if not _hat:
			_hat = ArtPack.get_pack("keepsakes").make("hat")
			world.add_child(_hat)
		var rig: Skeleton3D = person.actor.rig
		var head: int = rig.find_bone("head")
		_hat.visible = person.actor.is_visible_in_tree() and head >= 0
		if _hat.visible:
			_hat.global_transform = (
				rig.global_transform
				* rig.get_bone_global_pose(head)
				* Transform3D(Basis(Vector3.RIGHT, 0.12), HAT)
			)
		return


func _animate_pipes(delta: float) -> void:
	for i: int in range(_pipes.size()):
		var square: Node3D = _pipes[i]
		var goal: float = maze.turns[i] * PI / 2
		_spin[i] += angle_difference(_spin[i], goal) * (1 - exp(-delta * 15))
		square.rotation.z = _spin[i]
		var warm: bool = i in maze.warm
		(square.get_child(1) as Node3D).visible = warm
	for i: int in range(3):
		_moulds[i * 2].visible = not maze.lit[i]
		_moulds[i * 2 + 1].visible = maze.lit[i]


func _animate_notes(here: bool) -> void:
	var searching: bool = here and done("baker")
	_shine.begin()
	for paper: RecipeNote in _papers:
		paper.visible = searching and not done("note%d" % paper.index)
		if not paper.visible:
			continue
		for i: int in range(5):
			var phase: float = fposmod(world.time * 0.34 + i * 0.2, 1.0)
			var angle: float = i * 2.4 + world.time * 0.5
			var at: Vector3 = Vector3(cos(angle) * 0.22, 0.06 + phase * 0.7, sin(angle) * 0.22)
			_shine.put(
				_corner.to_local(paper.global_position) + at,
				0.27,
				Color(Conjuring.AMBER, sin(phase * PI))
			)
	_shine.end()


func _perch() -> String:
	if step() == "ready":
		return "У подарка"
	return "У печи" if done("jars") else "Карниз"


func _animate_cat(delta: float, here: bool) -> void:
	cat.visible = here
	if not here:
		_hop_to = ""
		return
	var goal: String = _perch()
	if _hop_to != goal:
		_hop_from = cat.position
		_hop = 1.0 if _hop_to.is_empty() else 0.0
		if _hop_to:
			world.sound.play("mew", 0.62, 1.1)
		_hop_to = goal
	_hop = minf(1, _hop + delta * 0.85)
	var place: Marker3D = _corner.mark(goal)
	var arc: float = sin(_hop * PI) * 0.55
	cat.position = _hop_from.lerp(place.position, smoothstep(0, 1, _hop)) + Vector3.UP * arc
	if _hop < 1:
		var way: Vector3 = place.position - _hop_from
		cat.rotation.y = lerp_angle(cat.rotation.y, atan2(-way.x, -way.z), 1 - exp(-delta * 9))
	else:
		var glance: float = 0.24 * sin(world.time * 0.7) if goal == "Карниз" else 0.0
		cat.rotation.y = lerp_angle(cat.rotation.y, place.rotation.y + glance, 1 - exp(-delta * 5))
	cat.pace = 0.8 * sin(_hop * PI)
	cat.animate(delta)


## Lay the dough on the tray in front of the oven.
func serve(ready: Array[bool]) -> void:
	_served = 0.5
	tray.show()
	pose_buns(ready, -1, 0, 0)


func pose_buns(ready: Array[bool], current: int, inside_oven: float, brown: float) -> void:
	_served = 0.5
	for i: int in range(3):
		var side: float = (i - 1) * 0.47
		var at: Vector3 = Vector3(side, 0.07, 0.03)
		var tone: float = BunOven.GOALS[i] if ready[i] else 0.0
		var size: float = 0.78
		if i == current:
			at = Vector3(side, 0.09, 0.03).lerp(Vector3(0, 0.42, -0.08), inside_oven)
			size = lerpf(0.95, 1.7, inside_oven)
			tone = brown
		buns[i].position = at
		buns[i].scale = Vector3.ONE * size
		# In the oven the crust is turned towards the eye.
		var face: float = inside_oven if i == current else 0.0
		buns[i].rotation = Vector3(face * 1.05, 0.25 * (i - 1) * (1 - face), 0)
		_doughs[i].set_shader_parameter("crust", BunBaking.crust(tone))
		_doughs[i].set_shader_parameter("heat", inside_oven if i == current else 0.0)


func _station() -> String:
	var place: Node3D
	var key: String = step()
	match key:
		"notes", "jars":
			place = shelf
		"heat":
			place = panel
		"buns":
			place = tray
		_:
			return ""
	var gap: float = SchoolPaths.flat(place.global_position).distance_to(world.traveller.point)
	return key if gap < _corner.reach else ""


func _paper() -> int:
	if step() != "notes":
		return -1
	for paper: RecipeNote in _papers:
		if done("note%d" % paper.index):
			continue
		var gap: float = SchoolPaths.flat(paper.global_position).distance_to(world.traveller.point)
		if gap < NOTE_REACH:
			return paper.index
	return -1


func hint() -> String:
	if not inside():
		return ""
	if _paper() >= 0:
		return "Поднять записку"
	match _station():
		"notes":
			return "Осмотреть банки"
		"jars":
			return "Расставить банки"
		"heat":
			return "Повернуть трубы"
		"buns":
			return "Испечь булочки"
	return "Открыть блокнот"


func use(player: PlayerScreen) -> bool:
	if not inside():
		return false
	var paper: int = _paper()
	if paper >= 0:
		_collect(paper)
		return true
	var key: String = _station()
	if key:
		_open(player, key)
	else:
		player.command("friend-notes")
	return true


func _open(player: PlayerScreen, key: String) -> void:
	match key:
		"notes":
			world.notice.emit("Не хватает записок. Найди ещё %d!" % (3 - progress()))
		"jars":
			PantryShelf.new(player)
		"heat":
			StovePipes.new(player)
		"buns":
			BunBaking.new(player)


func _collect(index: int) -> void:
	if done("note%d" % index):
		return
	var at: Vector3 = _papers[index].global_position
	finish("note%d" % index)
	world.sound.play("pages", 0.8, 1.12)
	world.effects.burst(at + Vector3.UP * 0.15, Conjuring.AMBER, 34, 0.9, 0.8)
	var text: String = "Записка: «%s»" % riddle.notes[index].text
	if progress() == 3:
		text += " Все три у тебя!"
	world.notice.emit(text)


func consider(aim: WandAim) -> void:
	if not inside():
		return
	if step() == "notes":
		for paper: RecipeNote in _papers:
			if paper.visible and not aim.assisted:
				aim.offer(WandAim.Target.CLUE, paper.index, paper.global_position, 0.3)
		return
	var key: String = step()
	var place: Node3D = {"jars": shelf, "heat": panel, "buns": tray}.get(key)
	if place and _station() == key and not aim.assisted:
		var lift: Vector3 = Vector3.UP * (0.7 if key == "jars" else 0.2)
		aim.offer(WandAim.Target.CLUE, 10, place.global_position + lift, 1.0)


func touch(player: PlayerScreen, aim: WandAim) -> bool:
	if not inside():
		return false
	if aim.kind == WandAim.Target.CLUE:
		if aim.index < 3:
			world.fire(aim.point, Conjuring.AMBER, _collect.bind(aim.index))
		else:
			_open(player, step())
		return true
	# The everyday baking game waits until the kitchen is in order.
	world.cast_at(aim)
	return true


func guide(player: PlayerScreen) -> bool:
	if not inside():
		return false
	player.command("close")
	var place: Node3D
	match step():
		"baker", "ready":
			place = _corner.mark("Пекарь")
		"notes":
			for paper: RecipeNote in _papers:
				if not done("note%d" % paper.index):
					place = paper
					break
		"jars":
			place = shelf
		"heat":
			place = panel
		"buns":
			place = tray
	var walker: Traveller = world.traveller
	var at: Vector2 = SchoolPaths.flat(place.global_position)
	var spot: Vector2 = walker.paths.nearest(at)
	if step() != "notes":
		# Stop in the middle of the kitchen, facing the working place.
		var local: Vector3 = _corner.to_local(place.global_position)
		local.z -= signf(local.z) * STAND
		spot = SchoolPaths.flat(_corner.to_global(local))
	walker.guide("bakery_step", story.brief(), spot, atan2(spot.x - at.x, spot.y - at.y))
	return true


## After a bench is closed.
func next(player: PlayerScreen) -> void:
	player.ui.toast(story.brief(), 4)


func talk(menu: SchoolMenu, person: String, role: String) -> bool:
	var key: String = ""
	if save.friendship == "bakery":
		key = {"baker": "meet", "buns": "bake"}.get(step(), step())
	elif story.found():
		key = "after"
	if key.is_empty():
		return false
	story.page(menu, "baker_" + key, person, role)
	return true


func command(player: PlayerScreen, key: String) -> void:
	var here: bool = save.friendship == "bakery"
	var again: bool = story.found()
	match key:
		"friend-help" when here and not done("baker"):
			finish("baker")
			world.reply()
			story.page(player.menu, "baker_notes", player.menu.title, player.menu.subtitle)
		"friend-jars" when here and step() == "jars":
			world.close_talk()
			PantryShelf.new(player)
		"friend-heat" when again or (here and step() == "heat"):
			world.close_talk()
			StovePipes.new(player, again)
		"friend-bake" when again or (here and step() == "buns"):
			world.close_talk()
			BunBaking.new(player, again)
		"friend-basket" when here and step() == "ready":
			story.advance_to(player, "rolls")
