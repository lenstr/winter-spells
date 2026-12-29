class_name Lesson
extends RefCounted

const TITLES: Array[String] = ["Травология", "Чары", "Башня звёзд", "Башня ветров"]
const SYMBOLS: Array[String] = ["spring", "wand", "stars", "wind"]
const OUTCOME: Array[String] = [
	"Цветок раскрылся! Корни пьют воду, листья тянутся к свету, а пыльцу переносят пчёлы.",
	"Печать засияла! Чтобы закрепить чары, веди палочку по линиям руны, не разрывая узор.",
	"Созвездие зажглось! Запомни его очертания, чтобы узнать этот узор среди других звёзд.",
	"Письмо долетело! Восходящий поток поднимает его, а нисходящий помогает мягко снизиться."
]
const NEEDS: Array[String] = [
	"Семечко спит в сухой земле. Что поможет корешку напиться?",
	"Росток в тени тянется к окну. Как помочь листьям собрать свет?",
	"На лепестках золотая пыльца. Кто отнесёт её соседнему цветку?"
]
const FLOWER_TIPS: Array[String] = [
	"Сухую землю надо увлажнить. Дай семечку немного воды.",
	"Листьям нужен свет. Подвинь горшок поближе к окну.",
	"Пыльца прилипает к пушистым лапкам пчёл."
]
const BREEZE_TIPS: Array[String] = [
	"Кольцо выше письма. Подними его восходящим потоком.",
	"Кольцо на той же высоте. Дуй прямо.",
	"Кольцо ниже письма. Пусти поток вниз."
]
const RUNES: Array = [[0, 3, 0, 1, 1, 2], [3, 0, 1, 0, 1, 2], [0, 0, 3, 2, 3, 0]]
const AXES: Array[Vector2] = [Vector2.RIGHT, Vector2.DOWN, Vector2.LEFT, Vector2.UP]
const RAYS: Array[int] = [6, 4, 8, 5, 7]
const WINDS: Array[int] = [-1, 0, 1, 0, -1, 1]

var index: int
var day: int
var step: int = 0
var solution: Array[int] = []
var choices: Array[String] = []
var icons: Array[String] = []
var counts: Array[int] = []
var message: String = ""
var correct: bool = true


func _init(course: int, date: int) -> void:
	index = course
	day = date
	match index:
		0:
			var actions: Array[String] = ["Позвать пчёл", "Полить", "Дать свет"]
			var images: Array[String] = ["wing", "waves", "summer"]
			for i: int in range(3):
				choices.append(actions[(day + i) % 3])
				icons.append(images[(day + i) % 3])
				solution.append(posmod(i + 1 - day, 3))
		1:
			choices.assign(["Вправо", "Вниз", "Влево", "Вверх"])
			for action: int in RUNES[day % 3]:
				solution.append((action + floori(day / 3.0)) % 4)
		2:
			choices.assign(["А", "Б", "В", "Г", "Д"])
			for i: int in range(5):
				counts.append(RAYS[(day + i) % 5])
			for i: int in range(5):
				solution.append(counts.find(4 + i if day % 2 == 0 else 8 - i))
		3:
			choices.assign(["Вверх", "Прямо", "Вниз"])
			icons.assign(["ascend", "right", "descend"])
			for i: int in range(6):
				solution.append(WINDS[(day + i) % 6] + 1)


func finished() -> bool:
	return step >= solution.size()


func question() -> String:
	if finished():
		return OUTCOME[index]
	match index:
		0:
			return NEEDS[step]
		1:
			return "Веди палочку от золотой точки. Повтори знаки под руной по порядку."
		2:
			var order: String = (
				"от четырёх лучей до восьми" if day % 2 == 0 else "от восьми лучей до четырёх"
			)
			return "Сосчитай лучи. Зажги звёзды " + order + " по порядку."
	return "Направь письмо сквозь золотое кольцо. Один порыв переносит его к следующему кольцу."


func hint() -> String:
	if finished():
		return ""
	var answer: int = solution[step]
	match index:
		0:
			return FLOWER_TIPS[step]
		1:
			return (
				"Золотая стрелка указывает "
				+ choices[answer].to_lower()
				+ ". Сделай один взмах в эту сторону."
			)
		2:
			return (
				"Сейчас нужна звезда с таким числом лучей — %d. Считай от верхнего луча по кругу."
				% counts[answer]
			)
	return BREEZE_TIPS[answer]


func answer(choice: int) -> bool:
	if finished():
		return false
	correct = choice == solution[step]
	if correct:
		step += 1
		message = "Верно! Продолжай."
	else:
		message = hint()
	return correct
