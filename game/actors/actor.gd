class_name SchoolActor
extends Node3D

const CHAIR: float = 0.642
const CARPET: float = 0.15

## A shared Godot skeleton drives the same character in the fitting room,
## on foot, on a mount, in a conversation and on the other player's screen.
var rig: Skeleton3D
var model_key: String = ""
var pace: float = 0.0
var swimming: float = 0.0
var riding: float = 0.0
var broom: bool = false
var carrying_ball: bool = false
var _reach_ball: float = 0
var saddle: SaddlePose
var hand_goal: Vector3 = Vector3.INF
var grasp: float = 0
var _cast_load: float = 0
var bank: float = 0.0
var wing_flex: float = 0.0
var downstroke: float = 0.0
var _beat: float = 0.0
var _wings: ShaderMaterial
var seated: float = 0.0
## Height of the pelvis on a seat. On the carpet the legs are stretched out.
var perch: float = CHAIR
var rug: float = 0.0
## The wand waits in a sleeve while both hands are busy.
var stowed: float = 0.0
## A seat keeps its bearing in a conversation. INF turns with the body.
var bearing: float = INF
var jump: float = 0.0
var lead: int = 0
var landing: float = 0.0
var glide: float = 0.0
var spell: float = 0.0
var target: Vector3 = Vector3.INF
var speech: float = -1.0
var sad: bool = false
var greet: float = 0.0
var gesture: String = "default"
var resting: float = 0
var offset: float = 0.0
var _pose_elapsed: float = 0
var phase: float = 0.0
var time: float = 0.0
var steps: float = 0.0
var coat: ShaderMaterial
var fabric: CostumeMotion
## The animal shown in place of the wizard. Only heroes have one.
var guise: HeroForm
var _bones: Dictionary[StringName, int] = {}
var _gaze: Vector2 = Vector2.ZERO
var _spell_blend: float = 0.0
var _color_index: int = -2
var _is_wizard: bool = false
var _person: bool = false
var _pet: bool = false
var _fox: bool = false
var _teacher: bool = false


func outfit(save: Progress, season: String, preview: HeroProfile = null) -> void:
	var profile: HeroProfile = preview if preview else save.profile
	var slot: int = profile.slot if preview else save.hero
	var variant: String = save.outfit()
	if preview:
		variant = "%d_%d" % [preview.robe, preview.style]
	show_model("hero%d" % slot, variant + "_" + season)
	var color_index: int = profile.colour if profile and profile.slot == slot else -1
	if _color_index == color_index:
		return
	_color_index = color_index
	coat.set_shader_parameter("tint_hair", color_index >= 0)
	if color_index >= 0:
		var colors: Array = School.info.locks[color_index]
		coat.set_shader_parameter("hair", School.color(colors[1]))
		coat.set_shader_parameter("highlights", School.color(colors[2]))


func resident(index: int, season: String) -> void:
	var record: Dictionary = School.inhabitants[index]
	show_model("people", "%d_%s" % [School.figure(index), season])
	_teacher = index < 5 or index >= 15
	offset = index * 1.916
	scale = Vector3.ONE * School.number(record.scale)


## A wizard of the register. All of them share the light school models.
func schoolmate(entry: PupilRoster.Entry, season: String) -> void:
	show_model("hero_school", entry.model(season))
	scale = Vector3.ONE * entry.stature
	offset = entry.index * 1.916
	if _color_index == entry.hair:
		return
	_color_index = entry.hair
	var colors: Array = School.info.locks[entry.hair]
	coat.set_shader_parameter("tint_hair", true)
	coat.set_shader_parameter("hair", School.color(colors[1]))
	coat.set_shader_parameter("highlights", School.color(colors[2]))
	coat.set_shader_parameter("passer_by", true)


func show_model(archive: String, model: String) -> void:
	var key: String = archive + "/" + model
	if model_key == key:
		return
	model_key = key
	var pack: ArtPack = ArtPack.get_pack(archive)
	if rig:
		rig.queue_free()
		rig.hide()
	rig = pack.make(model) as Skeleton3D
	assert(rig != null, "У модели нет скелета " + key)
	add_child(rig)
	_bones.clear()
	for i: int in range(rig.get_bone_count()):
		_bones[rig.get_bone_name(i)] = i
	if saddle:
		saddle.bind(rig)
	_is_wizard = archive.begins_with("hero")
	_fox = model.begins_with("fox")
	_pet = _fox or model.begins_with("cat")
	_person = _bones.has(&"mouth")
	_color_index = -2
	if _bones.has(&"wing_0"):
		var wing_part: MeshInstance3D = rig.get_child(0) as MeshInstance3D
		wing_part.extra_cull_margin = 4.2
		_wings = wing_part.material_override as ShaderMaterial
		_wings.set_shader_parameter("wing_bones", Vector2(_bones[&"wing_0"], _bones[&"wing_1"]))
	if _is_wizard:
		for i: int in range(rig.get_child_count()):
			var part: MeshInstance3D = rig.get_child(i) as MeshInstance3D
			if i == 0:
				coat = part.material_override.duplicate() as ShaderMaterial
			part.material_override = coat
		if not fabric:
			fabric = CostumeMotion.new()
		fabric.bind(rig, coat)
	animate(0.0)


func joint(id: StringName, relative: Vector3 = Vector3.ZERO) -> Vector3:
	if guise and guise.rig:
		return guise.joint(id, relative)
	if not _bones.has(id):
		return global_position + relative
	return rig.global_transform * (rig.get_bone_global_pose(_bones[id]) * relative)


func _rotate(id: StringName, angles: Vector3) -> void:
	if _bones.has(id):
		var basis: Basis = Basis.from_euler(angles, EULER_ORDER_XYZ)
		rig.set_bone_pose_rotation(_bones[id], basis.get_rotation_quaternion())


func _move(id: StringName, amount: Vector3) -> void:
	if _bones.has(id):
		rig.set_bone_pose_position(_bones[id], amount)


func _resize(id: StringName, amount: Vector3) -> void:
	if _bones.has(id):
		rig.set_bone_pose_scale(_bones[id], amount)


func animate(delta: float) -> void:
	if not rig:
		return
	time += delta
	var t: float = time + offset
	if _person:
		phase += delta * lerpf(8.67 + 1.69 * pace, 3.65, glide)
	else:
		phase += delta * (7.8 + pace * 7.8) * (1.0 - 0.748 * glide)
	steps += delta * (4.24 + 1.7 * pace)
	if _person and PhoneGraphics.enabled and speech < 0 and is_inside_tree():
		# Walking, conversations and doors still advance on every tick.
		# Avoid regenerating a full bone palette for unseen pupils.
		var camera: Camera3D = get_viewport().get_camera_3d()
		if camera:
			_pose_elapsed += delta
			var chest: Vector3 = global_position + Vector3.UP
			if (
				_pose_elapsed < 0.16
				and camera.global_position.distance_squared_to(chest) > 18.0 * 18.0
				and not camera.is_position_in_frustum(chest)
			):
				return
			delta = _pose_elapsed
			_pose_elapsed = 0
	var blink: float = minf(1.0, absf(fmod(t + 0.68, 3.91) - 2.45) * 13.0 + 0.04)
	_resize(&"eyes", Vector3(1, blink, 1))
	if _pet:
		_companion(t)
	elif _is_wizard or _person:
		_humanoid(t, delta)
	else:
		_griffin(t, delta)
	if guise:
		guise.advance(delta)


## Heroes own a second figure for the forms learned at school.
func disguise() -> HeroForm:
	if not guise:
		guise = HeroForm.new()
		guise.bind(self)
		add_child(guise)
	return guise


## Whichever figure is visible now, for silhouettes and shadow masks.
func figure() -> Skeleton3D:
	return guise.body() if guise else rig


func _companion(t: float) -> void:
	var cycle: float = phase * 1.31
	var watch: float = sin(t * 1.65)
	var run: float = maxf(pace, swimming * 0.62)
	_move(&"body", Vector3(0, 0.006 - 0.016 * run * pow(sin(cycle), 2), 0))
	_rotate(
		&"head", Vector3(0.141 + 0.048 * watch - 0.098 * run, 0.18 * watch, 0.09 * cos(t * 1.98))
	)
	if _fox:
		_rotate(
			&"tail",
			Vector3(-0.082 + 0.123 * sin(t * 4.66) + run * 0.165, 0.404 * sin(t * 4.186), -0.13)
		)
	else:
		_rotate(&"tail", Vector3(0.04 + run * 0.67, 0.25 * sin(t * 2.3), 0.302 * sin(t * 3.2)))
		_rotate(&"ear_0", Vector3(0, 0, 0.373 + 0.167 * pow(sin(t * 2.7), 18)))
		_rotate(&"ear_1", Vector3(0, 0, -0.373 - 0.21 * pow(cos(t * 2.18), 18)))
	for i: int in range(4):
		var signum: float = 1.0 if i == 0 or i == 3 else -1.0
		var lift: float = maxf(0, signum * cos(cycle)) * run
		var arm: float = run * 0.941 * signum * sin(cycle)
		if _fox:
			_rotate("paw_%d" % i, Vector3(arm, 0, 0))
		else:
			_rotate("paw_%d_thigh" % i, Vector3(arm + 0.327 * lift, 0, 0))
			_rotate("paw_%d_ankle" % i, Vector3(-0.91 * lift, 0, 0))


func _griffin(t: float, delta: float) -> void:
	_beat += minf(delta, 0.1) * (5.32 - 1.12 * pace)
	var beat: float = _beat
	var power: float = 1.0 - 0.83 * pace * smoothstep(-0.3, 0.82, sin(t * 1.09))
	var lift: float = -sin(beat - 0.6) * power
	var fold: float = 1.0 - School.smooth(0.02, 0.89, riding)
	_move(&"body", Vector3(0, riding * (0.057 * lift + 0.046 * sin(t * 0.83)), 0))
	_rotate(&"body", Vector3(riding * (0.032 * lift - pace * 0.066), 0, 0))
	var neck: float = 0.038 * sin(t * 2.34) - riding * (0.32 + pace * 0.219)
	_rotate(&"neck", Vector3(neck, 0.16 * sin(t * 0.83) * fold + bank * 0.21, 0))
	_rotate(&"head", Vector3(-neck * 0.84, bank * 0.1, 0.11 * fold * sin(t * 1.54)))
	_rotate(
		&"tail",
		Vector3(
			0.96 * fold + riding * (0.21 + lift * 0.077),
			0.175 * sin(t * 2.42),
			0.15 * sin(t * 2.34)
		)
	)
	Plumage.position(rig, t, riding, power, beat, bank)
	downstroke = riding * power * pow(maxf(0, -cos(beat)), 3)
	flex_wings(-cos(beat) * power * riding)
	for i: int in range(4):
		var sway: float = sin(beat * 0.54 + i * 0.8) * 0.073
		var front: bool = i < 2
		_rotate("leg_%d_hip" % i, Vector3(riding * ((0.51 if front else -0.614) + sway), 0, 0))
		_rotate("leg_%d_knee" % i, Vector3(riding * ((-2.54 if front else -0.821) + sway), 0, 0))


func flex_wings(value: float) -> void:
	wing_flex = value
	if _wings:
		_wings.set_shader_parameter("wing_flex", value)


func _leg(index: int, tuck: float, stride: float) -> float:
	var side: float = -1.0 if index == 0 else 1.0
	var flex: float = maxf(0, side * cos(phase))
	var swing: float = stride * (0.786 * side * sin(phase) + 0.382 * flex)
	var thigh: float = lerpf(swing, 1.08, landing)
	var knee: float = lerpf(-stride * (0.175 + flex * 1.245), -1.08 - landing * 0.62, landing)
	var splay: float = side * (0.063 + _spell_blend * 0.083)
	var shin: float = thigh + knee
	var edge: float = -0.184 if shin < 0 else 0.095
	var length: float = 0.251 * cos(thigh) + 0.292 * cos(shin)
	var support: float = length * cos(splay) + edge * sin(shin)
	if _person:
		support += 0.031
	var leading: bool = index == lead
	thigh = lerpf(thigh, 1.14 + 0.16 * pace if leading else 0.22 - 0.35 * pace, tuck)
	knee = lerpf(knee, -1.71 if leading else -1.63, tuck)
	thigh = lerpf(thigh, -0.54 + side * sin(steps) * 0.32, swimming)
	knee = lerpf(knee, -0.48 - side * cos(steps) * 0.34, swimming)
	thigh = lerpf(thigh, 0.65 if broom else 1.05, riding)
	knee = lerpf(knee, -1.52 if broom else -1.24, riding)
	splay = lerpf(splay, side * (0.24 if broom else 0.99), riding)
	splay += side * glide * 0.37 * (1 - side * sin(phase)) * 0.5
	thigh = lerpf(thigh, lerpf(1.57, 1.5 - 0.05 * side, rug), seated)
	knee = lerpf(knee, lerpf(-1.42, -0.16 - 0.12 * side, rug), seated)
	splay = lerpf(splay, side * 0.27, seated * rug)
	_rotate("leg_%d_hip" % index, Vector3(thigh, -side * 0.078, splay))
	_rotate("leg_%d_knee" % index, Vector3(knee, 0, 0))
	_rotate("leg_%d_ankle" % index, Vector3.ZERO)
	return support


func _humanoid(t: float, delta: float) -> void:
	spell = maxf(0, spell - delta)
	_cast_load = move_toward(
		_cast_load, minf(1, spell * 7), delta * (6.78 if spell > 0.14 else 5.26)
	)
	_spell_blend = smoothstep(0, 1, _cast_load)
	var breath: float = sin(t * 2.51)
	var tuck: float = smoothstep(0, 0.29, jump) * (1 - smoothstep(0.61, 1, jump))
	var stride: float = pace * (1 - 0.83 * glide) * (1 - riding)
	var walk: float = sin(phase) * stride * (1 - tuck) * (1 - swimming)
	var support: float = maxf(_leg(0, tuck, stride), _leg(1, tuck, stride))
	support += 0.003 + pow(stride, 3) * pow(sin(phase), 4) * 0.071 * (1 - landing)
	support = lerpf(support, 0.546, tuck)
	support = lerpf(support, 0.553 + 0.024 * sin(steps), swimming)
	support = lerpf(support, 0.56 + 0.01 * breath, riding)
	support = lerpf(support, perch / scale.y, seated)
	_move(&"pelvis", Vector3(0.052 * glide * sin(phase), support, 0))
	var lean: float = -0.177 * pace - 0.042 * _spell_blend - 0.08 * tuck - 0.23 * landing
	lean = lerpf(lean, -0.224 - pace * 0.35, swimming)
	lean = lerpf(lean, -0.78 - pace * 0.15 if broom else -0.19 - pace * 0.19, riding)
	lean -= 0.075 * seated
	if gesture == "inspect":
		lean -= 0.2 * resting
	elif gesture == "write":
		lean -= 0.16 * resting
	lean -= ArmContact.LEAN * grasp
	var sideways: float = 0.041 * walk - bank * 0.13 + 0.058 * swimming * sin(steps)
	if gesture == "raise":
		sideways -= 0.14 * resting
	_rotate(&"waist", Vector3(lean, 0.126 * walk + _spell_blend * 0.106, sideways))
	_move(&"torso", Vector3(0, -0.546 + 0.009 * breath, 0))
	_gesture(t, walk, tuck)
	if _person and _bones.has(&"arm_0_hand"):
		_work_pose(t)
	_face(t, lean, walk, delta)
	if _is_wizard:
		_reach_ball = lerpf(_reach_ball, 1 if carrying_ball else 0, 1 - exp(-delta * 15))
		_grip()
		fabric.advance(self, delta, walk, tuck)
		_rotate(
			&"cape",
			Vector3(
				fabric.response.x,
				-0.092 * walk - fabric.response.z * 0.67,
				0.076 * walk + fabric.response.z * 0.19
			)
		)
		for i: int in range(2):
			var angle: float = (
				fabric.response.y - 0.12 * pace * sin(phase + i) + 0.091 * cos(t * 2.5 + i)
			)
			angle -= 0.11 * riding * sin(t * 8 + i * 0.68)
			var sway: float = sin(t * 3.1 + i) * 0.129 + 0.145 * walk - fabric.response.z
			_rotate("scarf_%d" % i, Vector3(angle, sway, 0))


func point_wand() -> void:
	if guise and guise.rig or not _is_wizard or not target.is_finite() or _spell_blend < 0.015 or broom:
		return
	var arm: int = _bones[&"arm_1_elbow"]
	var wrist: int = _bones[&"arm_1_wrist"]
	var elbow: Transform3D = rig.global_transform * rig.get_bone_global_pose(arm)
	var aim: Vector3 = elbow.affine_inverse() * target - rig.get_bone_pose_position(wrist)
	if aim.length_squared() < 0.03:
		return
	var pose: Quaternion = rig.get_bone_pose_rotation(wrist)
	# Keep the mitten on the wrist. Only correct the error between the
	# moving wand axis and the ray to the selected point.
	var swing: Quaternion = Quaternion(pose * Vector3.FORWARD, aim.normalized())
	var strength: float = smoothstep(0.03, 0.92, _spell_blend)
	rig.set_bone_pose_rotation(wrist, pose.slerp((swing * pose).normalized(), strength))


func _grip() -> void:
	var amount: float = riding if broom else 0.0
	# The wand belongs to the wrist. The mitten is part of the forearm,
	# so both hands remain visible while wrapped around the shaft.
	var hidden: float = maxf(stowed, smoothstep(0.11, 0.43, amount))
	_resize(&"arm_1_wrist", Vector3.ONE * lerpf(1.0, 0.001, hidden))
	for i: int in range(2):
		var shoulder: StringName = "arm_%d_shoulder" % i
		var base: Vector3 = rig.get_bone_rest(_bones[shoulder]).origin
		_move(shoulder, base + Vector3(0, -0.047, -0.088) * amount + _lift_arm(i))
		if amount > 0.0:
			var side: float = i * 2 - 1
			var contact: Vector3 = Vector3(
				side * 0.039, 0.613 + side * 0.009, -0.611 - side * 0.058
			)
			if i == 1 and _reach_ball > 0:
				contact = contact.lerp(Vector3(0.505, 0.865, -0.535), _reach_ball)
			_grasp(i, amount, contact)
	if saddle and not broom and riding > 0:
		var hand: float = smoothstep(0.04, 0.91, riding)
		var shoulder: int = _bones[&"arm_0_shoulder"]
		var rest: Vector3 = rig.get_bone_rest(shoulder).origin
		_move(&"arm_0_shoulder", rest + Vector3(0, -0.056, -0.072) * hand)
		_grasp(0, hand, saddle.pommel)
		saddle.plant(rig, riding)


func _work_pose(t: float) -> void:
	var left: StringName = &"arm_0_shoulder"
	var base: Vector3 = rig.get_bone_rest(_bones[left]).origin
	_move(left, base + _lift_arm(0))
	if hand_goal.is_finite():
		ArmContact.work(rig, _bones[&"arm_0_hand"], grasp, hand_goal)
	if _teacher and _bones.has(&"arm_1_hand"):
		ArmContact.steady(rig, _bones[&"arm_1_hand"], t)


## A pupil lifts the shoulder too, keeping the mitten beside the curls.
func _lift_arm(side: int) -> Vector3:
	if side == 0 and gesture == "raise":
		return Vector3(-0.023, 0.082, -0.04) * resting
	return Vector3.ZERO


func _grasp(index: int, amount: float, contact: Vector3) -> void:
	var wrist: StringName = "arm_%d_wrist" % index
	ArmContact.reach(rig, _bones[wrist], index * 2 - 1, amount, contact)


func _gesture(t: float, walk: float, tuck: float) -> void:
	for i: int in range(2):
		var side: float = -1.0 if i == 0 else 1.0
		var right: bool = i == 1
		var cast: float = _spell_blend if right else 0.0
		var holding: bool = right and (_is_wizard or _teacher)
		var pitch: float = 0.241 - 0.514 * walk if holding else -0.124 - side * 0.649 * walk
		var elbow: float = 0.614 + pace * 0.289 if holding else 0.324 + 0.449 * pace
		var spread: float = side * (0.39 + 0.022 * sin(t * 2.51) + 0.138 * pace)
		var yaw: float = -0.178 if holding else 0.0
		if _teacher and right:
			pitch = 0.47
			elbow = 1.032 + 0.12 * sin(t * 1.98)
		var rising: float = 1 - 2 * jump
		var balance: float = tuck + 0.34 * landing
		spread += side * (balance * (0.65 if right else 0.92) + 0.62 * glide)
		pitch += tuck * ((0.62 + 0.47 * rising) if right else 0.43 * rising)
		if not right:
			pitch += greet * 0.69
			elbow += greet * 1.64 + (0.18 * sin(t * 2.85) if speech >= 0 else 0.0)
			spread -= greet * 0.68
		var stroke: float = swimming * (1 - cast)
		pitch = lerpf(pitch, 1.23 + cos(steps) * 0.31, stroke)
		spread = lerpf(spread, side * (0.95 - sin(steps) * 0.61), stroke)
		yaw = lerpf(yaw, side * (-0.44 + sin(steps) * 0.6), stroke)
		elbow = lerpf(elbow, 0.652 - cos(steps) * 0.27, stroke)
		pitch = lerpf(pitch, 1.06 + side * 0.1, riding)
		elbow = lerpf(elbow, 0.35 + pace * 0.25, riding)
		spread = lerpf(spread, -side * 0.44 if broom else side * 0.23, riding)
		pitch = lerpf(pitch, 0.21, seated)
		elbow = lerpf(elbow, 1.04, seated)
		var aim: float = 0.0
		if cast > 0.0 and target.is_finite():
			var to_target: Vector3 = target - global_position - Vector3.UP * 1.25
			aim = clampf(atan2(to_target.y, SchoolPaths.flat(to_target).length()), -0.8, 0.98)
		pitch = lerpf(pitch, 1.484 + 0.71 * aim, cast)
		elbow = lerpf(elbow, 0.427, cast)
		spread = lerpf(spread, 0.15, cast)
		var wave: float = -greet * 0.37 * sin(t * 10.3) if not right else 0
		if right and resting > 0:
			var hold: float = resting * (1 - cast)
			match gesture:
				"write":
					pitch = lerpf(pitch, 0.78 + 0.03 * sin(t * 7.4), hold)
					elbow = lerpf(elbow, 0.86 + 0.05 * sin(t * 9.1), hold)
					spread = lerpf(spread, -0.08 + 0.07 * sin(t * 1.7), hold)
				"read":
					pitch = lerpf(pitch, 0.6, hold)
					elbow = lerpf(elbow, 1.3, hold)
					spread = lerpf(spread, -0.1, hold)
		if not right and resting > 0:
			var gaze: float = resting * sin(t * 1.52)
			match gesture:
				"point":
					pitch += 1.81 * resting + 0.1 * gaze
					spread += 0.24 * resting
					elbow += 0.21 * gaze
				"inspect":
					pitch += 0.63 * resting
					elbow += 0.56 * resting + 0.18 * gaze
				"listen":
					pitch += 0.81 * resting
					spread -= 0.21 * resting
					elbow += 2.03 * resting
				"write":
					pitch = lerpf(pitch, 0.6, resting)
					elbow = lerpf(elbow, 0.92, resting)
					spread = lerpf(spread, 0.02, resting)
				"read":
					# Every few lines the hand lets go and turns a page.
					var leaf: float = pow(maxf(0, sin(t * 0.93)), 24)
					pitch = lerpf(pitch, 0.6 + 0.12 * leaf, resting)
					elbow = lerpf(elbow, 1.3 + 0.2 * leaf, resting)
					spread = lerpf(spread, 0.1 - 0.24 * leaf, resting)
				"raise":
					pitch = lerpf(pitch, 2.92 + 0.07 * sin(t * 6.1), resting)
					elbow = lerpf(elbow, 0.27, resting)
					spread = lerpf(spread, -0.62 + 0.06 * sin(t * 5.3), resting)
				"lookout":
					pitch += 1.43 * resting
					spread -= 0.24 * resting
					elbow += 1.65 * resting
					wave += 0.86 * resting
		_rotate("arm_%d_shoulder" % i, Vector3(pitch, yaw, spread))
		_rotate("arm_%d_elbow" % i, Vector3(elbow, 0, wave))
		if right:
			var wrist: float = lerpf(0.424 + 0.09 * walk, aim, cast) - pitch - elbow
			_rotate(&"arm_1_wrist", Vector3(wrist, 0, 0))
			_rotate(&"arm_1_hand", Vector3(-pitch - elbow, -yaw, -spread))


func _face(t: float, lean: float, walk: float, delta: float) -> void:
	var pitch: float = -lean * 0.81 + 0.022 * sin(t * 2.5) + 0.08 * _spell_blend
	var tuck: float = smoothstep(0, 0.29, jump) * (1 - smoothstep(0.61, 1, jump))
	pitch += (0.08 + 0.29 * (1 - 2 * jump)) * tuck + 0.13 * landing
	var yaw: float = 0.091 * sin(t * 1.22) - 0.095 * walk
	if target.is_finite() and is_inside_tree():
		var local: Vector3 = to_local(target) - Vector3.UP * 1.48
		yaw = clampf(atan2(-local.x, -local.z), -1.02, 1.02)
		pitch += clampf(atan2(local.y, SchoolPaths.flat(local).length()), -0.31, 0.39)
	var opening: float = 0.0
	var roll: float = 0.031 * sin(t * 1.6) - 0.02 * walk
	if resting > 0:
		var gaze: float = resting * sin(t * 1.52)
		match gesture:
			"point":
				pitch += 0.35 * resting
				yaw += 0.17 * gaze
			"inspect":
				pitch -= 0.27 * resting
				yaw += 0.25 * gaze
			"listen":
				roll += 0.22 * resting
				yaw -= 0.38 * resting
			"write", "read":
				# The eyes follow the lines, then look up for a thought.
				var thought: float = pow(maxf(0, sin(t * 0.37)), 14)
				pitch -= (0.36 - 0.5 * thought) * resting
				yaw += (0.11 * sin(t * 1.9) + 0.3 * thought) * resting
			"raise":
				pitch += 0.12 * resting
			"lookout":
				yaw += 0.43 * gaze
				pitch += 0.13 * resting
	if speech >= 0:
		var voice: float = 1 - smoothstep(5.13, 5.83, speech)
		var beat: float = 0.5 + 0.5 * sin(speech * 23.166 + 0.7 * sin(speech * 7.42))
		opening = voice * (0.74 + 0.26 * sin(speech * 4.12)) * beat
		pitch += 0.044 * sin(speech * 5.25) * voice
		roll += 0.046 * sin(speech * 3.86 + 1.328)
	_gaze = _gaze.lerp(Vector2(pitch, yaw), 1.0 - exp(-delta * 11.5))
	_rotate(&"head", Vector3(_gaze.x, _gaze.y, roll))
	if _person:
		_resize(&"normal", Vector3.ONE * (0.001 if sad else 1.0))
		_resize(&"sad", Vector3.ONE * (1.0 if sad else 0.001))
		_move(&"jaw" if sad else &"mouth", Vector3(0, -0.035 * opening, 0.014 * opening))
