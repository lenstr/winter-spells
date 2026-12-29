extends SceneTree

var checks: int = 0
var failures: int = 0
var cards: int = 0
var plants: int = 0
var debris: int = 0
var clusters: int = 0
var wood: int = 0
var segments: int = 0


func _initialize() -> void:
	_profile()
	for name: String in [
		"lawns", "canopy", "verge", "gardens", "hills", "wood", "thickets", "farmplants", "hillroad"
	]:
		_catalogue(ArtPack.get_pack(name))
	_check(plants > 12000 and debris > 1000, "grounded plants and leaf litter")
	_check(clusters > 0 and wood > 0, "sprays and whole trees")
	_check(segments > 0, "merged cards on the slopes")
	print(
		"Wind ",
		checks,
		" checks, ",
		cards,
		" groups, ",
		plants,
		" stems, ",
		debris,
		" flat patches, ",
		clusters,
		" sprays, ",
		wood,
		" trees, ",
		segments,
		" merged patches, failures ",
		failures
	)
	quit(1 if failures else 0)


func _check(condition: bool, reason: String) -> void:
	checks += 1
	if not condition:
		failures += 1
		if failures <= 9:
			print("FAIL ", reason)


func _profile() -> void:
	var weather: WeatherField = (
		preload("res://game/scenes/weather.tscn").instantiate() as WeatherField
	)
	var preset: WindProfile = weather.wind
	var local: WindProfile = preset.duplicate() as WindProfile
	var initial: Vector4 = preset.parameters()
	_check(initial.z > 0 and initial.w < 0, "animated wind in the shared preset")
	for turn: int in range(-180, 181, 5):
		local.heading = turn
		local.strength = (turn + 180.0) / 180.0
		var field: Vector4 = local.parameters(0.65)
		var heading: Vector2 = Vector2(field.x, field.y)
		_check(absf(heading.length() - 1.0) < 0.00001, "normalized direction")
		_check(
			absf(angle_difference(heading.angle(), deg_to_rad(turn))) < 0.00001, "inspector heading"
		)
		_check(
			is_equal_approx(local.strength, field.z) and is_equal_approx(field.w, 0.65),
			"preview time"
		)
	_check(preset.parameters() == initial, "preview leaves the shared resource intact")
	weather.free()


func _catalogue(pack: ArtPack) -> void:
	for model: String in pack.objects:
		var record: Dictionary = pack.objects[model]
		for part: Dictionary in record.surfaces:
			var code: SurfaceFinish.Growth = SurfaceFinish.growth(pack.id, part, model)
			var material: ShaderMaterial = pack._material(part, false, model)
			var role: Variant = material.get_shader_parameter("growth")
			var kind: int = School.integer(role) if role is int else 0
			var label: String = pack.id + "/" + model
			if code == SurfaceFinish.Growth.FIXED:
				_check(kind == 0, "fixed features " + label)
				continue
			_check(kind > 0, "animated material " + label)
			if kind == SurfaceFinish.Growth.TUFT:
				_stems(pack, part, label)
			elif kind == SurfaceFinish.Growth.PATCH:
				segments += 1
				var streams: Dictionary = part.arrays
				_check(streams.has("uv"), "merged root UV " + label)
			elif kind == SurfaceFinish.Growth.BOUGH:
				clusters += 1
			elif kind == SurfaceFinish.Growth.SAPLING:
				wood += 1
				_check(pack._mesh(part).get_aabb().position.y >= 0, "tree with a single root")
			if model.begins_with("apple_") or model.begins_with("hedge_"):
				_check(kind == SurfaceFinish.Growth.SHRUB, "fruit and leaves move together")


func _stems(pack: ArtPack, part: Dictionary, label: String) -> void:
	cards += 1
	var vertices: PackedVector3Array = pack.block(part.arrays.vertices).to_vector3_array()
	var texcoords: PackedVector2Array = pack.block(part.arrays.uv).to_vector2_array()
	_check(vertices.size() == texcoords.size() and vertices.size() >= 4, "endpoints " + label)
	for i: int in range(vertices.size()):
		_check(absf(vertices[i].y + texcoords[i].y - 0.5) < 0.002, "anchored UV " + label)
	var data: PackedFloat32Array = pack.block(part.instances).to_float32_array()
	for i: int in range(0, data.size(), 16):
		var vertical: float = absf(data[i + 5])
		if vertical < 0.002:
			debris += 1
		else:
			plants += 1
			_check(vertical > 0.065 and vertical < 1.6, "height " + label)
