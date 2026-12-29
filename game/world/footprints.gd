class_name SnowTracks
extends MultiMeshInstance3D

## A circular buffer shared by both boots and the companion's paws.
## Fading happens on the GPU. Once the last mark is gone this mesh sleeps.
const CAPACITY: int = 140
const LIFE: float = 9.5
var boots: int = 0
var paws: int = 0
var _material: ShaderMaterial
var _time: float = 0
var _last: float = -LIFE
var _pet: Vector3 = Vector3.INF
var _side: int = 1
var _index: int = 0


func _ready() -> void:
	var quad: PlaneMesh = PlaneMesh.new()
	quad.size = Vector2.ONE
	_material = ShaderMaterial.new()
	_material.shader = preload("res://game/shaders/footprints.gdshader")
	_material.set_shader_parameter("marks", preload("res://assets/effects/footprints.webp"))
	material_override = _material
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	multimesh = MultiMesh.new()
	multimesh.transform_format = MultiMesh.TRANSFORM_3D
	multimesh.use_custom_data = true
	multimesh.mesh = quad
	multimesh.instance_count = CAPACITY
	reset()


func reset() -> void:
	_index = 0
	_last = _time - LIFE
	_pet = Vector3.INF
	paws = 0
	boots = 0
	multimesh.visible_instance_count = 0
	hide()


func advance(delta: float) -> void:
	_time += delta
	if not visible:
		return
	if _time - _last >= LIFE:
		hide()
		multimesh.visible_instance_count = 0
		_index = 0
		return
	_material.set_shader_parameter("seconds", _time)


func step(walker: Traveller, landed: bool) -> void:
	var feet: Footwork = walker.feet
	if walker.air_time == 0 and walker.swimming < 0.08 and walker.skating < 0.1:
		if walker.form:
			# Paws of the hero, the bird leaves none while it flies.
			var guise: HeroForm = walker.hero.guise
			if guise.strike >= 0 and guise.rig and walker.velocity.length_squared() > 0.03:
				_put(walker, guise.print_at(guise.strike), walker.hero.rotation.y, true)
		elif landed:
			for contact: Vector3 in feet.contacts:
				_put(walker, contact, walker.hero.rotation.y, false)
		elif feet.strike >= 0 and walker.velocity.length_squared() > 0.03:
			_put(walker, feet.contacts[feet.strike], walker.hero.rotation.y, false)
	var pet: SchoolActor = walker.pet
	if not pet.visible or pet.pace <= 0.15 or pet.swimming > 0.08:
		return
	var position_now: Vector3 = pet.position
	if _pet.is_finite() and _pet.distance_squared_to(position_now) < 0.236:
		return
	_pet = position_now
	_side = -_side
	for lead: float in [0.12, -0.13]:
		var paw: Vector3 = position_now + pet.basis * Vector3(0.064 * _side, 0, -lead)
		_put(walker, paw, pet.rotation.y, true)


func _put(walker: Traveller, contact: Vector3, yaw: float, animal: bool) -> void:
	var at: Vector2 = SchoolPaths.flat(contact)
	var paths: SchoolPaths = walker.paths
	var mask: int = walker.secret_mask
	if not paths.snowy(at, mask):
		return
	var ground: Vector3 = paths.ground(at, mask)
	if absf(ground.y - contact.y) > 0.21:
		return
	var normal: Vector3 = paths.normal(at, mask)
	var lift: float = 0.013 if animal else 0.012
	var size: Vector3 = Vector3(0.165, 1, 0.33) if animal else Vector3(0.229, 1, 0.423)
	var pose: Basis = (
		Basis(Quaternion(Vector3.UP, normal)) * Basis(Vector3.UP, yaw) * Basis.from_scale(size)
	)
	var mark: Transform3D = Transform3D(pose, ground + normal * lift)
	multimesh.set_instance_transform(_index, mark)
	multimesh.set_instance_custom_data(
		_index, Color(_time, 1 if animal else 0, 0.49 if animal else 0.41, 1)
	)
	_index = (_index + 1) % CAPACITY
	if animal:
		paws += 1
	else:
		boots += 1
	_last = _time
	multimesh.visible_instance_count = mini(CAPACITY, multimesh.visible_instance_count + 1)
	_material.set_shader_parameter("seconds", _time)
	show()
