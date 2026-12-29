@tool
class_name Pasture
extends WorldPiece

enum Stock { COW, SHEEP }
@export var stock: Stock = Stock.COW:
	set(value):
		stock = value
		redraw_herd()
@export_range(0, 120, 0.05) var preview_time: float = 0.0:
	set(value):
		preview_time = value
		if Engine.is_editor_hint():
			graze(value)
var animals: Array[Grazer] = []
var heads: MultiMesh
var bodies: MultiMesh
var legs: MultiMesh
var shade: MultiMesh
var _display: Node3D
var _queued: bool = false
var _last: float = -10


func _ready() -> void:
	super._ready()
	appearance_changed.connect(_refresh)
	_refresh()


func redraw_herd() -> void:
	if is_inside_tree() and not _queued:
		_queued = true
		_refresh.call_deferred()


func _batch(part: String, count: int) -> MultiMesh:
	var prefix: String = "cow_" if stock == Stock.COW else "sheep_"
	var bundle: MultiMeshInstance3D = pack.batch(prefix + part, count, _display)
	bundle.layers = PlanarReflection.OUTDOOR
	if part != "shadow":
		bundle.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	return bundle.multimesh


func _refresh() -> void:
	_queued = false
	animals.clear()
	if not is_inside_tree() or not art:
		return
	if is_instance_valid(_display):
		_display.hide()
		_display.queue_free()
	for child: Node in get_children():
		if child is Grazer and (child as Grazer).visible:
			animals.append(child as Grazer)
	if not animals:
		return
	_display = Node3D.new()
	art.add_child(_display)
	bodies = _batch("body", animals.size())
	heads = _batch("head", animals.size())
	shade = _batch("shadow", animals.size())
	legs = _batch("leg", animals.size() * 4)
	for i: int in range(animals.size()):
		var tone: Color = animals[i].tint
		bodies.set_instance_color(i, tone)
		heads.set_instance_color(i, tone)
		for j: int in range(4):
			legs.set_instance_color(i * 4 + j, tone)
	graze(preview_time)


func unload_art() -> void:
	animals.clear()
	heads = null
	bodies = null
	legs = null
	shade = null
	_display = null
	super.unload_art()


func update(seconds: float, eye: Vector3) -> void:
	if animals.is_empty() or not is_visible_in_tree():
		return
	var distance: float = eye.distance_squared_to(global_position)
	var interval: float = 0.14 if distance > 125 * 125 else 0.045 if distance > 54 * 54 else 0.0
	if seconds - _last >= interval:
		graze(seconds)


static func _ease(value: float, from: float, to: float) -> float:
	var f: float = clampf((value - from) / (to - from), 0, 1)
	return f * f * f * (f * (f * 6 - 15) + 10)


func graze(seconds: float) -> void:
	_last = seconds
	var cow: bool = stock == Stock.COW
	for index: int in range(animals.size()):
		var animal: Grazer = animals[index]
		if not is_instance_valid(animal):
			continue
		var cycle: float = seconds / animal.period + animal.phase
		var beat: float = fposmod(cycle, 1)
		var walk: float = _ease(beat, 0.04, 0.17) * (1 - _ease(beat, 0.39, 0.53))
		var progress: float = floorf(cycle) + _ease(beat, 0.08, 0.49)
		var angle: float = animal.angle + progress * 1.61
		var sway: float = animal.phase + seconds * 2.39
		var stride: float = progress * TAU * 1.72
		var frame: Transform3D = Transform3D(
			Basis(Vector3.UP, -angle).scaled(Vector3.ONE * animal.stature),
			Vector3(cos(angle), 0, sin(angle)) * animal.radius
		)
		frame = animal.transform * frame
		var patch: Vector3 = Vector3(4.7, 6.6, 1) if cow else Vector3(4.22, 5.8, 1)
		var horizontal: Basis = Basis(Vector3.RIGHT, -PI * 0.5) * Basis.from_scale(patch)
		shade.set_instance_transform(
			index, frame * Transform3D(horizontal, Vector3(0, 0.061, 0.16))
		)
		var lift: float = 0.022 * sin(sway) + walk * 0.041 * absf(sin(stride))
		var breathing: Vector3 = Vector3(1, 1 + 0.014 * sin(sway * 0.7), 1)
		var pose: Basis = Basis(Vector3.BACK, 0.02 * sin(sway + walk)) * Basis.from_scale(breathing)
		bodies.set_instance_transform(index, frame * Transform3D(pose, Vector3.UP * lift))
		var bite: float = 1 - maxf(walk, _ease(sin(0.79 * seconds + animal.angle), 0.46, 0.95))
		var pitch: float = (0.999 if cow else 0.893) * bite + 0.046 * sin(sway * 1.67)
		var look: Vector3 = Vector3(pitch, 0.18 * sin(sway * 0.52), 0.077 * sin(sway * 0.82))
		var neck: Vector3 = Vector3(0, (1.449 if cow else 1.074) + lift, 0.878 if cow else 0.675)
		var head: Basis = Basis.from_euler(look).scaled(Vector3.ONE * (1.0 if cow else 0.78))
		heads.set_instance_transform(index, frame * Transform3D(head, neck))
		_step(index, frame, stride, walk, cow)


func _step(index: int, frame: Transform3D, stride: float, walk: float, cow: bool) -> void:
	var height: float = 0.92 if cow else 0.733
	for leg: int in range(4):
		var phase_now: float = stride + leg * PI * 0.5
		var swing: float = walk * sin(phase_now) * 0.246
		var joint: Vector3 = Vector3(
			(1 if leg % 2 else -1) * (0.456 if cow else 0.405),
			height + (0.023 + maxf(0, cos(phase_now)) * 0.084) * walk,
			(1 if leg >= 2 else -1) * (0.79 if cow else 0.617)
		)
		var pose: Basis = (
			Basis(Vector3.RIGHT, swing) * Basis.from_scale(Vector3(1, height / 0.92, 1))
		)
		legs.set_instance_transform(index * 4 + leg, frame * Transform3D(pose, joint))
