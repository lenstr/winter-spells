class_name RoyalArrest
extends RefCounted

## The king's betrayal from the entrance to the throne hall up to the cell.
## The save changes on the first fully black frame. Closing the game before
## it plays the scene again, afterwards the hero wakes up in the dungeon.
enum Phase { IDLE, THRONE, BLACK, REVEAL }

const BLACK: float = 2.0
const FADE: float = 0.8
const DAWN: float = 1.3
const STATURE: float = 0.88
const LIFT: float = 0.36
const CRACK: float = 1.18
const NACRE: Color = Color(1.25, 1.17, 1.21)

var phase: Phase = Phase.IDLE
var scene: ThroneTrap
var shot: int = 0
var elapsed: float = 0
var shade: float = 0
var bars: float = 0
var crushed: bool = false
var active: bool:
	get:
		return phase != Phase.IDLE
var cue: CameraCue:
	get:
		if phase == Phase.THRONE:
			return scene.shots[shot]
		return _stage.depths.captivity.scene.reveal if phase == Phase.REVEAL else null
var _stage: Stage
var _hero: SchoolActor
var _king: Skeleton3D
var _seat: Transform3D
var _poses: Array[Transform3D] = []
var _scowl: KingsScowl
var _bracelet: FriendBracelet
var _gasp: GaspMouth
var _guards: Array[TideFigure] = []
var _arms: Array[EscortArm] = []
var _pearl: Node3D
var _shards: Array[Shard] = []
var _wand: bool = true
var _step: float = 0


class Shard:
	var art: Node3D
	var at: Vector3
	var speed: Vector3
	var spin: Vector3

	func advance(delta: float, ground: float) -> void:
		speed += Vector3.DOWN * 3.4 * delta
		speed *= exp(-delta * 1.3)
		at += speed * delta
		if at.y < ground:
			at.y = ground
			speed = Vector3(speed.x * 0.4, absf(speed.y) * 0.3, speed.z * 0.4)
			spin *= 0.5
		art.position = at
		art.rotation += spin * delta


func _init(stage: Stage, layout: ThroneTrap) -> void:
	_stage = stage
	scene = layout


func ready_for(at: Vector3) -> bool:
	return (
		phase == Phase.IDLE
		and _stage.save.rescue == "return"
		and _stage.depths.king != null
		and _stage.depths.paths.zone(SchoolPaths.flat(at)) == "throne"
		and scene.approach.contains(at)
	)


func start() -> void:
	if active:
		return
	phase = Phase.THRONE
	shot = 0
	elapsed = 0
	shade = 0
	crushed = false
	_step = -1
	_open_stage()
	_stage.sound.play("lift", 0.5, 0.56)
	_pose(0)


## Return to the dungeon from the shore, or from the king himself.
func imprison() -> void:
	if active:
		return
	_wand = _stage.effects.show_wand
	_stage.traveller.restore()
	_hero = _stage.traveller.hero
	_blackout()


func _open_stage() -> void:
	var walker: Traveller = _stage.traveller
	walker.cancel()
	walker.velocity = Vector2.ZERO
	walker.controls.clear()
	walker.pet.hide()
	# The guards hold a wizard by the elbows, whatever swam into the hall.
	walker.restore()
	_stage.depths.quiet()
	_hero = walker.hero
	_hero.target = Vector3.INF
	_hero.spell = 0
	_hero.swimming = 0
	_hero.glide = 0
	_hero.jump = 0
	_hero.landing = 0
	_wand = _stage.effects.show_wand
	_stage.effects.show_wand = false
	_gasp = GaspMouth.new()
	_gasp.bind(_hero.rig, _stage.save.hero)
	_king = _stage.depths.king.figure.model
	_king.show()
	_seat = _king.global_transform
	_poses.clear()
	for bone: int in range(_king.get_bone_count()):
		_poses.append(_king.get_bone_pose(bone))
	_scowl = KingsScowl.new()
	_scowl.bind(_king)
	_bracelet = FriendBracelet.new()
	scene.add_child(_bracelet)
	for i: int in range(3):
		var guard: TideFigure = TideFigure.new(5 if i == 1 else 4)
		scene.add_child(guard.model)
		guard.model.scale = Vector3.ONE * STATURE
		guard.model.hide()
		_guards.append(guard)
	for i: int in range(2):
		var arm: EscortArm = EscortArm.new()
		scene.add_child(arm)
		arm.hide()
		_arms.append(arm)
	var bead: StoneMesh = StoneMesh.new()
	bead.ball(Vector3.ZERO, Vector3.ONE * 0.062, NACRE, 0, 24)
	_pearl = Node3D.new()
	scene.add_child(_pearl)
	StoneMesh.attach(_pearl, bead, "pearl")
	_pearl.global_position = scene.pearl.global_position
	for gate: RoyalGate in _stage.depths.trial.gates:
		gate.advance(scene.entry.global_position, 2, 3)


func _close_stage() -> void:
	if _king:
		_king.global_transform = _seat
		for bone: int in range(_poses.size()):
			_king.set_bone_pose(bone, _poses[bone])
	_king = null
	for node: Node3D in [_scowl, _bracelet, _pearl, _gasp]:
		if node:
			node.queue_free()
	if _gasp:
		_sheathe(false)
	_gasp = null
	_scowl = null
	_bracelet = null
	_pearl = null
	for guard: TideFigure in _guards:
		guard.model.queue_free()
	_guards.clear()
	for arm: EscortArm in _arms:
		arm.queue_free()
	_arms.clear()
	for shard: Shard in _shards:
		shard.art.queue_free()
	_shards.clear()


func _blackout() -> void:
	_stage.sound.end_narration()
	_close_stage()
	phase = Phase.BLACK
	elapsed = 0
	shade = 1
	bars = 1
	_stage.lens.hide()
	_stage.effects.show_wand = false
	_stage.depths.captivity.lock_up()


## Skipping leads to the same dungeon, never past it.
func skip() -> void:
	match phase:
		Phase.THRONE:
			_blackout()
		Phase.REVEAL:
			_finish()


func _finish() -> void:
	_close_stage()
	phase = Phase.IDLE
	shade = 0
	bars = 0
	_stage.lens.hide()
	_stage.effects.show_wand = _wand
	_stage.depths.captivity.release_camera()
	_stage.depths.captivity.explain()


func advance(delta: float) -> void:
	match phase:
		Phase.THRONE:
			_perform(delta)
		Phase.BLACK:
			var before: float = elapsed
			elapsed += delta
			if before < 0.72 and elapsed >= 0.72:
				_stage.sound.cue("gate", 0.92)
			if elapsed >= BLACK:
				phase = Phase.REVEAL
				elapsed = 0
				_gasp = GaspMouth.new()
				_gasp.bind(_hero.rig, _stage.save.hero)
				_despair(0)
				_frame(0)
		Phase.REVEAL:
			elapsed += delta
			shade = 1 - smoothstep(0, DAWN, elapsed)
			_despair(delta)
			bars = 1 - smoothstep(cue.seconds - 0.6, cue.seconds, elapsed)
			_frame(minf(1, elapsed / cue.seconds))
			if elapsed >= cue.seconds:
				_finish()


## Behind the bars the hero looks from one guard to the other.
func _despair(delta: float) -> void:
	var side: float = sin(elapsed * 1.25)
	_hero.pace = 0
	_hero.target = _hero.global_transform * Vector3(2.4 * side, 1.35, -4)
	_hero.animate(delta)
	_sheathe(true)
	_gasp.follow(0.2)


func _perform(delta: float) -> void:
	elapsed += delta
	bars = move_toward(bars, 1, delta * 2.4)
	while elapsed >= cue.seconds:
		if shot + 1 >= scene.shots.size():
			_blackout()
			return
		elapsed -= cue.seconds
		shot += 1
		_step = -1
	if shot == scene.shots.size() - 1:
		shade = smoothstep(cue.seconds - FADE, cue.seconds, elapsed)
	_pose(delta)


func subtitle() -> String:
	var now: CameraCue = cue
	if not now or shade > 0.35 or elapsed < now.line_delay:
		return ""
	if now.line_seconds > 0 and elapsed > now.line_delay + now.line_seconds:
		return ""
	if now.beat == CameraCue.Beat.PEARL and not crushed:
		return ""
	return now.text(_stage.save.hero == 1)


func _frame(progress: float) -> void:
	var camera: Camera3D = _stage.camera
	var now: CameraCue = cue
	var aspect: float = camera.get_viewport().get_visible_rect().size.aspect()
	camera.global_transform = now.pose(progress, aspect)
	camera.fov = now.angle(progress, aspect)
	var blur: float = 0 if _stage.save.economy else now.softness
	_stage.lens.focus(now.reach(progress, aspect), blur)


func _pose(delta: float) -> void:
	var t: float = elapsed
	var u: float = clampf(t / cue.seconds, 0, 1)
	var beat: CameraCue.Beat = cue.beat
	_march(beat, t, delta)
	_rule(beat, t, delta)
	_escort(beat, t, delta)
	_relic(beat)
	_foley(beat, t)
	for shard: Shard in _shards:
		shard.advance(delta, scene.pearl.position.y - 0.05)
	_frame(u)


func _place(mark: Marker3D, other: Marker3D, along: float) -> Transform3D:
	var from: Transform3D = mark.global_transform.orthonormalized()
	return from.interpolate_with(other.global_transform.orthonormalized(), along)


## The wrist carries only the wand, the mitten belongs to the forearm.
func _sheathe(away: bool) -> void:
	var wrist: int = _hero.rig.find_bone(&"arm_1_wrist")
	_hero.rig.set_bone_pose_scale(wrist, Vector3.ONE * (0.001 if away else 1.0))


## The hero tiptoes in, steps on the pearl, then dangles between the guards.
func _march(beat: CameraCue.Beat, t: float, delta: float) -> void:
	var pose: Transform3D = scene.step.global_transform.orthonormalized()
	var pace: float = 0
	var lifted: float = 0
	_hero.target = _king.global_position + Vector3.UP * 0.9
	match beat:
		CameraCue.Beat.ENTRANCE:
			pose = _place(scene.entry, scene.hide_out, smoothstep(0.1, cue.seconds, t))
			pace = (
				0.34 * smoothstep(0, 0.4, t) * (1 - smoothstep(cue.seconds - 0.5, cue.seconds, t))
			)
		CameraCue.Beat.BOAST, CameraCue.Beat.REIGN:
			pose = scene.hide_out.global_transform.orthonormalized()
		CameraCue.Beat.PEARL:
			var walk: float = smoothstep(0.1, CRACK, t)
			pose = _place(scene.hide_out, scene.step, walk)
		CameraCue.Beat.ARREST:
			lifted = smoothstep(1.75, 2.35, t)
			pose.origin.y += LIFT * lifted
		CameraCue.Beat.ESCORT:
			lifted = 1
			pose = _convoy(t)
			pose.origin.y += LIFT + 0.025 * sin(t * 6.3)
	_hero.global_transform = pose
	_hero.pace = pace
	if beat == CameraCue.Beat.ESCORT:
		_hero.target = pose.origin + pose.basis * Vector3(0.9 * sin(t * 3.1), 1.2, -2)
	elif beat == CameraCue.Beat.ARREST and lifted > 0.1:
		_hero.target = pose.origin + pose.basis * Vector3(1.6 * sin(t * 4.3), 1.3, -1.6)
	_hero.animate(delta)
	_sheathe(true)
	var dread: float = 0
	match beat:
		CameraCue.Beat.BOAST:
			dread = 0.3 * smoothstep(0.9, 1.3, t)
		CameraCue.Beat.REIGN:
			dread = 0.3
		CameraCue.Beat.PEARL:
			dread = smoothstep(CRACK, CRACK + 0.1, t)
		CameraCue.Beat.SHOCK, CameraCue.Beat.ORDER:
			dread = 1
		CameraCue.Beat.ARREST, CameraCue.Beat.ESCORT:
			dread = 0.42 + 0.3 * sin(t * 5.2)
	_gasp.follow(dread)
	if beat == CameraCue.Beat.PEARL:
		_tread(t)
	elif beat == CameraCue.Beat.SHOCK or beat == CameraCue.Beat.ORDER:
		_startle(beat, t)
	elif lifted > 0:
		_dangle(t, lifted)


func _bone(joint: StringName, angles: Vector3, weight: float = 1.0) -> void:
	ReefPose.turn(_hero.rig, joint, angles, weight)


func _tread(t: float) -> void:
	var raise: float = smoothstep(0.12, 0.62, t) * (1 - smoothstep(0.78, CRACK, t))
	_bone(&"leg_1_hip", Vector3(0.98 * raise, -0.08, 0.06), 1)
	_bone(&"leg_1_knee", Vector3(-1.05 * raise, 0, 0), 1)
	_bone(&"leg_1_ankle", Vector3(0.24 * raise, 0, 0), 1)
	if not crushed and t >= CRACK - 0.02:
		_crush()


func _crush() -> void:
	crushed = true
	_pearl.hide()
	var at: Vector3 = scene.pearl.global_position
	_stage.sound.cue("crack", 1.0)
	_stage.effects.burst(at + Vector3.UP * 0.05, Color("d9fbff"), 46, 0.62, 0.8, 0.7)
	for i: int in range(9):
		var work: StoneMesh = StoneMesh.new()
		var size: float = 0.022 + 0.008 * (i % 3)
		var tint: Color = NACRE if i % 2 else Color(0.74, 0.9, 0.96)
		work.tube(
			[
				Vector3(-size, 0, 0),
				Vector3(-size * 0.2, size * 0.42, size * 0.1),
				Vector3(size, 0, size * 0.2)
			],
			[size * 0.1, size * 0.72, size * 0.05],
			5,
			tint
		)
		var shard: Shard = Shard.new()
		shard.art = Node3D.new()
		scene.add_child(shard.art)
		StoneMesh.attach(shard.art, work, "pearl")
		var angle: float = TAU * i / 9 + 0.4
		shard.at = scene.pearl.position + Vector3(cos(angle), 0.1, sin(angle)) * 0.05
		shard.speed = (
			Vector3(cos(angle), 1.15 + 0.3 * (i % 4), sin(angle)) * (0.62 + 0.11 * (i % 3))
		)
		shard.spin = Vector3(9.0 - i, 5.0 + i, 7.0) * (1 if i % 2 else -1)
		_shards.append(shard)


func _startle(beat: CameraCue.Beat, t: float) -> void:
	var jump: float = smoothstep(0, 0.16, t) if beat == CameraCue.Beat.SHOCK else 1.0
	var shiver: float = 0.035 * sin(t * 41) * jump
	_hero.rig.set_bone_pose_scale(
		_hero.rig.find_bone(&"eyes"), Vector3(1.0 + 0.08 * jump, 1.0 + 0.2 * jump, 1)
	)
	for i: int in range(2):
		var side: float = i * 2 - 1
		_bone("arm_%d_shoulder" % i, Vector3(0.74 + shiver, 0, side * 0.46), jump * 0.85)
		_bone("arm_%d_elbow" % i, Vector3(1.74, 0, -side * 0.24), jump * 0.85)


## Both elbows are held out from the sides while the feet keep kicking.
func _dangle(t: float, weight: float) -> void:
	for i: int in range(2):
		var side: float = i * 2 - 1
		_bone("arm_%d_shoulder" % i, Vector3(0.2, 0, side * 1.18), weight)
		_bone("arm_%d_elbow" % i, Vector3(0.62 + 0.2 * sin(t * 7 + i), 0, -side * 0.96), weight)
		var kick: float = sin(t * 8.6 + i * PI)
		_bone("leg_%d_hip" % i, Vector3(0.24 + 0.46 * kick, 0, side * 0.1), weight)
		_bone("leg_%d_knee" % i, Vector3(-0.62 - 0.4 * kick, 0, 0), weight)


func _convoy(t: float) -> Transform3D:
	var turned: Transform3D = _place(scene.step, scene.turning, smoothstep(0, 1.25, t))
	var travel: float = clampf((t - 0.7) / (cue.seconds - 0.7), 0, 1)
	var pose: Transform3D = turned
	pose.origin = pose.origin.lerp(
		scene.way_out.global_position, travel * travel * (1.6 - 0.6 * travel)
	)
	return pose


func _rule(beat: CameraCue.Beat, t: float, delta: float) -> void:
	var pose: Transform3D = scene.king.global_transform.orthonormalized()
	var figure: TideFigure = _stage.depths.king.figure
	var seconds: float = _stage.time
	var speech: AudioStream = cue.recording(_stage.save.hero == 1)
	var speaking: bool = (
		speech != null and t >= cue.line_delay and t < cue.line_delay + speech.get_length()
	)
	var laugh: float = 0
	var angry: float = 1
	var turned: float = 0
	match beat:
		CameraCue.Beat.ENTRANCE:
			laugh = smoothstep(1.7, 2.0, t)
		CameraCue.Beat.BOAST:
			laugh = 1 - smoothstep(0.1, 0.5, t)
		CameraCue.Beat.REIGN:
			laugh = smoothstep(3.05, 3.4, t)
			speaking = t < 3.1
		CameraCue.Beat.PEARL:
			laugh = 1 - smoothstep(CRACK, CRACK + 0.12, t)
		CameraCue.Beat.ORDER:
			turned = 1 - pow(1 - clampf((t - 0.1) / 0.62, 0, 1), 3)
		CameraCue.Beat.ARREST:
			turned = 1
		CameraCue.Beat.ESCORT:
			turned = 1
			laugh = smoothstep(3.35, 3.7, t)
	# After the crack he turns to the intruder and keeps watching the convoy.
	var gaze: Vector3 = _hero.global_position - pose.origin
	var yaw: float = pose.basis.get_euler().y
	pose.basis = Basis(Vector3.UP, lerp_angle(yaw, atan2(-gaze.x, -gaze.z), turned))
	pose.origin.y += 0.05 * sin(seconds * 1.6)
	_king.global_transform = pose
	figure.animate(seconds, delta, speaking)
	_swim(seconds)
	var chuckle: float = laugh * ReefPose.laughter(seconds)
	_king.position.y += 0.024 * chuckle
	ReefPose.turn(
		_king, &"chest", Vector3(0.13 + 0.07 * chuckle, 0, 0.03 * sin(seconds * 3)), laugh
	)
	ReefPose.turn(
		_king, &"head", Vector3(0.2 + 0.14 * chuckle, 0.06 * sin(seconds * 2.3), 0), laugh
	)
	_gesture(beat, t, seconds, laugh)
	var talk: float = figure.speech * ReefPose.syllables(seconds)
	var gape: float = maxf(talk * 1.7, (0.6 + 1.7 * ReefPose.laughter(seconds)) * laugh)
	ReefPose.open(
		_king, &"mouth", Vector3(0, -0.13, -0.28), Vector3(1.0 + 0.2 * laugh, 1.0 + gape, 1.04)
	)
	ReefPose.open(_king, &"eyes", Vector3(0, -0.02, -0.29), Vector3(1.0, lerpf(1.0, 0.7, angry), 1))
	_scowl.follow(angry)


## Upright in the water, with a slow wave through the tail and the cape.
func _swim(seconds: float) -> void:
	var wave: float = seconds * 2.4
	ReefPose.turn(_king, &"bend", Vector3(-0.09 + 0.1 * sin(wave), 0, 0.05 * sin(wave * 0.6)))
	ReefPose.turn(_king, &"ankle", Vector3(-0.16 + 0.15 * sin(wave - 0.7), 0, 0))
	ReefPose.turn(_king, &"fluke", Vector3(-0.3 + 0.22 * sin(wave - 1.4), 0, 0))


func _gesture(beat: CameraCue.Beat, t: float, seconds: float, laugh: float) -> void:
	var beat_now: float = sin(seconds * 4.2)
	var grip: Vector3 = Vector3(0.34, 0, -0.72)
	var bend: Vector3 = Vector3(0.9, 0, 0)
	var staff: Vector3 = Vector3(0, 0, 0.06)
	var arm: Vector3 = Vector3(0.85, 0, 0.42)
	var elbow: Vector3 = Vector3(1.55, 0, -0.1)
	match beat:
		CameraCue.Beat.ENTRANCE, CameraCue.Beat.PEARL, CameraCue.Beat.SHOCK:
			arm = Vector3(0.5, 0, 0.85 + 0.05 * beat_now)
			elbow = Vector3(1.15, 0, 0.1)
		CameraCue.Beat.BOAST:
			# He dangles the bracelet in front of his own eyes.
			var lift: float = smoothstep(0.2, 0.9, t)
			arm = arm.lerp(Vector3(1.02 + 0.05 * beat_now, 0, 0.4), lift)
			elbow = elbow.lerp(Vector3(1.42 + 0.08 * beat_now, 0, 0.12), lift)
			var no: float = smoothstep(1.4, 1.7, t) * (1 - smoothstep(3.5, 3.9, t))
			ReefPose.turn(_king, &"head", Vector3(-0.02, 0.24 * sin(t * 6.4), 0.05), 0.85 * no)
		CameraCue.Beat.REIGN:
			var rise: float = smoothstep(0.1, 0.95, t)
			grip = grip.lerp(Vector3(0.7, 0, -1.5), rise)
			bend = bend.lerp(Vector3(0.72, 0, 0), rise)
			staff = staff.lerp(Vector3(-0.08, 0, 0.2 + 0.03 * beat_now), rise)
			arm = arm.lerp(Vector3(0.62, 0, 1.62 + 0.04 * beat_now), rise)
			elbow = elbow.lerp(Vector3(0.66, 0, 0.42), rise)
			ReefPose.turn(_king, &"chest", Vector3(0.18, 0, 0), rise * (1 - laugh))
		CameraCue.Beat.ORDER, CameraCue.Beat.ARREST:
			var point: float = smoothstep(0.3, 0.62, t) if beat == CameraCue.Beat.ORDER else 1.0
			var jab: float = 0.07 * sin(t * 9.5) * (1 - smoothstep(1.8, 2.6, t))
			arm = arm.lerp(Vector3(1.34 + jab, 0.12, 0.1), point)
			elbow = elbow.lerp(Vector3(0.12, 0, 0), point)
			grip = grip.lerp(Vector3(0.5, 0, -0.95), point)
			staff = staff.lerp(Vector3(-0.2, 0, 0.12), point)
			ReefPose.turn(_king, &"chest", Vector3(-0.14, -0.1, 0), point)
			ReefPose.turn(_king, &"head", Vector3(-0.1, 0.06, 0), point * 0.8)
		CameraCue.Beat.ESCORT:
			arm = Vector3(0.4, 0, 0.95 + 0.05 * beat_now)
			elbow = Vector3(1.3, 0, 0.1)
	ReefPose.trident(_king, grip, bend, staff)
	ReefPose.turn(_king, &"arm_1_shoulder", arm)
	ReefPose.turn(_king, &"arm_1_elbow", elbow)
	ReefPose.turn(_king, &"arm_1_hand", Vector3.ZERO)


## The stolen bracelet stays in the king's right hand throughout the scene.
func _relic(beat: CameraCue.Beat) -> void:
	var hand: Vector3 = ReefPose.joint(_king, &"arm_1_hand", Vector3(0, -0.07, -0.02))
	var turn: Basis = Basis(Vector3.UP, _king.global_rotation.y)
	_bracelet.global_transform = Transform3D(turn, hand)
	var swing: float = 0.3 * sin(_stage.time * 7.2)
	_bracelet.ring(swing if beat in [CameraCue.Beat.BOAST, CameraCue.Beat.REIGN] else swing * 0.3)


## Sound effects are tied to moments of a shot, whatever the frame rate.
func _foley(beat: CameraCue.Beat, t: float) -> void:
	var sound: Soundscape = _stage.sound
	if _reached(cue.line_delay, t):
		var speech: AudioStream = cue.recording(_stage.save.hero == 1)
		if speech:
			sound.narrate(speech)
	match beat:
		CameraCue.Beat.BOAST:
			for ring: float in [1.05, 1.32, 4.3, 4.55]:
				if _reached(ring, t):
					sound.cue("jingle", 0.22, 1.0 if ring in [1.05, 4.3] else 1.12)
		CameraCue.Beat.REIGN:
			if _reached(0.3, t):
				sound.play("lift", 0.42, 0.7)
		CameraCue.Beat.ORDER:
			if _reached(0.12, t):
				sound.play("lift", 0.62, 1.34)
			if _reached(0.62, t):
				sound.cue("gate", 0.36, 1.7)
			if _reached(1.5, t):
				sound.cue("conch", 0.24)
		CameraCue.Beat.ARREST:
			if _reached(0.05, t):
				sound.play("lift", 0.6, 0.9)
			if _reached(1.45, t):
				sound.cue("gate", 0.3, 2.1)
	_step = t


func _reached(moment: float, t: float) -> bool:
	return _step < moment and t >= moment


func _escort(beat: CameraCue.Beat, t: float, delta: float) -> void:
	var seized: bool = beat in [CameraCue.Beat.ARREST, CameraCue.Beat.ESCORT]
	if not seized:
		return
	var marks: Array[Marker3D] = [scene.left, scene.right, scene.rear]
	var hero: Transform3D = _hero.global_transform
	for i: int in range(3):
		var figure: TideFigure = _guards[i]
		var model: Skeleton3D = figure.model
		var side: float = -1.0 if i == 0 else 1.0
		var offset: Vector3 = (
			Vector3(side * 0.96, 0.86, 0.14) if i < 2 else Vector3(0.1, 1.02, 1.62)
		)
		var goal: Vector3 = hero * offset
		goal.y = scene.step.global_position.y + 1.24 + 0.03 * sin(_stage.time * 3.2 + i * 1.9)
		var heading: float = hero.basis.get_euler().y + PI
		var arrival: float = 1.0
		if beat == CameraCue.Beat.ARREST:
			arrival = smoothstep(0.08 + 0.12 * i, 1.6 + 0.35 * int(i == 2), t)
			var start: Vector3 = marks[i].global_position
			var travel: Vector3 = goal - start
			goal = start.lerp(goal, arrival)
			var rush: float = atan2(travel.x, travel.z)
			heading = lerp_angle(rush, heading, smoothstep(0.62, 1, arrival))
		model.show()
		model.global_transform = Transform3D(
			Basis(Vector3.UP, heading).scaled(Vector3.ONE * STATURE), goal
		)
		figure.animate(_stage.time + i * 1.7, delta, false, 0.42 + 0.58 * arrival)
		var lean: float = 0.46 * sin(PI * clampf(arrival, 0, 1))
		ReefPose.turn(
			model,
			&"body",
			Vector3(lean + (0.12 if beat == CameraCue.Beat.ESCORT else 0.0), 0, 0),
			0.9
		)
		if i < 2:
			_grab(i, side, smoothstep(0.86, 1, arrival))
		else:
			_prod(model, arrival)


func _grab(index: int, side: float, hold: float) -> void:
	var model: Skeleton3D = _guards[index].model
	var arm: EscortArm = _arms[index]
	var shield: int = model.find_bone(&"shield")
	model.set_bone_pose_scale(shield, Vector3.ONE * maxf(0.001, 1 - hold * 1.02))
	arm.visible = hold > 0.02
	# Look at the prisoner, not straight ahead.
	ReefPose.turn(model, &"head", Vector3(0.12, side * 0.62, 0), hold * 0.8)
	if not arm.visible:
		return
	var name_now: String = "arm_%d_" % index
	var shoulder: Vector3 = ReefPose.joint(model, &"body", Vector3(side * 0.4, 0.2, 0.05))
	var elbow: Vector3 = _hero.joint(name_now + "elbow")
	var upper: Vector3 = _hero.joint(name_now + "shoulder")
	var clasp: Vector3 = elbow.lerp(upper, 0.24)
	arm.hold(shoulder, shoulder.lerp(clasp, smoothstep(0, 1, hold)), elbow - upper)


## The third guard levels the trident at the captive's back.
func _prod(model: Skeleton3D, arrival: float) -> void:
	ReefPose.turn(model, &"shoulder", Vector3(0.1, 0, 0), arrival)
	ReefPose.turn(model, &"grip", Vector3(0.72, 0.1, 0.02), arrival * 0.9)
