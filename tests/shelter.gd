extends SceneTree

var failures: int = 0
var checks: int = 0


func _initialize() -> void:
	var paths: SchoolPaths = SchoolPaths.new()
	var start: int = Time.get_ticks_usec()
	var roof: WeatherRoof = paths.layout.shelter()
	var build_ms: float = (Time.get_ticks_usec() - start) * 0.001
	print("SHELTER ", roof.count, " areas, ", roof.image.get_size(), " ", build_ms, " ms")
	_check(roof == paths.layout.shelter(), "reuse in the second view")
	_check(roof.count > 120, "covered rooms and galleries")
	_check(roof.image.get_size().x <= 2048 and roof.image.get_size().y <= 2048, "bounded atlas")
	_check(roof.height(Vector2(-1.78, 11.02)) == 0, "open courtyard")
	_check(roof.height(Vector2(0, -22.3)) > 7, "clock arch")
	_check(roof.height(Vector2(44, -55)) > 14, "covered walk")
	_check(roof.height(Vector2(44, -51)) == 0, "snow beyond the arches")
	for item: SceneLayout.Shape in paths.layout._shapes:
		if item.roof <= 0:
			continue
		var forward: Transform2D = item.inverse.affine_inverse()
		for x: int in range(-4, 5):
			for y: int in range(-4, 5):
				var local: Vector2 = Vector2(x, y) * 0.25 * item.extent
				var world: Vector2 = forward * local
				if item.covers(world, 0):
					var height: float = roof.height(world)
					_check(
						height + 0.001 >= item.roof,
						(
							"roof over %s at %s expected %.2f got %.2f"
							% [item.zone, world, item.roof, height]
						)
					)
	_reposition()
	print("Shelter probes ", checks, ", failures ", failures)
	quit(1 if failures else 0)


func _check(condition: bool, reason: String) -> void:
	checks += 1
	if not condition:
		failures += 1
		if failures <= 9:
			print("FAIL ", reason)


func _reposition() -> void:
	var gallery: Node3D = preload("res://game/rooms/bridge_grove.tscn").instantiate() as Node3D
	var bridge: FloorRegion = gallery.get_node("Bridge")
	var layout: SceneLayout = SceneLayout.new()
	gallery.position = Vector3(26.0, 12.0, 42.0)
	gallery.rotation.y = -0.71
	layout.add_scene(gallery)
	var initial: Vector2 = SchoolPaths.flat(gallery.transform * Vector3(0, 0, -6))
	var beyond: Vector2 = SchoolPaths.flat(gallery.transform * Vector3(3.1, 0, -6))
	_check(layout.shelter().height(initial) > 18.8, "the pitched roof reaches its ridge")
	var eave: Vector2 = SchoolPaths.flat(gallery.transform * Vector3(2.04, 0, -6))
	_check(layout.shelter().height(eave) > 18.8, "protection under a rotated overhang")
	_check(layout.floor_at(eave, 0) == null, "no walking surface over the balustrade")
	bridge.roof_overhang = 0
	layout = SceneLayout.new()
	layout.add_scene(gallery)
	_check(layout.shelter().height(eave) == 0, "overhang follows the inspector")
	bridge.roof_overhang = 0.48
	_check(layout.shelter().height(beyond) == 0, "corners outside a rotated gallery")
	gallery.position += Vector3(18, 3, -8)
	bridge.roof_height = 8.5
	layout = SceneLayout.new()
	layout.add_scene(gallery)
	var moved: Vector2 = SchoolPaths.flat(gallery.transform * Vector3(0, 0, -6))
	_check(layout.shelter().height(initial) == 0, "old place uncovered")
	_check(absf(layout.shelter().height(moved) - 23.5) < 0.001, "explicit height follows movement")
	gallery.position.y = 113
	layout = SceneLayout.new()
	layout.add_scene(gallery)
	_check(absf(layout.shelter().height(moved) - 121.5) < 0.001, "roof at mountain altitude")
	bridge.weather_cover = 1
	layout = SceneLayout.new()
	layout.add_scene(gallery)
	_check(layout.shelter().height(moved) == 0, "artist can remove a roof")
	gallery.free()
