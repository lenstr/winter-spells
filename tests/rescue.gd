extends SceneTree

var failures: int = 0


func _expect(condition: bool, label: String) -> void:
	if not condition:
		print("FAIL ", label)
		failures += 1


func _initialize() -> void:
	call_deferred("_test")


func _test() -> void:
	for hz: int in [12, 30, 60, 120]:
		_encounter(false, hz)
		_encounter(true, hz)
	var start: int = Time.get_ticks_usec()
	var scene: MoonGrotto = preload("res://game/depths/grotto.tscn").instantiate() as MoonGrotto
	root.add_child(scene)
	scene.position = Vector3(3000, 0, -40)
	print("Grotto setup ms ", 0.001 * (Time.get_ticks_usec() - start))
	for group: EncounterZone in [scene.crab_area, scene.shark_area]:
		for actor: ReefFoe in group.actors:
			_shot(actor)
	_independent_poses(scene.crab_area)
	_layout(scene)
	scene.free()
	print("Rescue failures ", failures)
	quit(failures)


func _independent_poses(first: EncounterZone) -> void:
	var second: EncounterZone = (
		preload("res://game/depths/crabs.tscn").instantiate() as EncounterZone
	)
	root.add_child(second)
	for i: int in range(first.actors.size()):
		var attacking: ReefFoe = first.actors[i]
		var resting: ReefFoe = second.actors[i]
		attacking.animate(2, 1, 0)
		resting.animate(1, 0, 0.5)
		var active: MeshInstance3D = attacking.rig.get_child(0) as MeshInstance3D
		var idle: MeshInstance3D = resting.rig.get_child(0) as MeshInstance3D
		var material: ShaderMaterial = active.material_override as ShaderMaterial
		_expect(material != idle.material_override, "one attack glow per screen")
		_expect(
			is_same(material.get_shader_parameter("response"), Vector3(2, 1, 0)),
			"an impact on the other screen does not overwrite the warning"
		)
	second.free()


func _encounter(shark: bool, hz: int) -> void:
	var fight: ReefFight = ReefFight.new(shark)
	var dt: float = 1.0 / hz
	var before: float = fight.impact - 0.58
	while fight.elapsed < before:
		if fight.hidden:
			_expect(not fight.strike(0), "no invisible shark hits")
		fight.advance(dt)
	_expect(fight.warning and fight.charge > 0, "warning before attack")
	_expect(fight.strike(0) and fight.blocked and fight.charge == 0, "interception")
	_expect(not fight.strike(0), "hit cooldown")
	while fight.cycle < 1:
		fight.advance(dt)
	_expect(fight.shield == 4 and not fight.blocked, "keep shield")
	_expect(fight.attacker == (0 if shark else 1), "next enemy")
	for n: int in range(260 * hz):
		fight.advance(dt)
		if fight.shield == 0:
			break
	_expect(fight.shield == 0 and not fight.strike(0), "out of hearts")
	var retry: ReefFight = ReefFight.new(shark)
	var landed: int = 0
	for n: int in range(30 * hz):
		retry.advance(dt)
		if retry.strike(retry.attacker):
			landed += 1
		if retry.won:
			break
	_expect(landed == 6 and retry.won and retry.shield == 4, "six successful hits")


func _shot(actor: ReefFoe) -> void:
	actor.show()
	var start: int = Time.get_ticks_usec()
	actor.prepare()
	var built: int = Time.get_ticks_usec()
	var peak: float = 0
	for j: int in range(8):
		var time: float = j * 0.52
		actor.animate(time, sin(time) * 0.46 + 0.5, sin(time) * 0.5 + 0.5)
		var aim: Vector3 = actor.aim()
		var camera: Vector3 = aim + Vector3(1.7, -0.43, 7.44)
		var at: int = Time.get_ticks_usec()
		var hit: Vector3 = actor.intersect(camera, camera.direction_to(aim))
		peak = maxf(peak, (Time.get_ticks_usec() - at) * 0.001)
		_expect(
			hit.is_finite() and camera.distance_to(hit) < camera.distance_to(aim),
			"centre hit " + actor.name
		)
		var sky: Vector3 = actor.intersect(camera, camera.direction_to(aim + Vector3.UP * 5))
		_expect(not sky.is_finite(), "empty ray")
	print(actor.name, " BVH ms ", 0.001 * (built - start), " click ms ", peak)


func _layout(scene: MoonGrotto) -> void:
	var paths: SchoolPaths = SchoolPaths.new(null, null, scene, 0.5)
	var first: Vector2 = SchoolPaths.flat(scene.crab_area.station.global_position)
	var second: Vector2 = SchoolPaths.flat(scene.shark_area.station.global_position)
	_expect(scene.crab_area.contains(scene.crab_area.station.global_position), "crab trigger")
	_expect(scene.shark_area.contains(scene.shark_area.station.global_position), "shark trigger")
	_expect(
		paths.zone(first) == "crab_hollow" and paths.zone(second) == "shark_den", "separate arenas"
	)
	_expect(paths.route(first, second, 3).is_empty(), "locked")
	_expect(not paths.route(first, second, 7).is_empty(), "gate opens")
	_expect(
		paths.can_step(Vector2(3007.2, -48), 7) and not paths.can_step(Vector2(3007.5, -48), 7),
		"width"
	)
	_expect(
		paths.can_step(Vector2(3000, -72.9), 7) and not paths.can_step(Vector2(3000, -73.12), 7),
		"cave end"
	)
	var old: Vector2 = SchoolPaths.flat(scene.grille.global_position)
	scene.grille.position.z += 2.41
	var after: Vector2 = SchoolPaths.flat(scene.grille.global_position)
	paths = SchoolPaths.new(null, null, scene, 0.5)
	_expect(paths.can_step(old, 3) and not paths.can_step(after, 3), "move grille")
