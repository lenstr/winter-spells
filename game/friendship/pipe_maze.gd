class_name PipeMaze
extends RefCounted

## Warm air enters on the left and has to reach the three moulds on the
## right. Each square turns by a quarter. Any end that meets a wall or
## a closed neighbour lets steam out.
const COLUMNS: int = 4
const ROWS: int = 3
const STRAIGHT: String = "straight"
const ELBOW: String = "elbow"
const TEE: String = "tee"
## Counter-clockwise from the right, matching a positive turn around +Z.
const STEPS: Array[Vector2i] = [Vector2i.RIGHT, Vector2i.UP, Vector2i.LEFT, Vector2i.DOWN]
const PORTS: Dictionary[String, Array] = {STRAIGHT: [0, 2], ELBOW: [0, 1], TEE: [0, 1, 2]}
const LEVELS: Array[Dictionary] = [
	{
		"inlet": 1,
		"kinds": "L-T-" + "TLL-" + "L---",
		"solved": [3, 0, 2, 0, 1, 0, 0, 0, 0, 0, 0, 0],
		"spare": [5],
		"start": [1, 1, 0, 1, 0, 2, 2, 1, 2, 1, 1, 0]
	},
	{
		"inlet": 2,
		"kinds": "L---" + "-LL-" + "T-T-",
		"solved": [3, 0, 0, 0, 1, 0, 3, 0, 0, 0, 0, 0],
		"spare": [5],
		"start": [0, 1, 0, 1, 0, 2, 0, 1, 2, 1, 1, 1]
	},
	{
		"inlet": 1,
		"kinds": "LL--" + "-TL-" + "LLT-",
		"solved": [0, 3, 0, 0, 0, 1, 3, 0, 0, 0, 0, 0],
		"spare": [0, 8],
		"start": [2, 0, 1, 1, 1, 3, 1, 0, 1, 2, 3, 1]
	}
]

var inlet: int
var kinds: Array[String] = []
var turns: Array[int] = []
var warm: Array[int] = []
var leaks: Array[Vector2i] = []
var lit: Array[bool] = [false, false, false]
var _answer: Array[int] = []
var _spare: Array[int] = []


func _init(variant: int = 0) -> void:
	var level: Dictionary = LEVELS[posmod(variant, LEVELS.size())]
	inlet = level.inlet
	var plan: String = level.kinds
	for i: int in range(plan.length()):
		kinds.append({"-": STRAIGHT, "L": ELBOW, "T": TEE}[plan[i]])
	var first: Array = level.start
	var solved_turns: Array = level.solved
	var unused: Array = level.spare
	turns.assign(first)
	_answer.assign(solved_turns)
	_spare.assign(unused)
	flow()


static func cell(index: int) -> Vector2i:
	return Vector2i(index % COLUMNS, floori(index / float(COLUMNS)))


static func index_of(at: Vector2i) -> int:
	if at.x < 0 or at.x >= COLUMNS or at.y < 0 or at.y >= ROWS:
		return -1
	return at.y * COLUMNS + at.x


func open(index: int, side: int) -> bool:
	var ports: Array = PORTS[kinds[index]]
	return posmod(side - turns[index], 4) in ports


func rotate(index: int) -> void:
	turns[index] = (turns[index] + 1) % 4
	flow()


func solved() -> bool:
	return false not in lit and leaks.is_empty()


## Follow the heat from the burner. Leaks are stored as (square, side).
func flow() -> void:
	warm.clear()
	leaks.clear()
	lit.fill(false)
	var first: int = index_of(Vector2i(0, inlet))
	if not open(first, 2):
		leaks.append(Vector2i(-1, 0))
		return
	warm.append(first)
	var cursor: int = 0
	while cursor < warm.size():
		var index: int = warm[cursor]
		cursor += 1
		var at: Vector2i = cell(index)
		for side: int in range(4):
			if not open(index, side):
				continue
			var beyond: Vector2i = at + STEPS[side]
			if beyond == Vector2i(-1, inlet):
				continue
			if beyond.x == COLUMNS:
				lit[beyond.y] = true
				continue
			var next: int = index_of(beyond)
			if next < 0 or not open(next, (side + 2) % 4):
				leaks.append(Vector2i(index, side))
			elif next not in warm:
				warm.append(next)


## The nearest square to the burner that still faces the wrong way.
func advice() -> int:
	var order: Array[int] = warm.duplicate()
	for index: int in range(kinds.size()):
		if index not in order:
			order.append(index)
	for index: int in order:
		if index not in _spare and not _same(index):
			return index
	return -1


func _same(index: int) -> bool:
	var difference: int = posmod(_answer[index] - turns[index], 4)
	return difference == 0 or (kinds[index] == STRAIGHT and difference == 2)


func complete() -> void:
	turns.assign(_answer)
	flow()
