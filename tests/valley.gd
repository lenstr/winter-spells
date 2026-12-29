extends SceneTree

var failures: int = 0


func _expect(condition: bool, label: String) -> void:
	if not condition:
		print("FAIL ", label)
		failures += 1


func _initialize() -> void:
	var baseline: SchoolPaths = SchoolPaths.new()
	var valley: Node3D = Node3D.new()
	valley.name = "Valley"
	var lake: LakeSurface = preload("res://game/places/lake.tscn").instantiate() as LakeSurface
	valley.add_child(lake)
	lake.owner = valley
	lake.position = Vector3(39.4, 0, 50.5)
	lake.rotation.y = -PI / 2
	var roads: Node3D = preload("res://game/places/valley_roads.tscn").instantiate() as Node3D
	var tree: WorldPiece = roads.get_node("Treeline/Maple001")
	var post: WorldPiece = roads.get_node("Lanterns/Post1")
	var former: Vector2 = SchoolPaths.flat(tree.position)
	var old_post: Vector2 = SchoolPaths.flat(post.position)
	var origin: Vector2 = Vector2(30, 42)
	var foot: Vector2 = Vector2(21, 39.5)
	_expect(baseline.immersion(origin) > 0.99, "deep water")
	_expect(
		baseline.immersion(foot) == 0 and baseline.flags(foot) & SchoolPaths.PIER != 0, "dry pier"
	)
	_expect(not baseline.can_step(old_post), "lamp blocks")
	_expect(not baseline.can_step(former), "maple blocks")
	tree.owner = null
	post.owner = null
	tree.reparent(valley, false)
	post.reparent(valley, false)
	tree.owner = valley
	post.owner = valley
	tree.position = Vector3(-2, 0, 31)
	post.position = Vector3(1.7, 0, 28)
	var mill: Node3D = preload("res://game/places/mill.tscn").instantiate() as Node3D
	valley.add_child(mill)
	mill.owner = valley
	mill.position = Vector3(-11, 0, 45)
	mill.rotation.y = PI / 2
	var cottage: Node3D = preload("res://game/places/cottage.tscn").instantiate() as Node3D
	valley.add_child(cottage)
	cottage.owner = valley
	cottage.position = Vector3(10, 0, 39)
	var next: PackedScene = PackedScene.new()
	_expect(next.pack(valley) == OK, "serialize valley")
	var changed: SchoolPaths = SchoolPaths.new(null, next)
	_expect(changed.can_step(former) and changed.can_step(old_post), "no old tree or lantern")
	_expect(
		not changed.can_step(Vector2(-2, 31)) and not changed.can_step(Vector2(1.7, 28)),
		"new obstacles"
	)
	_expect(changed.immersion(Vector2(39.4, 50.5)) > 0.99, "moved shore")
	_expect(not changed.flags(foot) & SchoolPaths.PIER, "no ghost pier")
	var arrival: Vector2 = SchoolPaths.flat(School.point(changed.site("lake")))
	_expect(
		changed.flags(arrival) & SchoolPaths.PIER != 0 and changed.immersion(arrival) == 0,
		"rotated pier"
	)
	_expect(not changed.route(Vector2(0, 21), arrival).is_empty(), "route to moved lake")
	var mill_old: Vector2 = Vector2(53, -25)
	var mill_new: Vector2 = Vector2(-11, 45)
	_expect(
		(
			baseline.flags(mill_old) & SchoolPaths.SKY == 0
			and changed.flags(mill_old) & SchoolPaths.SKY != 0
		),
		"no ghost mill roof"
	)
	_expect(changed.altitude(mill_new) >= 21, "new clearance")
	_expect(changed.flags(mill_new + Vector2.RIGHT * 5.2) & SchoolPaths.SKY == 0, "avoid rotor")
	_expect(
		changed.can_step(Vector2(-27.17, 42)) and changed.can_step(Vector2(53, -28.17)),
		"no old walls"
	)
	_expect(
		not changed.can_step(Vector2(10, 35.86)) and not changed.can_step(Vector2(-14.17, 45)),
		"new walls"
	)
	var brew: Vector2 = SchoolPaths.flat(School.point(changed.site("brew")))
	_expect(brew.is_equal_approx(Vector2(9.53, 39.555)), "brew goal follows kettle")
	_expect(not changed.route(mill_new, brew).is_empty(), "route between relocated buildings")
	valley.free()
	roads.free()
	print("Valley placement failures ", failures)
	quit(1 if failures else 0)
