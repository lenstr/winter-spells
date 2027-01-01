class_name HourClock
extends RefCounted

## A matching clockface at both ends of a passage. Symbols on the hands
## stay readable in the dark passage, without adding lights to the castle.
const INDIGO := Color("24204f")
const BRASS := Color("dc9046")
const GOLD := Color("ffe6a2")
const MINT := Color("8affe3")


static func gate(parent: Node3D, at: Vector3, yaw: float, library: bool) -> Node3D:
	var frame := Node3D.new()
	parent.add_child(frame)
	frame.position = at
	frame.rotation.y = yaw
	var tint: Color = Color("933966") if library else Color("185881")
	NorthArt.make(
		frame, "hours/door/" + str(library),
		func(art: NorthArt) -> void: _portal(art, tint), true
	)
	var halo: MeshInstance3D = NorthArt.make(frame, "hours/halo", _dial, true)
	halo.position = Vector3(0, 1.53, 0.118)
	halo.name = "Halo"
	return frame


static func _portal(art: NorthArt, tint: Color) -> void:
	var centre := Vector3(0, 1.53, 0)
	art._beam(centre, Vector3(2.6, 3.06, 0.06), INDIGO)
	for edge: int in [-1, 1]:
		var foot := Vector3(1.27 * edge, 0, 0.04)
		art._rod(foot, foot + Vector3.UP * 3.14, 0.081, 0.049, BRASS)
		art._star(foot + Vector3.UP * 3.05 + Vector3.BACK * 0.05, Basis.IDENTITY, 0.17, GOLD)
	for j: int in range(9):
		var mid: Vector3 = centre + Vector3.BACK * (0.046 + 0.006 * j)
		var radius: float = 1.23 - 0.126 * j
		art._rod(mid, mid + Vector3.BACK * 0.004, radius, 0.0, tint.lerp(INDIGO, j / 9.0), 32)
	for i: int in range(3):
		var tick := Vector3(0, 0.04, 0.34 + 0.32 * i)
		for edge: int in [-1, 1]:
			art._rod(tick, tick + Vector3(edge * 0.22, 0, 0.16), 0.035, 0.014, MINT)
	for i: int in range(36):
		var pos := Vector3(sin(10.3 * i), cos(5.93 * i), 0)
		if pos.length() < 0.82:
			continue
		art._star(centre + pos * 1.17 + Vector3.BACK * 0.11, Basis.IDENTITY, 0.042, GOLD)


static func _dial(art: NorthArt) -> void:
	art._ring(Vector3.ZERO, Basis.IDENTITY, 1.18, 0.025, BRASS)
	art._ring(Vector3.ZERO, Basis.IDENTITY, 0.98, 0.013, GOLD)
	for i: int in range(24):
		var ray := Vector3.RIGHT.rotated(Vector3.BACK, TAU * i / 24)
		if i % 6 == 0:
			art._star(ray * 1.08, Basis.IDENTITY, 0.135, MINT)
		else:
			art._rod(ray * 1.03, ray * 1.13, 0.012, 0.026, GOLD)
	art._rod(Vector3.ZERO, Vector3(0.39, 0.76, 0), 0.061, 0.013, GOLD)
	art._rod(Vector3.ZERO, Vector3(-0.49, 0.3, 0), 0.052, 0.015, GOLD)
	art._star(Vector3.BACK * 0.07, Basis.IDENTITY, 0.26, MINT)


static func marker(parent: Node3D, hall: NorthPlan.Room) -> Node3D:
	var root := Node3D.new()
	parent.add_child(root)
	root.position = Vector3(hall.focus.x, 0, hall.focus.y)
	var dial: MeshInstance3D = NorthArt.make(root, "hours/pocket", _watch, true)
	dial.name = "Watch"
	var lit: MeshInstance3D = NorthArt.make(root, "hours/shine", _lit, true)
	lit.name = "Light"
	lit.position.y = 2.67
	return root


## Keep a little winged guide by the door after the original minute
## has flown back to the main clock. It cannot be collected twice.
static func guide(door: Node3D) -> MeshInstance3D:
	var watch: MeshInstance3D = NorthArt.make(door, "hours/pocket", _watch, true)
	watch.scale = Vector3.ONE * 0.22
	return watch


static func _lit(art: NorthArt) -> void:
	art._star(Vector3.ZERO, Basis.IDENTITY, 0.46, MINT)
	art._ring(Vector3.ZERO, Basis.IDENTITY, 0.31, 0.016, GOLD)


static func _watch(art: NorthArt) -> void:
	art._rod(Vector3.FORWARD * 0.08, Vector3.BACK * 0.08, 1.16, 1.16, INDIGO, 24)
	art._ring(Vector3.UP * 1.32, Basis.IDENTITY, 0.17, 0.048, GOLD)
	art._ring(Vector3.ZERO, Basis.IDENTITY, 1.14, 0.092, BRASS)
	for i: int in range(12):
		var ray := Vector3.RIGHT.rotated(Vector3.BACK, TAU * i / 12)
		art._rod(ray * 0.83 + Vector3.BACK * 0.102, ray + Vector3.BACK * 0.102, 0.028, 0.053, GOLD)
	for side: int in [-1, 1]:
		art._rod(Vector3.BACK * 0.12, Vector3(side * 0.59, 0.42, 0.12), 0.07, 0.016, MINT)
		for line: int in range(3):
			var base := Vector3(side, 0.36 - line * 0.28, 0)
			var tip := Vector3(side * (2.12 - 0.22 * line), 1.03 - 0.61 * line, 0)
			var tint: Color = Color("fff5d5").lerp(Color("58b1ff"), line * 0.36)
			art._leaf(base, tip, Vector3.UP * 0.26, Vector3.BACK * 0.085, tint)
	art._star(Vector3.BACK * 0.21, Basis.IDENTITY, 0.31, GOLD)


static func animate(marker_root: Node3D, time: float, hero: Vector3) -> void:
	var direction: Vector3 = hero - marker_root.global_position
	marker_root.rotation.y = atan2(direction.x, direction.z)
	var face: Node3D = marker_root.get_node("Watch")
	face.position.y = 1.63 + 0.13 * sin(time * 2.1)
	face.rotation.z = 0.11 * sin(time * 1.4)
	face.scale = Vector3.ONE * 0.51
