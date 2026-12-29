class_name Recipe
extends RefCounted

enum Phase { INGREDIENT, TRACE, COMPLETE }
enum Result { WAIT, MISTAKE, SELECTED, POINT, STAGE, COMPLETE }

static var ingredients: Array = School.read("ingredients")
var order: Array[int] = [0, 1, 2]
var phase: Phase = Phase.INGREDIENT
var step: int = 0
var progress: int = 0
var mistakes: int = 0


func _init() -> void:
	order.shuffle()


func current() -> Dictionary:
	return ingredients[order[step]]


func pattern() -> Array:
	return current().path


func next() -> int:
	if phase != Phase.TRACE:
		return -1
	return School.integer(pattern()[progress])


func select(index: int) -> Result:
	if phase != Phase.INGREDIENT:
		return Result.WAIT
	if index != order[step]:
		mistakes += 1
		return Result.MISTAKE
	progress = 0
	mistakes = 0
	phase = Phase.TRACE
	return Result.SELECTED


func trace(number: int) -> Result:
	if phase != Phase.TRACE or number != next():
		return Result.WAIT
	progress += 1
	if progress < pattern().size():
		return Result.POINT
	if step == order.size() - 1:
		phase = Phase.COMPLETE
		return Result.COMPLETE
	phase = Phase.INGREDIENT
	step += 1
	progress = 0
	return Result.STAGE
