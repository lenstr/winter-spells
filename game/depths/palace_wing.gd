class_name PalaceWing
extends Node3D

## These rooms lie beyond the model in the chart hall. Only one wing is
## built at a time. Repeated pieces of masonry share the same draw call.
const TILE: float = 3.2
const GOLD: Color = Color(0.94, 0.53, 0.17)
const PEARL: Color = Color(0.41, 1, 0.91)
const NIGHT: Color = Color(0.022, 0.05, 0.11)
var hero: SchoolActor
var guards: Array[TideFigure] = []
var lanterns: MultiMesh
var king: TideFigure
var scowl: KingsScowl
var bells: FriendBracelet
var truth: FriendBracelet
var glow: Glints = Glints.new()


static func spot(tile: Vector2i) -> Vector3:
	return Vector3(tile.x, 0, tile.y) * TILE


func _tiles(shape: StoneMesh, floor_tiles: Array[Vector3]) -> MultiMesh:
	var batch: MultiMesh = MultiMesh.new()
	batch.transform_format = MultiMesh.TRANSFORM_3D
	batch.mesh = shape.commit()
	batch.instance_count = floor_tiles.size()
	for i: int in range(floor_tiles.size()):
		batch.set_instance_transform(i, Transform3D(Basis.IDENTITY, floor_tiles[i]))
	var view: MultiMeshInstance3D = MultiMeshInstance3D.new()
	view.multimesh = batch
	view.layers = PlanarReflection.INTERIOR
	view.material_override = StoneMesh.material("coral")
	add_child(view)
	return batch


func _slab(centre: Vector3, extent: Vector3, colour: Color) -> StoneMesh:
	var stone: StoneMesh = StoneMesh.new()
	stone.block(Transform3D(Basis.IDENTITY, centre), extent, 0.09, colour)
	return stone


func _mosaic(inner: bool) -> StoneMesh:
	var tint: Color = Color(0.32, 0.23, 0.41) if inner else Color(0.16, 0.39, 0.45)
	var slab: StoneMesh = _slab(Vector3.DOWN * 0.45, Vector3(TILE, 0.9, TILE), tint)
	var axes: Basis = Basis(Vector3.UP, PI / 4)
	slab.block(Transform3D(axes, Vector3.ZERO), Vector3(1.95, 0.034, 1.95), 0.01, tint.lightened(0.11))
	slab.block(Transform3D(axes, Vector3.UP * 0.01), Vector3(1.78, 0.04, 1.78), 0.01, tint)
	return slab


func _tower(inner: bool) -> StoneMesh:
	var stone: StoneMesh = _slab(Vector3.UP * 0.2, Vector3(TILE, 1.9, TILE), NIGHT)
	var enamel: Color = Color(0.18, 0.055, 0.24) if inner else Color(0.035, 0.135, 0.21)
	stone.block(
		Transform3D(Basis.IDENTITY, Vector3.UP * 1.2), Vector3(TILE, 0.17, TILE), 0.04, GOLD, -0.9
	)
	stone.block(
		Transform3D(Basis.IDENTITY, Vector3.UP * 1.38), Vector3(3.13, 0.24, 3.13), 0.08, enamel
	)
	return stone


func _dome(inner: bool) -> StoneMesh:
	var stone: StoneMesh = StoneMesh.new()
	var tint: Color = Color(0.42, 0.1, 0.35) if inner else Color(0.03, 0.27, 0.33)
	stone.rod(Vector3.UP * 1.46, Vector3.UP * 1.64, 1.27, 12, GOLD, -0.85)
	stone.tube(
		[Vector3.UP * 1.6, Vector3.UP * 1.98, Vector3.UP * 2.45, Vector3.UP * 2.96],
		[1.2, 1.16, 0.74, 0.12], 12, tint
	)
	stone.ball(Vector3.UP * 2.98, Vector3.ONE * 0.22, GOLD, -0.93, 8)
	stone.rod(Vector3.UP * 3.15, Vector3.UP * 3.61, 0.065, 6, GOLD, -0.9)
	stone.ball(Vector3.UP * 3.66, Vector3.ONE * 0.17, PEARL, 0.93, 8)
	return stone


func _arch(stone: StoneMesh, point: Vector3) -> void:
	for side: int in [-1, 1]:
		var foot: Vector3 = point + Vector3.RIGHT * side * 1.24
		stone.rod(foot, foot + Vector3.UP * 3.1, 0.23, 10, PEARL)
		for y: float in [0.28, 2.86, 3.07]:
			stone.rod(foot + Vector3.UP * (y - 0.12), foot + Vector3.UP * y, 0.32, 10, GOLD, -0.9)
		stone.tube(
			[foot + Vector3.UP * 3, foot + Vector3(-0.3 * side, 3.71, 0), point + Vector3.UP * 4.38],
			[0.24, 0.21, 0.1], 10, GOLD, -0.8
		)
	stone.ball(point + Vector3.UP * 4.45, Vector3(0.27, 0.41, 0.27), PEARL, 0.94)


func _guard(order: int) -> void:
	var guard: TideFigure = TideFigure.new(4 + order % 2)
	guard.model.scale = Vector3.ONE * 0.91
	add_child(guard.model)
	guards.append(guard)


func build(player: PlayerScreen, maze: PalaceMaze) -> void:
	glow.setup(58, 1.9, 0.63)
	add_child(glow)
	if not maze:
		_chamber()
		return
	var floor_tiles: Array[Vector3] = []
	var walls: Array[Vector3] = []
	var domes: Array[Vector3] = []
	for y: int in range(maze.rows.size()):
		for x: int in range(maze.rows[y].length()):
			var tile: Vector2i = Vector2i(x, y)
			if maze.floor_at(tile):
				floor_tiles.append(spot(tile))
			else:
				walls.append(spot(tile))
				if x % 2 == 0 and y % 2 == 0:
					domes.append(spot(tile))
	_tiles(_mosaic(maze.inner), floor_tiles)
	_tiles(_tower(maze.inner), walls)
	_tiles(_dome(maze.inner), domes)
	_outer_reefs(maze)
	var gate: StoneMesh = StoneMesh.new()
	var end: Vector3 = spot(maze.gate)
	_arch(gate, end + Vector3.FORWARD)
	gate.rod(end, end + Vector3.UP * 0.15, 1.45, 16, GOLD, 0.76)
	StoneMesh.attach(self, gate, "coral")
	for i: int in range(maze.watches.size()):
		_guard(i)
	var pool: Array[Vector3] = []
	pool.resize(maze.watches.size() * 3)
	var red: Color = Color(1, 0.044, 0.017)
	var alarm: StoneMesh = StoneMesh.new()
	alarm.block(Transform3D(Basis.IDENTITY, Vector3.UP * 0.04), Vector3(2.94, 0.04, 2.94), 0, red, 0.78)
	for side: int in [1, -1]:
		alarm.block(
			Transform3D(Basis(Vector3.UP, PI / 4 * side), Vector3.UP * 0.07),
			Vector3(0.19, 0.03, 2), 0, Color(1, 0.48, 0.18), 0.93
		)
	lanterns = _tiles(alarm, pool)
	hero = SchoolActor.new()
	add_child(hero)
	hero.outfit(player.save, player.world.traveller.season)
	hero.scale = Vector3.ONE * 1.32
	hero.swimming = 0.3
	hero.animate(0)
	warn(maze)


## A lower ring of towers is visible through the water beyond the parapet.
func _outer_reefs(maze: PalaceMaze) -> void:
	var spires: Array[Vector3] = []
	var width: int = maze.rows[0].length()
	for y: int in range(-4, maze.rows.size() + 4, 2):
		for x: int in range(-6, width + 6, 2):
			if x >= 0 and x < width and y >= 0 and y < maze.rows.size():
				continue
			var sink: float = 6.4 + 2.2 * sin(x * 1.15 + y)
			spires.append(spot(Vector2i(x, y)) + Vector3.DOWN * sink)
	var reef: StoneMesh = _dome(maze.inner)
	reef.rod(Vector3.DOWN * 12, Vector3.UP * 1.46, 1.15, 10, NIGHT)
	_tiles(reef, spires)


func warn(maze: PalaceMaze) -> void:
	lanterns.visible_instance_count = maze.lit.size()
	for i: int in range(maze.lit.size()):
		lanterns.set_instance_transform(i, Transform3D(Basis.IDENTITY, spot(maze.lit[i])))


func swim(maze: PalaceMaze, from: Vector2i, blend: float, age: float, delta: float) -> void:
	var moving: bool = blend < 1 and from != maze.position
	hero.position = spot(from).lerp(spot(maze.position), blend)
	hero.position.y = 0.3 + 0.08 * sin(age * 2)
	if moving:
		var step: Vector2i = maze.position - from
		hero.rotation.y = lerp_angle(hero.rotation.y, atan2(-step.x, -step.y), blend)
	hero.pace = 1 if moving else 0
	hero.animate(delta)
	var previous: int = maxi(0, maze.turn - 1)
	for i: int in range(guards.size()):
		var watch: PalaceMaze.Patrol = maze.watches[i]
		var guard: TideFigure = guards[i]
		var point: Vector3 = spot(watch.at(previous)).lerp(spot(watch.at(maze.turn)), blend)
		guard.model.position = point + Vector3.UP * (0.97 + 0.1 * sin(age * 1.6 + i))
		var direction: Vector2i = watch.facing(maze.turn)
		var heading: float = atan2(direction.x, direction.y)
		guard.model.rotation.y = lerp_angle(guard.model.rotation.y, heading, blend)
		guard.animate(age + i, delta, false, 1)
	glow.begin()
	glow.put(hero.position, 2.13, PEARL)
	glow.put(spot(maze.gate) + Vector3.UP * 1.76, 3.2, GOLD)
	_sparks(age, hero.position)
	glow.end()


func _chamber() -> void:
	var hall: StoneMesh = _slab(Vector3.DOWN * 0.55, Vector3(21, 1.1, 18), NIGHT)
	for i: int in range(7):
		var angle: float = (i - 3) * 0.48
		var point: Vector3 = Vector3(sin(angle), 0, -cos(angle)) * 6
		_arch(hall, point)
		hall.ball(point + Vector3.UP * 2.19, Vector3(0.82, 1.65, 0.24), Color(0.03, 0.24, 0.36), 0.33)
	for y: float in [0.01, 0.23, 0.44]:
		hall.rod(Vector3.UP * y, Vector3.UP * (y + 0.22), 2.8 - y * 1.8, 24, Color(0.09, 0.24, 0.31))
	hall.rod(Vector3.UP * 0.63, Vector3.UP * 1.42, 0.45, 10, GOLD, -0.91)
	hall.rod(Vector3.UP * 1.41, Vector3.UP * 1.59, 0.83, 16, GOLD, -0.77)
	hall.ball(Vector3.UP * 1.58, Vector3(0.74, 0.18, 0.74), Color(0.52, 0.036, 0.085))
	StoneMesh.attach(self, hall, "coral")
	bells = FriendBracelet.new()
	bells.radius = 0.35
	add_child(bells)
	truth = FriendBracelet.new()
	truth.radius = 0.35
	truth.threads = [Color(0.24, 0.07, 0.83), GOLD, PEARL]
	add_child(truth)
	king = TideFigure.new(3)
	add_child(king.model)
	king.model.rotation.y = PI
	scowl = KingsScowl.new()
	scowl.bind(king.model)
	for i: int in range(2):
		_guard(i)


func reveal(taken: bool, switched: bool, elapsed: float, age: float, delta: float) -> void:
	var point: Vector3 = Vector3.UP * (2.79 + 0.057 * sin(age * 2.3))
	bells.visible = not taken
	bells.position = point
	bells.rotation.y = sin(age) * 0.42
	bells.ring(0.19 * cos(age * 2.1))
	truth.visible = switched
	var arrival: float = smoothstep(0.5, 2.1, elapsed)
	king.model.visible = switched
	king.model.position = Vector3(0, 1.42, -4.1 + 3.24 * arrival)
	king.animate(age, delta, arrival == 1, 1)
	scowl.follow(smoothstep(2.35, 3.04, elapsed))
	ReefPose.turn(king.model, &"arm_1_shoulder", Vector3(0.88, 0, 0.44), arrival)
	ReefPose.turn(king.model, &"arm_1_elbow", Vector3(0.86, 0, 0.42), arrival)
	var lifted: float = smoothstep(1.86, 2.72, elapsed)
	var hand: Vector3 = to_local(king.joint(&"arm_1_hand"))
	truth.position = point.lerp(hand, lifted)
	truth.scale = Vector3.ONE * lerpf(1, 0.39, lifted)
	truth.ring(sin(age * 3) * 0.32)
	var witnesses: float = smoothstep(2.46, 3.67, elapsed)
	for i: int in range(guards.size()):
		var guard: TideFigure = guards[i]
		var side: float = i * 2.0 - 1.0
		guard.model.visible = witnesses > 0
		guard.model.position = Vector3((4 - 2.22 * witnesses) * side, 1.31, -1.14)
		guard.model.rotation.y = -side * 0.88
		guard.animate(age + i, delta, witnesses == 1, 1)
	glow.begin()
	if not taken or switched:
		glow.put(point + Vector3.DOWN * 0.37, 1.26 * (1 - lifted), GOLD)
	if lifted > 0:
		glow.put(hand, 1.3 * lifted, PEARL)
		glow.put(king.model.position + Vector3.UP, 8 * sin(PI * witnesses), PEARL)
	_sparks(age, point)
	glow.end()


func _sparks(age: float, centre: Vector3) -> void:
	for i: int in range(40):
		var a: float = i * 2.4 + age * 0.12
		var distance: float = 1.4 + 0.18 * i
		var y: float = fposmod(age * 0.6 + i, 5.26) - 1.4
		var at: Vector3 = centre + Vector3(sin(a) * distance, y, cos(a) * distance)
		glow.put(at, 0.094 + 0.06 * sin(age + i), PEARL)
