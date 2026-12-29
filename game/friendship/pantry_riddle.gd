class_name PantryRiddle
extends RefCounted

## Three torn notes describe one order of five jars. Every note is checked
## on its own, so a wrong shelf always tells which of them it breaks.
enum Jar { SALT, FLOUR, HONEY, CINNAMON, SUGAR }
enum Rule { MIDDLE, AFTER, BEFORE, EDGES, NEAR }
const NAMES: Array[String] = ["Соль", "Мука", "Мёд", "Корица", "Сахар"]
const SYMBOLS: Array[String] = ["salt", "flour", "honey", "cinnamon", "sugar"]
const SIZE: int = 5


class Clue:
	var rule: Rule
	var first: Jar
	var second: Jar

	func _init(kind: Rule, a: Jar, b: Jar = Jar.SALT) -> void:
		rule = kind
		first = a
		second = b

	func holds(shelf: Array[int]) -> bool:
		var a: int = shelf.find(first)
		var b: int = shelf.find(second)
		if a < 0 or (b < 0 and rule != Rule.MIDDLE):
			return false
		match rule:
			Rule.MIDDLE:
				return a == SIZE >> 1
			Rule.AFTER:
				return a == b + 1
			Rule.BEFORE:
				return a == b - 1
			Rule.EDGES:
				return absi(a - b) == SIZE - 1
			_:
				return absi(a - b) == 1


class Note:
	var text: String
	var clues: Array[Clue]

	func _init(words: String, rules: Array[Clue]) -> void:
		text = words
		clues = rules

	func holds(shelf: Array[int]) -> bool:
		for clue: Clue in clues:
			if not clue.holds(shelf):
				return false
		return true


var notes: Array[Note] = []
var start: Array[int] = []


func _init(variant: int = 0) -> void:
	if posmod(variant, 2) == 0:
		start.assign([Jar.CINNAMON, Jar.SALT, Jar.SUGAR, Jar.HONEY, Jar.FLOUR])
		notes.append(Note.new("Мёд стоит ровно посередине.", [Clue.new(Rule.MIDDLE, Jar.HONEY)]))
		notes.append(
			Note.new(
				"Корица — сразу справа от мёда.", [Clue.new(Rule.AFTER, Jar.CINNAMON, Jar.HONEY)]
			)
		)
		notes.append(
			Note.new(
				"Соль и сахар — на разных краях. Мука рядом с солью.",
				[
					Clue.new(Rule.EDGES, Jar.SALT, Jar.SUGAR),
					Clue.new(Rule.NEAR, Jar.FLOUR, Jar.SALT)
				]
			)
		)
		return
	start.assign([Jar.HONEY, Jar.FLOUR, Jar.SALT, Jar.CINNAMON, Jar.SUGAR])
	notes.append(Note.new("Сахар стоит ровно посередине.", [Clue.new(Rule.MIDDLE, Jar.SUGAR)]))
	notes.append(
		Note.new("Мука — сразу слева от сахара.", [Clue.new(Rule.BEFORE, Jar.FLOUR, Jar.SUGAR)])
	)
	notes.append(
		Note.new(
			"Соль и мёд — на разных краях. Корица рядом с мёдом.",
			[
				Clue.new(Rule.EDGES, Jar.SALT, Jar.HONEY),
				Clue.new(Rule.NEAR, Jar.CINNAMON, Jar.HONEY)
			]
		)
	)


func solved(shelf: Array[int]) -> bool:
	return -1 not in shelf and broken(shelf).is_empty()


func broken(shelf: Array[int]) -> Array[int]:
	var result: Array[int] = []
	for i: int in range(notes.size()):
		if not notes[i].holds(shelf):
			result.append(i)
	return result


func solutions() -> Array[Array]:
	var result: Array[Array] = []
	var shelf: Array[int] = []
	_extend(shelf, result)
	return result


func _extend(shelf: Array[int], result: Array[Array]) -> void:
	if shelf.size() == SIZE:
		if solved(shelf):
			result.append(shelf.duplicate())
		return
	for jar: int in range(SIZE):
		if jar not in shelf:
			shelf.append(jar)
			_extend(shelf, result)
			shelf.pop_back()
