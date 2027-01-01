class_name HourArt
extends Node3D

## Each gallery keeps one hour of the day in its windows, independently
## of the school clock. The wall with a door also owns its carpet.
const Exhibits = preload("res://game/castle/hour_art_exhibits.gd")
const EDGES: Array[int] = [NorthPlan.NORTH, NorthPlan.WEST, NorthPlan.SOUTH, NorthPlan.EAST]
const SKY: Array[Color] = [Color("7875bb"), Color("2776aa"), Color("573779"), Color("161943")]
const SUN_HEIGHT: Array[float] = [1.89, 3.14, 1.43, 2.8]
const HORIZON: Array[Color] = [Color("ffb880"), Color("99ece5"), Color("fc8266"), Color("5968c2")]
const FABRIC: Array[Color] = [Color("a34051"), Color("17747a"), Color("8b3858"), Color("443c94")]
const WOOD: Array[Color] = [Color("583847"), Color("29424b"), Color("4a273d"), Color("282545")]
const GILT := Color("ffcf71")
const CREAM := Color("fff3bc")
const INK := Color("22172f")
const FLOOR := Basis(Vector3.RIGHT, Vector3.FORWARD, Vector3.UP)

var _mobile: MeshInstance3D
var _mechanisms: Array[Exhibits.Mechanism] = []


static func build(root: Node3D, hall: NorthPlan.Room) -> void:
	var interior := HourArt.new()
	interior.name = "Clockwork"
	root.add_child(interior)
	interior._assemble(hall)


func _assemble(hall: NorthPlan.Room) -> void:
	var period: int = HourPlan.row(hall.id)
	var base: String = "hours%d" % period
	NorthArt.make(self, base + "floor", func(a: NorthArt) -> void: _floor(a, period))
	for index: int in range(4):
		var door: bool = bool(hall.doors & EDGES[index])
		var shelves: bool = hall.id == HourPlan.READING and EDGES[index] == NorthPlan.NORTH
		var key: String = base + ("shelves" if shelves else "arch" if door else "view")
		var draw := func(a: NorthArt) -> void: _wall(a, period, door, shelves)
		var wall: MeshInstance3D = NorthArt.make(self, key, draw, true)
		wall.rotation.y = index * PI / 2
		_corner(hall.id, index)
	if hall.id == HourPlan.ENTRY:
		NorthArt.make(self, "hours/exit", _backdrop, true)
	_mobile = NorthArt.make(
		self, base + "mobile", func(a: NorthArt) -> void: _chandelier(a, period), true
	)
	_mobile.position.y = 6.2
	var light := OmniLight3D.new()
	light.position.y = 5.5
	light.light_color = HORIZON[period].lightened(0.65)
	light.light_energy = 1.65
	light.omni_range = 12.0
	add_child(light)


## The smaller clock from the passage sits inside a full-size arch here.
static func _backdrop(a: NorthArt) -> void:
	a._beam(Vector3(0, 2.49, 8.976), Vector3(3.6, 5.08, 0.044), INK)
	for i: int in range(9):
		var ray := Vector3.RIGHT.rotated(Vector3.BACK, i * PI / 8)
		var at := Vector3(0, 3.19, 8.931) + ray * 1.33
		a._star(at, Basis.IDENTITY, 0.17 if i % 2 == 0 else 0.072, GILT)


static func animate(root: Node3D, time: float) -> void:
	var scene: HourArt = root.get_node("Clockwork")
	scene._mobile.rotation.y = time * 0.19
	scene._mobile.position.y = 6.2 + 0.13 * sin(time * 0.86)
	for mechanism: Exhibits.Mechanism in scene._mechanisms:
		mechanism.turn(time)


func _corner(id: int, index: int) -> void:
	# Two displays for the hall, with two matching pieces on the other diagonal.
	var piece: int = id if index % 2 == 0 else Exhibits.COMPANIONS[id]
	var draw := func(a: NorthArt) -> void: Exhibits.draw(a, piece)
	var exhibit: MeshInstance3D = NorthArt.make(self, "hourpiece%d" % piece, draw)
	var yaw: float = index * PI / 2 + PI / 4
	exhibit.position = Vector3.FORWARD.rotated(Vector3.UP, yaw) * 9.55
	exhibit.rotation.y = yaw
	if piece in Exhibits.MOVING:
		var cut := func(a: NorthArt) -> void: Exhibits.moving_part(a, piece)
		var part: MeshInstance3D = NorthArt.make(exhibit, "hourswing%d" % piece, cut)
		_mechanisms.append(Exhibits.Mechanism.new(part, piece, yaw))
	elif piece in [6, 13, 17]:
		_mechanisms.append(Exhibits.Mechanism.new(exhibit, piece, yaw))


static func _floor(a: NorthArt, period: int) -> void:
	var tone: Color = WOOD[period].lightened(0.18)
	a._beam(Vector3.DOWN * 0.11, Vector3(18, 0.22, 18), tone)
	a._beam(Vector3.UP * 8.08, Vector3(18, 0.16, 18), WOOD[period])
	for i: int in range(-4, 5):
		for j: int in range(-4, 5):
			var at := Vector3(i * 2, 0.003, j * 2)
			var tile: Color = tone.lightened(0.09 if (i + j) % 2 == 0 else 0.025)
			var x := Vector3.RIGHT * 0.985
			var z := Vector3.BACK * 0.985
			a._quad(at - x - z, at + x - z, at + x + z, at - x + z, tile)
	# The middle dial lies above the ends of the aisle runners.
	var centre := Vector3.UP * 0.018
	for i: int in range(24):
		var ray := Vector3.FORWARD.rotated(Vector3.UP, i * TAU / 24)
		var next := ray.rotated(Vector3.UP, TAU / 24)
		var color: Color = FABRIC[period].darkened(0.17 if i % 2 else 0.25)
		a._face(centre, centre + ray * 2.6, centre + next * 2.6, color)
		var line := centre + Vector3.UP * 0.003
		a._quad(line + ray * 2.51, line + ray * 2.59, line + next * 2.59, line + next * 2.51, GILT)
		var marker := line + ray * 2.27
		var across: Vector3 = ray.cross(Vector3.UP) * 0.065
		var tip: Vector3 = ray * (0.18 if i % 2 == 0 else 0.07)
		a._quad(marker - tip, marker + across, marker + tip, marker - across, CREAM)
	a._star(centre + Vector3.UP * 0.004, FLOOR, 2, GILT)
	a._star(centre + Vector3.UP * 0.006, FLOOR, 1.56, FABRIC[period])
	for side: int in [-1, 1]:
		for end: int in [-1, 1]:
			var foot := Vector3(6.96 * side, 0.1, 6.96 * end)
			a._beam(foot, Vector3(3.9, 0.2, 3.9), WOOD[period])
			a._beam(foot + Vector3.UP * 0.12, Vector3(3.84, 0.04, 3.84), GILT)
			# Narrow ribs reach towards the crown of the vault.
			var high := Vector3(side * 8.63, 4.7, end * 8.63)
			var centre_rib := Vector3(side * 5, 7.3, end * 5)
			a._rod(high, centre_rib, 0.38, 0.2, a.BRASS, 6)
			a._rod(centre_rib, Vector3.UP * 7.91, 0.2, 0.09, GILT, 6)


static func _wall(a: NorthArt, period: int, door: bool, shelves: bool) -> void:
	var timber: Color = WOOD[period]
	var span: float = 7.2 if door else 18.0
	var count: int = 2 if door else 1
	for part: int in range(count):
		var x: float = (part * 2 - 1) * (9 - span / 2)
		var base := Vector3(x, 0, -9)
		# Each side stops just short of the adjoining room's own gallery.
		a._beam(base + Vector3(0, 4, 0.07), Vector3(span, 8, 0.1), timber)
		a._beam(base + Vector3(0, 0.62, 0.11), Vector3(span, 1.24, 0.18), INK)
		a._beam(base + Vector3(0, 1.2, 0.15), Vector3(span, 0.09, 0.27), a.BRASS)
		a._beam(base + Vector3(0, 1.28, 0.16), Vector3(span, 0.045, 0.29), GILT)
	a._beam(Vector3(0, 7.49, -8.86), Vector3(18, 1.02, 0.18), INK)
	a._beam(Vector3(0, 6.96, -8.84), Vector3(18, 0.08, 0.23), a.BRASS)
	for side: int in [-1, 1]:
		_window(a, period, side, side * 4.13)
		var support := Vector3(side * 6.61, 0, -8.74)
		a._rod(support, support + Vector3.UP * 7, 0.21, 0.14, a.BRASS)
		for y: float in [1.32, 6.74]:
			var at: Vector3 = support + Vector3.UP * y
			a._rod(at, at + Vector3.UP * 0.12, 0.25, 0.23, GILT)
		var centre := Vector3(side * 7.76, 4.8, -8.83)
		var wing := Vector3.RIGHT * 0.78
		var edge := centre - Vector3.UP * 1.67
		var top := centre + Vector3.UP * 2
		a._quad(edge - wing, edge + wing, top + wing, top - wing, FABRIC[period])
		a._face(edge - wing, edge + wing, edge - Vector3.UP, FABRIC[period])
		a._star(centre + Vector3.BACK * 0.03, Basis.IDENTITY, 0.73, GILT)
	if shelves:
		_shelves(a)
	elif door:
		_door(a, period)
	else:
		_window(a, period, 0, 0)


## A bookcase frames the small second clock without projecting into its dial.
static func _shelves(a: NorthArt) -> void:
	var foot := Vector3(0, 0, -8.74)
	a._beam(foot + Vector3.UP * 3.08, Vector3(4.21, 6.16, 0.18), INK)
	for side: int in [-1, 1]:
		var jamb := foot + Vector3(side * 2.08, 0, 0.066)
		a._rod(jamb, jamb + Vector3.UP * 6.19, 0.07, 0.07, GILT)
	var colors: Array[Color] = [Color("638bb6"), Color("c95c6b"), Color("5abaaf"), Color("8d6aba")]
	for row: int in range(8):
		var at := Vector3(0, row * 0.76 + 0.18, -8.635)
		a._beam(at, Vector3(4.16, 0.069, 0.068), a.BRASS)
		for i: int in range(-7, 8):
			if row < 4 and absi(i) < 6:
				continue
			var height: float = 0.47 + 0.2 * absf(sin(i * 3.7 + row))
			var middle := at + Vector3(i * 0.265, 0.034 + height * 0.5, 0.01)
			var tint: Color = colors[posmod(i + row * 3, colors.size())]
			a._beam(middle, Vector3(0.224, height, 0.047), tint)
			a._beam(middle + Vector3.UP * 0.134, Vector3(0.224, 0.039, 0.062), GILT)
	a._beam(foot + Vector3(0, 6.21, 0.066), Vector3(4.41, 0.14, 0.12), a.BRASS)
	a._star(foot + Vector3(0, 6.46, 0.17), Basis.IDENTITY, 0.49, CREAM)


static func _door(a: NorthArt, period: int) -> void:
	a._beam(Vector3(0, 6.33, -8.93), Vector3(3.6, 2.65, 0.1), WOOD[period])
	for side: int in [-1, 1]:
		var start := Vector3(side * 1.88, 0, -8.78)
		a._rod(start, start + Vector3.UP * 3.56, 0.17, 0.16, a.BRASS)
		# Line the reveal up to the exact centre of the threshold. Neither
		# room must extend its wall faces into the opposite room.
		var jamb := Vector3(side * 1.77, 0, -8.78)
		var depth := Vector3.FORWARD * 0.22
		var head := jamb + Vector3.UP * 3.56
		a._quad(jamb, head, head + depth, jamb + depth, INK)
		for y: float in [0.1, 3.45]:
			var foot: Vector3 = start + Vector3.UP * y
			a._rod(foot, foot + Vector3.UP * 0.16, 0.19, 0.19, GILT)
		var top := Vector3(0, 5.11, -8.88)
		var last: Vector3 = start + Vector3.UP * 3.56
		for i: int in range(1, 7):
			var angle: float = i * PI / 12
			var next := Vector3(side * 1.88 * cos(angle), 3.56 + 1.45 * sin(angle), -8.78)
			a._face(last, next, top + Vector3.RIGHT * side * 1.88, INK)
			a._quad(last, next, next + depth, last + depth, INK)
			a._rod(last, next, 0.115, 0.115, GILT, 5)
			last = next
	var medallion := Vector3(0, 6.11, -8.79)
	a._star(medallion, Basis.IDENTITY, 0.81, GILT)
	a._star(medallion + Vector3.BACK * 0.03, Basis.IDENTITY, 0.51, CREAM)
	var rug := Vector3(0, 0.008, -9)
	var length := Vector3.BACK * 7.1
	var width := Vector3.RIGHT * 1.28
	a._quad(rug - width, rug + width, rug + width + length, rug - width + length, FABRIC[period].darkened(0.23))
	for side: int in [-1, 1]:
		var start: Vector3 = rug + Vector3.UP * 0.004 + Vector3.RIGHT * 1.15 * side
		var across := Vector3.RIGHT * 0.028
		a._quad(start - across, start + across, start + length + across, start + length - across, GILT)
		for i: int in range(6):
			var point := start + Vector3.BACK * (i + 0.56) - Vector3.RIGHT * 0.18 * side
			a._star(point, FLOOR, 0.115, GILT)


## The glass is a miniature skyline with coloured slopes and a low sun.
## Bake gradients into vertices so there are no transparent surfaces.
static func _window(a: NorthArt, period: int, side: int, x: float) -> void:
	var base := Vector3(x, 1.31, -8.835)
	var corner := Vector3.RIGHT * 1.76
	var rise := Vector3.UP * 3.7
	var tip := Vector3.UP * 5.3
	var sky: Color = SKY[period]
	var glow: Color = HORIZON[period]
	for offset: Vector3 in [-corner, corner]:
		a._rod(base + offset, base + offset + rise, 0.074, 0.074, GILT, 5)
		a._rod(base + offset + rise, base + tip, 0.074, 0.074, GILT, 5)
	var points: Array[Vector3] = [-corner, corner, corner + rise, -corner, corner + rise, rise - corner]
	for point: Vector3 in points:
		a.tool.set_smooth_group(-1)
		a.tool.set_color(glow if point.y < 1 else sky)
		a.tool.add_vertex(base + point)
	a._face(base + rise - corner, base + rise + corner, base + tip, sky)
	var sun := base + Vector3(-side * 0.61, SUN_HEIGHT[period], 0.014)
	if side == -1:
		_sun(a, sun, period == 3)
	for i: int in range(5):
		var flare := base + Vector3(-1.32 + 0.65 * i, 2.95 + 0.45 * sin(i * 3.7 + x), 0.051)
		if side >= 0 or flare.distance_to(sun) > 0.74:
			a._star(flare, Basis.IDENTITY, 0.095 + 0.04 * (i % 2), CREAM)
	for i: int in range(2):
		var origin := base + Vector3.BACK * (0.063 + i * 0.025)
		var ridge: Color = sky.lerp(INK, 0.22 + 0.48 * i)
		var start := origin - corner
		for k: int in range(6):
			var peak: float = 1.21 - 0.65 * i + 0.43 * sin(x + i * 12 + k * 2.27)
			var end: Vector3 = start + corner / 3
			a._face(start, end, (start + end) / 2 + Vector3.UP * peak, ridge)
			start = end
		a._beam(origin + Vector3.UP * (0.31 - i * 0.17), Vector3(3.52, 0.62 - i * 0.34, 0.009), ridge)
	if side >= 0:
		_skyline(a, base, side == 0)
	var peak_frame := base + Vector3(0, 3.69, 0.12)
	a._beam(peak_frame, Vector3(3.56, 0.06, 0.05), INK)
	a._star(peak_frame + Vector3(0, 0.54, 0), Basis.IDENTITY, 0.45, CREAM)


static func _sun(a: NorthArt, at: Vector3, moon: bool) -> void:
	if not moon:
		for i: int in range(20):
			var radial := Vector3.RIGHT.rotated(Vector3.BACK, TAU * i / 20) * 0.49
			a._face(at, at + radial, at + radial.rotated(Vector3.BACK, TAU / 20), CREAM)
		return
	var last := at + Vector3.UP * 0.58
	var inside := last
	for i: int in range(1, 15):
		var angle: float = i * PI / 14
		var point := at + Vector3(-0.56 * sin(angle), 0.58 * cos(angle), 0)
		var edge := at + Vector3(-0.19 * sin(angle), 0.58 * cos(angle), 0)
		a._quad(last, point, edge, inside, CREAM)
		last = point
		inside = edge


static func _skyline(a: NorthArt, base: Vector3, tall: bool) -> void:
	for i: int in range(-2, 3):
		var foot := base + Vector3(0.52 * i, 0.1, 0.113)
		var height: float = 1.1 + 0.25 * sin(i * 1.7)
		if tall and i == 0:
			height += 0.94
		var top := foot + Vector3.UP * height
		var wing := Vector3.RIGHT * 0.215
		a._quad(foot - wing, foot + wing, top + wing, top - wing, INK)
		a._face(top - wing * 1.3, top + wing * 1.3, top + Vector3.UP * 0.59, INK)
		for level: int in range(2):
			var lamp := top + Vector3(0.062 * i, -0.24 - level * 0.31, 0.012)
			a._beam(lamp, Vector3(0.059, 0.132, 0.01), GILT)


static func _chandelier(a: NorthArt, period: int) -> void:
	a._ring(Vector3.ZERO, FLOOR, 2.7, 0.049, GILT)
	for i: int in range(12):
		var axis := Basis(Vector3.UP, TAU * i / 12)
		var anchor := axis.z * 2.7
		var centre := anchor - Vector3.UP * (0.53 if i % 2 else 0.95)
		if i % 3 == 0:
			a._rod(anchor, Vector3.UP * 1.42, 0.032, 0.032, a.BRASS, 4)
		a._rod(anchor, centre, 0.019, 0.019, GILT, 4)
		if period == 3:
			a._star(centre, axis, 0.33, CREAM)
			a._star(centre, axis.rotated(Vector3.UP, PI / 2), 0.33, CREAM)
		else:
			var shade: Color = HORIZON[period] if i % 2 else CREAM
			a._rod(centre + Vector3.DOWN * 0.33, centre, 0.05, 0.24, shade, 6)
			a._rod(centre, centre + Vector3.UP * 0.28, 0.24, 0.09, shade, 6)
