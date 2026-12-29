class_name CaterpillarSpell
extends RefCounted

## Two drops of paint colour the next part of a caterpillar. Five parts
## become a cocoon, then a butterfly wearing exactly the chosen colours.
signal poured(paint: int, order: int)
signal coloured(index: int, color: int, wished: bool)
signal spun
signal knocked(count: int)
signal hatched(butterfly: Butterfly)
signal returned

enum Phase { PAINT, SPIN, COCOON, HATCH }
const PARTS: int = 5
const MIXING: float = 0.86
const SPINNING: float = 2.0
const PATIENCE: float = 11.0
const HATCHING: float = 3.2
const LIMIT: int = 4
const PLAIN: Color = Color("e9e2ee")
const COLORS: Array[Color] = [
	Color("ff4b66"),
	Color("ffd23c"),
	Color("3f93ff"),
	Color("ff9430"),
	Color("56cf6b"),
	Color("a466ff"),
]


class Butterfly:
	var colors: PackedColorArray = []
	var golden: bool = false
	var age: float = 0.0
	var number: int = 0
	var leaving: float = -1.0


var phase: Phase = Phase.PAINT
var drops: Array[int] = []
var parts: Array[int] = []
var wish: int = 3
var granted: int = 0
var knocks: int = 0
var clock: float = 0.0
var butterflies: Array[Butterfly] = []
var _number: int = 0
var _random: RandomNumberGenerator = RandomNumberGenerator.new()


func _init() -> void:
	_random.randomize()


static func mix(first: int, second: int) -> int:
	if first == second:
		return first
	match first + second:
		1:
			return 3
		3:
			return 4
	return 5


static func needs(color: int, paint: int) -> bool:
	for other: int in range(3):
		if mix(paint, other) == color:
			return true
	return false


func pour(paint: int) -> bool:
	if phase != Phase.PAINT or drops.size() >= 2 or parts.size() >= PARTS:
		return false
	drops.append(paint)
	clock = 0.0
	poured.emit(paint, drops.size() - 1)
	return true


func knock() -> bool:
	if phase != Phase.COCOON:
		return false
	knocks += 1
	knocked.emit(knocks)
	if knocks >= 3:
		_hatch()
	return true


func advance(delta: float) -> void:
	clock += delta
	for i: int in range(butterflies.size() - 1, -1, -1):
		var butterfly: Butterfly = butterflies[i]
		butterfly.age += delta
		if butterfly.leaving >= 0:
			butterfly.leaving += delta
			if butterfly.leaving > 4.0:
				butterflies.remove_at(i)
	match phase:
		Phase.PAINT:
			if drops.size() == 2 and clock >= MIXING:
				_colour()
			elif parts.size() == PARTS and clock >= 0.8:
				phase = Phase.SPIN
				clock = 0.0
				spun.emit()
		Phase.SPIN:
			if clock >= SPINNING:
				phase = Phase.COCOON
				clock = 0.0
				knocks = 0
		Phase.COCOON:
			if clock >= PATIENCE:
				_hatch()
		Phase.HATCH:
			if clock >= HATCHING:
				phase = Phase.PAINT
				clock = 0.0
				parts.clear()
				granted = 0
				returned.emit()


func _colour() -> void:
	var color: int = mix(drops[0], drops[1])
	var liked: bool = color == wish
	granted += int(liked)
	parts.append(color)
	drops.clear()
	clock = 0.0
	var next: int = _random.randi_range(0, COLORS.size() - 2)
	wish = next if next < wish else next + 1
	coloured.emit(parts.size() - 1, color, liked)


func _hatch() -> void:
	phase = Phase.HATCH
	clock = 0.0
	var butterfly: Butterfly = Butterfly.new()
	for part: int in parts:
		butterfly.colors.append(COLORS[part])
	butterfly.golden = granted == PARTS
	butterfly.number = _number
	_number += 1
	var staying: int = 0
	for other: Butterfly in butterflies:
		staying += int(other.leaving < 0)
	for other: Butterfly in butterflies:
		if staying >= LIMIT and other.leaving < 0:
			other.leaving = 0.0
			staying -= 1
	butterflies.append(butterfly)
	hatched.emit(butterfly)
