class_name RiverMessenger
extends RefCounted

const LETTER: String = (
	"Приходи к нам в речку. Я доделала зелье. "
	+ "Потом расскажу, как победить злого короля, который выдаёт себя за Нерея."
)
const REACH: float = 3.6

var _stage: Stage
var _model: PostStag
var deer: Node3D
var _goal: Vector2
var _time: float = 0


func _init(stage: Stage) -> void:
	_stage = stage


func _expected() -> bool:
	return (
		_stage.save.river_letter == "arrived"
		and not _stage.depths.active
		and not _stage.flight.active
		and not _stage.assembly
		and not _stage.finale.active
		and not _stage.rail.away()
		and _stage.traveller.swimming < 0.1
	)


func near() -> bool:
	return (
		deer != null
		and deer.visible
		and _expected()
		and deer.position.distance_to(_stage.traveller.hero.position) < REACH
	)


func _clear(point: Vector2) -> bool:
	var walker: Traveller = _stage.traveller
	return (
		absf(walker.paths.height(point, walker.secret_mask) - walker.floor_y) < 0.42
		and walker.paths.clear_segment(walker.point, point, walker.secret_mask)
	)


func _place(point: Vector2) -> void:
	deer.position = _stage.traveller.paths.ground(point, _stage.traveller.secret_mask)
	var heading: Vector2 = _stage.traveller.point - point
	deer.rotation.y = atan2(heading.x, heading.y)


## A bed may be right against a wall. Find an open aisle in view and walk
## towards the pupil. Keep the letter until read, even across a reload.
func _approach() -> void:
	var walker: Traveller = _stage.traveller
	for distance: float in [3.2, 2.1, 1.35]:
		for angle: float in [0.48, -0.48, 0.96, -0.96, 1.48, -1.48, 0.0, 2.1, -2.1, PI]:
			var way: Vector2 = Vector2.UP.rotated(angle - walker.yaw)
			var start: Vector2 = walker.point + way * distance
			if not _clear(start):
				continue
			var centre: Vector3 = walker.paths.ground(start, walker.secret_mask) + Vector3.UP
			if not _stage.camera.is_position_in_frustum(centre):
				continue
			_goal = walker.point + way * minf(distance, 1.52)
			_place(start)
			deer.show()
			_stage.notice.emit("Олень принёс письмо. Нажми на него, чтобы прочитать")
			return


func advance(delta: float) -> void:
	if not _expected():
		if deer:
			deer.hide()
		return
	if not deer:
		deer = Node3D.new()
		deer.name = "Почтовый олень"
		_stage.add_child(deer)
		_model = PostStag.new()
		_model.build(deer)
		deer.hide()
	var point: Vector2 = SchoolPaths.flat(deer.position)
	if not deer.visible or not near() or not _clear(point):
		deer.hide()
		_approach()
		if not deer.visible:
			return
		point = SchoolPaths.flat(deer.position)
	_time += delta
	var next: Vector2 = point.move_toward(_goal, delta * 1.45)
	_place(next)
	_model.pose(_time, not next.is_equal_approx(_goal))


func pick(player: PlayerScreen, cursor: Vector2) -> bool:
	if not near():
		return false
	var ray: Vector3 = _stage.camera.project_ray_normal(cursor)
	var relative: Vector3 = deer.position + Vector3.UP * 0.92 - _stage.camera.global_position
	var along: float = relative.dot(ray)
	if along <= 0:
		return false
	var offset: Vector3 = relative - ray * along
	if Vector2(offset.x, offset.z).length() > 0.74 or absf(offset.y) > 1.0:
		return false
	open(player)
	return true


func open(player: PlayerScreen) -> void:
	if _stage.save.river_letter != "arrived":
		return
	if near():
		_stage.effects.burst(deer.position + Vector3.UP, Color("7de9ff"), 19, 0.6, 0.5)
		deer.hide()
	_stage.save.river_letter = "read"
	_stage.context.ledger.store()
	_stage.sound.play("pages")
	player.menu.open("river-letter", "Весточка от Нимфадоры", "Почтовый олень", LETTER)
	player.menu.add("reef-track", "К реке у ферм", "waves", "", true)
	player.menu.add("close", "Закрыть", "right")
