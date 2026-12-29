extends SceneTree

var failures: int = 0


func _initialize() -> void:
	var paths: SchoolPaths = SchoolPaths.new()
	_landmarks(paths, "valley", 18)
	_relocate()
	for i: int in range(2):
		var town: Campus = TownVisit.STOPS[i].instantiate() as Campus
		var grid: SchoolPaths = SchoolPaths.new(null, null, town, 0.5)
		_landmarks(grid, "flowers" if i == 0 else "harbour", 9 if i == 0 else 7)
		town.free()
	print("34 atlas stops, projections, marker edits and directional controls, failures ", failures)
	quit(1 if failures else 0)


func _expect(condition: bool, label: String) -> void:
	if not condition:
		print("FAIL ", label)
		failures += 1


func _landmarks(paths: SchoolPaths, name: String, count: int) -> void:
	var chart: IllustratedChart = IllustratedChart.new(paths, name, Vector2.ZERO)
	_expect(chart.pins.size() == count, name + " map size")
	var printed: Array[Vector2] = []
	for key: String in chart.sites:
		var marker: Vector2 = paths.site(key).chart
		_expect(
			marker != Vector2.ZERO and marker not in printed,
			"unique ink position " + name + "/" + key
		)
		printed.append(marker)
		var origin: Vector2 = chart.sites[key]
		_expect(chart.project(origin) == marker, key + " anchored")
		for i: int in range(8):
			var near: Vector2 = origin + Vector2.from_angle(PI * i * 0.25) * 0.10
			var projected: Vector2 = chart.project(near)
			if projected.distance_to(marker) > 0.42:
				_expect(
					false,
					(
						"continuous "
						+ key
						+ " "
						+ str(origin)
						+ " "
						+ str(marker)
						+ " to "
						+ str(projected)
					)
				)
				break
		if name == "valley":
			for direction: Vector2 in [Vector2.UP, Vector2.DOWN, Vector2.RIGHT, Vector2.LEFT]:
				var next: String = chart.next(key, direction)
				if next:
					_expect((chart.pins[next] - marker).dot(direction) > 0.0, "direction " + key)
	if name == "valley":
		_expect(chart.next("yard", Vector2.LEFT) == "stars", "observatory to the left")
		_expect(chart.next("yard", Vector2.RIGHT) == "bells", "tower to the right")
		var jump: float = 0
		var last: Vector2 = chart.project(Vector2.ZERO)
		for index: int in range(3300):
			var at: Vector2 = Vector2(0, float(index) * 0.1)
			var marker: Vector2 = chart.project(at)
			jump = maxf(jump, last.distance_to(marker))
			last = marker
		print("Largest marker step per decimetre ", jump)
		_expect(jump < 0.7, "no sudden jumps south of the railway")


func _relocate() -> void:
	var scene: Campus = preload("res://game/scenes/courtyard.tscn").instantiate()
	var stop: WorldAnchor = scene.get_node("Destinations/Двор замка")
	var before: Vector3 = stop.position
	stop.position += Vector3(3.2, 0, -1.7)
	stop.chart_position = Vector2(46, 45)
	var copy: WorldAnchor = stop.duplicate() as WorldAnchor
	copy.name = "Переулок"
	copy.key = "lane"
	copy.caption = "Переулок"
	copy.position += Vector3(1.7, 0, 2.1)
	copy.chart_position = Vector2.ZERO
	scene.add_child(copy)
	copy.owner = scene
	var packed: PackedScene = PackedScene.new()
	_expect(packed.pack(scene) == OK, "save a changed courtyard")
	var paths: SchoolPaths = SchoolPaths.new(packed)
	var point: Vector2 = SchoolPaths.flat(stop.position)
	var chart: IllustratedChart = IllustratedChart.new(paths, "valley", point)
	_expect(
		chart.nearest == "yard" and chart.location == stop.chart_position, "moved pin and drawing"
	)
	_expect(chart.sites.yard == point and point != SchoolPaths.flat(before), "moved destination")
	_expect(chart.pins.has("lane") and chart.pins.lane != Vector2.ZERO, "optional placement")
	_expect(str(paths.site("lane").title) == "Переулок", "caption survives packing")
	stop.free()
	_expect(packed.pack(scene) == OK, "remove a destination")
	paths = SchoolPaths.new(packed)
	chart = IllustratedChart.new(paths, "valley", point)
	_expect(not chart.pins.has("yard") and chart.pins.has("lane"), "no phantom stop")
	scene.free()
