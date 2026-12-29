@tool
class_name PearlRiddle
extends SecretRiddle

## Мореглас · A stream crosses the hall. A wave runs to the door, then ebbs
## back. A push just as the crest reaches the pearl carries it one shell
## closer. A push on the ebb returns it by one shell.
const AQUA: Color = Color("6defff")
const GILT: Color = Color("ffe08a")
@export_range(1, 8, 0.1) var flood_seconds: float = 3.3
@export_range(1, 8, 0.1) var ebb_seconds: float = 2.4
## Distance from the crest at which a push still catches the wave.
@export var window: Vector2 = Vector2(1.25, 0.85)
@export_range(1, 5, 0.1) var reach: float = 2.9
@export_range(0.4, 1.6, 0.01) var width: float = 0.98
## Resting shells as fractions of the stream.
@export var shells: PackedFloat32Array = [0.045, 0.36, 0.68, 0.955]

var stop: int = 0
var crest: float = -2
var inward: bool = true
var leap: float = 0
var _offset: float = 0
var _from: float = 0
var _to: float = 0
var _roll: float = 1
var _seconds: float = 1
var _clock: float = 0
var _water: ShaderMaterial
var _surface: MeshInstance3D
var _length: float = 1
var _cups: Array[Node3D] = []

@onready var stream: Path3D = $Stream
@onready var pearl: SecretProp = $Pearl
@onready var gate: Marker3D = $Door


func _ready() -> void:
	for node: Node in get_children():
		if node.name.begins_with("Shell"):
			_cups.append(node)
	_water = ShaderMaterial.new()
	_water.shader = preload("res://game/shaders/tide_channel.gdshader")
	_surface = MeshInstance3D.new()
	_surface.material_override = _water
	_surface.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_surface.layers = PlanarReflection.INTERIOR
	add_child(_surface, false, Node.INTERNAL_MODE_BACK)
	_lay()
	if Engine.is_editor_hint():
		stream.curve_changed.connect(_lay)


## Follow edits to the curve, including the shells and the starting pearl.
func _lay() -> void:
	var curve: Curve3D = stream.curve
	if not curve or curve.point_count < 2:
		return
	_length = curve.get_baked_length()
	var tool: SurfaceTool = SurfaceTool.new()
	tool.begin(Mesh.PRIMITIVE_TRIANGLE_STRIP)
	var rows: int = ceili(_length / 0.07)
	var columns: int = 6
	for column: int in range(columns):
		for row: int in range(rows + 1):
			for next: int in range(2):
				var u: float = float(column + next) / columns
				var at: float = _length * row / rows
				if row == 0 and next == 0 and column > 0:
					_lay_point(tool, u, at)
				_lay_point(tool, u, at)
				if row == rows and next == 1 and column + 1 < columns:
					_lay_point(tool, u, at)
	_surface.mesh = tool.commit()
	_surface.extra_cull_margin = 0.4
	for i: int in range(mini(shells.size(), _cups.size())):
		var pose: Transform3D = _pose(shells[i] * _length)
		_cups[i].transform = Transform3D(pose.basis, pose.origin + Vector3.UP * 0.02)
	if Engine.is_editor_hint():
		pearl.position = place(shells[0] * _length)


func _lay_point(tool: SurfaceTool, u: float, at: float) -> void:
	var pose: Transform3D = _pose(at)
	var taper: float = smoothstep(0, 0.4, minf(at, _length - at) + 0.06)
	tool.set_uv(Vector2(u, at))
	tool.add_vertex(pose * Vector3((u - 0.5) * width * taper, 0.045, 0))


## Local -Z points downstream towards the door.
func _pose(at: float) -> Transform3D:
	var curve: Curve3D = stream.curve
	var here: Vector3 = curve.sample_baked(at)
	var a: Vector3 = curve.sample_baked(maxf(0, at - 0.12))
	var b: Vector3 = curve.sample_baked(minf(_length, at + 0.12))
	var ahead: Vector3 = Vector3(b.x - a.x, 0, b.z - a.z).normalized()
	return stream.transform * Transform3D(Basis(Vector3.UP.cross(-ahead), Vector3.UP, -ahead), here)


func place(at: float) -> Vector3:
	return _pose(at).origin + Vector3.UP * (pearl.scale.y + 0.07)


func _restore() -> void:
	stop = 0
	leap = 0
	_roll = 1
	_clock = 0
	_offset = shells[0] * _length
	pearl.show()
	pearl.basis = Basis.from_scale(pearl.scale)
	pearl.position = place(_offset)


func mine() -> bool:
	return guest.crest() == "tide"


func close() -> bool:
	var gap: Vector3 = footing() - pearl.position
	return Vector2(gap.x, gap.z).length() < reach


## Positive while the crest is still behind the pearl.
func approach() -> float:
	return (_offset - crest) if inward else -INF


func carried() -> bool:
	return approach() < window.x and approach() > -window.y


func hint() -> String:
	if mine() and state in [State.IDLE, State.PLAYING] and _roll >= 1 and close():
		return "Толкнуть жемчужину"
	return ""


func use(cursor: Vector2 = Vector2.INF) -> bool:
	if hint().is_empty() or not aimed(to_global(pearl.position), 0.75, cursor):
		return false
	state = State.PLAYING
	progress()
	guest.rest()
	guest.fire(to_global(pearl.position), AQUA)
	if carried():
		stop += 1
		_push(shells[stop] * _length, 0.95)
		guest.splash(true, 0.6)
		guest.burst(to_global(pearl.position), AQUA, 34, 1.2, 0.8)
		chime(494.0 + 147.0 * stop, 0.5)
		if stop == shells.size() - 1:
			say("Жемчужина у двери! Раковина открывается.", 3.0)
		else:
			say("Волна подхватила жемчужину! Иди за ней.", 2.6)
	elif inward:
		_push(_offset, 0.4)
		if approach() > 0:
			say("Рано. Подожди, пока белый гребень докатится до жемчужины.")
		else:
			say("Волна уже убежала. Дождись следующей.")
	elif stop > 0:
		stop -= 1
		_push(shells[stop] * _length, 1.1)
		guest.splash(false, 0.9)
		say("Отлив унёс жемчужину назад. Толкай, когда волна бежит к двери.", 3.8)
	else:
		_push(_offset, 0.4)
		say("Сейчас отлив. Подожди волну, которая бежит к двери.")
	return true


func urgent() -> bool:
	return state == State.PLAYING and close()


func nudge() -> String:
	if not mine() or state != State.PLAYING:
		return ""
	if not close():
		return "Жемчужина ждёт в раковине. Подойди к ней поближе."
	return "Смотри на белый гребень. Когда жемчужина станет золотой, толкай!"


func _push(target: float, seconds: float) -> void:
	_from = _offset
	_to = target
	_roll = 0
	_seconds = seconds


func _animate(delta: float) -> void:
	_tide(delta)
	var before: Vector3 = pearl.position
	if _roll < 1:
		_roll = minf(1, _roll + delta / _seconds)
		if _from == _to:
			_offset = _to + 0.09 * sin(_roll * TAU * 2) * (1 - _roll)
		else:
			_offset = lerpf(_from, _to, smoothstep(0, 1, _roll))
		if _roll >= 1 and stop == shells.size() - 1 and state == State.PLAYING:
			state = State.READY
			guest.play("star", 0.7, 1.26)
	if state == State.READY:
		_jump(delta)
	else:
		pearl.position = place(_offset)
		var lift: float = exp(-pow(_offset - crest, 2) * 2.0)
		pearl.position.y += 0.09 * lift
	_spin(pearl.position - before)
	_shine()


func _tide(delta: float) -> void:
	# The sea is livelier for someone who has already tamed it once.
	var pace: float = 1.0 + 0.15 * mini(guest.rounds(), 2)
	_clock = fposmod(_clock + delta * pace, flood_seconds + ebb_seconds)
	var rising: bool = _clock < flood_seconds
	if rising and not inward and inside() and mine() and state == State.PLAYING:
		guest.splash(false, 0.38)
	inward = rising
	if inward:
		crest = lerpf(-1.1, _length + 0.9, _clock / flood_seconds)
	else:
		crest = lerpf(_length + 0.6, -0.8, (_clock - flood_seconds) / ebb_seconds)
	_water.set_shader_parameter("crest", crest)
	_water.set_shader_parameter("inward", 1.0 if inward else -1.0)
	_water.set_shader_parameter("strength", 1.0 if inward else 0.45)


## Wait for the shell on the door, then arc into its open cup.
func _jump(delta: float) -> void:
	leap += delta
	var t: float = clampf((leap - 0.7) / 0.75, 0, 1)
	var from: Vector3 = place(_offset)
	pearl.position = from.lerp(gate.position, t) + Vector3.UP * 1.1 * sin(PI * t)
	if t >= 1:
		pearl.hide()
		guest.burst(to_global(gate.position), GILT, 44, 1.6, 1.0)
		complete()


func _spin(step: Vector3) -> void:
	var move: Vector3 = Vector3(step.x, 0, step.z)
	if move.length() < 0.0001:
		return
	var size: Vector3 = pearl.scale
	var turn: Basis = Basis(Vector3.UP.cross(move).normalized(), move.length() / size.x)
	pearl.basis = (turn * pearl.basis.orthonormalized()).scaled_local(size)


func _shine() -> void:
	if not pearl.visible:
		return
	var playing: bool = mine() and state in [State.IDLE, State.PLAYING]
	var ripe: bool = playing and _roll >= 1 and close() and carried()
	pearl.shine(GILT if ripe else AQUA, 0.62 if ripe else 0.1)
	var size: float = 1.9 if ripe else 1.25
	sparks.put(pearl.position, size, Color(GILT if ripe else AQUA, 0.7 if ripe else 0.34))
	if crest > 0 and crest < _length:
		var pose: Transform3D = _pose(crest)
		for i: int in range(9):
			var x: float = (i / 8.0 - 0.5) * width * 0.9
			var y: float = 0.2 + 0.05 * sin(time * 9 + i * 1.8)
			var tint: Color = Color(1, 1, 1, 0.75 if inward else 0.3)
			sparks.put(pose * Vector3(x, y, 0.05 * sin(i * 2.6)), 0.2, tint)
