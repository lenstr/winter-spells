extends SchoolProbe

## A walk through the enlarged school with the ordinary compass: the hall
## of the third floor, the fourth floor, the tower and the potion cellar.
const ROOMS: Dictionary[int, String] = {
	18: "class18", 19: "class19", 20: "class20", 21: "class21"
}
## The new roofs from the side of the hills: position, then target.
const OUTSIDE: Dictionary[String, Array] = {
	"roofs_north": [Vector3(52, 46, -176), Vector3(0, 18, -112)],
	"roofs_west": [Vector3(-78, 40, -118), Vector3(0, 16, -100)],
	"roofs_south": [Vector3(0, 44, 24), Vector3(0, 20, -90)],
	"roof_cellar": [Vector3(-62, 20, -20), Vector3(-42, 3, -40)],
}
## Views of the wide halls: hero, then the point ahead of the camera.
const VIEWS: Dictionary[String, Array] = {
	"arrival": [Vector2(0, -84.4), Vector2(0, -96)],
	"atrium": [Vector2(-7.6, -84.8), Vector2(5, -96)],
	"atrium_back": [Vector2(4, -96.4), Vector2(-4, -84)],
	"second_floor": [Vector2(0, -64.7), Vector2(0, -70)],
	"winds_door": [Vector2(-3, -69.96), Vector2(-11, -69.96)],
	"stars_door": [Vector2(3, -69.96), Vector2(11, -69.96)],
	"classes": [Vector2(2, -86), Vector2(-10, -86)],
	"greenhouse_door": [Vector2(-2, -86), Vector2(10, -86)],
	"climb": [Vector2(8.62, -99.6), Vector2(8.62, -110)],
	"aurora": [Vector2(-8.6, -113.4), Vector2(6, -127)],
	"aurora_west": [Vector2(4, -120.4), Vector2(-14, -120.4)],
	"aurora_east": [Vector2(-4, -120.4), Vector2(14, -120.4)],
	"tower_door": [Vector2(0, -122.6), Vector2(0, -130)],
	"spiral": [Vector2(7.4, -141.4), Vector2(4, -146)],
	"seal_vision": [Vector2(7.4, -95.6), Vector2(16, -95.6)],
	"seal_mouse": [Vector2(-7.4, -95.6), Vector2(-16, -95.6)],
	"seal_eagle": [Vector2(-11.4, -124.6), Vector2(-11.4, -134)],
	"seal_shield": [Vector2(11.4, -124.6), Vector2(11.4, -134)],
	"painting": [Vector2(12.4, -95.6), Vector2(16, -95.4)],
	"burrow": [Vector2(-12.4, -95.6), Vector2(-16, -95.4)],
	"nest": [Vector2(-11.4, -130), Vector2(-12, -134)],
	"shadows": [Vector2(11.4, -130), Vector2(12, -134)],
	"cellar_door": [Vector2(-32.4, -33), Vector2(-36, -33)],
	"descent": [Vector2(-36.4, -33), Vector2(-42, -33)],
	"cellar_back": [Vector2(-40.4, -40.2), Vector2(-47, -34.5)],
}


func exercise() -> void:
	var player: PlayerScreen = pupil()
	var stage: Stage = player.world
	var walker: Traveller = stage.traveller
	if "--views" not in OS.get_cmdline_user_args():
		for id: int in ROOMS:
			var reached: bool = journey(player, "school/%d" % id, 90)
			_expect(reached, "reach " + ROOMS[id])
			if not reached:
				continue
			simulate(player, 1.9)
			_expect(walker.paths.zone(walker.point) == ROOMS[id], "zone " + ROOMS[id])
			var room: SchoolSector = stage.academy.sector(ROOMS[id])
			_expect(room and room.visible, "stream " + ROOMS[id])
			_expect(stage.target == id + 1, "teacher in reach %d" % stage.target)
			await _capture(ROOMS[id])
		_expect(journey(player, "to/hall", 90), "climb back from the cellar")
		_expect(journey(player, "school/4", 90), "the garden kept its place on the map")
		await _capture("garden")
	for key: String in VIEWS:
		var from: Vector2 = VIEWS[key][0]
		var to: Vector2 = VIEWS[key][1]
		_expect(walker.paths.can_step(from), "stand at " + key)
		walker.place(from, atan2(from.x - to.x, from.y - to.y))
		simulate(player, 0.8)
		await _capture(key)
	var camera: Camera3D = stage.camera
	var far: float = camera.far
	walker.place(Vector2(-31.8, -33), 0)
	simulate(player, 0.5)
	for key: String in OUTSIDE:
		var eye: Vector3 = OUTSIDE[key][0]
		var aim: Vector3 = OUTSIDE[key][1]
		camera.position = eye
		camera.look_at(aim)
		camera.far = 420
		await _capture(key)
	camera.far = far
