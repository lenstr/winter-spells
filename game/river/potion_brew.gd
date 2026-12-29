class_name PotionBrew
extends RefCounted

## Three crabs jump into the cauldron one after another. The pupil only
## watches, then Nymphadora speaks again.
const SPACING: float = 1.25
const FLIGHT: float = 0.95
const FINAL: float = 1.5
var active: bool = false
var _stage: Stage
var _journey: RiverJourney:
	get:
		return _stage.depths.river
var _player: PlayerScreen
var _time: float = 0
var _flying: Array[Node3D] = []
var _from: PackedVector3Array = []
var _landed: int = 0


func _init(stage: Stage) -> void:
	_stage = stage


func reset() -> void:
	active = false
	_player = null
	_clear()


func _clear() -> void:
	for crab: Node3D in _flying:
		if is_instance_valid(crab):
			crab.queue_free()
	_flying.clear()
	_from.clear()


func start(player: PlayerScreen) -> void:
	_clear()
	_player = player
	_time = 0
	_landed = 0
	active = true
	var stage: Stage = _stage
	stage.traveller.cancel()
	stage.traveller.controls.clear()
	stage.traveller.velocity = Vector2.ZERO
	stage.sound.play("kindle", 0.5)


## Turn towards the cauldron, however the pupil stood before.
func steer(delta: float) -> void:
	var walker: Traveller = _stage.traveller
	var way: Vector2 = SchoolPaths.flat(_journey.scene.cauldron.global_position) - walker.point
	walker.velocity = Vector2.ZERO
	if way.length() > 0.2:
		walker.yaw = lerp_angle(walker.yaw, atan2(-way.x, -way.y), 1 - exp(-4 * delta))
		walker.heading = walker.yaw
	walker.tilt = lerpf(walker.tilt, -0.06, 1 - exp(-4 * delta))


func advance(delta: float) -> void:
	var stage: Stage = _stage
	var kettle: BrewKettle = _journey.scene.cauldron
	kettle.simmer(delta, stage.time)
	if not active:
		return
	_time += delta
	while _flying.size() < 3 and _time >= 0.3 + _flying.size() * SPACING:
		var crab: Node3D = _journey.crabs.give()
		if not crab:
			break
		_flying.append(crab)
		_from.append(crab.global_position)
	for i: int in range(_landed, _flying.size()):
		var t: float = clampf((_time - 0.3 - i * SPACING) / FLIGHT, 0, 1)
		var at: Vector3 = _from[i].lerp(kettle.mouth(), smoothstep(0, 1, t))
		at.y += 1.5 * sin(PI * t) * (1 - 0.3 * t)
		_flying[i].global_position = at
		(_flying[i].get_child(0) as Node3D).rotation.y += delta * 7
		if t >= 1:
			_splash(i)
	if _landed == 3 and _time >= 0.3 + 2 * SPACING + FLIGHT + FINAL:
		_finish()


func _splash(index: int) -> void:
	var stage: Stage = _stage
	var kettle: BrewKettle = _journey.scene.cauldron
	var tint: Color = RiverCrab.TINTS[_stage.save.river_crabs[index]]
	_landed = index + 1
	_flying[index].hide()
	kettle.infuse(tint)
	stage.effects.burst(kettle.mouth(), tint, 70, 1.7, 1.1, 1.2)
	stage.sound.play("pop", 0.72, 0.84 + 0.16 * index)


func _finish() -> void:
	active = false
	_clear()
	var stage: Stage = _stage
	_journey.scene.cauldron.infuse(Color("c98bff"))
	_journey.checkpoint("brewed")
	stage.sound.play("seal", 0.8, 1.2)
	stage.effects.celebrate(_journey.scene.cauldron.mouth() + Vector3.DOWN * 1.4)
	var host: RiverResident = _journey.scene.resident("nimfadora")
	if _player and not _player.menu.visible:
		stage.depths.address(_player, host)
		_journey.finish(_player)
	_player = null
