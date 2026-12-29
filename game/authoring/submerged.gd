@tool
class_name Submerged
extends Node3D

## A camera override keeps the other player's sky untouched.
@export var water: Environment:
	set(value):
		water = value
		if preview:
			preview.environment = water

var preview: WorldEnvironment
var _shadow_sources: Array[DirectionalLight3D] = []
var _glow: bool


func _ready() -> void:
	if Engine.is_editor_hint():
		preview = WorldEnvironment.new()
		preview.name = "Подводный свет"
		preview.environment = water
		add_child(preview)
	elif PhoneGraphics.enabled:
		# The other half of a split screen may be using a different preset.
		water = water.duplicate() as Environment
		_glow = water.glow_enabled
		for node: Node in get_children():
			if node is DirectionalLight3D and (node as DirectionalLight3D).shadow_enabled:
				_shadow_sources.append(node as DirectionalLight3D)


func quality(economy: bool) -> float:
	var far: float = 108.0
	if not PhoneGraphics.enabled:
		return far
	for light: DirectionalLight3D in _shadow_sources:
		light.shadow_enabled = not economy
	# Keep the same post-processing path as the surface. Switching it off
	# on descent can leave the MSAA viewport showing only the last veil.
	water.glow_enabled = _glow and (not economy or PhoneGraphics.detailed)
	if PhoneGraphics.detailed:
		# The un-fogged water shell extends 94 m from the centre. Allow
		# for a camera beyond the swimming boundary on the opposite side.
		return 144.0
	if (
		economy
		and water.fog_enabled
		and water.fog_mode == Environment.FOG_MODE_DEPTH
		and water.fog_density >= 0.999
	):
		far = minf(far, water.fog_depth_end + 1.0)
	return far
