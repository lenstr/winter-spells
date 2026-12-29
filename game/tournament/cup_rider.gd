@tool
class_name CupRider
extends Joints

var index: int
var model: String = ""
var role: CupMatch.Position
var _last: float = -INF
var _reach: float = 0
var _bank: float = 0
var _rise: float = 0


func _init(id: int) -> void:
	index = id
	role = CupMatch.role(id)


func dress(parent: Node3D, pack: ArtPack, house: String) -> void:
	var outfit: String = "%s_%d" % [house, index]
	if model == outfit:
		return
	if rig:
		rig.hide()
		rig.queue_free()
	model = outfit
	bind(pack.make(outfit) as Skeleton3D)
	parent.add_child(rig)
	_last = -INF


func pose(time: float, rider: CupMatch.Rider, balls: Array[Vector3]) -> void:
	rig.visible = rider.visible
	if not rider.visible:
		_last = -INF
		return
	var t: float = time + index * 2.48
	var delta: float = time - _last
	if is_zero_approx(delta):
		return
	var blend: float = 1
	var turning: float = 0
	var climbing: float = 0
	if delta > 0 and delta < 0.25:
		turning = angle_difference(rig.rotation.y, rider.yaw) / delta
		climbing = (rider.position.y - rig.position.y) / delta
		blend = 1 - exp(-delta * 6)
	_last = time
	_bank = lerpf(_bank, clampf(turning * 0.115, -0.4, 0.4), blend)
	_rise = lerpf(_rise, clampf(climbing * 0.043, -0.34, 0.34), blend)
	rig.position = rider.position
	var steady: float = 0.18 if rider.carrying else 1.0
	var stagger: float = rider.slowed
	rig.rotation = Vector3(
		_rise * steady + 0.14 * stagger * sin(9 * stagger),
		rider.yaw,
		_bank * steady + 0.23 * stagger * sin(12 * stagger)
	)
	turn(&"head", Vector3(0.03 * sin(t * 2.6) - _rise, _bank * 0.62, -_bank * 0.46))
	resize(&"eyes", Vector3(1, minf(1, 0.03 + 16 * absf(fposmod(t, 4) - 1.45)), 1))
	turn(&"cape", Vector3(-0.063 - sin(t * 6.3) * 0.059, 0, 0))
	_gesture(rider, balls, blend)


func _gesture(rider: CupMatch.Rider, balls: Array[Vector3], blend: float) -> void:
	var elbow: Vector3
	var hand: Vector3
	if role == CupMatch.Position.BEATER:
		var gap: float = minf(
			balls[1].distance_to(rider.position), balls[2].distance_to(rider.position)
		)
		var swing: float = 1 - smoothstep(0.7, 3.6, gap)
		elbow = Vector3(0.455, 0.821, -0.21)
		hand = Vector3(0.596, 0.93, -0.391)
		var orientation: Basis = Basis.from_euler(
			Vector3(0.51 - swing * 1.92, 0, -0.58), EULER_ORDER_ZXY
		)
		orient(&"hand", orientation.get_rotation_quaternion())
	else:
		var ball: Vector3 = balls[3] if role == CupMatch.Position.SEEKER else balls[0]
		var saving: bool = role in [CupMatch.Position.KEEPER, CupMatch.Position.SEEKER]
		var near: float = 1 - smoothstep(1, 4, ball.distance_to(rider.position))
		var raised: float = 1 if rider.carrying else (0.32 + near * 0.68 if saving else 0.0)
		_reach = lerpf(_reach, raised, blend)
		elbow = Vector3(0.257 + 0.11 * _reach, 0.742 + 0.085 * _reach, -0.335)
		hand = Vector3(0.053 + 0.45 * _reach, 0.592 + (0.72 if saving else 0.32) * _reach, -0.524)
	move(&"gauntlet", elbow)
	move(&"hand", hand)
	_follow(&"sleeve", elbow - rest(&"sleeve"))
	_follow(&"gauntlet", hand - elbow)


func _follow(key: StringName, offset: Vector3) -> void:
	orient(key, Quaternion(Vector3.DOWN, offset.normalized()))
	resize(key, Vector3(1, offset.length(), 1))
