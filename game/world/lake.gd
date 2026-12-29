class_name MoonLake
extends RefCounted

var water: LakeSurface
var lilies: WorldPiece
var blades: SkatingTrails
var spray: WaterSpray
var guest_skates: MultiMeshInstance3D
var guest_spray: MultiMeshInstance3D
var wake_count: int = 0
var _wakes: PackedVector4Array = []
var _cursor: int = 0
var _material: ShaderMaterial
var _season: String
var _life: float = 0.0
var _previous: Vector2 = Vector2.INF
var _gain: float = 0
var _lilies_rest: float = 0.0
var _recent: float = -10.0
var _guest_wet: bool = false


func _init(stage: Stage) -> void:
	for piece: WorldPiece in stage.valley.pieces:
		if piece is LakeSurface:
			water = piece
			break
	if not water:
		return
	lilies = water.get_node_or_null("LilyPads")
	if lilies:
		_lilies_rest = lilies.position.y
	blades = SkatingTrails.new()
	stage.add_child(blades)
	spray = WaterSpray.new()
	stage.add_child(spray)
	_wakes.resize(5)


func _setup(season: String) -> void:
	_season = season
	blades.reset()
	spray.clear()
	detach_guest()
	_wakes.fill(Vector4(0, 0, -10, 0))
	_recent = -10.0
	_previous = Vector2.INF
	_life = 0.0
	_cursor = 0
	_material = water.surface
	if lilies:
		lilies.position.y = _lilies_rest


func update(stage: Stage, delta: float) -> void:
	if not water or not water.surface:
		if stage.clock.room:
			stage.clock.room.reflect(stage.reflections, stage.camera, stage.save.economy)
		else:
			stage.reflections.invalidate()
		return
	var hero: Traveller = stage.traveller
	if hero.season != _season or _material != water.surface:
		_setup(hero.season)
	var strength: float = 0
	if not hero.area & SchoolPaths.INSIDE:
		strength = water.mirror_gain(stage.camera)
	_gain = move_toward(_gain, strength, delta * 8)
	if stage.clock.room:
		stage.clock.room.reflect(stage.reflections, stage.camera, stage.save.economy)
	else:
		stage.reflections.draw_view(
			stage.camera, water, _gain * water.reflection, stage.save.economy, true
		)
	if hero.season == "winter":
		blades.trace(hero.hero, stage.time, water.global_position.y)
	else:
		_ripples(stage, delta)
	spray.update(stage, water.global_position.y)


func land(stage: Stage, at: Vector3) -> void:
	spray.splash(at, stage.traveller.velocity, stage.time, true)
	_wave(SchoolPaths.flat(at), stage.time, 1.4)
	_life = 0.21


func _wave(at: Vector2, now: float, strength: float) -> void:
	_wakes[_cursor] = Vector4(at.x, at.y, now, strength)
	_cursor = (_cursor + 1) % _wakes.size()
	wake_count += 1
	_recent = now
	_previous = at


func _ripples(stage: Stage, delta: float) -> void:
	if lilies:
		lilies.position.y = _lilies_rest + sin(stage.time * 2.1) * 0.008 * water.wave_strength
	_life -= delta
	var hero: Traveller = stage.traveller
	var on_water: bool = hero.area & SchoolPaths.LAKE and not hero.area & SchoolPaths.PIER
	var moving: bool = hero.point.distance_to(_previous) > 0.22
	if on_water and not stage.flight.active and hero.air_time == 0 and _life <= 0:
		_wave(hero.point, stage.time, 0.94 if moving else 0.37)
		_life = 0.25 if moving else 0.95
	_material.set_shader_parameter("seconds", stage.time)
	_material.set_shader_parameter("wakes", _wakes)


func detach_guest() -> void:
	if guest_skates:
		guest_skates.hide()
	if guest_spray:
		guest_spray.hide()
	if _guest_wet:
		_material.set_shader_parameter("guest_seconds", -1.0)
		_guest_wet = false


## Bind the other family's latest surface effects after both players
## have advanced. Use the emitter's clock when one view is paused.
func guest(stage: Stage, other: Stage) -> void:
	var neighbour: MoonLake = other.lake
	if not _material or not neighbour or not neighbour._material:
		detach_guest()
		return
	var ice: bool = _season == "winter"
	if ice != (neighbour._season == "winter"):
		detach_guest()
		return
	if not ice and other.time - neighbour._recent < 1.6:
		_material.set_shader_parameter("guest_wakes", neighbour._wakes)
		_material.set_shader_parameter("guest_seconds", other.time)
		_guest_wet = true
	elif _guest_wet:
		_material.set_shader_parameter("guest_seconds", -1.0)
		_guest_wet = false
	guest_skates = _relay(stage, neighbour.blades, guest_skates)
	guest_spray = _relay(stage, neighbour.spray, guest_spray)


func _relay(
	stage: Stage, source: MultiMeshInstance3D, copy: MultiMeshInstance3D
) -> MultiMeshInstance3D:
	if not source.is_visible_in_tree():
		if copy:
			copy.hide()
		return copy
	if not copy:
		copy = MultiMeshInstance3D.new()
		copy.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		copy.layers = source.layers
		copy.extra_cull_margin = source.extra_cull_margin
		stage.add_child(copy)
	if copy.multimesh != source.multimesh:
		copy.multimesh = source.multimesh
		copy.material_override = source.material_override
	copy.show()
	return copy
