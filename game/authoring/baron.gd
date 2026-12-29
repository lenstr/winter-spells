@tool
class_name ClockBaron
extends WorldPiece

## The hands, pendants, cloth and thirteen rays respond to a common clock.
@export_group("Предпросмотр")
@export_range(0, 1, 0.01) var preview_charge: float = 0:
	set(value):
		preview_charge = value
		_preview()
@export_range(0, 1, 0.01) var preview_defeat: float = 0:
	set(value):
		preview_defeat = value
		_preview()

var joints: Joints = Joints.new()


func _ready() -> void:
	appearance_changed.connect(_preview)
	super._ready()
	if not Engine.is_editor_hint():
		hide()


func _preview() -> void:
	if Engine.is_editor_hint() and is_inside_tree() and art:
		pose(0.75, preview_charge, 0, preview_defeat)


func pose(time: float, charge: float, recoil: float, defeat: float) -> void:
	if not art:
		return
	if art != joints.rig:
		joints.bind(art as Skeleton3D)
	art.visible = defeat < 1
	if not art.visible:
		return
	var bob: float = sin(time * 2.39)
	var motion: float = cos(time * 1.87)
	var lift: float = School.smooth(0, 1, charge)
	var vanish: float = School.smooth(0.16, 1.0, defeat)
	var spin: float = smoothstep(0, 0.92, defeat)
	joints.move(
		&"chest", Vector3(0, 1.42 + 0.053 * bob + 0.087 * lift + 0.55 * spin, 0.31 * recoil)
	)
	joints.turn(
		&"chest",
		Vector3(0.27 * recoil - 0.089 * lift, spin * TAU, -0.126 * recoil + motion * 0.015)
	)
	joints.resize(&"chest", Vector3(1 - vanish, 1 - vanish ** 3, 1 - vanish))
	joints.turn(
		&"head",
		Vector3(
			0.026 * motion - 0.097 + 0.156 * lift + recoil * 0.13,
			0.068 * sin(time * 0.744),
			0.041 * bob + 0.189 * recoil
		)
	)
	var blink: float = minf(1, absf(fmod(time, 4.5) - 3.4) * 14 + 0.066)
	joints.resize(&"eyes", Vector3(1, blink * (1 + 0.27 * lift), 1))
	joints.turn(&"hours", Vector3(0, 0, -0.76 + time * 0.099))
	joints.turn(&"minutes", Vector3(0, 0, 0.981 + floorf(time * 3) * TAU / 12 + TAU * charge))
	joints.turn(&"skirt", Vector3(0.048 * motion, -0.092 * bob, 0.047 * motion))
	for i: int in range(2):
		var side: float = i * 2 - 1
		var pulse: float = sin(time * 1.93 + side)
		joints.turn(
			"panels_%d_tail" % i,
			Vector3(
				0.094 * cos(time * 2.3 + side) - 0.25 * lift,
				side * (0.081 * motion - 0.073 * lift),
				side * (0.048 * bob + 0.159 * lift)
			)
		)
		joints.turn(
			"arms_%d_shoulder" % i,
			Vector3(
				0.072 + lift * 0.249,
				0,
				side * (0.562 + 0.055 * pulse - 0.131 * lift + recoil * 0.373)
			)
		)
		joints.turn(
			"arms_%d_elbow" % i,
			Vector3(0.738 + 1.062 * lift + 0.081 * pulse, 0, -side * (0.08 + 0.39 * lift))
		)
		joints.turn(
			"arms_%d_hand" % i,
			Vector3(0.153 + 0.17 * pulse + lift * 0.271, side * 0.253, side * 0.19)
		)
	for i: int in range(13):
		var a: float = TAU * i / 13
		var angle: float = a + time * 0.253 + lift * 1.324 + spin * TAU
		var radius: float = 0.531 + lift * 0.068 + spin * 1.81
		var tooth: StringName = "markers_%d_tooth" % i
		joints.move(
			tooth, Vector3(radius * sin(angle), radius * cos(angle), 0.33 * spin * sin(a * 3))
		)
		joints.turn(tooth, Vector3(0, spin * 3 * a, -angle))
