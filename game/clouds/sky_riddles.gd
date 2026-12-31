class_name SkyRiddles
extends RefCounted

## Each station has its own rule. Wrong moves give a clue and only reset
## this pattern. No clock runs while the pupil is reading a question.
const STATIONS: Array[int] = [0, 1, 2, 3, 5]
const POST: int = 4
const TITLES: Array[String] = [
	"Перо ветра", "Перезвон", "Две звезды", "Лунная чаша", "Небесная почта", "Корона стаи"
]
const ICONS: Array[String] = ["wing", "bells", "stars", "pearl", "scroll", "crest"]
const QUESTIONS: Array[String] = [
	"У меня нет крыльев, но я поднимаю воздушного змея. Нет голоса, но я пою в трубе. Кто я?",
	"Гром стучит клювом по колоколам. Большой, маленький, средний… В конце снова большой. Повтори за ним!",
	"Одна звезда летит с юга на север. Её двойник повторяет полёт, меняя верх и низ местами. Куда он летит?",
	"Я росла из тонкого серпа и стала половинкой яблока. Какой ты увидишь меня ещё через неделю?",
	"",
	"Четыре грифона принесли мне по перу. Чьё перо было первым? Послушай, что каждый из них помнит о том дне."
]
const CHOICES: Array = [
	["Тень", "Ветер", "Эхо"],
	["Большой", "Средний", "Маленький"],
	["С севера на юг", "С запада на восток", "С юга на север"],
	["Тонкий серп", "Тёмное небо", "Полную луну"],
	[],
	CloudCourt.NAMES
]
const ANSWERS: Array = [[1], [0, 2, 1, 0], [0], [2], [], [2]]
const CLUES: Array[String] = [
	"Понаблюдай за флюгером. Что его поворачивает?",
	"Большой колокол звучит низко, маленький — высоко. Попробуй с начала.",
	"Север сверху, юг снизу. Переверни стрелку, ведущую вверх.",
	"Представь, что светлая половина заполнила весь круг.",
	"",
	"Снежинка летела сразу за Искрой. Гром летел после Снежинки, а Сумерки замыкали стаю."
]
const MEMORIES: Array[String] = [
	"Я летела сразу за Искрой. Она так спешила к королю, что чуть не выронила перо!",
	"На моём пере до сих пор блёстки от хвоста Снежинки. Я летел сразу за ней.",
	"Я помню, как обрадовалась Снежинка, когда догнала меня над облаками.",
	"Моё перо легло на корону последним. Мне нужно было убедиться, что никто не отстал."
]


static func show(player: PlayerScreen, id: int, step: int = 0, retry: bool = false) -> void:
	if id not in STATIONS:
		return
	var menu: SchoolMenu = player.menu
	var save: Progress = player.save
	var sequence: Array = ANSWERS[id]
	var count: int = sequence.size()
	var story: String = CLUES[id] if retry else QUESTIONS[id]
	var locked: bool = id == 5 and save.sky_friends.size() < CloudCourt.ROOSTS.size()
	if locked:
		story += " Знакомых грифонов · %d из 4." % save.sky_friends.size()
	elif count > 1:
		story += " Ход %d из %d." % [step + 1, count]
	menu.open("cloud-riddle", TITLES[id], "Воздушный замок", story)
	menu.plays_sounds = true
	var picture := AtlasTexture.new()
	picture.atlas = load("res://game/clouds/riddle_panels.svg") as Texture2D
	var panel_height: float = picture.atlas.get_height() / float(STATIONS.size())
	picture.region = Rect2(0, STATIONS.find(id) * panel_height, picture.atlas.get_width(), panel_height)
	picture.filter_clip = true
	menu.image = picture
	menu.meta["station"] = id
	menu.meta["step"] = step
	if locked:
		for bird: int in range(CloudCourt.ROOSTS.size()):
			if bird not in save.sky_friends:
				menu.add("cloud-go/%d" % (6 + bird), CloudCourt.NAMES[bird], "wing", "Найти грифона")
	else:
		var labels: Array = CHOICES[id]
		for choice: int in range(labels.size()):
			menu.add("cloud-answer/%d" % choice, str(labels[choice]), ICONS[id])
	menu.add("close", "Позже", "left")


static func answer(player: PlayerScreen, choice: int) -> void:
	var menu: SchoolMenu = player.menu
	if menu.page != "cloud-riddle" or not menu.has_action("cloud-answer/%d" % choice):
		return
	var id: int = menu.meta.station
	var step: int = menu.meta.step
	var sequence: Array = ANSWERS[id]
	var correct: bool = choice == sequence[step]
	if not correct:
		player.sound.play("oops", 0.62)
		show(player, id, 0, true)
		menu.add("cloud-repeat", "Прочитать загадку", "scroll")
		return
	if id == 1:
		player.sound.play("bell", 0.55, Soundscape.PITCH[choice] / 2033.0)
	else:
		var tone: float = [0.76, 1.0, 1.32, 1.53][choice]
		player.sound.play("star", 0.8, tone)
	if step + 1 < sequence.size():
		show(player, id, step + 1)
		return
	if id not in player.save.cloud_seals:
		player.save.cloud_seals.append(id)
		player.context.ledger.store()
	var court: CloudCourt = player.world.clouds.court
	court.palace.light(id, true)
	player.world.effects.celebrate(court.to_global(CloudPalace.SITES[id] + Vector3.UP * 1.7))
	var count: int = player.save.cloud_seals.size()
	menu.open("cloud-prize", TITLES[id], "Зажжено знаков · %d из 5" % count, "Знак засиял!")
	menu.plays_sounds = true
	offer_next(menu, player.save)


static func offer_next(menu: SchoolMenu, save: Progress) -> void:
	if not save.met_sky_king or pending(save):
		if menu.page != "cloud-king":
			menu.add("cloud-go/10", "К королю", "crest", "Он ждёт у трона", true)
	else:
		for id: int in STATIONS:
			if id not in save.cloud_seals:
				menu.add("cloud-go/%d" % id, TITLES[id], ICONS[id], "К следующей загадке", true)
				break
	if save.cloud_seals.size() == STATIONS.size():
		menu.add("cloud-post", "Письма на ветру", "scroll", SkyPost.progress(save))
	menu.add("cloud-map", "Карта королевства", "map")
	menu.add("close", "Продолжить прогулку", "right")


static func pending(save: Progress) -> String:
	if save.cloud_seals.size() >= 3 and not save.knows("tailwind"):
		return "tailwind"
	if save.cloud_seals.size() == STATIONS.size() and not save.knows("starstep"):
		return "starstep"
	return ""


static func king(player: PlayerScreen) -> void:
	var save: Progress = player.save
	var court: CloudCourt = player.world.clouds.court
	var menu: SchoolMenu = player.menu
	player.world.talk(-1, court.king, Vector3.UP * 1.68, 1.52)
	var greeting: String = "друг Эммы" if save.hero == 1 else "подруга Эммы"
	var message: String = (
		"Добро пожаловать, %s! Я Филин, хранитель небес. " % greeting
		+ "Ветер рассыпал пять знаков по двору. Разгадай три загадки, и я научу тебя бежать как ветер. "
		+ "Зажги все пять и сможешь шагать по воздуху!"
	)
	var reward: String = pending(save)
	if reward:
		save.learn(reward)
		message = "Дарю тебе заклинание «%s»! " % Spellbook.TITLES[reward]
		if reward == "tailwind":
			message += "Теперь ты можешь бежать быстрее ветра. Зажги все пять знаков, и я открою второй секрет."
			if save.cloud_seals.size() == STATIONS.size():
				message = "Дарю тебе «Попутный ветер»! Спроси меня и о втором секрете."
		else:
			var verb: String = "вернул" if save.hero == 1 else "вернула"
			message += "Прыгни и почувствуй, как звёзды подхватывают тебя. Спасибо, что %s свет нашей короне!" % verb
		player.sound.cue("jingle")
	elif save.knows("starstep"):
		message = "Слышишь, как поёт ветер в башнях? Все пять знаков отвечают друг другу."
		if save.sky_delivered.size() == 6:
			message += " А в каждом доме сегодня читают твои письма. Спасибо за помощь!"
		elif save.sky_letters.size() == 6:
			message += " Осталось разнести письма по домам."
		else:
			message += " У северной арки тебя ждут стражи. Поможешь разыскать пропавшую почту?"
	elif save.met_sky_king:
		message = "Зажжено знаков · %d из 5. " % save.cloud_seals.size()
		message += "У короны есть секрет. Спроси четырёх грифонов во дворе, в каком порядке они летели ко мне."
	save.met_sky_king = true
	player.context.ledger.store()
	menu.open("cloud-king", "Король Филин", "Воздушное королевство", message)
	menu.conversation = true
	if reward:
		menu.add("cloud-cast/" + reward, "Испытать заклинание", "wand", "", true)
	if pending(save):
		menu.add("cloud-gift", "Второй секрет", "star8")
	offer_next(menu, save)
