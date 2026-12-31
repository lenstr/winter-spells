class_name CrownFireflies
extends Node3D

## Five lantern moths circle the mobile at different speeds. No timer or
## failure condition. A child can chase them, wait on a track or tap a moth.
const COUNT: int = 5
var active: bool = false
var _remaining: int = 0
var _moths: Array[MeshInstance3D] = []
var _level: int
var _began: float
var _world: Stage


static func _moth(art: NorthArt, index: int) -> void:
	var tint: Color = SpireArt.BANNER[index]
	art._ball(Vector3.ZERO, Vector3(0.13, 0.19, 0.29), CrownArt.HONEY)
	for side: int in [-1, 1]:
		var shoulder := Vector3(side * 0.27, 0.17, -0.07)
		art._ball(shoulder, Vector3(0.22, 0.12, 0.24), tint.lightened(0.37), 6, 4)
		art._ball(Vector3(0.16 * side, 0, 0.18), Vector3(0.15, 0.085, 0.15), tint, 6, 4)
		art._ball(Vector3(0.058 * side, 0.06, -0.23), Vector3.ONE * 0.035, art.IRON)
	for i: int in range(5):
		var dot := Vector3(sin(5 * i) * 0.13, -i * 0.045, 0.34 + 0.165 * i)
		art._ball(dot, Vector3.ONE * (0.067 - 0.009 * i), art.GOLD, 5, 3)


func release(world: Stage, level: int) -> void:
	var point: Vector2 = CrownPlan.centre(CrownPlan.lantern(level))
	position = Vector3(point.x, CrownPlan.height(level), point.y)
	_world = world
	_level = level
	_began = world.time
	if not _moths:
		for i: int in range(COUNT):
			var moth: MeshInstance3D = NorthArt.make(self, "fire_moth%d" % i, _moth.bind(i), true)
			_moths.append(moth)
	for moth: MeshInstance3D in _moths:
		moth.show()
	active = true
	_remaining = COUNT
	show()
	advance()
	world.sound.play("lift", 0.65)
	world.advice.emit("Поймай пять светлячков! Подбеги к каждому или коснись его.", 4.2)


func stop() -> void:
	active = false
	hide()


func progress() -> String:
	return "Светлячки · %d из %d" % [COUNT - _remaining, COUNT]


func _catch(moth: MeshInstance3D) -> void:
	moth.hide()
	_remaining -= 1
	_world.effects.burst(moth.global_position, CrownArt.HONEY)
	_world.sound.play("star", 0.81, 1.56 - _remaining * 0.2)
	if _remaining == 0:
		stop()
		_world.spire.towers.light(CrownPlan.lantern(_level))
		_world.sound.cue("jingle")
		_world.advice.emit("Все пять в домике! На плане башен открылся подъёмник этого этажа.", 4.0)


func advance() -> void:
	var player_at: Vector2 = _world.traveller.point
	var offset: Vector2 = player_at - SchoolPaths.flat(position)
	if absf(offset.x) > 9.1 or absf(offset.y) > 9.1:
		stop()
		return
	var seconds: float = _world.time - _began
	for i: int in range(COUNT):
		var moth: MeshInstance3D = _moths[i]
		if not moth.visible:
			continue
		var sense: int = 1 if i % 2 == 0 else -1
		var phase: float = seconds * (0.36 + 0.008 * _level + 0.04 * i) * sense
		var angle: float = TAU * (i + 0.5) / COUNT + phase
		var orbit: float = 4.37 + sin(seconds * 0.83 + i * 2.4) * 1.19
		var spot := Vector2(sin(angle), cos(angle)) * orbit
		moth.position = Vector3(spot.x, 1.32 + sin(i + seconds * 2.55) * 0.39, spot.y)
		moth.rotation.y = angle - sense * PI / 2
		moth.scale.y = 1 + sin(seconds * 24 + i) * 0.41
		if offset.distance_squared_to(spot) < 1.61:
			_catch(moth)


func tap(cursor: Vector2) -> bool:
	var ray: Vector3 = _world.camera.project_ray_normal(cursor)
	for moth: MeshInstance3D in _moths:
		if not moth.visible:
			continue
		var to: Vector3 = moth.global_position - _world.camera.global_position
		if to.dot(ray) > 0 and to.cross(ray).length() < 0.86:
			_catch(moth)
			return true
	return false
