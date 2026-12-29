class_name Lanterns
extends Node3D

var session: SchoolSession
var lights: Array[Lamp] = []
var doors: Array[SchoolDoor] = []
var halos: Glints = Glints.new()
var _packs: Dictionary[String, ArtPack] = {}
var _dirty: bool = true
var _carried: Array[Lamp] = []
var fires: Array[WallTorch] = []
var _covers: Array[WorldPiece] = []
var _pending_covers: Array[WorldPiece] = []
var _cover_centre: Vector3 = Vector3.INF
var _nearest: Array[OmniLight3D] = []
var _previous: Vector3 = Vector3.INF


class Lamp:
	var at: Vector3
	var key: Vector3
	var pack: ArtPack
	var id: int
	var active: bool
	var radius: float
	var piece: WorldPiece
	var fire: WallTorch
	var color: Color = Color("ff9938")
	var energy: float = 1.0
	var hit_radius: float = 0.38
	var interactive: bool = true


func setup(context: SchoolSession) -> void:
	session = context
	halos.setup(1400, 0.23, 0.025, 0.067)
	halos.shader.set_shader_parameter("radius_scale", 1.32)
	halos.shader.set_shader_parameter("lens_bias", 0.44)
	halos.shader.set_shader_parameter("softness", 0.65)
	add_child(halos)
	for i: int in range(4):
		var light: OmniLight3D = OmniLight3D.new()
		light.omni_range = 5.05
		light.omni_attenuation = 1.31
		light.light_color = Color("ffab54")
		light.visible = false
		add_child(light)
		_nearest.append(light)
	session.lamp_changed.connect(_toggle)


func sync_scene(scene: Campus) -> void:
	for index: int in range(_covers.size() - 1, -1, -1):
		if not is_instance_valid(_covers[index]) or scene.is_ancestor_of(_covers[index]):
			_covers.remove_at(index)
	for i: int in range(lights.size() - 1, -1, -1):
		var source: WorldPiece = lights[i].piece
		var fire: WallTorch = lights[i].fire
		if fire and scene.is_ancestor_of(fire):
			fires.erase(fire)
			lights.remove_at(i)
		elif source and scene.is_ancestor_of(source):
			_carried.erase(lights[i])
			lights.remove_at(i)
	for fire: WallTorch in scene.torches:
		var lamp: Lamp = Lamp.new()
		lamp.fire = fire
		lamp.at = fire.target()
		lamp.key = lamp.at
		lamp.active = session.lamp_on(lamp.key)
		lamp.interactive = fire.switchable
		lamp.color = fire.tint
		lamp.hit_radius = fire.aim_radius
		fire.set_burning(lamp.active)
		fires.append(fire)
		lights.append(lamp)
	for piece: WorldPiece in scene.pieces:
		if not piece.is_visible_in_tree() or not piece.art:
			continue
		if piece.masks_lanterns:
			_covers.append(piece)
			_cover_centre = Vector3.INF
		for index: int in piece.fixtures:
			var lamp: Lamp = Lamp.new()
			lamp.piece = piece
			lamp.id = index
			lamp.at = piece.bulb_position(index)
			lamp.key = piece.bulb_key(index)
			if piece.portable():
				_carried.append(lamp)
			lamp.color = piece.light_color
			lamp.radius = piece.halo_size
			lamp.energy = piece.brightness
			lamp.hit_radius = piece.aim_radius
			lamp.interactive = piece.switchable
			lamp.active = session.lamp_on(lamp.key)
			if not lamp.active:
				piece.set_bulb(index, false)
			lights.append(lamp)
	_dirty = true


func add_pack(pack: ArtPack) -> void:
	if _packs.has(pack.id) or pack.lights.is_empty():
		return
	_packs[pack.id] = pack
	for i: int in range(pack.lights.size()):
		var lamp: Lamp = Lamp.new()
		lamp.at = pack.lights[i]
		lamp.key = lamp.at
		lamp.pack = pack
		lamp.id = i
		lamp.active = session.lamp_on(lamp.key)
		lamp.radius = 1.55 if pack.id in ["bells", "stars"] else 3.0
		lights.append(lamp)
		if not lamp.active:
			pack.set_lamp(i, false)
	_dirty = true


func remove_pack(id: String) -> void:
	if not _packs.has(id):
		return
	_packs.erase(id)
	for index: int in range(lights.size() - 1, -1, -1):
		if lights[index].pack and lights[index].pack.id == id:
			lights.remove_at(index)
	_dirty = true


func _toggle(at: Vector3, glowing: bool) -> void:
	for lamp: Lamp in lights:
		if lamp.key.distance_squared_to(at) < 0.011:
			lamp.active = glowing
			if lamp.fire:
				lamp.fire.set_burning(glowing)
			elif lamp.piece:
				lamp.piece.set_bulb(lamp.id, glowing)
			else:
				lamp.pack.set_lamp(lamp.id, glowing)
	_dirty = true


func around(at: Vector3, time: float, economy: bool) -> void:
	if _cover_centre.distance_squared_to(at) > 36:
		_cover_centre = at
		_pending_covers.clear()
		for obstacle: WorldPiece in _covers:
			if not is_instance_valid(obstacle) or not obstacle.art:
				continue
			if obstacle.pack.wand_covers.has(obstacle.model_key):
				continue
			# Build precise sight lines when approaching a facade. A player
			# at the school gates has no use for remote interior geometry.
			if obstacle.global_position.distance_squared_to(at) < 26 * 26:
				_pending_covers.append(obstacle)
	if not _pending_covers.is_empty():
		var piece: WorldPiece = _pending_covers.pop_back()
		if is_instance_valid(piece) and piece.art:
			WandCover.prepare(piece)
	for fire: WallTorch in fires:
		fire.advance(fire.global_position.distance_to(at), time, economy)
	for lamp: Lamp in _carried:
		if not lamp.piece.art:
			continue
		var point: Vector3 = lamp.piece.bulb_position(lamp.id)
		if lamp.at.distance_squared_to(point) > 0.000035:
			lamp.at = point
			_dirty = true
	if _dirty:
		halos.begin()
		for lamp: Lamp in lights:
			if lamp.active and not lamp.fire:
				halos.put(lamp.at, lamp.radius, lamp.color)
		halos.end()
	if _dirty or at.distance_squared_to(_previous) > 0.49:
		_previous = at
		var closest: Array[Lamp] = []
		var limit: int = 2 if economy else 4
		for lamp: Lamp in lights:
			var distance: float = lamp.at.distance_squared_to(at)
			if lamp.fire or not lamp.active or distance > 196:
				continue
			var index: int = 0
			while index < closest.size() and closest[index].at.distance_squared_to(at) < distance:
				index += 1
			if index < limit:
				closest.insert(index, lamp)
				if closest.size() > limit:
					closest.pop_back()
		for i: int in range(_nearest.size()):
			var light: OmniLight3D = _nearest[i]
			light.visible = i < closest.size()
			if light.visible:
				light.position = closest[i].at
				light.light_color = closest[i].color
				light.set_meta("energy", closest[i].energy)
		_dirty = false
	for i: int in range(_nearest.size()):
		var light: OmniLight3D = _nearest[i]
		if light.visible:
			var gap: float = light.position.distance_to(at)
			var energy: float = light.get_meta("energy", 1.0)
			light.light_energy = (
				energy * (0.78 + 0.07 * sin(time * 4.69 + i)) * (1 - smoothstep(8, 14, gap))
			)


## Sound and light have the same source. The mixer fades between these
## values and shares one fire loop even when both heroes stand at a wick.
func crackle(listener: Vector3) -> float:
	var amount: float = 0
	for fire: WallTorch in fires:
		if not fire.burning or not fire.wick.is_visible_in_tree():
			continue
		var distance: float = listener.distance_squared_to(fire.target())
		if distance < 49:
			amount += (
				0.96 * fire.height / (1 + 0.101 * distance) * (1 - smoothstep(16, 49, distance))
			)
	return minf(1.48, amount)


func trace(ray: SpellImpact) -> void:
	for cover: WorldPiece in _covers:
		WandCover.trace(cover, ray)


func consider(aim: WandAim) -> void:
	aim.covers = _covers
	aim.doors = doors
	var exact: bool = aim.assisted and aim.has_target()
	for i: int in range(lights.size()):
		var lamp: Lamp = lights[i]
		if (
			lamp.interactive
			and (not lamp.fire or lamp.fire.is_visible_in_tree() and lamp.fire.bracket.visible)
		):
			aim.offer(WandAim.Target.LAMP, i, lamp.at, maxf(0.23, lamp.hit_radius), exact)


func pick(camera: Camera3D, at: Vector2, assist: bool) -> Lamp:
	var aim: WandAim = WandAim.new(camera, at, assist)
	consider(aim)
	return lights[aim.index] if aim.has_target() else null


func has_light_at(spot: Vector3) -> bool:
	for fire: WallTorch in fires:
		if fire.light.is_visible_in_tree() and fire.target().distance_squared_to(spot) < 0.001:
			return true
	for light: OmniLight3D in _nearest:
		if (
			light.visible
			and light.position.distance_squared_to(spot) < 0.001
			and light.light_energy > 0
		):
			return true
	return false


func has_bulb_at(spot: Vector3) -> bool:
	for lamp: Lamp in lights:
		if lamp.at.distance_squared_to(spot) < 0.001:
			return true
	return false
