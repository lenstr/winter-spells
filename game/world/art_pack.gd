@tool
class_name ArtPack
extends DataArchive

## Each pack contains model descriptions and shared vertex streams. Only meshes
## requested by a visible location are uploaded to the GPU.
const WATER: Shader = preload("res://game/shaders/lake.gdshader")
const GUARDIAN: Shader = preload("res://game/shaders/reef_foe.gdshader")
const SURFACE: Shader = preload("res://game/shaders/heritage.gdshader")
## Keep the full set of triangles when 1.5 mm projects to more than a
## pixel. The smaller index stream still shares the same skin and pose.
const FACE_ERROR: float = 0.0015
## The guardians are large, isolated figures. Keep the thin frames and
## pupils while approaching one on foot, before the portrait camera takes over.
const KEEPER_ERROR: float = 0.008
## At ordinary walking distances the eye and face tolerances are independent
## of the puppet's height. Switch to the silhouette only in the distance.
const CROWD_ERROR: float = 0.023
static var gpu_skin: bool = (
	not Engine.is_editor_hint() and "--standard-skin" not in OS.get_cmdline_user_args()
)
static var _archives: Dictionary[String, WeakRef] = {}
static var _shaders: Dictionary[String, Shader] = {}

var lights: PackedVector3Array = []
var objects: Dictionary
var wand_covers: Dictionary[String,WandCover] = {}
var _meshes: Dictionary[String, ArrayMesh] = {}
var _instances: Dictionary[String, MultiMesh] = {}
var _materials: Dictionary[String, ShaderMaterial] = {}
var _lamp_data: Image
var _mask: ImageTexture
var _phone: DataArchive


static func get_pack(key: String) -> ArtPack:
	if _archives.has(key):
		var existing: ArtPack = _archives[key].get_ref()
		if existing:
			return existing
	var archive: ArtPack = ArtPack.new()
	archive._read(key)
	_archives[key] = weakref(archive)
	return archive


func _read(key: String) -> void:
	open_pack(key)
	_phone = PhoneGraphics.library(key)
	objects = header.objects
	for point: Array in header.lights:
		lights.append(School.vector(point))
	_lamp_data = Image.create_empty(lights.size() + 1, 1, false, Image.FORMAT_R8)
	_lamp_data.fill(Color.WHITE)
	_mask = ImageTexture.create_from_image(_lamp_data)


func set_lamp(index: int, glowing: bool) -> void:
	_lamp_data.set_pixel(index + 1, 0, Color.WHITE if glowing else Color.BLACK)
	_mask.update(_lamp_data)


## Compatibility compiles fallback programs for every shader in addition
## to the lighting combinations that are actually drawn. Keep one program
## per render mode and vertex layout. Optional details are material uniforms.
static func _shader(
	style: String, actor: bool, foliage: bool = false, receive_shadows: bool = false
) -> Shader:
	if style == "water":
		return WATER
	var key: String = style + ("_actor" if actor else "")
	var handheld: bool = PhoneGraphics.enabled and not receive_shadows
	if PhoneGraphics.enabled and receive_shadows:
		key += "_lit"
	var solid: bool = handheld and style == "opaque" and not actor and not foliage
	if solid:
		key += "_solid"
	if _shaders.has(key):
		return _shaders[key]
	var defines: String = ""
	if (
		handheld
		and (
			style
			not in [
				"halo",
				"add",
				"ice",
				"pearl",
				"reef",
				"kelp",
				"slate",
				"coral",
				"swimmer",
				"swimmer_fins"
			]
		)
	):
		defines += "#define HANDHELD\n"
		if PhoneGraphics.detailed:
			defines += "#define DETAILED_PHONE\n"
	if actor:
		defines += "#define ACTOR\n"
		if gpu_skin:
			defines += "#define PALETTE\n"
	match style:
		"turf":
			defines += "#define FIELD\n#define GRANULAR\n"
		"forest_floor":
			defines += "#define FIELD\n#define TRANSLUCENT\n"
		"opaque" when actor:
			defines += "#define PHOSPHOR\n"
		"opaque", "both":
			defines += "#define PHOSPHOR\n#define CARVED\n#define RELIEF\n"
			defines += "#define GRANULAR\n#define FELT\n"
			if style == "both":
				defines += "#define TWO_SIDED\n#define WINDSOCK\n"
			else:
				if not solid:
					defines += "#define BOUGHS\n"
				defines += "#define VERGE\n"
		"costume", "uniform":
			defines += "#define THREADS\n"
			if style == "costume":
				defines += "#define COSTUME\n#define PHOSPHOR\n"
		"wood":
			defines += "#define MIRROR\n#define RELIEF\n"
		"ice":
			defines += "#define MIRROR\n#define ICE\n"
		"swimmer", "swimmer_fins":
			defines += "#define SWIMMER\n"
			if style == "swimmer_fins":
				defines += "#define TWO_SIDED\n"
		"pearl":
			defines += "#define NACRE\n#define PHOSPHOR\n"
		"kelp", "slate", "coral":
			defines += "#define REEF\n"
			if style != "slate":
				defines += "#define TWO_SIDED\n"
			if style == "kelp":
				defines += "#define KELP\n"
			elif style == "slate":
				defines += "#define LIMESTONE\n"
		"blend":
			defines += "#define TRANSLUCENT\n#define VERGE\n#define PHOSPHOR\n"
		"halo":
			defines += "#define HALO\n#define ADDITIVE\n#define BOUGHS\n"
		"add":
			defines += "#define ADDITIVE\n"
		"cut":
			defines += "#define TWO_SIDED\n#define CUTOUT\n#define BOUGHS\n"
			defines += "#define PHOSPHOR\n#define RELIEF\n#define VERGE\n"
	var shader: Shader = Shader.new()
	shader.code = defines + (GUARDIAN.code if style == "guardian" else SURFACE.code)
	_shaders[key] = shader
	return shader


func _material(surface: Dictionary, actor: bool, model: String = "") -> ShaderMaterial:
	var style: String = surface.style
	var picture: String = surface.picture
	var streams: Dictionary = surface.arrays
	var luminous: bool = streams.has("radiance") and style != "ice"
	var growth: SurfaceFinish.Growth = SurfaceFinish.growth(id, surface, model)
	if id == "hills" and growth == SurfaceFinish.Growth.BOUGH:
		# A fir is planted as a whole mesh rooted at y=0. Deciduous
		# clusters are cards centred on individual supporting branches.
		if _mesh(surface).get_aabb().position.y >= 0:
			growth = SurfaceFinish.Growth.SAPLING
	var grain: String = surface.get("grain", "")
	var mask: String = surface.get("mask", "")
	var key: String = (
		style
		+ picture
		+ str(actor)
		+ str(luminous)
		+ grain
		+ str(surface.get("relief", 0))
		+ mask
		+ str(growth)
	)
	if not _materials.has(key):
		var material: ShaderMaterial = ShaderMaterial.new()
		var close_leaves: bool = id == "thickets" and style != "blend"
		var finish: String = (
			"cut" if close_leaves or growth == SurfaceFinish.Growth.SHRUB else style
		)
		if id == "terrain":
			finish = "turf"
		elif id == "grove" and model.begins_with("ground_"):
			finish = "forest_floor"
		if id in ["palace", "citadel"] and finish == "opaque":
			finish = "pearl"
		if actor and id in ["pearllake", "village", "river"]:
			finish = "swimmer_fins" if style == "both" else "swimmer"
		elif actor and id == "grotto":
			finish = "guardian"
		material.shader = _shader(finish, actor, id in ["wood", "canopy"])
		SurfaceFinish.decorate(material, surface)
		if finish in ["turf", "forest_floor"]:
			material.set_shader_parameter("soil", SurfaceFinish.SOIL)
			material.set_shader_parameter("snow_cover", model.ends_with("_winter"))
			material.set_shader_parameter("litter", 1.0 if model.ends_with("_autumn") else 0.18)
		if actor and id in ["people", "neighbours", "farmers"]:
			material.set_shader_parameter("passer_by", true)
		if luminous:
			material.set_shader_parameter("luminous", true)
		if id in ["canopy", "wood"] and style != "blend":
			material.set_shader_parameter("boughs", true)
		if close_leaves:
			material.set_shader_parameter("soft_clip", true)
		if not picture.is_empty():
			var began: int = Time.get_ticks_usec() if LoadTrace.enabled else 0
			var texture: Texture2D = load(FOLDER + picture + ".webp")
			if LoadTrace.enabled:
				LoadTrace.asset(
					"texture", picture, began, texture.get_width() * texture.get_height() * 4
				)
			material.set_shader_parameter("paint", texture)
		if style != "water":
			material.set_shader_parameter("lamp_mask", _mask)
		if growth != SurfaceFinish.Growth.FIXED:
			material.set_shader_parameter("growth", growth)
		_materials[key] = material
	return _materials[key]


func _mesh(surface: Dictionary, portrait: bool = false) -> ArrayMesh:
	var data: Dictionary = surface.arrays
	var key: String = str(data)
	if _meshes.has(key):
		return _meshes[key]
	var began: int = Time.get_ticks_usec() if LoadTrace.enabled else 0
	var arrays: Array = []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = block(data.vertices).to_vector3_array()
	arrays[Mesh.ARRAY_NORMAL] = block(data.normals).to_vector3_array()
	arrays[Mesh.ARRAY_COLOR] = block(data.colors).to_color_array()
	arrays[Mesh.ARRAY_TEX_UV2] = block(data.finish).to_vector2_array()
	var mobile_id: String = str(data.vertices) + "." + str(data.indices)
	var levels: Dictionary = {}
	if _phone and _phone._ranges.has(mobile_id):
		var reduced: PackedInt32Array = _phone.block(mobile_id).to_int32_array()
		if portrait:
			var near_limit: float = KEEPER_ERROR if id == "centaurs" else FACE_ERROR
			var nearby_id: String = mobile_id + ".face"
			if _phone._ranges.has(nearby_id):
				levels[near_limit] = _phone.block(nearby_id).to_int32_array()
				levels[CROWD_ERROR] = reduced
			else:
				levels[near_limit] = reduced
			arrays[Mesh.ARRAY_INDEX] = block(data.indices).to_int32_array()
		else:
			arrays[Mesh.ARRAY_INDEX] = reduced
	else:
		arrays[Mesh.ARRAY_INDEX] = block(data.indices).to_int32_array()
	if data.has("uv"):
		arrays[Mesh.ARRAY_TEX_UV] = block(data.uv).to_vector2_array()
	var flags: int = 0
	if data.has("bones"):
		var indices: PackedInt32Array = block(data.bones).to_int32_array()
		if gpu_skin:
			arrays[Mesh.ARRAY_CUSTOM0] = PackedFloat32Array(Array(indices))
			arrays[Mesh.ARRAY_CUSTOM1] = block(data.weights).to_float32_array()
			flags = Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT
			flags |= Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM1_SHIFT
		else:
			arrays[Mesh.ARRAY_BONES] = indices
			arrays[Mesh.ARRAY_WEIGHTS] = block(data.weights).to_float32_array()
	if data.has("radiance"):
		arrays[Mesh.ARRAY_CUSTOM2] = block(data.radiance)
		flags |= Mesh.ARRAY_CUSTOM_RGBA8_UNORM << Mesh.ARRAY_FORMAT_CUSTOM2_SHIFT
	elif data.has("billboard"):
		arrays[Mesh.ARRAY_CUSTOM2] = block(data.billboard).to_float32_array()
		flags |= Mesh.ARRAY_CUSTOM_RGBA_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM2_SHIFT
	var mesh: ArrayMesh = ArrayMesh.new()
	mesh.add_surface_from_arrays(
		Mesh.PRIMITIVE_TRIANGLES, arrays, [], levels, flags as Mesh.ArrayFormat
	)
	_meshes[key] = mesh
	if LoadTrace.enabled:
		LoadTrace.asset("mesh", id, began)
	return mesh


func _multimesh(surface: Dictionary) -> MultiMesh:
	var stream: String = surface.instances
	var key: String = stream + str(surface.arrays)
	if not _instances.has(key):
		var buffer: PackedFloat32Array = block(stream).to_float32_array()
		var multi: MultiMesh = MultiMesh.new()
		multi.transform_format = MultiMesh.TRANSFORM_3D
		multi.use_colors = true
		multi.mesh = _mesh(surface)
		multi.instance_count = buffer.size() >> 4
		multi.buffer = buffer
		_instances[key] = multi
	return _instances[key]


static func _matrix(values: Array) -> Transform3D:
	var m: PackedFloat32Array = PackedFloat32Array(values)
	var basis: Basis = Basis(
		Vector3(m[0], m[4], m[8]), Vector3(m[1], m[5], m[9]), Vector3(m[2], m[6], m[10])
	)
	if absf(basis.determinant()) < 0.000001:
		basis = Basis.IDENTITY
	return Transform3D(basis, Vector3(m[3], m[7], m[11]))


func _bones(data: Dictionary) -> Skeleton3D:
	var rig: Skeleton3D = PosePalette.new() if gpu_skin else Skeleton3D.new()
	var names: Array = data.names
	var torso: int = -1
	var proportions: Vector3 = Vector3.ONE
	for i: int in range(names.size()):
		var bone_name: String = names[i]
		var parent_index: int = data.parents[i]
		var matrix: Array = data.transforms[i]
		var rest: Transform3D = _matrix(matrix)
		if id == "centaurs" and bone_name == "chest":
			# The source binds the skin before sizing the upper body.
			# Including this scale in the inverse bind matrix would move
			# the eyelid pivot about 14 cm above the eyes during a blink.
			torso = i
			proportions = rest.basis.get_scale()
			rest.basis = rest.basis.orthonormalized()
		rig.add_bone(bone_name)
		rig.set_bone_parent(i, parent_index)
		rig.set_bone_rest(i, rest)
	rig.reset_bone_poses()
	if torso >= 0:
		rig.set_bone_pose_scale(torso, proportions)
	return rig


func texture_of(model: String) -> Texture2D:
	var surface: Dictionary = objects[model].surfaces[0]
	var began: int = Time.get_ticks_usec() if LoadTrace.streaming else 0
	var texture: Texture2D = load(FOLDER + str(surface.picture) + ".webp")
	if LoadTrace.streaming:
		LoadTrace.asset(
			"texture", str(surface.picture), began, texture.get_width() * texture.get_height() * 4
		)
	return texture


func _portrait_model(description: Dictionary) -> bool:
	if not _phone or description.skeleton == null:
		return false
	var names: Array = description.skeleton.names
	# Match nearbyActor in the phone index builder. Seahorses blink with
	# two separate joints, and some actors never speak.
	return "head" in names and ("eyes" in names or "eye_0" in names)


## Return the first surface still to upload. A zero result means this
## layer is ready, including a model that intentionally has no mesh.
func prepare(model: String, first: int, deadline: int) -> int:
	if not objects.has(model):
		return 0
	var description: Dictionary = objects[model]
	var portrait: bool = _portrait_model(description)
	var surfaces: Array = description.surfaces
	for index: int in range(first, surfaces.size()):
		var surface: Dictionary = surfaces[index]
		if surface.has("instances"):
			_multimesh(surface)
		else:
			_mesh(surface, portrait)
		_material(surface, description.skeleton != null, model)
		if index + 1 < surfaces.size() and Time.get_ticks_usec() >= deadline:
			return index + 1
	return 0


func make(model: String) -> Node3D:
	if not objects.has(model):
		push_error("Нет модели %s/%s" % [id, model])
		return Node3D.new()
	var description: Dictionary = objects[model]
	var portrait: bool = _portrait_model(description)
	var root: Node3D
	var skin: Skin
	var palette: PosePalette
	if description.skeleton != null:
		var joints: Dictionary = description.skeleton
		var rig: Skeleton3D = _bones(joints)
		if gpu_skin:
			palette = rig as PosePalette
			palette.prepare()
		else:
			skin = rig.create_skin_from_rest_transforms()
		root = rig
	else:
		root = Node3D.new()
	root.name = model
	root.set_meta("archive", self)
	for surface: Dictionary in description.surfaces:
		var part: GeometryInstance3D
		if surface.has("instances"):
			var repeated: MultiMeshInstance3D = MultiMeshInstance3D.new()
			repeated.multimesh = _multimesh(surface)
			part = repeated
		else:
			var single: MeshInstance3D = MeshInstance3D.new()
			single.mesh = _mesh(surface, portrait)
			if skin:
				single.skin = skin
				single.skeleton = NodePath("..")
			part = single
		var material: ShaderMaterial = _material(surface, description.skeleton != null, model)
		if palette:
			material = material.duplicate() as ShaderMaterial
			material.set_shader_parameter("matrices", palette.matrices)
			part.extra_cull_margin = 1.2
		part.material_override = material
		SurfaceFinish.attach(root, part, surface)
		if surface.style in ["wood", "ice", "water"]:
			part.layers = PlanarReflection.POLISHED
			part.material_override = material.duplicate()
		elif description.skeleton != null or id in ["magic", "stars", "bells", "hall"]:
			part.layers = PlanarReflection.INTERIOR
		elif id not in ["terrain", "verge", "gardens"]:
			part.layers = PlanarReflection.OUTDOOR
		if surface.style in ["halo", "blend", "add"] or id in ["verge", "gardens", "hills"]:
			part.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		if id == "verge":
			part.visibility_range_end = (
				118.0 if model.begins_with("flowers") or model == "holly" else 450.0
			)
			part.visibility_range_end_margin = 9.0
		elif id == "hills" and model != "horizon":
			part.visibility_range_end = 252.0
			part.visibility_range_end_margin = 18.0
		if PhoneGraphics.enabled:
			if id == "lake" and part.layers == PlanarReflection.POLISHED:
				part.layers = PhoneGraphics.LAKE
			elif id in ["terrain", "hills", "verge", "gardens", "thickets", "lake"]:
				part.layers = PhoneGraphics.DISTANT_LAND
			if id in ["halls", "passages", "secret"]:
				part.visibility_range_end = 42
			elif id in ["people", "neighbours", "farmers"]:
				part.visibility_range_end = 32
		root.add_child(part)
	return root


## A single animated batch using a template surface from this pack.
## The per-instance matrices remain local to the node that owns the effect.
func batch(model: String, count: int, parent: Node3D) -> MultiMeshInstance3D:
	var description: Dictionary = objects[model]
	var surfaces: Array = description.surfaces
	assert(surfaces.size() == 1, "Для пакета нужен один материал")
	var surface: Dictionary = surfaces[0]
	var cloud: MultiMeshInstance3D = MultiMeshInstance3D.new()
	cloud.name = model
	cloud.multimesh = MultiMesh.new()
	cloud.multimesh.transform_format = MultiMesh.TRANSFORM_3D
	cloud.multimesh.use_colors = true
	cloud.multimesh.mesh = _mesh(surface)
	cloud.material_override = _material(surface, false, model)
	cloud.multimesh.instance_count = count
	for i: int in range(count):
		cloud.multimesh.set_instance_color(i, Color.WHITE)
	cloud.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(cloud)
	return cloud
