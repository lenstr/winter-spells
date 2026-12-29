@tool
class_name TrialRoom
extends SchoolSector

## Отражение в первой панели при открытии самой комнаты в 3D-редакторе.
@export var preview_reflection: bool = true
## Свет окон на сводах. Огонь светильников настраивается на самих узлах.
@export_range(0.0, 1.0, 0.01) var window_light: float = 0.77
var moving: Array[EnchantedProp] = []
var targets: Array[EnchantedProp] = []
var _mirror: PlanarReflection
var _next_update: float = 0


func _ready() -> void:
	scan_props(self)
	targets.sort_custom(_by_index)
	set_process(Engine.is_editor_hint())


func _process(delta: float) -> void:
	if not Engine.is_editor_hint() or not Engine.has_singleton("EditorInterface"):
		return
	_next_update -= delta
	if _next_update > 0:
		return
	_next_update = 0.06
	if not preview_reflection or get_tree().edited_scene_root != self or not is_visible_in_tree():
		if _mirror:
			_mirror.invalidate()
		return
	var editor: Object = Engine.get_singleton("EditorInterface")
	var panel: SubViewport = editor.call("get_editor_viewport_3d", 0)
	if not panel or not panel.get_camera_3d():
		return
	if not _mirror:
		_mirror = PlanarReflection.new()
		add_child(_mirror, false, Node.INTERNAL_MODE_BACK)
	# The panel may have gained or lost a piece since the last redraw.
	_mirror.invalidate()
	reflect(_mirror, panel.get_camera_3d(), false)


func reflect(mirror: PlanarReflection, camera: Camera3D, economy: bool) -> void:
	# The parquet carries the inlay. The room origin is independent of
	# the level of this surface, e.g. if the floor is on a raised dais.
	for child: Node in get_children():
		if child is VarnishedSurface and (child as VarnishedSurface).visible:
			var floor_panel: VarnishedSurface = child
			mirror.draw_view(camera, self, 1.0, economy, false, floor_panel.global_position.y)
			return
	mirror.invalidate()


func scan_props(parent: Node) -> void:
	for node: Node in parent.get_children():
		if node is EnchantedProp:
			var prop: EnchantedProp = node
			moving.append(prop)
			if (
				prop.motion
				in [EnchantedProp.Motion.BELL, EnchantedProp.Motion.MOON, EnchantedProp.Motion.BOOK]
			):
				targets.append(prop)
		elif not node.has_meta("archive"):
			scan_props(node)


static func _by_index(a: EnchantedProp, b: EnchantedProp) -> bool:
	return a.index < b.index


func animate(time: float, delta: float, trial: ClockTrial) -> void:
	if visible:
		for prop: EnchantedProp in moving:
			prop.motion_at(time, delta, trial)


func consider(aim: WandAim, trial: ClockTrial) -> void:
	for slot: int in range(targets.size()):
		var prop: EnchantedProp = targets[slot]
		if not prop.body.is_visible_in_tree() or (trial and trial.books.has(prop.index)):
			continue
		aim.offer(WandAim.Target.PROP, slot, prop.aim(), prop.radius)


func pick(camera: Camera3D, at: Vector2, assist: bool, trial: ClockTrial) -> EnchantedProp:
	var aim: WandAim = WandAim.new(camera, at, assist)
	consider(aim, trial)
	return targets[aim.index] if aim.has_target() else null
