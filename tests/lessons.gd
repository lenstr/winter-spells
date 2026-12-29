extends SceneTree

const FIRST: Array = [[1, 2, 0], [0, 3, 0, 1, 1, 2], [1, 3, 0, 4, 2], [0, 1, 2, 1, 0, 2]]
var failures: int = 0


func _initialize() -> void:
	for day: int in range(84):
		for index: int in range(4):
			var lesson: Lesson = Lesson.new(index, day)
			if day == 0 and lesson.solution != FIRST[index]:
				failures += 1
			for i: int in range(lesson.solution.size()):
				var choice: int = lesson.solution[i]
				var wrong: int = (choice + 1) % lesson.choices.size()
				var question: String = lesson.question()
				if choice < 0 or choice >= lesson.choices.size() or question.is_empty():
					failures += 1
					break
				if lesson.answer(wrong) or lesson.step != i or lesson.message.is_empty():
					failures += 1
				if not lesson.answer(choice) or lesson.step != i + 1:
					failures += 1
			if (
				not lesson.finished()
				or lesson.answer(0)
				or lesson.question() != Lesson.OUTCOME[index]
			):
				failures += 1
	print("336 lessons, failures ", failures)
	quit(0 if failures == 0 else 1)
