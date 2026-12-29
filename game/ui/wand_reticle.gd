class_name WandReticle
extends RefCounted

## The mouse position belongs to one screen only. Re-evaluate the target
## while a book flies or a firefly turns, even when the pointer is still.
const FORGET: Vector2 = Vector2.INF
var _star: PackedVector2Array = PackedVector2Array(
	[
		Vector2(0, -50),
		Vector2(2, -44),
		Vector2(6, -42),
		Vector2(2, -40),
		Vector2(0, -34),
		Vector2(-2, -40),
		Vector2(-6, -42),
		Vector2(-2, -44)
	]
)
var _outline: PackedVector2Array = _star + PackedVector2Array([_star[0]])
var cursor: Vector2 = FORGET
var target: WandAim
var _age: float = 0


func forget() -> void:
	cursor = FORGET
	_clear()


func _clear() -> void:
	if target:
		target = null
		Input.set_default_cursor_shape(Input.CURSOR_ARROW)


func update(page: GameOverlay, delta: float) -> void:
	if not cursor.is_finite():
		return
	var world: Stage = page.stage
	var trial: ClockTrial = world.clock.current
	var blocked: bool = trial and (trial.lifted or trial.demonstration > 0 or trial.finished)
	if blocked or page.action_at(cursor) or world.traveller.destination or not world.can_aim():
		_clear()
		return
	var frame: Vector2 = world.camera.get_viewport().get_visible_rect().size
	var hit: WandAim = world.pick(cursor * frame / page.size, false)
	if not hit.has_target():
		_clear()
		return
	if not target or target.kind != hit.kind or target.index != hit.index:
		_age = 0.0
		Input.set_default_cursor_shape(Input.CURSOR_CROSS)
	target = hit
	_age += delta


func paint(page: GameOverlay) -> void:
	if not target:
		return
	var enter: float = exp(-23.0 * _age)
	var extent: float = (
		clampf(target.size / target.pixel_scale / 39.0, 0.61, 1.95) * (1 + 0.29 * enter)
	)
	var at: Vector2 = target.center * page.size / target.viewport
	var alpha: float = 1.0 - 0.64 * enter
	var edge: Color = Color("281331", alpha * 0.82)
	var glow: Color = Color("ffe5a7", alpha)
	for i: int in range(4):
		var angle: float = i * PI / 2 + deg_to_rad(24 * enter)
		page.draw_set_transform(at, angle, Vector2.ONE * extent)
		for sign_value: float in [-1.0, 1.0]:
			var start: float = -PI * 0.5 + 0.163 * sign_value
			var end: float = -PI * 0.5 + 0.497 * sign_value
			page.draw_arc(Vector2.ZERO, 43, start, end, 12, edge, 4.0, true)
			page.draw_arc(Vector2.ZERO, 43, start, end, 12, glow, 1.85, true)
		page.draw_colored_polygon(_star, Color("ffffdf", alpha))
		page.draw_polyline(_outline, Color("a75618", alpha), 0.87, true)
	page.draw_set_transform(Vector2.ZERO)
