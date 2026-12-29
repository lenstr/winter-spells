extends SceneTree

var failures: int = 0
var outfits: int = 0
var materials: int = 0
var weave: String = ""


func _initialize() -> void:
	_run.call_deferred()


func _assert(ok: bool, what: String) -> void:
	if not ok:
		print("FAIL ", what)
		failures += 1


func _run() -> void:
	for id: String in ["hero0", "hero1", "hero2", "people", "neighbours", "farmers"]:
		_inspect(id)
	_shared_dress()
	_assert(outfits == 376, "seasonal rig count")
	print("Wardrobe ", outfits, " rigs, ", materials, " material groups, failures ", failures)
	quit(1 if failures else 0)


func _inspect(id: String) -> void:
	var archive: ArtPack = ArtPack.get_pack(id)
	var style: String = "costume" if id.begins_with("hero") else "uniform"
	for key: String in archive.objects:
		var record: Dictionary = archive.objects[key]
		var names: Array = record.skeleton.names
		for bone: String in ["head", "eyes", "leg_0_ankle", "leg_1_ankle"]:
			_assert(bone in names, id + "/" + key + " " + bone)
		if style == "costume":
			_assert("arm_1_tip" in names and "cape" in names, id + "/" + key + " wand and cloak")
		else:
			_assert("mouth" in names, id + "/" + key + " speaking mouth")
		var group: Array = record.surfaces
		for portion: Dictionary in group:
			materials += 1
			var picture: String = portion.picture
			var arrays: Dictionary = portion.arrays
			if weave.is_empty():
				weave = picture
			_assert(
				str(portion.style) == style and not picture.is_empty() and picture == weave,
				id + "/" + key + " weave"
			)
			_assert(arrays.has("uv"), id + "/" + key + " texture coordinates")
		outfits += 1


func _shared_dress() -> void:
	var left: SchoolActor = SchoolActor.new()
	var right: SchoolActor = SchoolActor.new()
	root.add_child(left)
	root.add_child(right)
	var first: Progress = Progress.new(0)
	var second: Progress = Progress.new(1)
	first.profile = HeroProfile.fresh(0)
	second.profile = HeroProfile.fresh(1)
	second.profile.robe = first.profile.robe
	for season: String in School.SEASONS:
		left.outfit(first, season)
		right.outfit(second, season)
		var a: MeshInstance3D = left.rig.get_child(0) as MeshInstance3D
		var b: MeshInstance3D = right.rig.get_child(0) as MeshInstance3D
		_assert(a.mesh == b.mesh and left.rig != right.rig, "shared geometry with separate rigs")
		_assert(
			left.coat != right.coat and left.coat.shader == right.coat.shader,
			"one program, two costumes"
		)
		var dye: Color = right.coat.get_shader_parameter("hair")
		var before: Vector3 = right.joint(&"arm_1_tip")
		var phase: Vector4 = right.fabric.waves
		left.spell = 0.56
		left.target = Vector3(1.0, 2.1, -3.0)
		left.pace = 1
		for i: int in range(13):
			left.animate(1.0 / 60)
		left.point_wand()
		first.profile.colour = (first.profile.colour + 1) % 6
		left.outfit(first, season)
		var after: Color = right.coat.get_shader_parameter("hair")
		_assert(
			dye.is_equal_approx(after) and right.fabric.waves == phase, "local colour and cloth"
		)
		_assert(
			(
				before.distance_to(left.joint(&"arm_1_tip")) > 0.1
				and before == right.joint(&"arm_1_tip")
			),
			"independent wand"
		)
		_assert(a.mesh == b.mesh, "hair dye does not rebuild the mesh")
	left.free()
	right.free()
