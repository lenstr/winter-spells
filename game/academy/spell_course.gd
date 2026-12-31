class_name SpellCourse
extends RefCounted

## The lasting abilities of the school. Lessons of one subject are taken in
## the order of this list. Progress remembers only the learned keys.
const FORMS: Array[String] = ["mouse", "cat", "dog", "eagle", "fox", "fish"]
const KEYS: Array[String] = ["mouse", "cat", "dog", "eagle", "fox", "fish", "shield", "vision"]
const PLACES: Array[int] = [18, 19, 20]
const TUTORS: Array[int] = [19, 20, 21]
## Practical potions are a daily lesson, not a lasting ability.
const POTION: String = "potion"
const POTIONS_PLACE: int = 21
const POTIONS_TUTOR: int = 22
## Numbers of the new subjects among the lessons of the day.
const DAILY: Array[int] = [4, 5, 6]
const POTIONS_DAILY: int = 7
const SPELLS: Array[Array] = [
	FORMS, ["shield"], ["vision"]
]
const TITLES: Dictionary[String, String] = {
	"mouse": "Облик мыши",
	"cat": "Облик кошки",
	"dog": "Облик собаки",
	"eagle": "Облик орла",
	"fox": "Облик лисы",
	"fish": "Облик рыбы",
	"shield": "Щит света",
	"vision": "Ясный взгляд",
	"potion": "Котёл по рецепту"
}
const TASKS: Dictionary[String, String] = {
	"mouse":
	"Удерживай кнопку, чтобы бежать к норке. Замри, когда сова откроет глаза. Уши поднимаются раньше глаз.",
	"cat": "Прыгай, когда светлячок проходит через золотую полоску. Так лапы достанут до карниза.",
	"dog":
	"Найди спрятанную вещь по запаху. Чем ближе лапы, тем ярче горит нос. Не броди слишком долго, след остывает.",
	"eagle": "Удерживай кнопку, чтобы набирать высоту. Отпусти, чтобы снизиться. Пролетай сквозь кольца.",
	"fox": "Лучи фонарей освещают два укрытия из трёх. Перебеги в тёмный куст до вспышки.",
	"fish": "Плыви за жемчужинами. Поднимайся и ныряй, чтобы оказаться с жемчужиной на одной глубине.",
	"shield":
	"Подними щит навстречу тени, когда она войдёт в кольцо. Золотые искры дружеские, их пропускай.",
	"vision":
	"Запомни, в каком шаре спит звезда. Туман поменяет шары местами. Угадай, где звезда теперь.",
	"potion":
	"Следи за паром над котлом. Рецепт подскажет, что добавить к каждому цвету. Успей, пока котёл не закипел."
}
const REWARDS: Dictionary[String, String] = {
	"mouse": "Маленькие лапки ступают неслышно. Теперь тебе знаком облик мыши.",
	"cat": "Мягкий прыжок, точный шаг. Теперь тебе знаком облик кошки.",
	"dog": "Ни один след не потеряется. Теперь тебе знаком облик собаки.",
	"eagle": "Ветер держит крылья. Теперь тебе знаком облик орла.",
	"fox": "Хитрость сильнее спешки. Теперь тебе знаком облик лисы.",
	"fish": "Жемчужины собраны! Теперь ты можешь стать рыбой и быстро плавать даже против течения.",
	"shield": "Тени отступают перед светом. Теперь ты умеешь поднимать щит.",
	"vision": "Туман больше не обманет. Теперь ты видишь скрытое.",
	"potion": "Зелье получилось прозрачным и ароматным. Урок на сегодня пройден."
}
const USES: Dictionary[String, String] = {
	"mouse": "Пригодится у маленьких лазов, куда не пройти человеку.",
	"cat": "Пригодится там, где нужен ловкий и точный прыжок.",
	"dog": "Пригодится, когда дорогу подскажет только запах.",
	"eagle": "Пригодится там, где путь лежит по воздуху.",
	"fox": "Пригодится там, где надо перехитрить стражу.",
	"fish": "В воде ты плывёшь быстрее, а над сушей скользишь на волшебных плавниках.",
	"shield": "Развеивает теневые завесы, которые закрывают проходы. Подойди к завесе и примени щит.",
	"vision": "Находит проходы за туманом. Подойди к туманной стене и всмотрись."
}
const COLORS: Dictionary[String, Color] = {
	"mouse": Color("ffd28b"),
	"cat": Color("ffad7a"),
	"dog": Color("e8b06a"),
	"eagle": Color("9fd8ff"),
	"fox": Color("ff8d57"),
	"fish": Color("54dfd8"),
	"shield": Color("8d6bff"),
	"vision": Color("9ff3ee"),
	"potion": Color("8be08c")
}


static func icon(id: String) -> String:
	return "beast-" + id if subject(id) == 0 else id


## Subject of a teacher, or -1 for everybody else.
static func taught_by(resident: int) -> int:
	return TUTORS.find(resident)


static func subject(id: String) -> int:
	for i: int in range(SPELLS.size()):
		if id in SPELLS[i]:
			return i
	return -1


static func spells(course: int) -> Array[String]:
	var result: Array[String] = []
	result.assign(SPELLS[course])
	return result


static func place(course: int) -> Dictionary:
	return School.campus.places[PLACES[course]]


static func storey(site: Dictionary) -> String:
	var level: int = School.integer(site.floor)
	return "подвал" if level == 0 else "%d-й этаж" % level


static func learned(save: Progress, course: int) -> int:
	var count: int = 0
	for id: String in SPELLS[course]:
		count += int(save.knows(id))
	return count


static func total(save: Progress) -> int:
	var count: int = 0
	for i: int in range(SPELLS.size()):
		count += learned(save, i)
	return count


static func complete(save: Progress, course: int) -> bool:
	return learned(save, course) == SPELLS[course].size()


## First lesson of the subject that is still missing, empty at the end.
static func next(save: Progress, course: int) -> String:
	for id: String in SPELLS[course]:
		if not save.knows(id):
			return id
	return ""


## A known spell can always be repeated. A new one waits for its turn.
static func available(save: Progress, id: String) -> bool:
	return save.knows(id) or next(save, subject(id)) == id


## The lesson to take now in order to reach this spell.
static func missing(save: Progress, id: String) -> String:
	return "" if save.knows(id) else next(save, subject(id))
