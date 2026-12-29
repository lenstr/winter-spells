@tool
class_name MoonTrail
extends RefCounted

## A folded letter becomes a butterfly. The gilded veins in the glass are
## undirected branches. A bud can carry the butterfly only once.
const BUDS: Array[Vector2] = [
	Vector2(0.5, 0.899),
	Vector2(0.219, 0.747),
	Vector2(0.781, 0.747),
	Vector2(0.5, 0.565),
	Vector2(0.15, 0.444),
	Vector2(0.85, 0.444),
	Vector2(0.325, 0.255),
	Vector2(0.675, 0.255),
	Vector2(0.5, 0.105)
]
const BRANCHES: Array[Vector2i] = [
	Vector2i(0, 1),
	Vector2i(0, 2),
	Vector2i(1, 3),
	Vector2i(1, 4),
	Vector2i(2, 3),
	Vector2i(2, 5),
	Vector2i(3, 4),
	Vector2i(3, 5),
	Vector2i(3, 6),
	Vector2i(3, 7),
	Vector2i(4, 6),
	Vector2i(5, 7),
	Vector2i(6, 7),
	Vector2i(6, 8),
	Vector2i(7, 8)
]
const ROSE: int = 8

enum Step { MOVED, BLOOM, EARLY, CLOSED, FAR, REWIND, STILL }

var route: Array[int] = [0]


func complete() -> bool:
	return route[-1] == ROSE


func touching(a: int, b: int) -> bool:
	return Vector2i(mini(a, b), maxi(a, b)) in BRANCHES


func visit(bud: int) -> Step:
	if complete() or bud < 0 or bud > ROSE or route[-1] == bud:
		return Step.STILL
	if route.size() > 1 and bud == route[-2]:
		route.pop_back()
		return Step.REWIND
	if bud in route:
		return Step.CLOSED
	if not touching(route[-1], bud):
		return Step.FAR
	if bud == ROSE and route.size() != ROSE:
		return Step.EARLY
	route.append(bud)
	return Step.BLOOM if complete() else Step.MOVED


func stuck() -> bool:
	for bud: int in range(1, ROSE):
		if bud not in route and touching(route[-1], bud):
			return false
	return not complete() and (route.size() < ROSE or not touching(route[-1], ROSE))


## A hint continues the path the player chose. If that path cannot work,
## offer to take just one step back instead of erasing all the flowers.
func hint() -> int:
	if complete():
		return -1
	var continuation: int = _find_path(route.duplicate())
	if continuation >= 0:
		return continuation
	return route[-2] if route.size() > 1 else -1


func _find_path(path: Array[int]) -> int:
	if path.size() == ROSE:
		return ROSE if touching(path[-1], ROSE) else -1
	for bud: int in range(1, ROSE):
		if bud in path or not touching(path[-1], bud):
			continue
		path.append(bud)
		var next: int = _find_path(path)
		path.pop_back()
		if next >= 0:
			return bud
	return -1
