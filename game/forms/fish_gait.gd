class_name FishGait
extends BeastGait

## One wave runs down the spine, travelling more quickly as the fish darts.
## In the air the fins support it like wings. On the surface the dorsal fin
## stays visible. On a dive the body follows the swimmer's centre of mass.
var _wave: float = 0


func advance(actor: SchoolActor, delta: float, submerged: bool) -> void:
	_measure(actor, delta, 1.0, 3.2)
	var pace: float = clampf(actor.pace, 0, 1)
	_wave += delta * TAU * (0.77 + 2.45 * pace)
	var water: float = 1.0 if submerged else _swim
	var altitude: float = 0.62 if submerged else lerpf(0.26, 0.0, water)
	lift = lerpf(lift, altitude, 1.0 - exp(-10.0 * delta))
	var heave: float = sin(_time * 3.1) * lerpf(0.036, 0.013, water)
	_shift(&"body", Vector3(0, heave, 0))
	var pitch: float = _air * lerpf(0.39, -0.36, actor.jump) + 0.035 * sin(_time * 2.7)
	var yaw: float = sin(_wave) * lerpf(0.04, 0.12, pace)
	_rotate(&"body", Vector3(pitch, yaw, -_turn * 0.85 + 0.055 * sin(_wave)))
	_rotate(&"head", Vector3(-pitch * 0.4, -yaw * 1.36, 0))
	_resize(&"muzzle", Vector3(1, 1 + sin(_time * 4.5) * 0.24, 1))
	for i: int in range(3):
		var bend: float = sin(_wave - 0.94 * (i + 1))
		var strength: float = (0.09 + 0.16 * pace) * (1 + 0.24 * i)
		_rotate("tail_%d" % i, Vector3(0, bend * strength - _turn * 0.41, 0))
	_rotate(&"veil", Vector3(0, sin(_wave - 3.7) * (0.21 + pace * 0.23), 0))
	for i: int in range(2):
		var side: float = 2.0 * i - 1
		var flutter: float = sin(_wave + 0.45 * side)
		var flap: float = flutter * lerpf(0.62, 0.29, water)
		_rotate("fin_%d" % i, Vector3(0.21 * flutter, -side * 0.34 * pace, side * flap))
