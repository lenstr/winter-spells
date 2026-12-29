extends SceneTree

var failures: int = 0
var checks: int = 0


func _initialize() -> void:
	_run.call_deferred()


func _run() -> void:
	for angle: float in [-2.7, -PI / 2, -0.41, 0, 0.94, 1.81, PI]:
		for scale_factor: float in [0.59, 1.0, 1.64]:
			_shapes(angle, scale_factor)
			_doors(angle, scale_factor, false)
			_doors(angle, scale_factor, true)
	_bounds()
	_sparks()
	print("Spell contacts ", checks, " checks, failures ", failures)
	quit(1 if failures > 0 else 0)


func _expect(condition: bool, reason: String) -> void:
	checks += 1
	if not condition:
		if failures < 12:
			print("FAIL ", reason)
		failures += 1


func _shapes(angle: float, magnitude: float) -> void:
	var post: StaticBody3D = StaticBody3D.new()
	post.position = Vector3(19.913, 6.1, -13.919)
	post.rotation.y = angle
	post.scale = Vector3.ONE * magnitude
	var child: CollisionShape3D = CollisionShape3D.new()
	post.add_child(child)
	var box: BoxShape3D = BoxShape3D.new()
	box.size = Vector3(0.82, 1.76, 0.54)
	var cylinder: CylinderShape3D = CylinderShape3D.new()
	cylinder.height = 1.44
	cylinder.radius = 0.37
	post.collision_layer = SceneLayout.ACTOR | SceneLayout.LENS
	var pose: Transform3D = post.transform
	for type: Shape3D in [box, cylinder]:
		child.shape = type
		var field: SceneLayout = SceneLayout.new()
		field.add_scene(post)
		for index: int in range(24):
			var radial: Vector3 = Vector3.RIGHT.rotated(Vector3.UP, index * TAU / 24)
			var direction: Vector3 = (
				radial
				if type == cylinder
				else Vector3.RIGHT.rotated(Vector3.UP, (index % 4) * PI / 2)
			)
			var reach: float = cylinder.radius
			if type == box:
				reach = box.size.x / 2 if index % 2 == 0 else box.size.z / 2
			var offset: Vector3 = Vector3.UP * (0.43 * sin(index))
			if index >= 22:
				direction = Vector3.UP if index == 22 else Vector3.DOWN
				reach = box.size.y / 2 if type == box else cylinder.height / 2
				offset = Vector3(0.01, 0, -0.03)
			var origin: Vector3 = pose * (offset + direction * 2)
			var end: Vector3 = pose * (offset - direction * 1.1)
			var expected: Vector3 = pose * (offset + direction * reach)
			var normal: Vector3 = (pose.basis * direction).normalized()
			var contact: SpellImpact = SpellImpact.new(origin, end)
			var nearest: float = field.first_hit(
				origin, end, SceneLayout.LENS, 0, 0, false, contact
			)
			_expect(nearest == contact.fraction and nearest > 0 and nearest < 1, "first obstacle")
			_expect(
				contact.point().distance_to(expected) < 0.00006,
				"contact on surface, no camera padding"
			)
			_expect(contact.normal.dot(normal) > 0.999, "normal in rotated frame")
			_expect(
				contact.hotspot().distance_to(expected + normal * 0.058) < 0.00006,
				"glow in front of face"
			)
			_expect(
				field.first_hit(origin, end, SceneLayout.LENS) < nearest,
				"camera clearance retained"
			)
			contact.offer(end, Vector3.UP)
			_expect(contact.point().distance_to(expected) < 0.00006, "near point wins")
	post.free()


func _doors(angle: float, magnitude: float, slide: bool) -> void:
	var door: SchoolDoor = SchoolDoor.new()
	door.position = Vector3(3.13, 7.63, 10.02)
	door.rotation.y = angle
	door.scale = Vector3.ONE * magnitude
	door.opening = 2.28 if slide else 6.46
	door.sliding = slide
	root.add_child(door)
	for fraction: float in [0.0, 0.15, 0.4, 0.63, 0.89, 1]:
		door.amount = fraction
		var smooth: float = School.smooth(0, 1, fraction)
		var turn: float = 0 if slide else 1.49 * smooth
		var span: float = door.opening * 0.25
		var gap: float = span + door.slide_offset * smooth if slide else span * (2 - cos(turn))
		for side: float in [-1, 1]:
			var middle: Vector3 = Vector3(gap * side, 1.72, sin(turn) * span)
			var normal: Vector3 = Vector3.BACK.rotated(Vector3.UP, turn * side)
			var from: Vector3 = door.to_global(middle + normal * 1.12)
			var to: Vector3 = door.to_global(middle - normal * 0.1)
			var state: SpellImpact = SpellImpact.new(from, to)
			var earliest: float = Sightline._panels(door, from, to, 0, state)
			if slide and fraction >= 0.988:
				_expect(
					earliest == INF and not state.has_surface(), "panels retracted into the wall"
				)
				continue
			var face: Vector3 = door.to_global(middle + normal * 0.105)
			_expect(
				earliest == state.fraction and state.has_surface(), "sliding and swinging leaves"
			)
			_expect(state.point().distance_to(face) < 0.00005, "leaf contact in local space")
			_expect(state.normal.dot(to.direction_to(from)) > 0.999, "moving panel normal")
	var front: Vector3 = door.to_global(Vector3(0, 1.6, 3))
	var back: Vector3 = door.to_global(Vector3(0, 1.6, -3))
	_expect(Sightline._panels(door, front, back, 0) == INF, "no invisible door in clear opening")
	door.free()


func _bounds() -> void:
	var panel: StaticBody3D = StaticBody3D.new()
	var shape: CollisionShape3D = CollisionShape3D.new()
	shape.shape = BoxShape3D.new()
	panel.collision_layer = SceneLayout.FRAME
	panel.add_child(shape)
	var layout: SceneLayout = SceneLayout.new()
	layout.add_scene(panel)
	var first: Vector3 = Vector3.LEFT * 3
	var last: Vector3 = Vector3.RIGHT * 3
	var aim: SpellImpact = SpellImpact.new(first, last)
	_expect(layout.crosses(first, last, SceneLayout.LENS), "camera proxy")
	_expect(not layout.crosses(first, last, SceneLayout.ACTOR), "free of actor collision")
	_expect(
		layout.first_hit(first, last, SceneLayout.LENS, 0, 0, false, aim) == INF,
		"cast uses actual opening"
	)
	panel.free()


func _sparks() -> void:
	for rate: int in [15, 30, 60, 120]:
		for normal: Vector3 in [
			Vector3.UP, Vector3.DOWN, Vector3.RIGHT, Vector3(0.24, 0.7, -0.43).normalized()
		]:
			var face: SpellImpact = SpellImpact.new(normal, -normal)
			face.accept(0.5, -normal)
			_expect(face.normal.dot(normal) > 0.999, "two-sided face")
			var ember: Conjuring.Spark = Conjuring.Spark.new()
			ember.surface = face
			ember.at = face.hotspot()
			ember.velocity = -normal * 4.82 + Vector3(0.8, 0.31, 0.17)
			ember.gravity = 4.2
			ember.life = 2
			for i: int in range(rate):
				ember.advance(1.0 / rate)
				_expect(ember.at.dot(normal) > 0.0139, "spark stays on viewer side")
