extends SceneTree

## Plays every exercise of the school of magic through the public rules, the
## right way, the wrong way and without touching anything.
const TICK: float = 1.0 / 30.0
var _failures: int = 0
var _checks: int = 0


func _expect(condition: bool, label: String) -> void:
	_checks += 1
	if not condition:
		_failures += 1
		print("FAIL ", label)


func _initialize() -> void:
	await process_frame
	var ids: Array[String] = SpellCourse.KEYS.duplicate()
	ids.append(SpellCourse.POTION)
	for id: String in ids:
		for chance: int in range(40):
			_lesson(id, chance)
		_careless(id)
		_endless(id)
		_expect(ResourceLoader.exists("res://assets/crests/icon-%s.svg" % SpellCourse.icon(id)), "icon " + id)
		for texts: Dictionary in [SpellCourse.TITLES, SpellCourse.TASKS, SpellCourse.REWARDS]:
			_expect(not str(texts.get(id, "")).is_empty(), "text " + id)
	_mouse()
	_shield()
	_vision()
	_order()
	_sky_rewards()
	_places()
	_seal()
	print("Spells ", _checks, " checks, failures ", _failures)
	quit(1 if _failures else 0)


## A patient pupil who only reads what the page shows.
func _play(task: SpellTask) -> SpellTask.Event:
	var event: SpellTask.Event = SpellTask.Event.NONE
	match task.kind:
		SpellTask.Kind.SNEAK:
			task.act(0, task.owl == SpellTask.Owl.ASLEEP)
		SpellTask.Kind.LEAP:
			if absf(task.needle - task.band) < task.band_width() * 0.3:
				event = task.act(0)
		SpellTask.Kind.TRACK:
			var way: Vector2i = (task.scent - task.paws).sign()
			var step: Vector2i = Vector2i(way.x, 0) if way.x else Vector2i(0, way.y)
			event = task.act(SpellTask.STEPS.find(step))
		SpellTask.Kind.SOAR:
			task.act(0, task.altitude < task.ring)
		SpellTask.Kind.DODGE:
			if task.lane != task.danger:
				task.act(task.danger)
		SpellTask.Kind.SWIM:
			if task.depth != task.pearl:
				task.act(1 if task.pearl > task.depth else 0)
		SpellTask.Kind.WARD:
			if not task.friendly and task.guard <= 0 and task.approach < SpellTask.REACH:
				task.act(task.danger)
		SpellTask.Kind.SCRY:
			if task.answering():
				event = task.act(task.globes.find(task.star))
		SpellTask.Kind.BREW:
			event = task.act(task.recipe[task.steam])
	return event


func _lesson(id: String, chance: int) -> void:
	for task: SpellTask in [SpellTask.lesson(id, chance), SpellTask.trial(id, chance)]:
		var seconds: float = 0
		var misses: int = 0
		while not task.won and seconds < 120:
			var event: SpellTask.Event = _play(task)
			if event == SpellTask.Event.NONE:
				event = task.advance(TICK)
			misses += int(event == SpellTask.Event.BAD)
			seconds += TICK
		_expect(task.won and task.stage == task.goal, "%s %d can be finished" % [id, chance])
		_expect(misses == 0, "%s %d is fair, missed %d" % [id, chance, misses])
		_expect(task.act(0) == SpellTask.Event.NONE, "nothing happens after the end " + id)
		_expect(not task.held, "the button is released " + id)


## Nobody passes by doing nothing, and every mistake explains itself.
func _careless(id: String) -> void:
	var task: SpellTask = SpellTask.lesson(id, 3)
	var misses: int = 0
	for i: int in range(1800):
		if task.advance(TICK) == SpellTask.Event.BAD:
			misses += 1
			_expect(not task.correct and task.message.length() > 12, "explain " + id)
	_expect(not task.won, "no reward without an effort " + id)
	if misses >= 3:
		_expect(task.pace() < 1, "slower after three misses " + id)


func _endless(id: String) -> void:
	var task: SpellTask = SpellTask.new(id, 0, 11)
	for i: int in range(30000):
		if _play(task) == SpellTask.Event.NONE:
			task.advance(TICK)
		if task.stage > 14:
			break
	_expect(task.stage > 14 and not task.won, "practice goes on %s %d" % [id, task.stage])
	_expect(task.best >= task.streak, "best run " + id)


func _mouse() -> void:
	var task: SpellTask = SpellTask.lesson("mouse", 0)
	task.act(0, true)
	var event: SpellTask.Event = SpellTask.Event.NONE
	while event == SpellTask.Event.NONE:
		event = task.advance(TICK)
	_expect(event == SpellTask.Event.BAD and task.position == 0, "the owl sees a running mouse")
	_expect(not task.held, "press again after being caught")


func _shield() -> void:
	var task: SpellTask = SpellTask.lesson("shield", 5)
	task.act(task.danger)
	for i: int in range(200):
		if task.advance(TICK) != SpellTask.Event.NONE:
			break
	_expect(task.stage == 0 and task.mistakes == 1, "too early is not a parry")
	while not task.friendly:
		_play(task)
		task.advance(TICK)
	var stage: int = task.stage
	while task.approach > SpellTask.REACH * 0.8:
		task.advance(TICK)
	task.act(task.danger)
	_expect(task.advance(TICK) == SpellTask.Event.BAD, "let a friend through")
	_expect(task.stage == stage, "the friend comes again")


func _vision() -> void:
	var task: SpellTask = SpellTask.lesson("vision", 9)
	_expect(task.act(task.star) == SpellTask.Event.NONE, "watch before the answer")
	while not task.answering():
		task.advance(TICK)
	var wrong: int = (task.globes.find(task.star) + 1) % 3
	_expect(task.act(wrong) == SpellTask.Event.BAD, "wrong globe")
	_expect(task.act(wrong) == SpellTask.Event.NONE, "one answer for a round")
	for i: int in range(60):
		task.advance(TICK)
	_expect(task.guess < 0 and task.stage == 0, "a new round after a miss")


func _order() -> void:
	var save: Progress = Progress.new(0)
	var forms: Array[String] = SpellCourse.spells(0)
	_expect(forms == ["mouse", "cat", "dog", "eagle", "fox", "fish"], "order of the forms")
	for i: int in range(forms.size()):
		_expect(SpellCourse.next(save, 0) == forms[i], "next is " + forms[i])
		_expect(SpellCourse.missing(save, "fish") == forms[i], "first step to the fish")
		for later: int in range(forms.size()):
			var ready: bool = SpellCourse.available(save, forms[later])
			_expect(ready == (later <= i), "one after another")
		save.learn(forms[i])
		_expect(SpellCourse.learned(save, 0) == i + 1, "count of forms")
	_expect(SpellCourse.complete(save, 0) and SpellCourse.next(save, 0).is_empty(), "all forms")
	_expect(not save.knows("shield") and SpellCourse.available(save, "shield"), "own subject")
	_expect(SpellCourse.total(save) == 6, "count of spells")
	save.lessons = [0, 4]
	save.change_day(1)
	_expect(save.knows("mouse") and save.lessons.is_empty(), "a spell outlives the day")
	var restored: Progress = Progress.decode(save.encode(), 0)
	_expect(restored.knows("fish") and SpellCourse.complete(restored, 0), "fish survives reload")


func _sky_rewards() -> void:
	var save := Progress.new(0)
	for id: String in Spellbook.SKY_CHARMS:
		_expect(not save.knows(id), "reward starts locked " + id)
		_expect(not Spellbook.LESSONS.has(id), "no lesson " + id)
		var crest: String = "res://assets/crests/icon-%s.svg" % Spellbook.symbol(id)
		_expect(ResourceLoader.exists(crest), "icon " + id)
		save.learn(id)
		save.learn(id)
	save.change_day(1)
	var restored: Progress = Progress.decode(save.encode(), 0)
	for id: String in Spellbook.SKY_CHARMS:
		_expect(restored.skills.count(id) == 1, "one permanent unlock " + id)
	_expect(SpellCourse.total(restored) == 0, "rewards do not count as school subjects")


func _places() -> void:
	for i: int in range(SpellCourse.PLACES.size()):
		var master: Dictionary = School.inhabitants[SpellCourse.TUTORS[i]]
		_expect(str(SpellCourse.place(i).teacher) == str(master.name), "teacher of subject %d" % i)
		_expect(SpellCourse.taught_by(SpellCourse.TUTORS[i]) == i, "subject of the teacher")
	var potions: Dictionary = School.campus.places[SpellCourse.POTIONS_PLACE]
	var tutor: Dictionary = School.inhabitants[SpellCourse.POTIONS_TUTOR]
	_expect(str(potions.teacher) == str(tutor.name), "potions")
	_expect(SpellCourse.taught_by(15) < 0 and SpellCourse.taught_by(22) < 0, "other teachers")


func _seal() -> void:
	var scene: PackedScene = load("res://game/academy/spell_seal.tscn")
	for id: String in SpellCourse.KEYS:
		var seal: SpellSeal = scene.instantiate() as SpellSeal
		seal.spell = id
		root.add_child(seal)
		var front: Vector3 = Vector3(0, 0, 2)
		seal.approach(front)
		for i: int in range(90):
			seal.advance(front, TICK)
		_expect(seal.blocks(Vector3.ZERO) and seal.near(front), "closed " + id)
		_expect(not seal.blocks(front), "come closer " + id)
		_expect(not seal.near(Vector3(0, 7, 1)), "not from another floor " + id)
		seal.advance(Vector3.ZERO, TICK)
		_expect(not seal.blocks(Vector3(0, 0, 0.1)), "never trap the hero " + id)
		seal.open()
		for i: int in range(90):
			seal.advance(front, TICK)
		_expect(not seal.blocks(Vector3.ZERO), "open " + id)
		seal.advance(Vector3.FORWARD, TICK)
		_expect(seal.opened, "door stays open inside " + id)
		seal.advance(Vector3.ZERO, TICK)
		_expect(not seal.blocks(Vector3.ZERO), "cross the threshold safely " + id)
		for i: int in range(90):
			seal.advance(front, TICK)
		_expect(not seal.opened and seal.blocks(Vector3.ZERO), "closed after walking out " + id)
		seal.open()
		for i: int in range(90):
			seal.advance(front, TICK)
		_expect(not seal.blocks(Vector3.ZERO), "second opening " + id)
		seal.reset()
		seal.advance(front, TICK)
		_expect(seal.blocks(Vector3.ZERO), "closed again " + id)
		seal.free()
