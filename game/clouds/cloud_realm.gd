class_name CloudRealm
extends Node3D

const KING: int = 10
const EXIT: int = 11
const TITLE: String = "Воздушный замок"
const ENTRY: Vector2 = Vector2(0, 17.8)
const AIR: float = Pilot.CEILING - 1
const LANDING_TIME: float = 2.1
var active: bool = false
var court: CloudCourt
var _sea: CloudSea
var _world: Stage
var _seen: bool = false
var _land: float = 0
var _duration: float
var _arc: float
var _approach: Vector3
var _moor: Transform3D
var _approach_camera: Transform3D
var _start_yaw: float
var _last_secret: int
var _target: int = -1


func _init(world: Stage) -> void:
	_world = world


static func invitation(player: PlayerScreen) -> void:
	if not player.save.reunited:
		return
	var menu: SchoolMenu = player.menu
	var word: String = "должен" if player.save.hero == 1 else "должна"
	var story: String = (
		"Ты %s взлететь на грифоне высоко-высоко, до самых облаков. " % word
		+ "На высоте 720 метров ты увидишь Воздушный замок! Там живут целая стая грифонов и Воздушный король. "
		+ "Погуляй по королевству, поговори с ним. Решишь его загадки — научишься новым заклинаниям."
	)
	menu.open("cloud-letter", "Эмма", "Секрет под облаками", story)
	menu.conversation = player.world.in_dialogue()
	if not player.world.flight.active:
		if player.save.knows("griffin"):
			menu.add("griffin", "Позвать грифона", "wing", "Для взлёта выйди на простор")
		else:
			var first: String = "griffin" if player.save.knows("broom") else "broom"
			menu.add("wind/" + first, "На урок полётов", "wing")
	menu.add("close", "До встречи!", "heart")


func caption() -> String:
	return "Знаки · %d из 6" % _world.save.cloud_seals.size()


func can_dock() -> bool:
	var pilot: Pilot = _world.flight
	return (
		_seen and _world.save.reunited and pilot.active and pilot.at.y >= AIR
		and not pilot.broom and not pilot.eagle and not pilot.landing.is_finite()
		and not pilot.race.active and pilot.voyage < -1 and not _world.airschool.active
	)


func in_transit() -> bool:
	return _land > 0


func _summon() -> void:
	var pilot: Pilot = _world.flight
	if not court:
		court = CloudCourt.new()
		add_child(court)
		court.build()
		for id: int in _world.save.cloud_seals:
			court.palace.light(id, true)
	court.show()
	_seen = true
	_face_rider(pilot)


func _face_rider(pilot: Pilot) -> void:
	court.rotation.y = pilot.yaw
	court.position = pilot.at - court.basis.z * 112
	court.position.y = Pilot.CEILING


func sky(delta: float) -> void:
	var pilot: Pilot = _world.flight
	var height: float = pilot.at.y if pilot.active else 0
	if height > 130:
		if not _sea:
			_sea = CloudSea.new()
			add_child(_sea)
			_sea.build()
		_sea.show()
		_sea.follow(pilot.at, _world.time)
	elif _sea:
		_sea.hide()
	if height < 400 or not _world.save.reunited:
		if _seen:
			court.hide()
			_seen = false
		return
	if not _seen:
		_summon()
	elif height < 540:
		# Follow turns only while the island is still above the field of view.
		_face_rider(pilot)
	# The enchanted island drifts clear of the rider's airspace. Only the
	# griffin's approach takes the rider through the landing arch.
	var offset: Vector2 = SchoolPaths.flat(pilot.at - court.position)
	if offset.length() < 59:
		var push: Vector2 = offset.normalized() * (offset.length() - 59)
		court.position += Vector3(push.x, 0, push.y)
	court.palace.animate(delta)
	if court.king:
		court.advance(_world, delta)
	if height >= AIR and not pilot.landing.is_finite():
		_world.traveller.location = "У Воздушного замка"


func embark() -> void:
	if not can_dock() or in_transit():
		return
	var pilot: Pilot = _world.flight
	_approach = pilot.at
	_moor = court.transform
	var local: Vector3 = court.to_local(_approach)
	_arc = atan2(local.x, local.z)
	_duration = LANDING_TIME + absf(_arc) * 0.94
	_land = _duration
	_start_yaw = pilot.yaw
	_approach_camera = _world.camera.transform
	_world.traveller.controls.clear()
	_world.traveller.cancel()
	_world.sound.play("moonray", 0.83)
	pilot.velocity = Vector2.ZERO
	pilot.speed = 0
	pilot.bank = 0
	pilot.climb = 0


func approach(delta: float) -> void:
	var pilot: Pilot = _world.flight
	_land = maxf(0, _land - delta)
	var t: float = smoothstep(0, 1, 1 - _land / _duration)
	# Swing around the towers outside their radius before lining up with the arch.
	var angle: float = _arc * (1 - smoothstep(0, 0.64, t))
	var out: Vector3 = court.basis.z.rotated(Vector3.UP, angle)
	var distance: float = SchoolPaths.flat(_approach - court.position).length()
	var wide: float = smoothstep(0.1, 1.2, absf(_arc)) * 22
	var turn: float = lerpf(distance, 61, 0.42) + wide
	var radius: float = bezier_interpolate(distance, turn, 55 + wide, 21, t)
	var height: float = bezier_interpolate(_approach.y - court.position.y, 14, 4, 0, t)
	pilot.at = court.position + out * radius + Vector3.UP * height
	pilot.yaw = lerp_angle(_start_yaw, court.rotation.y + _arc, smoothstep(0, 0.34, t)) + angle - _arc
	pilot.lift = 1 - smoothstep(0.82, 1, t)
	pilot._pose(delta)
	var eye: Vector3 = pilot.at + out * 10 + Vector3.UP * 4
	var next := Transform3D(Basis.IDENTITY, eye).looking_at(pilot.at - out * 4 + Vector3.UP * 2)
	_world.camera.transform = _approach_camera.interpolate_with(next, smoothstep(0, 0.34, t))
	court.palace.animate(delta)
	if _land <= 0:
		pilot.at = _approach
		pilot.yaw = _start_yaw
		_arrive()


func _arrive() -> void:
	var walker: Traveller = _world.traveller
	_world.flight.visit_clouds()
	active = true
	_seen = false
	court.transform = Transform3D(Basis.IDENTITY, Vector3.UP * Pilot.CEILING)
	court.populate()
	_last_secret = walker.secret_mask
	walker.paths = court.paths
	walker.place(ENTRY)
	walker.tilt = 0.12
	walker.follow(0)
	_sea.follow(walker.hero.position, _world.time)
	_world.target = -1
	_world.reachable.clear()
	_world.sound.play("star", 0.8)
	_world.effects.burst(walker.hero.position, CloudCourt.GOLD)
	_world.advice.emit("Воздушный замок · У трона тебя ждёт король Филин", 3.4)
	if not _world.save.met_sky_king or SkyRiddles.pending(_world.save):
		_guide(KING)


func depart() -> void:
	if not active:
		return
	var walker: Traveller = _world.traveller
	active = false
	_target = -1
	walker.restore()
	walker.paths = _world.flight.paths
	walker.secret_mask = _last_secret
	_world.flight.depart_clouds()
	_world._returning = 0
	court.transform = _moor
	_seen = true
	_sea.follow(_world.flight.at, _world.time)
	_world.sound.play("lift", 0.82)
	_world.advice.emit("Кнопка грифона вернёт тебя на землю", 3.3)


func walk(delta: float) -> void:
	court.palace.animate(delta)
	court.advance(_world, delta)
	_sea.follow(_world.traveller.hero.position, _world.time)
	var hero: Vector3 = _world.traveller.hero.position
	_target = -1
	var closest: float = 3.75
	for index: int in range(EXIT + 1):
		var distance: float = hero.distance_to(court.to_global(_point(index)))
		if distance < closest:
			_target = index
			closest = distance


func _point(id: int) -> Vector3:
	if id < 6:
		return CloudPalace.SITES[id]
	if id < KING:
		return CloudCourt.ROOSTS[id - 6]
	return CloudCourt.THRONE if id == KING else CloudCourt.GATE


func _title(id: int) -> String:
	if id < 6:
		return SkyRiddles.TITLES[id]
	if id < KING:
		return CloudCourt.NAMES[id - 6]
	return "Воздушный король" if id == KING else "К грифону"


func _guide(id: int) -> void:
	var goal: Vector3 = _point(id)
	var offset: Vector3 = Vector3.BACK
	if id == EXIT:
		offset = Vector3.FORWARD
	elif id < KING:
		offset = Vector3.LEFT * signf(goal.x)
	var at: Vector2 = SchoolPaths.flat(goal + offset * 2.72)
	_world.traveller.guide("cloud-%d" % id, _title(id), at, atan2(offset.x, offset.z))


func hint() -> String:
	if can_dock():
		return "В Воздушный замок"
	if not active or _target < 0:
		return ""
	if _target == KING:
		return "Поговорить с королём"
	if _target == EXIT:
		return "Взлететь на грифоне"
	if _target < 6:
		return _title(_target) if _target not in _world.save.cloud_seals else "Сыграть ноту"
	return "Погладить · " + _title(_target)


func tap(player: PlayerScreen, cursor: Vector2) -> bool:
	if not active or _target < 0:
		return false
	var camera: Camera3D = _world.camera
	var ray: Vector3 = camera.project_ray_normal(cursor)
	var to: Vector3 = court.to_global(_point(_target) + Vector3.UP * 1.5) - camera.global_position
	if to.dot(ray) > 0 and to.cross(ray).length() < 1.7:
		use(player)
		return true
	return false


func use(player: PlayerScreen) -> void:
	if can_dock():
		embark()
		return
	if not active or _target < 0:
		return
	_world.traveller.cancel()
	_world.traveller.controls.clear()
	if _target == EXIT:
		depart()
	elif _target == KING:
		SkyRiddles.king(player)
	elif _target < 6:
		if _target in player.save.cloud_seals:
			var pitch: float = [0.75, 0.84, 0.945, 1.0, 1.122, 1.26][_target]
			player.sound.play("star", 0.82, pitch)
			_world.effects.celebrate(court.to_global(_point(_target) + Vector3.UP * 1.6))
		else:
			SkyRiddles.show(player, _target)
	else:
		_pet(player, _target - 6)


func _pet(player: PlayerScreen, id: int) -> void:
	var bird: SchoolActor = court.flock[id]
	var friends: Array[int] = player.save.sky_friends
	if id not in friends:
		friends.append(id)
		player.context.ledger.store()
	_world.sound.play("star", 0.7, 0.82 + id * 0.17)
	_world.effects.burst(bird.global_position + Vector3.UP * 1.89, CloudCourt.GOLD)
	player.menu.open(
		"cloud-flock", CloudCourt.NAMES[id], "Грифоны · %d из 4" % friends.size(), SkyRiddles.MEMORIES[id]
	)
	if friends.size() == 4:
		player.menu.add("cloud-go/5", "К короне", "crest")
	else:
		for next: int in range(4):
			if next not in friends:
				player.menu.add("cloud-go/%d" % (6 + next), "Найти · " + CloudCourt.NAMES[next], "wing")
				break
	player.menu.add("close", "Погладить", "heart")


func map(menu: SchoolMenu) -> void:
	menu.open("cloud-map", TITLE, caption())
	menu.add("cloud-go/10", "К королю", "crest", "У трона")
	for id: int in range(6):
		var lit: bool = id in _world.save.cloud_seals
		menu.add("cloud-go/%d" % id, _title(id), SkyRiddles.ICONS[id], "", false, lit)
	for id: int in range(4):
		var met: bool = id in _world.save.sky_friends
		menu.add("cloud-go/%d" % (id + 6), CloudCourt.NAMES[id], "wing", "Грифон", false, met)
	menu.add("cloud-go/11", "К южной арке", "ascend", "Вылет из замка")
	menu.add("cloud-leave", "Покинуть замок", "left", "Взлететь на грифоне")


func command(player: PlayerScreen, key: String) -> void:
	if not _world.save.reunited:
		return
	var action: String = key.get_slice("/", 0)
	if action == "cloud-letter" and not active:
		invitation(player)
		return
	if not active:
		return
	var menu: SchoolMenu = player.menu
	if action == "cloud-map":
		_world.close_talk()
		map(menu)
		return
	if not menu.visible or not menu.has_action(key):
		return
	var id: int = key.get_slice("/", 1).to_int()
	match action:
		"cloud-go":
			player._close()
			if id >= 0 and id <= EXIT:
				_guide(id)
		"cloud-leave":
			player._close()
			depart()
		"cloud-answer":
			SkyRiddles.answer(player, id)
		"cloud-repeat":
			SkyRiddles.show(player, School.integer(menu.meta.station))
		"cloud-gift":
			SkyRiddles.king(player)
		"cloud-cast":
			player.command("spell/" + key.get_slice("/", 1))
