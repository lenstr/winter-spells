class_name ChimeStory
extends RefCounted

const TITLE: String = "Тринадцатый звон"
const FELIX: int = 14
const NOTES: Array[int] = [2, 0, 1, 2, 1, 0, 1, 2]
static var data: Dictionary = School.read("chime")
var stage: Stage
var landing: SchoolTrigger
var stones: SchoolTrigger
var magician: ClockBaron
var duet_index: int = NOTES.size()
var _next: float = 0
var _halo: Glints
var _felix: SchoolActor


func _init(world: Stage) -> void:
	stage = world
	_felix = world.people[FELIX]
	for trigger: SchoolTrigger in stage.court.triggers:
		if trigger.key == "riddles":
			landing = trigger
	for trigger: SchoolTrigger in stage.valley.triggers:
		if trigger.key == "stones":
			stones = trigger
	for piece: WorldPiece in stage.valley.pieces:
		if piece is ClockBaron:
			magician = piece
	if magician:
		_halo = Glints.new()
		_halo.setup(1, 1.34, 0.038)
		magician.add_child(_halo)


static func tint(index: int) -> Color:
	return School.color(data.tones[index].tint)


func finished() -> bool:
	return stage.save.chime in ["friends", "truth"]


func chapter() -> Dictionary:
	return data.script[stage.save.chime if stage.save.chime else "initial"]


func journal(menu: SchoolMenu) -> void:
	var goal: Dictionary = chapter().guide
	menu.add("chime-guide", TITLE, "bells", "%s · %s" % [goal.step, goal.where], false, finished())


func _can_talk() -> bool:
	var walker: Traveller = stage.traveller
	return (
		not stage.flight.active
		and not stage.clock.current
		and _felix.visible
		and walker.air_time <= 0
		and walker.hero.position.distance_to(_felix.position) < 10.5
	)


func nearby() -> SchoolTrigger:
	var walker: Traveller = stage.traveller
	if (
		stage.flight.active
		or walker.air_time > 0
		or stage.clock.current
		or stage.errands.lake.active
	):
		return null
	if stage.save.chime == "bells" and landing and landing.contains(walker.hero.position):
		return landing
	if (
		stage.save.chime == "stones"
		and stones
		and magician
		and stones.contains(walker.hero.position)
	):
		return stones
	return null


func use(player: PlayerScreen) -> bool:
	var spot: SchoolTrigger = nearby()
	if not spot:
		return false
	player._close()
	BellQuest.new(player, spot == landing)
	return true


func guide(player: PlayerScreen) -> void:
	var next: Dictionary = chapter().guide
	if str(next.site) == "yard" and _can_talk():
		if stage.talking != FELIX:
			player._close()
			player.conversation(FELIX)
		return
	if use(player):
		return
	var spot: Dictionary = stage.context.paths.site(str(next.site))
	if not spot.is_empty():
		player.go_to(str(next.site), str(spot.title), spot)
		player.ui.toast(str(next.step))


func talk(menu: SchoolMenu, confess: bool = false) -> void:
	var line: Dictionary = data.script.confess if confess else chapter()
	menu.open("felix", "Феликс Шип", TITLE, str(line.text))
	menu.conversation = true
	for entry: Dictionary in line.choices:
		var action: String = entry.key
		menu.add(
			action,
			str(entry.title),
			"left" if action == "close" else "bells",
			"",
			menu.entries.is_empty()
		)
	_felix.sad = confess or stage.save.chime in ["bells", "stones"]
	stage.sound.play("pages", 0.47, 0.94)
	stage.reply()


func save_step(chapter_id: String) -> void:
	stage.save.chime = chapter_id
	stage.context.ledger.store()


func command(player: PlayerScreen, key: String) -> void:
	if key == "chime-guide":
		guide(player)
		return
	if stage.talking != FELIX or player.menu.page != "felix" or not player.menu.has_action(key):
		return
	match key:
		"chime-ask":
			talk(player.menu, true)
			stage.sound.play("bell", 0.58, 0.137)
		"chime-accept":
			save_step("bells")
			stage.sound.play("star")
			guide(player)
		"chime-friends", "chime-truth":
			if stage.save.chime == "return":
				save_step("friends" if key == "chime-friends" else "truth")
				talk(player.menu)
				stage.sound.play("seal")
		"chime-duet":
			if finished():
				player._close()
				duet_index = 0
				_next = stage.time


func summon(charge: float = 0.0, recoil: float = 0.0, defeat: float = 0.0) -> void:
	magician.visible = true
	magician.pose(stage.time, charge, recoil, defeat)
	_halo.begin()
	_halo.put(
		Vector3(0, 1.53, 0.48), 3.9, Color(Color("9341ff"), (0.62 + 0.33 * charge) * (1 - defeat))
	)
	_halo.end()
	var flame: OmniLight3D = magician.get_node("Flame")
	flame.light_energy = (0.76 + charge) * (1 - defeat)


func walk() -> void:
	if magician:
		if stage.save.chime == "stones" and magician.art and stones and stones.is_visible_in_tree():
			summon()
		else:
			magician.hide()
	if duet_index >= NOTES.size() or stage.time < _next:
		return
	var walker: Traveller = stage.traveller
	var hero: SchoolActor = walker.hero
	if not finished() or hero.position.distance_to(_felix.position) > 12:
		duet_index = NOTES.size()
		return
	var note: int = NOTES[duet_index]
	var student: SchoolActor = _felix if duet_index % 2 == 0 else hero
	stage.effects.burst(student.position + Vector3.UP * 1.88, tint(note), 46, 0.82, 1.32)
	stage.sound.play("bell", 0.9, LunarClock.BELL_NOTES[note] / 2033.0)
	if student == hero:
		hero.spell = 0.26
		hero.target = _felix.position + Vector3.UP * 1.42
	else:
		_felix.greet = 0.7
	duet_index += 1
	_next = stage.time + (0.57 if duet_index == 3 else 0.31)
	if duet_index == NOTES.size():
		stage.effects.celebrate(hero.position)
		stage.notice.emit("Дуэт звонарей · Сыграть снова можно у Феликса")
