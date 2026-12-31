extends SceneTree

## Rigs, transformations and gaits of all animal forms, without a GPU.
var failures: int = 0


func _initialize() -> void:
	_run.call_deferred()


func _expect(condition: bool, label: String) -> void:
	if not condition:
		print("FAIL ", label)
		failures += 1


func _run() -> void:
	var hero: SchoolActor = SchoolActor.new()
	root.add_child(hero)
	hero.outfit(Progress.new(), "winter")
	var form: HeroForm = hero.disguise()
	hero.animate(0.02)
	_expect(hero.rig.visible and form.body() == hero.rig, "wizard by default")
	for id: String in HeroForm.IDS:
		_expect(id in HeroForm.TITLES and id in HeroForm.SIZE, "described " + id)
		_transform(hero, id)
		_measure(hero, id)
		if id == "fish":
			_swim(hero)
		else:
			_gait(hero, id)
		_finite(hero, id)
	_changes(hero)
	_woodland_gift()
	hero.free()
	print("Forms, gaits, reversals and joints, failures ", failures)
	quit(1 if failures else 0)


func _woodland_gift() -> void:
	var save: Progress = Progress.new()
	save.learn("mole")
	var restored: Progress = Progress.decode(save.encode(), 0)
	_expect(restored.knows("mole"), "the woodland gift survives a restart")
	_expect("mole" not in SpellCourse.spells(0), "the school does not teach the gift")
	_expect(SpellCourse.next(restored, 0) == "mouse", "the gift does not skip a lesson")


func _pass(hero: SchoolActor, seconds: float, speed: float = 0, step: float = 1.0 / 60) -> void:
	for i: int in range(roundi(seconds / step)):
		hero.position.z -= speed * step
		hero.pace = lerpf(hero.pace, minf(1, speed / 5.4), 0.2)
		hero.animate(step)


func _transform(hero: SchoolActor, id: String) -> void:
	hero.guise.become(id)
	var last: float = hero.guise.body().scale.y
	var largest: float = 0
	for i: int in range(60):
		hero.animate(1.0 / 60)
		var size: float = hero.guise.body().scale.y
		largest = maxf(largest, absf(size - last))
		last = size
	_expect(largest < 0.25, "%s grows smoothly %.2f" % [id, largest])
	_expect(hero.guise.shown == id and not hero.guise.changing, "becomes " + id)
	_expect(not hero.rig.visible and hero.guise.rig.visible, "one figure at a time")
	_expect(is_equal_approx(hero.guise.rig.scale.x, 1), "full size " + id)


## The figure must fit the published size, used for the gap in the dungeon.
func _measure(hero: SchoolActor, id: String) -> void:
	var box: AABB = AABB()
	var rig: Skeleton3D = hero.guise.rig
	for part: MeshInstance3D in rig.find_children("*", "MeshInstance3D", true, false):
		box = box.merge(part.mesh.get_aabb())
	var size: Vector3 = HeroForm.SIZE[id]
	if id == "eagle":
		return
	_expect(box.size.x < size.x + 0.17, "%s width %.3f" % [id, box.size.x])
	_expect(box.end.y < size.y + 0.03, "%s height %.3f" % [id, box.end.y])
	_expect(box.position.y > -0.03, "%s stands on the ground %.3f" % [id, box.position.y])
	if id == "mouse":
		_expect(size.x < 0.25 and size.y < 0.3, "a mouse fits a narrow gap")


## Paws carry the body: they stay near the floor and do not skate.
func _gait(hero: SchoolActor, id: String) -> void:
	for speed: float in [2.2, 4.1, 7.2]:
		_pass(hero, 0.8, speed)
		var strikes: int = 0
		var lowest: float = INF
		var highest: float = -INF
		for i: int in range(120):
			_pass(hero, 1.0 / 60, speed)
			if hero.guise.strike >= 0:
				strikes += 1
			for paw: int in range(2):
				var y: float = hero.guise.print_at(paw).y
				_expect(is_equal_approx(y, hero.global_position.y), "prints lie on the ground")
				var ankle: Vector3 = hero.guise._at("leg_%d_foot" % paw, Vector3.ZERO)
				lowest = minf(lowest, ankle.y)
				highest = maxf(highest, ankle.y)
		if id == "eagle" and speed > 4:
			_expect(strikes == 0 and lowest > 0.4, "the eagle flies %.2f" % lowest)
			continue
		_expect(strikes >= 4, "%s steps %d at %.1f" % [id, strikes, speed])
		_expect(lowest > -0.02, "%s paws above the floor %.3f" % [id, lowest])
		_expect(highest - lowest > 0.008, "%s lifts its paws" % id)
	hero.swimming = 1
	_pass(hero, 1, 3)
	hero.swimming = 0
	for i: int in range(20):
		hero.jump = i / 20.0
		_pass(hero, 1.0 / 60, 3)
	hero.jump = 0
	hero.landing = 0.8
	_pass(hero, 0.1)
	hero.landing = 0
	_pass(hero, 6)


func _swim(hero: SchoolActor) -> void:
	var form: HeroForm = hero.guise
	_expect(form.gait.legs.is_empty(), "fish has no feet")
	_pass(hero, 1)
	_expect(form.gait.lift > 0.18, "fish hovers off the ground")
	hero.swimming = 1
	_pass(hero, 1.0, 3.9)
	var low: float = INF
	var high: float = -INF
	for frame: int in range(90):
		_pass(hero, 1.0 / 60, 3.9)
		var x: float = form._at(&"veil", Vector3.BACK * 0.18).x
		low = minf(low, x)
		high = maxf(high, x)
		_expect(form.strike == -1, "no footsteps or tracks")
	_expect(high - low > 0.18, "the fish beats its tail")
	_expect(form.gait.lift < 0.02, "follow the waterline")
	form.submerged = true
	_pass(hero, 1.0, 4)
	_expect(form.gait.lift > 0.5, "underwater camera height")
	form.submerged = false
	hero.swimming = 0


func _finite(hero: SchoolActor, id: String) -> void:
	var rig: Skeleton3D = hero.guise.rig
	for i: int in range(rig.get_bone_count()):
		var pose: Transform3D = rig.get_bone_global_pose(i)
		_expect(pose.is_finite(), "%s bone %s" % [id, rig.get_bone_name(i)])
	for key: StringName in [&"arm_1_tip", &"head", &"arm_0_wrist", &"leg_1_ankle", &"waist"]:
		var at: Vector3 = hero.joint(key) - hero.global_position
		_expect(at.is_finite() and at.length() < 2.2, "%s joint %s" % [id, key])


func _changes(hero: SchoolActor) -> void:
	var form: HeroForm = hero.guise
	# Change of mind on every frame of the transformation.
	for frame: int in range(1, 46, 4):
		form.become("cat")
		_pass(hero, 1.2)
		form.become("dog")
		for i: int in range(frame):
			hero.animate(1.0 / 60)
		form.become("cat")
		_pass(hero, 1.2)
		_expect(form.shown == "cat" and form.rig.visible, "back to the cat after %d" % frame)
		_expect(is_equal_approx(form.rig.scale.x, 1), "cat regains its size")
	form.become("mouse")
	hero.animate(0.2)
	form.drop()
	_expect(hero.rig.visible and form.rig == null and form.id.is_empty(), "dropped at once")
	_expect(hero.rig.scale.is_equal_approx(Vector3.ONE), "whole wizard")
	_expect(is_zero_approx(form.crouch) and is_equal_approx(form.closeness, 1), "same camera")
	form.become("fox")
	_pass(hero, 1)
	form.become("")
	_pass(hero, 1.2)
	_expect(hero.rig.visible and form.rig == null, "undone")
	hero.outfit(Progress.new(), "summer")
	_expect(hero.rig.visible, "dressed for another season")
	form.become("fox")
	_pass(hero, 1)
	hero.outfit(Progress.new(), "autumn")
	hero.animate(0.01)
	_expect(not hero.rig.visible and form.rig.visible, "a new season keeps the fox")
