class_name Grandstand
extends RefCounted

## Each player occupies a different place even if both wear the same crest.
## A spectator can start or join a fixture, but never claims a rider or a win.
const LIFT_TIME: float = 0.94
var bank: SpectatorBank
var fixture: CupMatch
var seated: bool:
	get:
		return bank != null

var _stage: Stage
var _walker: Traveller
var _banks: Array[SpectatorBank] = []
var _slot: int
var _age: float = 0
var _depart: Transform3D
var _pet_start: Transform3D
var _camera_start: Transform3D
var _home_yaw: float = 0
var _foot: Vector2
var _cheer: float = 0.0
var _previous_score: int = 0


func _init(stage: Stage, stadium: BroomStadium) -> void:
	_stage = stage
	_walker = stage.traveller
	_slot = stage.save.player
	if stadium:
		for node: Node in stadium.find_children("*", "", true, false):
			if node is SpectatorBank:
				_banks.append(node as SpectatorBank)


func home() -> SpectatorBank:
	for terrace: SpectatorBank in _banks:
		if School.HOUSES[terrace.faculty] == _stage.save.house:
			return terrace
	return null


func nearby() -> SpectatorBank:
	if (
		seated
		or _stage.flight.active
		or _stage.rail.away()
		or _stage.depths.active
		or _walker.air_time > 0
		or _stage.flight.returning > 0
		or _stage.cup.playing
	):
		return null
	for terrace: SpectatorBank in _banks:
		var local: Vector3 = terrace.to_local(_walker.hero.global_position)
		if absf(local.x) <= 6.1 and local.z >= 2.85 and local.z <= 6.65 and absf(local.y) < 1:
			return terrace
	return null


func hint() -> String:
	if seated:
		return "Встать с трибуны"
	var terrace: SpectatorBank = nearby()
	if not terrace:
		return ""
	if not _stage.save.house:
		return "Чья трибуна?"
	if terrace != home():
		return "К своей трибуне"
	return "Сесть · " + str(School.house(_stage.save.house).name)


func directions(player: PlayerScreen) -> void:
	var own: SpectatorBank = home()
	if not own:
		player.ui.toast("Сначала выбери факультет на распределении")
		return
	var approach: Vector3 = own.approach
	approach.x += -0.75 if _slot == 0 else 0.75
	var at: Vector3 = own.to_global(approach)
	var title: String = "Трибуна · " + str(School.house(_stage.save.house).name)
	player.go_to("grandstand", title, {"x": at.x, "z": at.z, "angle": own.global_rotation.y})


func use(player: PlayerScreen) -> bool:
	if seated:
		stand()
		_stage.sound.play("lift", 0.36, 0.86)
		return true
	var terrace: SpectatorBank = nearby()
	if not terrace:
		return false
	if terrace != home():
		var title: String = str(School.house(School.HOUSES[terrace.faculty]).name)
		directions(player)
		if _stage.save.house:
			player.ui.toast("Здесь болеет «%s». Стрелка ведёт к твоему гербу." % title)
		return true
	bank = terrace
	_foot = _walker.point
	_age = 0
	_cheer = 0
	_depart = _walker.hero.global_transform
	_pet_start = _walker.pet.global_transform
	_camera_start = _walker.camera.global_transform
	_walker.restore()
	_walker.cancel()
	_walker.controls.clear()
	_walker.velocity = Vector2.ZERO
	_walker.hero.target = Vector3.INF
	_walker.hero.pace = 0
	_walker.pet.pace = 0
	_walker.location = "Трибуна · " + str(School.house(_stage.save.house).name)
	var field: Vector3 = _stage.cup.stadium.global_position
	var seat: Vector3 = bank.to_global(bank.seat(_slot))
	_home_yaw = atan2(seat.x - field.x, seat.z - field.z)
	_walker.yaw = _home_yaw
	_walker.tilt = -0.18
	_stage.sound.play("lift", 0.52, 1.18)
	_stage.effects.burst(_walker.hero.global_position + Vector3.UP, Color("ffd97a"), 18, 0.73, 0.5)
	player.ui.toast("", 0)
	return true


func watch(game: CupMatch) -> void:
	if fixture:
		fixture.viewers[_slot] = false
		fixture.running[_slot] = false
	fixture = game
	fixture.viewers[_slot] = true
	_previous_score = fixture.score[0] + fixture.score[1]


func stand() -> void:
	if not seated:
		return
	if fixture:
		fixture.viewers[_slot] = false
		fixture.running[_slot] = false
		var schedule: Dictionary = _stage.context.fixtures
		if fixture.empty() and schedule.get(fixture.day) == fixture:
			schedule.erase(fixture.day)
		fixture = null
	_walker.hero.greet = 0
	_walker.controls.clear()
	_walker.place(_foot, bank.global_rotation.y + PI)
	bank = null


func cheer() -> void:
	if not seated or _cheer > 0.25 or _age < LIFT_TIME:
		return
	_cheer = 1.0
	_stage.sound.play("star", 0.48, 1.07)
	_stage.effects.burst(
		_walker.hero.global_position + Vector3.UP * 1.75, Color("ffce61"), 16, 0.72, 0.45
	)


func advance(delta: float) -> void:
	_age += delta
	if fixture:
		var score: int = fixture.score[0] + fixture.score[1]
		if score != _previous_score:
			_previous_score = score
			cheer()
	_cheer = maxf(0, _cheer - delta)
	var height: float = smoothstep(0, LIFT_TIME, _age)
	var cushion: Vector3 = bank.seat(_slot)
	var target: Vector3 = bank.to_global(cushion - Vector3.UP * 0.53)
	var pet_at: Vector3 = bank.to_global(Vector3(cushion.x * 0.24, cushion.y - 0.36, cushion.z))
	# Arc over the front rail and the crowd before settling onto the cushion.
	var arc: Vector3 = Vector3.UP * (sin(PI * height) * 2.95)
	var hero: SchoolActor = _walker.hero
	hero.global_position = _depart.origin.lerp(target, height) + arc
	hero.rotation.y = lerp_angle(_depart.basis.get_euler().y, _home_yaw, height)
	hero.seated = smoothstep(0.52, 1.0, height)
	hero.greet = sin(PI * _cheer)
	hero.animate(delta)
	var pet: SchoolActor = _walker.pet
	pet.global_position = _pet_start.origin.lerp(pet_at, height) + arc
	pet.rotation.y = lerp_angle(_pet_start.basis.get_euler().y, _home_yaw, height)
	pet.animate(delta)
	_walker.point = SchoolPaths.flat(hero.global_position)
	_walker.floor_y = hero.global_position.y
	_watch_camera(delta, height)


func _watch_camera(delta: float, height: float) -> void:
	var camera: Camera3D = _walker.camera
	if _age < LIFT_TIME:
		# Keep the arrival shot on the field side of the stands.
		camera.global_transform = _camera_start
		var high: Vector3 = bank.to_global(Vector3(0, 4.7, 9.5))
		camera.global_position = _camera_start.origin.lerp(high, height)
		var focus: Vector3 = _walker.hero.global_position + Vector3.UP * 0.95
		var view: Vector3 = camera.global_position.direction_to(focus)
		if view.length_squared() > 0 and absf(view.y) < 0.999:
			var facing: Basis = Basis.looking_at(view)
			camera.global_basis = _camera_start.basis.slerp(facing, smoothstep(0, 0.34, _age))
		return
	var controls: Controls = _walker.controls
	var pan: Vector2 = (controls.look() + controls.movement()).limit_length()
	_walker.yaw -= pan.x * delta * 1.42
	_walker.tilt = clampf(_walker.tilt - pan.y * delta, -0.33, 0.52)
	var yaw_delta: float = clampf(angle_difference(_home_yaw, _walker.yaw), -1.05, 1.05)
	_walker.yaw = _home_yaw + yaw_delta
	var pivot: Vector3 = bank.to_global(bank.seat(_slot))
	var offset: Vector3 = bank.camera_offset
	if _slot == 0:
		offset.x *= -1
	camera.global_position = pivot + offset.rotated(Vector3.UP, _home_yaw)
	camera.global_rotation = Vector3(_walker.tilt, _walker.yaw, 0)
	camera.fov = maxf(69, _walker.field_of_view())
