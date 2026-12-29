class_name ReefFight
extends RefCounted

## Fixed thresholds in seconds make hit recovery and interception independent
## of rendering speed. The final hit on the current attacker cancels a blow.
const HEARTS: int = 4
var shark: bool
var energy: PackedInt32Array = []
var hit: PackedFloat32Array = []
var shield: int = HEARTS
var hurt: float = 0
var elapsed: float = 0
var age: float = 0
var cycle: int = 0
var blocked: bool = false
var period: float
var impact: float
var lead: float
var attacker: int:
	get:
		for i: int in range(energy.size()):
			var slot: int = (cycle + i) % energy.size()
			if energy[slot] > 0:
				return slot
		return -1
var won: bool:
	get:
		return attacker < 0
var hidden: bool:
	get:
		return shark and (elapsed < 1.32 or elapsed >= period - 0.21)
var warning: bool:
	get:
		return not blocked and elapsed >= impact - lead and elapsed < impact
var charge: float:
	get:
		if blocked:
			return 0
		return (
			School.smooth(impact - 1.1, impact, elapsed)
			* (1 - School.smooth(impact, impact + 0.97, elapsed))
		)


func _init(big: bool, warning_time: float = 1.6) -> void:
	shark = big
	lead = warning_time
	period = 6.6 if shark else 4.7
	impact = 4.6 if shark else 3.58
	energy = PackedInt32Array([6]) if shark else PackedInt32Array([2, 2, 2])
	hit.resize(energy.size())


func strike(index: int) -> bool:
	if hidden or shield <= 0 or index < 0 or index >= energy.size() or energy[index] <= 0:
		return false
	if hit[index] > (0.4 if shark else 0.72):
		return false
	if attacker == index and (warning or energy[index] == 1):
		blocked = true
	hit[index] = 1
	energy[index] -= 1
	return true


func advance(delta: float) -> void:
	if won or shield <= 0:
		return
	age += delta
	var before: float = elapsed
	elapsed += delta
	hurt = maxf(0, hurt - delta * 1.6)
	for i: int in range(hit.size()):
		hit[i] = maxf(0, hit[i] - delta * 2.35)
	if before < impact and elapsed >= impact and not blocked:
		shield -= 1
		hurt = 1
	if elapsed >= period:
		elapsed -= period
		cycle += 1
		blocked = false


func hint() -> String:
	if hidden:
		return "Акула прячется. Следи за скалами!"
	if warning:
		return "Скоро удар! Нажми на того, кто светится"
	if blocked:
		return "Удар отражён!"
	return "Нажимай прямо на акулу" if shark else "Нажми на каждого краба два раза"
