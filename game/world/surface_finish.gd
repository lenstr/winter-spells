@tool
class_name SurfaceFinish
extends RefCounted

## Features are selected once when the ArrayMesh enters the material cache.
## Only the marked surfaces sample height, cut-out masks or glitter.
const NOISE: Texture2D = preload("res://assets/effects/grain.webp")
const SOIL: Texture2D = preload("res://assets/effects/soil.webp")

enum Growth { FIXED, TUFT, PATCH, BOUGH, TREE, SHRUB, SAPLING }


static func growth(archive: String, surface: Dictionary, model: String) -> Growth:
	var style: String = surface.style
	if archive == "farmplants" and (model.begins_with("apple_") or model.begins_with("hedge_")):
		# Blossom and fruit have their own opaque surfaces on the same trunk.
		return Growth.SHRUB
	if archive == "thickets" and style != "blend":
		return Growth.TREE
	if style != "cut":
		return Growth.FIXED
	var instanced: bool = surface.has("instances")
	match archive:
		"verge", "gardens", "lawns", "hillroad":
			return Growth.TUFT if instanced else Growth.PATCH
		"wood":
			return Growth.TREE
		"canopy", "hills":
			return Growth.BOUGH if instanced else Growth.TREE
		"farmplants":
			return Growth.TUFT if instanced else Growth.SHRUB
	return Growth.FIXED


static func decorate(material: ShaderMaterial, surface: Dictionary) -> void:
	if surface.style == "ice":
		material.set_shader_parameter("frost_grain", NOISE)
	var mask: String = surface.get("mask", "")
	if not mask.is_empty():
		var ink: Texture2D = load("res://assets/art/" + mask + ".webp")
		material.set_shader_parameter("cut_pattern", true)
		material.set_shader_parameter("pattern", ink)
	if surface.has("relief") and surface.style != "ice":
		var depth: float = surface.relief
		material.set_shader_parameter("relief", minf(depth, 0.12))
	var style: String = surface.get("grain", "")
	if style in ["frost", "meadow", "snow", "paving"]:
		material.set_shader_parameter("granular", true)
		material.set_shader_parameter("grit", NOISE)
		material.set_shader_parameter("frozen", style != "meadow")
		material.set_shader_parameter("paving", style == "paving")
	if style == "flag":
		material.set_shader_parameter("pennant", true)
	if style == "felt":
		material.set_shader_parameter("felt", true)
	if style == "felt" or surface.style in ["costume", "uniform"]:
		material.set_shader_parameter("lint", NOISE)


static func attach(root: Node3D, part: GeometryInstance3D, entry: Dictionary) -> void:
	if entry.style == "halo":
		part.extra_cull_margin = maxf(part.extra_cull_margin, 5.5)
	var grain: String = entry.get("grain", "")
	if grain not in ["snow", "paving"]:
		return
	# These parts can share meshes across two seasons. Visibility and
	# paving tint belong to the placed object, never to its library.
	if grain == "paving":
		part.material_override = part.material_override.duplicate()
	root.set_meta("seasons", true)
	part.set_meta("season_surface", grain)


static func season(root: Node3D, index: int) -> void:
	if not root or not root.has_meta("seasons"):
		return
	for node: Node in root.get_children():
		if not node.has_meta("season_surface"):
			continue
		var part: GeometryInstance3D = node as GeometryInstance3D
		if part.get_meta("season_surface") == "snow":
			part.visible = index == 1
		else:
			var paint: ShaderMaterial = part.material_override as ShaderMaterial
			paint.set_shader_parameter("frozen", index == 1)
