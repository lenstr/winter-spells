class_name MoonStars
extends RefCounted

## Five sleepy stars above the moon. Each high jump wakes the next one.
signal woke(index: int)
signal shower
signal dozed

const COUNT: int = 5
const SHINE: float = 7.0
var lit: int = 0
var clock: float = 0.0
var since: PackedFloat32Array = []


func _init() -> void:
	since.resize(COUNT)
	since.fill(INF)


func touch() -> bool:
	if lit >= COUNT:
		return false
	since[lit] = 0.0
	lit += 1
	clock = 0.0
	woke.emit(lit - 1)
	if lit == COUNT:
		shower.emit()
	return true


func advance(delta: float) -> void:
	clock += delta
	for i: int in range(COUNT):
		since[i] += delta
	if lit == COUNT and clock > SHINE:
		lit = 0
		clock = 0.0
		dozed.emit()
