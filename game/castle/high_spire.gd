class_name HighSpire
extends Node3D

## Each landing has a different mobile. Sound all four on a terrace and
## the map keeps the chord, even after leaving the school.
const THEMES: Array[int] = [1, 4, 6, 7, 2, 5, 0, 2, 3, 0]
const NOTES: Array[float] = [0.75, 0.94494, 1.12373, 1.5]
const RETURN: Vector2 = SpirePlan.BASE + Vector2(0, 3.8)
var towers: CrownTowers = CrownTowers.new()
var _world: Stage
var _halls: Dictionary[int, Node3D] = {}
var _mobiles: Dictionary[int, MeshInstance3D] = {}
var _towers: MeshInstance3D
var _portal: MeshInstance3D
var _east: MeshInstance3D
var _door: int = -1
var _last: Vector2 = Vector2.INF
var _near: int = -1
var _gate: int = 0


func setup(stage: Stage) -> void:
	_world = stage
	stage.add_child(towers)
	towers.setup(stage)
	_portal = NorthArt.make(self, "spire_gate", SpireArt.passage, true)
	_portal.position = Vector3(SpirePlan.GATE.x, 0, SpirePlan.GATE.y)
	_portal.rotation.y = PI / 2.0
	_plate(_portal, "Шпиль", Vector3(0, 3.66, 0.28))
	_east = NorthArt.make(self, "spire_gate", SpireArt.passage, true)
	_east.position = Vector3(CrownPlan.GATE.x, 0, CrownPlan.GATE.y)
	_east.rotation.y = -PI / 2.0
	_plate(_east, "Десять башен", Vector3(0, 3.66, 0.28))
	_towers = NorthArt.make(self, "spire_towers", SpireArt.skyline)
	_towers.layers = PlanarReflection.OUTDOOR


func _plate(root: Node3D, title: String, at: Vector3) -> void:
	var label := Label3D.new()
	label.position = at
	label.font = SpellPage.BOLD
	label.font_size = 58
	label.pixel_size = 0.008
	label.modulate = Color("fff3bf")
	label.outline_modulate = Color("251833")
	label.outline_size = 12
	label.text = title
	label.shaded = false
	root.add_child(label)


func _entrance() -> void:
	var room: NorthPlan.Room = SpirePlan.foyer()
	var root := Node3D.new()
	root.position = Vector3(room.at.x, NorthPlan.HEIGHT, room.at.y)
	add_child(root)
	_halls[-1] = root
	NorthArt.make(root, "spire_base", func(art: NorthArt) -> void: art.shell(room))
	NorthArt.make(root, "spire_banners", SpireArt.banners, true)
	var gate: MeshInstance3D = NorthArt.make(root, "spire_gate", SpireArt.passage, true)
	gate.position.z = RETURN.y - room.at.y
	gate.rotation.y = PI
	_plate(gate, "Во двор", Vector3(0, 3.66, 0.28))
	for i: int in range(4):
		var point := Vector3(SpirePlan.centre(i).x, 0, -5.8)
		var arch: MeshInstance3D = NorthArt.make(root, "spire_entry", func(art: NorthArt) -> void:
			art._arch(Vector3.ZERO, Vector3.RIGHT, 1.8, 3.64, 1.8)
			art._star(Vector3.UP * 6.28, Basis.IDENTITY, 0.63, art.GOLD)
		)
		arch.position.x = point.x
		arch.position.z = point.z
		var display: MeshInstance3D = _mobile(root, i)
		display.position = point + Vector3(0, 4.3, 0.62)
		_plate(root, SpirePlan.NAMES[i], point + Vector3(0, 5.94, 0.38))


func _mobile(root: Node3D, id: int) -> MeshInstance3D:
	var level: int = SpirePlan.tier(id) - 1
	var theme: int = THEMES[level]
	var tint: Color = SpireArt.BANNER[level]
	return NorthArt.make(root, "mobile%d" % id, func(art: NorthArt) -> void:
		art.exhibit(theme, tint)
		for j: int in range(id % 4 + 1):
			var ring := Basis(Vector3.UP, j * PI / 4.0)
			art._ring(Vector3.ZERO, ring, 1.31 + j * 0.11, 0.026, art.GOLD)
			art._star(ring.x * 1.42, ring, 0.27, tint)
	, true)


func _build(id: int) -> void:
	var room: NorthPlan.Room = SpirePlan.hall(id)
	var root := Node3D.new()
	root.position = Vector3(room.at.x, SpirePlan.level(id), room.at.y)
	add_child(root)
	_halls[id] = root
	NorthArt.make(root, "spire_hall%d" % id, func(art: NorthArt) -> void: art.shell(room))
	NorthArt.make(root, "spire_glass%d" % id, SpireArt.decor.bind(id), true)
	NorthArt.make(root, "spire_stair", SpireArt.stair)
	var mobile: MeshInstance3D = _mobile(root, id)
	mobile.position.y = 3.58
	_mobiles[id] = mobile
	var frame: MeshInstance3D = NorthArt.make(root, "spire_gate", SpireArt.passage, true)
	frame.position.x = -5.5 if id % 4 < 2 else 5.5
	frame.rotation.y = -signf(frame.position.x) * PI / 2
	_plate(frame, "Башни · Этаж %d" % (1 + (id >> 1)), Vector3(0, 4.5, 0.3))


func _stream(at: Vector2) -> void:
	if at.y < -418 and not _halls.has(-2):
		var balcony: MeshInstance3D = NorthArt.make(self, "spire_vista", SpireArt.panorama)
		balcony.position = Vector3(0, SpirePlan.level(39), SpirePlan.SUMMIT.y)
		_halls[-2] = balcony
	if _halls.has(-2):
		_halls[-2].visible = at.y < -414
	var closest: int = -1
	var best: float = 43
	for id: int in range(40):
		var centre: Vector2 = SpirePlan.centre(id)
		var gap: float = at.distance_to(centre + Vector2.DOWN * 5)
		if _halls.has(id):
			_halls[id].visible = gap < 50
		elif gap < best:
			best = gap
			closest = id
	if closest >= 0:
		_build(closest)
	else:
		_last = at


func advance() -> void:
	_gate = 0
	_near = -1
	_door = -1
	var walker: Traveller = _world.traveller
	var point: Vector2 = walker.point
	var home: bool = not _world.rail.away() and not _world.depths.active
	_towers.visible = home and (not (walker.area & SchoolPaths.INSIDE) or _world.flight.active)
	_portal.visible = home and not _world.assembly and not _world.attending
	_east.visible = _portal.visible
	if home and not _world.flight.active:
		if _portal.visible and point.distance_to(SpirePlan.GATE) < 2.45 and walker.floor_y < 1:
			_gate = 1
		elif _east.visible and point.distance_to(CrownPlan.GATE) < 2.45 and walker.floor_y < 1:
			_gate = 2
		elif point.distance_to(RETURN) < 2.42:
			_gate = -1
	if not home or point.y > -135 or _world.flight.active:
		if _halls.has(-1) and _halls[-1].visible:
			for hall: Node3D in _halls.values():
				hall.hide()
			_last = Vector2.INF
		return
	if not _halls.has(-1):
		_entrance()
	_halls[-1].show()
	if _last.distance_squared_to(point) > 4:
		_stream(point)
	for id: int in _mobiles:
		var mobile: MeshInstance3D = _mobiles[id]
		if not mobile.is_visible_in_tree():
			continue
		var lit: bool = id in _world.save.spire_chimes
		var phase: float = _world.time + id
		mobile.position.y = (4.8 if lit else 3.1) + sin(phase * 2) * 0.19
		mobile.rotation.y = phase * (1.55 if lit else 0.57)
		if point.distance_to(SpirePlan.centre(id)) < 3.5:
			_near = id
		var arch: Vector2 = SpirePlan.centre(id) + Vector2(-5.5 if id % 4 < 2 else 5.5, 0)
		if point.distance_to(arch) < 2.12:
			_door = id


func hint() -> String:
	if _door >= 0 or _gate == 2:
		return "Войти в Десять башен"
	if _gate:
		return "К лестницам Шпиля" if _gate > 0 else "Вернуться во двор"
	if _near >= 0:
		return "Сыграть ноту · " + SpirePlan.NAMES[_near]
	return ""


func tap(player: PlayerScreen, cursor: Vector2) -> bool:
	if not _gate and _near < 0 and _door < 0:
		return false
	var camera: Camera3D = _world.camera
	var centre: Vector3
	if _door >= 0:
		centre = _mobiles[_door].global_position
		centre.x += -5.5 if _door % 4 < 2 else 5.5
		centre.y = _world.traveller.floor_y + 2
	elif _gate == 2:
		centre = _east.position + Vector3.UP * 2
	elif _gate:
		var target: Vector2 = SpirePlan.GATE if _gate > 0 else RETURN
		centre = Vector3(target.x, _world.traveller.floor_y + 2, target.y)
	else:
		centre = _mobiles[_near].global_position
	var ray: Vector3 = camera.project_ray_normal(cursor)
	var to: Vector3 = centre - camera.global_position
	return to.dot(ray) > 0 and to.cross(ray).length() < 1.85 and use(player)


func use(player: PlayerScreen) -> bool:
	if _door >= 0:
		towers.enter(_door >> 1, CrownPlan.note_door(_door >> 1, _door % 2))
		return true
	if _gate == 2:
		towers.enter(0, CrownPlan.ENTRY)
		return true
	if _gate:
		var up: bool = _gate > 0
		var point: Vector2 = SpirePlan.BASE + Vector2.LEFT * 9 if up else SpirePlan.GATE + Vector2.RIGHT * 3.1
		_world.traveller.place(point, 0.0 if up else -PI / 2.0)
		_world.sound.play("moonray", 0.78)
		_world.north.advance()
		advance()
		return true
	if _near < 0:
		return false
	var notes: Array[int] = player.save.spire_chimes
	_world.sound.play("star", 0.94, NOTES[_near % 4])
	if _near not in notes:
		notes.append(_near)
		_world.context.ledger.store()
	_world.effects.celebrate(_mobiles[_near].global_position)
	var chord: int = 0
	var tier: int = SpirePlan.tier(_near)
	for id: int in notes:
		if SpirePlan.tier(id) == tier:
			chord += 1
	var line: String = "Ярус %d · Ноты %d / 4" % [tier, chord]
	if chord == 4:
		line = "Аккорд яруса %d собран!" % tier
	player.ui.toast(line + "  ·  Шпиль %d / 40" % notes.size(), 3.2)
	return true


func guide(player: PlayerScreen, id: int) -> void:
	if id == 40:
		var gate: Vector2 = CrownPlan.GATE + Vector2.LEFT * 1.9
		player.go_to("crown", "Десять башен", {"x": gate.x, "z": gate.y, "angle": -PI / 2})
		return
	if id < 0 or id >= 40:
		return
	var target: Vector2 = SpirePlan.centre(id)
	player.go_to("spire%d" % id, SpirePlan.NAMES[id], {"x": target.x, "z": target.y, "angle": 0.0})
