class_name SeaWake
extends Node3D

## Three batches follow the baked path behind the stern. This keeps the
## wake on the same curved course as the boat, even on a sharp turn.
const SAMPLES: int = 48
var sea_level: float
var mist: Glints = Glints.new()
var stars: Glints = Glints.new()
var swimmers: Array[Dolphin] = []


func setup(route: TourRoute, tide: Tide) -> void:
	sea_level = route.to_local(tide.global_position).y
	mist.setup(SAMPLES * 4, 1.18, 0)
	stars.setup(SAMPLES * 2, 1.67, 1.23)
	add_child(mist)
	add_child(stars)
	for node: Node in route.get_children():
		if node is Dolphin:
			swimmers.append(node as Dolphin)
	reset()


func reset() -> void:
	hide()
	for dolphin: Dolphin in swimmers:
		dolphin.swim(-1)


func trace(route: TourRoute, time: float, speed: float) -> void:
	if speed < 0.01:
		reset()
		return
	show()
	for dolphin: Dolphin in swimmers:
		dolphin.swim(route.travelled)
	mist.begin()
	stars.begin()
	var previous: Vector3 = route.transport.position
	for i: int in range(SAMPLES):
		var age: float = float(i) / SAMPLES
		var distance: float = route.travelled - 0.8 - age * 14
		if distance < 0:
			break
		var point: Vector3 = route.curve.sample_baked(distance, true)
		var side: Vector3 = Vector3(previous.z - point.z, 0, point.x - previous.x).normalized()
		var strength: float = (1 - age) * speed
		var spread: float = 2.04 + age * 1.98
		for j: int in range(2):
			var phase: float = i * 31.7 + time * 5.2 + j * 3.1
			var offset: Vector3 = side * (-1 if j == 0 else 1) * (spread + sin(phase) * 0.18)
			var at: Vector3 = point + offset
			at.y = sea_level + 0.094
			mist.put(at, 1.58, Color(0.39, 0.93, 1.0, 0.72 * strength))
			if age > 0.205:
				mist.put(at - offset * 0.76, 1.7, Color(0.43, 0.93, 1.0, 0.28 * strength))
			var fleck: Vector3 = at + Vector3(sin(phase), 0.048 + cos(phase) * 0.117, cos(phase))
			stars.put(fleck, 0.33, Color(0.72, 1.0, 1.0, strength))
		previous = point
	mist.end()
	stars.end()
