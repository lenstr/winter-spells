class_name HeroMedallion
extends TextureRect

## Render the actual outfit and colours only when they change. Between
## wardrobe edits this is one cached texture, even in split-screen.
const STUDIO: PackedScene = preload("res://game/scenes/mirror.tscn")
var studio: SubViewport
var actor: SchoolActor
var camera: Camera3D
var ink: ShaderMaterial
var _stamp: int = -1
var _remaining: int = 0


func _ready() -> void:
	mouse_filter = MOUSE_FILTER_IGNORE
	expand_mode = EXPAND_IGNORE_SIZE
	studio = STUDIO.instantiate() as SubViewport
	studio.size = Vector2i(168, 168)
	studio.msaa_3d = Viewport.MSAA_2X
	studio.render_target_update_mode = SubViewport.UPDATE_DISABLED
	add_child(studio)
	camera = studio.get_node("Camera")
	actor = SchoolActor.new()
	studio.add_child(actor)
	ink = ShaderMaterial.new()
	ink.shader = preload("res://game/shaders/medallion.gdshader")
	material = ink
	texture = studio.get_texture()
	hide()


func present(area: Rect2, save: Progress) -> void:
	show()
	position = area.position
	size = area.size
	var season: String = School.season(save.day)
	var colour: int = save.profile.colour if save.profile else -1
	var stamp: int = hash([season, save.hero, save.outfit(), colour, save.house])
	if stamp == _stamp:
		return
	_stamp = stamp
	ink.set_shader_parameter("banner", not save.house.is_empty())
	if save.house:
		ink.set_shader_parameter("velvet", Color(str(School.house(save.house).velvet)))
		ink.set_shader_parameter("crest", load("res://assets/crests/" + save.house + ".svg"))
	actor.outfit(save, season)
	actor.rotation.y = 0.11 if save.player else -0.11
	actor.animate(0)
	camera.position = Vector3(0, 1.49, -2.62 if season == "winter" else -2.29)
	camera.look_at(Vector3(0, 1.428, 0))
	# present() can be called from the parent canvas draw notification.
	# In WebGL the new skeleton may miss that frame's visibility pass.
	# Allow the initial visibility pass and two completed draws of
	# the pose, then explicitly stop the studio in both renderers.
	_remaining = 3
	studio.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	if not RenderingServer.frame_post_draw.is_connected(_settle):
		RenderingServer.frame_post_draw.connect(_settle)


func _settle() -> void:
	_remaining -= 1
	if _remaining <= 0:
		RenderingServer.frame_post_draw.disconnect(_settle)
		studio.render_target_update_mode = SubViewport.UPDATE_DISABLED
