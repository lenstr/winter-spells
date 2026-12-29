extends SceneTree

## RenderingServer accepts a shader parameter even when the variant does
## not declare it. Check the compiled uniform list for every exported group.
var _programs: Dictionary[Shader,PackedStringArray] = {}
var _surfaces: int = 0
var _expected: int = 0
var _models: int = 0
var _books: int = 0
var _checks: int = 0
var _failures: int = 0
var _location: String


func _initialize() -> void:
	for file_name: String in DirAccess.get_files_at(DataArchive.FOLDER):
		if file_name.get_extension() == "wsp":
			_archive(file_name.get_basename())
	_location = "catalogue"
	# Culling and rebatching may change the number of surfaces. Count each
	# declared one in the original manifests, even in a merged flower bed.
	_check(_books >= 85 and _models >= 2552, "read all model libraries")
	_check(_expected == _surfaces, "test every declared material group")
	print(
		"Materials ",
		_surfaces,
		" groups, ",
		_programs.size(),
		" programs, ",
		_checks,
		" checks, failures ",
		_failures
	)
	quit(1 if _failures else 0)


func _archive(key: String) -> void:
	var archive: DataArchive = DataArchive.new()
	archive.open_pack(key)
	if not archive.header.has("objects"):
		return
	_books += 1
	var source: Dictionary = archive.header.objects
	_models += source.size()
	for item: Dictionary in source.values():
		var surfaces: Array = item.surfaces
		_expected += surfaces.size()
	archive = null
	var pack: ArtPack = ArtPack.get_pack(key)
	for model: String in pack.objects:
		var record: Dictionary = pack.objects[model]
		for group: Dictionary in record.surfaces:
			var actor: bool = record.skeleton != null
			var material: ShaderMaterial = pack._material(group, actor, model)
			_location = "%s/%s/%s" % [key, model, group.style]
			_verify(key, model, group, material, actor)


func _verify(
	key: String, model: String, group: Dictionary, material: ShaderMaterial, actor: bool
) -> void:
	_surfaces += 1
	var program: Shader = material.shader
	if not _programs.has(program):
		var uniforms: PackedStringArray = []
		for entry: Dictionary in program.get_shader_uniform_list():
			uniforms.append(str(entry.name))
		_programs[program] = uniforms
	var style: String = group.style
	var grain: String = group.get("grain", "")
	if style == "water":
		_check(program == ArtPack.WATER, "lake surface")
		return
	if actor and ArtPack.gpu_skin:
		_check("matrices" in _programs[program], "joint palette")
	_switch(material, "passer_by", actor and key in ["people", "neighbours", "farmers"])
	if style == "ice":
		_required(material, "frost_grain")
	else:
		var streams: Dictionary = group.arrays
		_switch(material, "luminous", streams.has("radiance"))
		if group.has("relief"):
			_required(material, "relief")
	_switch(material, "cut_pattern", group.has("mask"))
	if group.has("mask"):
		_required(material, "pattern")
	_switch(material, "pennant", grain == "flag")
	_switch(material, "felt", grain == "felt")
	if grain == "felt" or (style in ["costume", "uniform"] and key not in ["pearllake", "village", "river"]):
		_required(material, "lint")
	var textured: bool = grain in ["frost", "meadow", "snow", "paving"]
	_switch(material, "granular", textured)
	if textured:
		_required(material, "grit")
	_switch(material, "boughs", key in ["canopy", "wood"] and style != "blend")
	if SurfaceFinish.growth(key, group, model) != SurfaceFinish.Growth.FIXED:
		_required(material, "growth")
	if key == "verge":
		_check("trail_area" in _programs[program], "editable path cover")


func _switch(material: ShaderMaterial, uniform: String, active: bool) -> void:
	var declared: bool = uniform in _programs[material.shader]
	var value: Variant = material.get_shader_parameter(uniform)
	var enabled: bool = value == true
	_check(enabled == active and (not active or declared), uniform)


func _required(material: ShaderMaterial, uniform: String) -> void:
	var declared: bool = uniform in _programs[material.shader]
	_check(declared and material.get_shader_parameter(uniform) != null, uniform)


func _check(condition: bool, reason: String) -> void:
	_checks += 1
	if not condition:
		_failures += 1
		if _failures <= 12:
			print("FAIL ", _location, " ", reason)
