class_name ContactShadows
extends MultiMeshInstance3D

## Contact shadows remain attached on stairs and become softer when airborne.
const SHADE: Shader = preload("res://game/shaders/contact.gdshader")
var _count: int = 0
var _mask: int = 0


func _ready() -> void:
	var plane: PlaneMesh = PlaneMesh.new()
	plane.size = Vector2.ONE
	var pigment: ShaderMaterial = ShaderMaterial.new()
	pigment.shader = SHADE
	plane.material = pigment
	cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	multimesh = MultiMesh.new()
	multimesh.transform_format = MultiMesh.TRANSFORM_3D
	multimesh.use_colors = true
	multimesh.mesh = plane
	multimesh.instance_count = 64
	multimesh.visible_instance_count = 0


func _put(paths: SchoolPaths, actor: Node3D, radius: float, lift: float = 0) -> void:
	if not actor or not actor.is_visible_in_tree() or _count >= multimesh.instance_count:
		return
	var at: Vector2 = SchoolPaths.flat(actor.global_position)
	var floor_y: float = paths.height(at, _mask)
	var above: float = actor.global_position.y - floor_y + lift
	if above > 3.6 or above < -0.07:
		return
	var ramp: float = maxf(0, above)
	var scale_now: float = radius * (1 + 0.29 * ramp)
	var right: Vector3 = Vector3.RIGHT
	var forward: Vector3 = Vector3.BACK
	var region: SceneLayout.Shape = paths.surface(at, _mask)
	if region and region.rise != 0:
		right.y = (region.level(at + Vector2.RIGHT * 0.1) - floor_y) * 10
		forward.y = (region.level(at + Vector2.DOWN * 0.1) - floor_y) * 10
	elif not region and at.y > 75:
		right.y = (paths.height(at + Vector2.RIGHT * 0.2) - floor_y) * 5
		forward.y = (paths.height(at + Vector2.DOWN * 0.2) - floor_y) * 5
	var normal: Vector3 = forward.cross(right).normalized()
	var pose: Basis = Basis(right * scale_now * 1.41, normal, forward * scale_now * 1.15)
	var lifted: Vector3 = Vector3(at.x, floor_y + (0.138 if at.y > 200 else 0.063), at.y)
	multimesh.set_instance_transform(_count, Transform3D(pose, lifted))
	multimesh.set_instance_color(_count, Color(Color.WHITE, 0.87 / (1 + ramp * 2.15)))
	_count += 1


func update(stage: Stage) -> void:
	var paths: SchoolPaths = stage.traveller.paths
	_count = 0
	_mask = stage.traveller.secret_mask
	if stage.finale.active:
		for performer: SchoolActor in stage.finale.cast:
			_put(paths, performer, 1.04)
	_put(paths, stage.traveller.hero, stage.traveller.hero.disguise().shadow())
	_put(stage.context.paths, stage.flight.mount.griffin, 2.52)
	if stage.partner_mount:
		_put(paths, stage.partner_mount.griffin, 2.52)
	_put(paths, stage.traveller.pet, 0.66)
	if stage.partner:
		_put(paths, stage.partner, stage.partner.disguise().shadow())
	_put(paths, stage.partner_pet, 0.66)
	for actor: SchoolActor in stage.people:
		if (
			PhoneGraphics.enabled
			and actor.position.distance_squared_to(stage.traveller.hero.position) > 400
		):
			continue
		_put(paths, actor, actor.scale.x)
	for hare: HareWalk in stage.wildlife.hares:
		_put(paths, hare.site.joints.rig, 0.66 * hare.site.height, hare.site.leap * 0.76)
	for person: Neighbour in stage.locals.residents:
		if person.actor:
			_put(paths, person.actor, person.post.stature)
	for actor: Centaur in stage.forest.residents:
		if actor.piece.rig and actor.piece.rig.is_visible_in_tree():
			_put(paths, actor.piece, 2.1)
	multimesh.visible_instance_count = _count
