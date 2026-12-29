class_name SpellTask
extends RefCounted

## Rules of one magical exercise, without any drawing. Each ability asks for
## a different skill. A mistake explains itself and never ends the lesson.
enum Kind { SNEAK, LEAP, TRACK, SOAR, DODGE, SWIM, WARD, SCRY, BREW }
enum Event { NONE, GOOD, BAD, WON }
enum Owl { ASLEEP, STIRS, AWAKE }
const GOALS: Array[int] = [3, 4, 3, 5, 5, 5, 6, 3, 6]
const TRIALS: Array[int] = [2, 3, 2, 3, 3, 3, 4, 2, 4]
const LABELS: Array[Array] = [
	["Бежать"],
	["Прыжок"],
	["Влево", "Вверх", "Вниз", "Вправо"],
	["Вверх"],
	["Слева", "В центре", "Справа"],
	["Всплыть", "Нырнуть"],
	["Слева", "Сверху", "Справа"],
	["Первый", "Второй", "Третий"],
	["Мята", "Мёд", "Вишня", "Помешать"]
]
const FIELD: Vector2i = Vector2i(5, 3)
const STEPS: Array[Vector2i] = [Vector2i.LEFT, Vector2i.UP, Vector2i.DOWN, Vector2i.RIGHT]
const NAPS: Array[float] = [2.3, 1.8, 2.6, 1.5]
const STIR: float = 0.75
const WATCH: float = 1.25
const RUN: float = 0.3
const RING: float = 0.15
const SHIELD: float = 0.55
const REACH: float = 0.24
const SHOW: float = 1.4

var spell: String
var kind: Kind
## Zero means free practice without an end.
var goal: int
var stage: int = 0
var streak: int = 0
var best: int = 0
var mistakes: int = 0
var message: String = ""
var correct: bool = true
var won: bool = false
var time: float = 0
var held: bool = false

## Mouse
var position: float = 0
var owl: Owl = Owl.ASLEEP
## Cat
var needle: float = 0
var band: float = 0.5
## Dog
var paws: Vector2i
var scent: Vector2i
var patience: int = 0
## Eagle
var altitude: float = 0.5
var climb: float = 0
var ring: float = 0.5
var approach: float = 1
## Fish, depths from the surface to the river bed.
var depth: int = 1
var pearl: int = 1
var swim_depth: float = 1
## Fox and shield
var lane: int = 1
var danger: int = 0
var guard: float = 0
var friendly: bool = false
## Vision
var globes: Array[int] = [0, 1, 2]
var star: int = 0
var swaps: Array[Vector2i] = []
var swap: float = 0
var guess: int = -1

## Potions. Each colour of the steam has its own entry in the recipe.
var recipe: Array[int] = [0, 1, 2, 3]
var steam: int = 0

var _random: RandomNumberGenerator = RandomNumberGenerator.new()
var _count: int = 0


func _init(id: String, target: int, chance: int = 0) -> void:
	spell = id
	kind = _kind(id)
	goal = target
	_random.seed = chance
	if kind == Kind.BREW:
		for i: int in range(3, 0, -1):
			var other: int = _random.randi_range(0, i)
			var entry: int = recipe[i]
			recipe[i] = recipe[other]
			recipe[other] = entry
	_prepare()


static func _kind(id: String) -> Kind:
	var index: int = SpellCourse.KEYS.find(id)
	return Kind.BREW if index < 0 else index as Kind


static func lesson(id: String, chance: int = 0) -> SpellTask:
	return SpellTask.new(id, GOALS[_kind(id)], chance)


static func trial(id: String, chance: int = 0) -> SpellTask:
	return SpellTask.new(id, TRIALS[_kind(id)], chance)


func labels() -> Array[String]:
	var result: Array[String] = []
	result.assign(LABELS[kind])
	return result


## These exercises listen to the release of the button too.
func holds() -> bool:
	return kind in [Kind.SNEAK, Kind.SOAR]


## Three misses in a row slow the world down a little.
func pace() -> float:
	return 0.78 if mistakes >= 3 else 1.0


func level() -> int:
	return mini(stage, 7)


func answering() -> bool:
	return kind != Kind.SCRY or (swaps.is_empty() and time >= SHOW and guess < 0)


func band_width() -> float:
	return maxf(0.17, 0.27 - 0.02 * level())


## From one beside the hidden thing down to zero in the far corner.
func warmth() -> float:
	return 1.0 - _distance() / float(FIELD.x + FIELD.y - 2)


func act(choice: int, down: bool = true) -> Event:
	if won or choice < 0 or choice >= LABELS[kind].size():
		return Event.NONE
	if holds():
		held = down
		return Event.NONE
	if not down:
		return Event.NONE
	match kind:
		Kind.LEAP:
			return _leap()
		Kind.TRACK:
			return _track(choice)
		Kind.SWIM:
			depth = clampi(depth + (1 if choice else -1), 0, 2)
		Kind.DODGE:
			lane = choice
		Kind.WARD:
			lane = choice
			guard = SHIELD
		Kind.SCRY:
			if answering():
				return _look(choice)
		Kind.BREW:
			return _pour(choice)
	return Event.NONE


func release() -> void:
	held = false


func advance(delta: float) -> Event:
	if won:
		return Event.NONE
	var step: float = delta * pace()
	time += step
	match kind:
		Kind.SNEAK:
			return _sneak(delta, step)
		Kind.LEAP:
			needle = pingpong(time / maxf(0.95, 1.5 - 0.09 * level()), 1.0)
		Kind.SOAR:
			return _soar(delta, step)
		Kind.SWIM:
			swim_depth = move_toward(swim_depth, depth, delta * 6.5)
			approach -= step / maxf(1.45, 2.6 - 0.19 * level())
			if approach <= 0:
				if absf(swim_depth - pearl) < 0.45:
					return _good("Есть жемчужина! Меняй глубину, за ней плывёт следующая.")
				approach = 1
				return _bad("Жемчужина проплыла мимо. Плыви по её дорожке до самой встречи.")
		Kind.DODGE:
			approach -= step / maxf(1.15, 1.95 - 0.12 * level())
			if approach <= 0:
				return _flash()
		Kind.WARD:
			guard = maxf(0, guard - delta)
			approach -= step / maxf(1.05, 2.0 - 0.13 * level())
			return _meet()
		Kind.SCRY:
			return _shuffle(step)
		Kind.BREW:
			approach -= step / maxf(2.4, 5.4 - 0.4 * level())
			if approach <= 0:
				approach = 1
				return _bad("Котёл убежал! Найди цвет пара в рецепте и добавь то, что рядом.")
	return Event.NONE


func _prepare() -> void:
	time = 0
	match kind:
		Kind.SNEAK:
			position = 0
			owl = Owl.ASLEEP
		Kind.LEAP:
			band = _random.randf_range(0.24, 0.8)
		Kind.TRACK:
			_hide()
		Kind.SOAR:
			var before: float = ring
			while absf(ring - before) < 0.2:
				ring = _random.randf_range(0.16, 0.84)
			approach = 1
		Kind.SWIM:
			pearl = (depth + _random.randi_range(1, 2)) % 3
			approach = 1
		Kind.DODGE:
			# Never repeat the safe place, the fox has to move every time.
			danger = (danger + _random.randi_range(1, 2)) % 3
			approach = 1
		Kind.WARD:
			danger = _random.randi_range(0, 2)
			_count += 1
			friendly = _count % 4 == 3
			approach = 1
		Kind.BREW:
			steam = (steam + _random.randi_range(1, 3)) % 4
			approach = 1
		Kind.SCRY:
			star = _random.randi_range(0, 2)
			globes = [0, 1, 2]
			guess = -1
			swap = 0
			swaps.clear()
			var pairs: Array[Vector2i] = [Vector2i(0, 1), Vector2i(1, 2), Vector2i(0, 2)]
			var last: int = -1
			for i: int in range(mini(3 + level(), 8)):
				var pair: int = _random.randi_range(0, 2)
				if pair == last:
					pair = (pair + 1) % 3
				last = pair
				swaps.append(pairs[pair])


func _good(text: String) -> Event:
	stage += 1
	streak += 1
	best = maxi(best, streak)
	mistakes = 0
	correct = true
	message = text
	if goal > 0 and stage >= goal:
		won = true
		held = false
		return Event.WON
	_prepare()
	return Event.GOOD


func _bad(text: String) -> Event:
	streak = 0
	mistakes += 1
	correct = false
	message = text
	return Event.BAD


func _sneak(delta: float, step: float) -> Event:
	var nap: float = NAPS[stage % NAPS.size()]
	var moment: float = fposmod(time, nap + STIR + WATCH)
	owl = Owl.ASLEEP if moment < nap else (Owl.STIRS if moment < nap + STIR else Owl.AWAKE)
	if not held:
		return Event.NONE
	# A blink of an eye is allowed for letting the button go.
	if owl == Owl.AWAKE and moment > nap + STIR + 0.16:
		position = 0
		held = false
		time += step
		return _bad("Сова заметила движение. Отпускай кнопку, как только поднимутся уши.")
	position += RUN * delta
	return _good("Норка! Сова ничего не услышала.") if position >= 1 else Event.NONE


func _leap() -> Event:
	if absf(needle - band) <= band_width() * 0.5:
		return _good("Точный прыжок! Следующий карниз выше.")
	return _bad(
		(
			"Слишком рано. Дождись, когда светлячок войдёт в полоску."
			if needle < band
			else "Чуть дальше, чем нужно. Прыгай внутри золотой полоски."
		)
	)


func _distance() -> int:
	var gap: Vector2i = (paws - scent).abs()
	return gap.x + gap.y


func _hide() -> void:
	scent = paws
	while _distance() < 3:
		scent = Vector2i(
			_random.randi_range(0, FIELD.x - 1), _random.randi_range(0, FIELD.y - 1)
		)
	patience = _distance() + 5


func _track(choice: int) -> Event:
	var next: Vector2i = paws + STEPS[choice]
	if not Rect2i(Vector2i.ZERO, FIELD).has_point(next):
		message = "Там забор. Поищи в другой стороне."
		correct = false
		return Event.NONE
	var before: int = _distance()
	paws = next
	patience -= 1
	if _distance() == 0:
		return _good("Нашёлся! Нос не подвёл.")
	if patience <= 0:
		_hide()
		return _bad("След остыл. Рядом появился новый, иди туда, где нос горит ярче.")
	correct = _distance() < before
	message = "Теплее! Запах сильнее." if correct else "Холоднее. Запах слабеет, поверни."
	return Event.NONE


func _soar(delta: float, step: float) -> Event:
	climb = lerpf(climb, 0.62 if held else -0.5, 1 - exp(-delta * 5))
	altitude += climb * delta
	if altitude <= 0 or altitude >= 1:
		altitude = clampf(altitude, 0, 1)
		climb = 0
	approach -= step / maxf(1.9, 2.9 - 0.12 * level())
	if approach > 0:
		return Event.NONE
	if absf(altitude - ring) <= RING:
		return _good("Сквозь кольцо! Восходящий поток держит крылья.")
	approach = 1
	return _bad(
		(
			"Кольцо было выше. Удерживай кнопку дольше."
			if altitude < ring
			else "Кольцо было ниже. Отпусти кнопку раньше."
		)
	)


func _flash() -> Event:
	if lane == danger:
		return _good("Темно и тихо. Лису никто не заметил.")
	approach = 1
	return _bad("Свет нашёл рыжий хвост. Ищи куст без луча.")


func _meet() -> Event:
	var raised: bool = guard > 0 and lane == danger
	if raised and approach <= REACH:
		if friendly:
			guard = 0
			approach = 1
			return _bad("Это была дружеская искра. Золотой свет пропускай.")
		guard = 0
		return _good("Тень рассеялась!")
	if approach > 0:
		return Event.NONE
	if friendly:
		return _good("Искра друга долетела.")
	approach = 1
	return _bad("Тень проскользнула. Поднимай щит с её стороны, когда она войдёт в кольцо.")


func _shuffle(step: float) -> Event:
	if guess >= 0:
		# Leave the open globe on the table before the next attempt.
		if time >= SHOW:
			_prepare()
		return Event.NONE
	if time < SHOW or swaps.is_empty():
		return Event.NONE
	swap += step / maxf(0.42, 0.78 - 0.05 * level())
	if swap >= 1:
		swap = 0
		var pair: Vector2i = swaps.pop_front()
		var moved: int = globes[pair.x]
		globes[pair.x] = globes[pair.y]
		globes[pair.y] = moved
	return Event.NONE


## Globes keeps the number of the globe in each of the three places.
func _look(choice: int) -> Event:
	if globes[choice] == star:
		return _good("Вот она! Взгляд прошёл сквозь туман.")
	guess = choice
	time = 0
	return _bad("Звезда была в другом шаре. Не отводи взгляд от неё, пока шары движутся.")


func _pour(choice: int) -> Event:
	if choice == recipe[steam]:
		return _good("Верно! Зелье меняет цвет.")
	approach = maxf(approach, 0.6)
	return _bad("Сверь цвет пара с рецептом. Сейчас нужно другое.")
