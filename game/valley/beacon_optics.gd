@tool
class_name BeaconOptics
extends RefCounted

## A light ray enters from the crescent at the left. A diagonal reflects
## the ray, a prism (+) also lets light pass. At the mill the cog (*) turns
## the prism as well as its own mirror. Each star must receive light at once.
const PLATES: Array[String] = [
	"\\./|o..|C.\\", "o/..|....|C+./|..o\\", ".*../|.+./.|....o|C\\...|o..\\."
]


class Ray:
	var start: Vector2i
	var end: Vector2i
	var angle: Vector2i

	func _init(origin: Vector2i, direction: Vector2i) -> void:
		start = origin
		end = origin
		angle = direction


var width: int
var moon: Vector2i
var stars: Array[Vector2i] = []
var mirrors: Array[Vector2i] = []
var prism: int = -1
var mill: int = -1
var tilt: int = 0
var lit: Array[Vector2i] = []
var rays: Array[Ray] = []


func _init(level: int) -> void:
	var rows: PackedStringArray = PLATES[level].split("|")
	width = rows.size()
	for y: int in range(width):
		for x: int in range(width):
			var cell: Vector2i = Vector2i(x, y)
			var mark: String = rows[y][x]
			match mark:
				"C":
					moon = cell
				"o":
					stars.append(cell)
				"/", "\\", "+", "*":
					var index: int = mirrors.size()
					if mark == "+":
						prism = index
					elif mark == "*":
						mill = index
					if mark == "/":
						tilt |= 1 << index
					mirrors.append(cell)
	trace()


func complete() -> bool:
	return lit.size() == stars.size()


func turn(index: int) -> void:
	if index < 0 or index >= mirrors.size() or complete():
		return
	tilt ^= _toggle(index)
	trace()


func _toggle(index: int) -> int:
	var changes: int = 1 << index
	if index == mill:
		changes |= 1 << prism
	return changes


func forward(index: int) -> bool:
	return tilt & (1 << index) != 0


func trace() -> void:
	lit.clear()
	rays.clear()
	var plate: Rect2i = Rect2i(0, 0, width, width)
	var pending: Array[Ray] = [Ray.new(moon, Vector2i.RIGHT)]
	var seen: Dictionary[Vector4i, bool] = {}
	while not pending.is_empty():
		var ray: Ray = pending.pop_back()
		var key: Vector4i = Vector4i(ray.start.x, ray.start.y, ray.angle.x, ray.angle.y)
		if seen.has(key):
			continue
		seen[key] = true
		rays.append(ray)
		while plate.has_point(ray.end):
			ray.end += ray.angle
			if ray.end in stars:
				if ray.end not in lit:
					lit.append(ray.end)
				break
			var index: int = mirrors.find(ray.end)
			if index < 0:
				continue
			if index == prism:
				pending.append(Ray.new(ray.end, ray.angle))
			var bounce: Vector2i = Vector2i(ray.angle.y, ray.angle.x)
			pending.append(Ray.new(ray.end, -bounce if forward(index) else bounce))
			break


## At most 64 settings. Search by fewest turns so a hint is still useful
## after the player changes a mirror before light has reached it.
func hint() -> int:
	if complete():
		return -1
	var start: int = tilt
	var best: int = mirrors.size() + 1
	var guide: int = 0
	for choices: int in range(1, 1 << mirrors.size()):
		tilt = start
		var amount: int = 0
		for index: int in range(mirrors.size()):
			if choices & (1 << index):
				amount += 1
				tilt ^= _toggle(index)
		if amount >= best:
			continue
		trace()
		if complete():
			best = amount
			guide = choices
	tilt = start
	trace()
	for ray: Ray in rays:
		var mirror: int = mirrors.find(ray.end)
		if mirror >= 0 and guide & (1 << mirror):
			return mirror
	for index: int in range(mirrors.size()):
		if guide & (1 << index):
			return index
	return -1
