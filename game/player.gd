class_name PlayerScreen
extends Control

const STAGE: PackedScene = preload("res://game/scenes/stage.tscn")
## Commands that stay available while the king's scene is played.
const SCENE_ACTIONS: Array[String] = [
	"pause",
	"pause_game",
	"menu",
	"close",
	"back",
	"sound",
	"mix",
	"controls",
	"quality",
	"saves",
	"duo",
	"reef-skip"
]
var context: SchoolSession
var save: Progress
var controls: Controls = Controls.new()
var world: Stage
var ui: GameOverlay
var menu: SchoolMenu
var wardrobe: WardrobePage
var transfer: TransferDesk
var _storage_warning: bool = false
var sound: Soundscape
var album: PhotoAlbum = PhotoAlbum.new()
var photo_format: int = 0
var _drags: Dictionary[int, Gesture] = {}
var _focused_window: bool = true
var _stick: int = -42
var _announced_version: String = ""

@onready var viewport: SubViewport = $View
@onready var picture: TextureRect = $Picture


class Gesture:
	var start: Vector2
	var last: Vector2
	var key: String
	var moved: bool = false
	var captured: bool = false


func setup(session: SchoolSession, index: int) -> void:
	context = session
	save = context.ledger.players[index]
	if context.updates:
		context.updates.refreshed.connect(_updates_changed)
	context.morning.connect(_morning)
	context.bedtime_prompt.connect(_prompt)
	context.dreaming.connect(_dream)
	sound = Soundscape.new()
	add_child(sound)
	sound.setup(save, session.audio)
	clip_contents = true
	picture.texture = viewport.get_texture()
	resized.connect(resize_game)
	resize_game()
	start()


func start() -> void:
	var fresh: bool = save.house.is_empty() and not save.attended and save.day == 0
	var progressed: bool = (
		not save.medals.is_empty()
		or not save.chime.is_empty()
		or not save.friendship.is_empty()
		or not save.caught.is_empty()
		or not save.seals.is_empty()
		or save.errands
		or save.letter
		or not save.cup_wins.is_empty()
	)
	if fresh and not progressed and not save.profile:
		design(false)
	else:
		_start_world()
		if save.captive:
			world.depths.resume()
		elif (
			save.house.is_empty()
			and save.day == 0
			and (context.ledger.duo or (fresh and not progressed))
		):
			world.sort()


func _start_world(incremental: bool = false) -> void:
	if world:
		return
	LoadTrace.mark("world_" + str(save.player))
	# Keep the stage private until the game loop can safely tick every system.
	var stage: Stage = STAGE.instantiate() as Stage
	viewport.add_child(stage)
	var draw_hall: bool = incremental and OS.has_feature("web")
	var steps: Array[Callable] = stage.setup_steps(context, save, controls, sound)
	var render_steps: int = ShaderWarmup.HALL_PASSES + ShaderWarmup.gate_passes()
	var total: int = steps.size() + (render_steps if draw_hall else 1)
	for i: int in range(steps.size()):
		steps[i].call()
		if incremental:
			wardrobe.show_progress(i + 1, total)
			await get_tree().process_frame
	if draw_hall:
		await ShaderWarmup.prepare_school(stage, wardrobe, steps.size(), total)
	_attach_world(stage)


func _attach_world(stage: Stage) -> void:
	world = stage
	ui = GameOverlay.new()
	add_child(ui)
	ui.setup(world)
	ui.chosen.connect(command)
	menu = SchoolMenu.new()
	add_child(menu)
	menu.hide()
	menu.chosen.connect(command)
	world.notice.connect(ui.toast)
	world.advice.connect(ui.toast)
	world.clock.result.connect(_trial_result)
	world.friends.called.connect(_called)
	world.friends.directed.connect(_directed)
	world.collected.connect(_collected)
	world.errands.unlocked.connect(_enchant)
	world.finale.finished.connect(_curtain)
	world.admitted.connect(_admitted)
	world.traveller.arrived.connect(_arrival)
	picture.show()
	viewport.render_target_update_mode = SubViewport.UPDATE_ALWAYS
	resize_game()
	if context.updates:
		_updates_changed()
	LoadTrace.mark("hud")


func resize_game() -> void:
	if not save or not is_node_ready():
		return
	var scale_factor: float = 1.0
	if PhoneGraphics.enabled:
		scale_factor = PhoneGraphics.density
		if save.economy:
			scale_factor = minf(scale_factor, 1170.0 / maxf(1, maxf(size.x, size.y)))
	elif OS.has_feature("web") and not save.economy:
		# Desktop controls use CSS pixels. Match the canvas backing store
		# for the 3D view as well, including each half of a split screen.
		scale_factor = get_window().content_scale_factor
	elif OS.has_feature("macos"):
		scale_factor = DesktopDisplay.world_scale(get_window().content_scale_factor, save.economy)
	else:
		var maximum: float = 1440 if OS.has_feature("web") else 1920
		scale_factor = minf(get_window().content_scale_factor, maximum / maxf(1, size.x))
		scale_factor = minf(scale_factor, 1080 / maxf(1, size.y))
		if save.economy:
			scale_factor *= 0.72
	viewport.size = Vector2i((size * scale_factor).round().max(Vector2(32, 32)))
	viewport.msaa_3d = (
		Viewport.MSAA_DISABLED if save.economy and not PhoneGraphics.enabled else Viewport.MSAA_2X
	)
	if world:
		world.pixel_scale = viewport.size.y / maxf(1, size.y)
		world.quality()


func design(editing: bool) -> void:
	if wardrobe:
		return
	if menu:
		menu.close()
		ui.hide()
	viewport.render_target_update_mode = SubViewport.UPDATE_DISABLED
	picture.hide()
	wardrobe = WardrobePage.new()
	add_child(wardrobe)
	wardrobe.setup(save, editing, context.ledger.duo)
	LoadTrace.mark("wardrobe")
	wardrobe.finished.connect(_created)
	wardrobe.cancelled.connect(_dismiss)
	wardrobe.transfer_requested.connect(_saves)
	wardrobe.player_requested.connect(func() -> void: context.set_duo(true))
	controls.clear()


func _saves() -> void:
	if transfer:
		return
	_drags.clear()
	_stick = -42
	if ui:
		ui.pockets.cancel()
		ui.touch_active = false
	transfer = TransferDesk.new()
	add_child(transfer)
	transfer.start(self)


func _dismiss() -> void:
	wardrobe.hide()
	wardrobe.queue_free()
	wardrobe = null
	controls.clear()
	if world:
		ui.show()
		picture.show()
		viewport.render_target_update_mode = SubViewport.UPDATE_ALWAYS


func _created(profile: HeroProfile) -> void:
	var edit: bool = wardrobe.editing
	save.profile = profile
	save.hero = profile.slot
	context.ledger.store()
	await _start_world(wardrobe.loading)
	_dismiss()
	if not edit:
		if not world.assembly:
			world.sort()
		LoadTrace.mark("procession")
	else:
		world.traveller.dress()
		world.effects.celebrate(world.traveller.hero.position)


func _prompt(index: int, text: String) -> void:
	if ui and save.player == index:
		ui.toast(text, 5.2)


func device_changed(previous: int) -> void:
	if controls.device == previous:
		return
	if previous >= 0:
		if world and world.clock.current:
			world.clock.drop()
		if menu and menu.activity:
			menu.activity.rest()
	if ui:
		var message: String = "Геймпад отключён"
		if controls.device >= 0:
			message = "Подключён геймпад %d" % (controls.device + 1)
		ui.toast(message, 3.2)


func _dream() -> void:
	controls.clear()
	_drags.clear()
	if ui:
		ui.toast("", 0)
		sound.play("pages", 0.48, 0.73)


func _morning() -> void:
	if world:
		world.morning()
		sound.play("star", 0.74, 1.08)


func _admitted() -> void:
	ui.reset_focus()
	if save.house:
		ui.toast("Твой факультет — " + str(School.house(save.house).name), 4)
		guide_house()


func _enchant(marker: SchoolTrigger) -> void:
	ValleySpell.new(self, marker)


func _collected(_index: int) -> void:
	if save.caught.size() == 1:
		ui.toast("Первая звезда! Найдите ещё восемь во дворе.")
	elif save.caught.size() < 9:
		ui.toast("Звёздная россыпь · %d из 9" % save.caught.size())


func _called(index: int) -> void:
	if is_playing():
		conversation(index)


func _directed() -> void:
	if is_playing():
		world.friends.guide(self)


func _curtain() -> void:
	ui.toast("", 0)
	controls.clear()
	_drags.clear()
	NorthernStar.new(self)


func _arrival(id: String) -> void:
	ui.task_title = "Тайна лунных часов"
	ui.task_text = ""
	if id == "grandstand":
		ui.toast("Под своим гербом можно сесть на трибуну", 2.6)
		return
	if id in ["owls", "garden"] and "letter" not in save.medals:
		ui.task_title = "Совиная почта"
		ui.task_text = "К лунной розе" if save.letter else "Взять письмо у сов"
	elif save.errands and id in ValleyErrands.LIGHTS and "keeper" not in save.medals:
		ui.task_title = "Огни долины"
		ui.task_text = "Маяки · %d из 3" % save.beacons.size()
	elif id == "school/4":
		ui.task_title = "Сад светлячков"
		ui.task_text = "Выбери игрушку"
	if id == "star":
		ui.task_title = "Звёздная россыпь"
		ui.task_text = "Зажги звезду палочкой"
		return
	if id in School.TRIALS:
		ui.task_title = ClockTrial.NAMES[id]
		ui.task_text = "Сыграть снова" if id in save.seals else "Получить печать"
	if id not in ["station", "coach_seat", "boarding"]:
		ui.toast(world.traveller.location, 1.8)


func _trial_result(trial: ClockTrial) -> void:
	controls.clear()
	ui.toast("", 0)
	ClockPanel.result(menu, save, trial)


func is_playing() -> bool:
	return (
		_focused_window
		and not wardrobe
		and not transfer
		and world
		and not menu.visible
		and not world.assembly
		and not world.finale.active
		and not world.depths.staged
	)


func is_menu() -> bool:
	return (
		wardrobe != null
		or transfer != null
		or (menu and menu.visible)
		or (world and (world.assembly or world.finale.active))
	)


func panel() -> SpellPage:
	if transfer:
		return transfer
	if wardrobe:
		return wardrobe
	return menu if menu and menu.visible else ui


func focus_changed(active: bool) -> void:
	_focused_window = active
	if active:
		controls.resume_pad()
	else:
		context.cancel_sleep(save.player)
		if menu and menu.activity:
			menu.activity.rest()
		controls.clear()
		_drags.clear()
		_stick = -42
		if ui:
			ui.reticle.forget()
			world.clock.drop()
			ui.touch_active = false
			ui.pockets.cancel()


func _audio_mode() -> Soundscape.Mode:
	if not _focused_window or transfer:
		return Soundscape.Mode.SILENT
	if not menu or not menu.visible:
		return Soundscape.Mode.WORLD
	if menu.page == "pause":
		return Soundscape.Mode.SILENT
	if menu.activity is Recital:
		return Soundscape.Mode.RECITAL
	if menu.activity:
		return Soundscape.Mode.SCORE if menu.activity.quiet else Soundscape.Mode.WORLD
	if menu.conversation or menu.plays_sounds:
		return Soundscape.Mode.WORLD
	return Soundscape.Mode.SCORE


func tick(delta: float) -> void:
	if not sound:
		return
	sound.listen(world, _audio_mode())
	if transfer:
		var key: StringName = controls.menu_move(delta)
		if _focused_window and key:
			transfer.navigate(key)
		return
	if (
		is_playing()
		and not _storage_warning
		and (not context.ledger.available or context.ledger.recovered)
	):
		_storage_warning = true
		var text: String = "Не удалось сохранить игру. Создайте копию в меню паузы."
		if context.ledger.available:
			text = "Одна запись повреждена. Проверьте восстановленный прогресс в меню паузы."
		ui.toast(text, 7.2)
	if context.slumber() > 0 and ui:
		ui.tick(delta)
		return
	if context.ready_for_bed[save.player] and (not is_playing() or not world.lodging.at_bed()):
		context.cancel_sleep(save.player)
	if menu and menu.visible and menu.activity and _focused_window:
		menu.activity.advance(menu, delta)
	if is_menu():
		var action: StringName = controls.menu_move(delta)
		if not action.is_empty():
			press(action, true)
	if not world or wardrobe or not _focused_window:
		return
	ui.update_reminder(delta, is_playing())
	if not menu.visible or menu.conversation:
		world.advance(delta)
		world.airschool.report(self)
		world.spells.advance(delta)
		if world.depths.battling:
			world.depths.mission.defeat(self)
		if world.rail.seated() and world.rail.coach.prompt and not menu.visible:
			world.rail.offer(self)
	if world.assembly and world.assembly.state == &"choice":
		if not ui.focused.begins_with("house/"):
			ui.focus_action("house/0")
		var hover: String = ui.hover if ui.hover.begins_with("house/") else ui.focused
		world.assembly.preview = hover.get_slice("/", 1).to_int()
	ui.action = hint()
	if is_playing():
		ui.reticle.update(ui, delta)
	else:
		ui.reticle.forget()
	ui.tick(delta)


func hint() -> String:
	if world.hours.active or world.hours.near_gate:
		return world.hours.hint()
	if world.spire.towers.active:
		return world.spire.towers.hint()
	if world.clouds.active or world.clouds.near_island():
		return world.clouds.hint()
	if world.depths.active or world.depths.can_enter():
		return world.depths.hint()
	if world.flight.active:
		return world.flight.hint()
	var terrace: String = world.cup.stands.hint()
	if terrace:
		return terrace
	var training: String = world.airschool.hint()
	if training:
		return training
	if world.clock.current:
		return ""
	if MoleBurrow.available(world):
		return "Зарыться в землю"
	if world.locals.nearest:
		return world.locals.nearest.label()
	var travel_hint: String = world.rail.hint()
	if travel_hint or world.rail.place != RailJourney.Place.GROUNDS:
		if (
			travel_hint.is_empty()
			and world.rail.place in [RailJourney.Place.ROAD, RailJourney.Place.TOWN]
		):
			return world.flight.hint()
		return travel_hint
	if world.depths.river.messenger.near():
		return "Весточка от Нимфадоры"
	var errand_hint: String = world.thicket.hint()
	if errand_hint:
		return errand_hint
	var fox_hint: String = world.fox.hint()
	if fox_hint:
		return fox_hint
	var thorns: String = world.grove.hint()
	if thorns:
		return thorns
	var spire_hint: String = world.spire.hint()
	if spire_hint:
		return spire_hint
	var light: String = world.north.hint()
	if light:
		return light
	var invitation: String = world.friends.hint()
	if invitation:
		return invitation
	var event: SchoolTrigger = world.chime.nearby()
	if event:
		return event.caption
	var forest_hint: String = world.forest.hint()
	if forest_hint:
		return forest_hint
	if world.forest.nearest:
		return "Поговорить · " + world.forest.nearest.name
	if world.buildings.near():
		return world.buildings.cauldron.caption
	var errand: String = world.errands.hint()
	if errand:
		return errand
	var closed: String = world.seals.hint()
	if closed:
		return closed
	if world.studios.nearby:
		return world.studios.hint()
	if world.pupils.addressed():
		return "Поговорить · " + world.pupils.title(world.target)
	var craft: String = world.studios.hint()
	if craft:
		return craft
	var stairs: String = world.keep.hint()
	if stairs:
		return stairs
	var game_now: String = world.playroom.hint()
	if game_now:
		return game_now
	var quarters: String = world.lodging.hint()
	if quarters or (world.lodging.room and world.target < 0):
		return quarters
	if world.target >= 15 and world.target < 19:
		return "Повторить урок" if world.target - 15 in save.lessons else "Начать урок"
	var course: int = SpellCourse.taught_by(world.target)
	if course >= 0:
		return "Уроки магии" if SpellCourse.learned(save, course) > 0 else "Начать урок"
	if world.target == SpellCourse.POTIONS_TUTOR:
		return "Повторить урок" if SpellCourse.POTIONS_DAILY in save.lessons else "Начать урок"
	if world.near_star():
		return "К следующей звезде" if world.guided_star in save.caught else "Зажечь звезду"
	# In a trial room only somebody right in front comes before the trial.
	if world.clock.room and (world.target < 0 or world.pupils.has(world.target)):
		return ClockTrial.NAMES[world.clock.room.key]
	if world.target >= 0:
		return "Поговорить · " + world.name_of(world.target)
	return world.flight.hint()


func _spell(cursor: Vector2, assist: bool) -> void:
	if world.hours.active:
		if not assist and world.hours.tap(self, cursor):
			return
		if not world.traveller.form:
			world.cast(cursor, assist)
		return
	if world.spire.towers.active:
		if not assist and world.spire.towers.tap(self, cursor):
			return
		if not world.traveller.form:
			world.cast(cursor, assist)
		return
	if world.clouds.active:
		if not assist and world.clouds.tap(self, cursor):
			return
		if not world.traveller.form:
			world.cast(cursor, assist)
		return
	if not assist and world.depths.river.messenger.pick(self, cursor):
		return
	if not assist and world.can_aim():
		if world.thicket.tap(self, cursor):
			return
		if world.fox.tap(self, cursor):
			return
		if world.spire.tap(self, cursor):
			return
		if world.grove.tap(self, cursor) or world.north.tap(self, cursor):
			return
	if not assist and world.depths.captive and not world.depths.staged and not world.traveller.form:
		world.depths.captivity.inspect(self, cursor)
		return
	if world.traveller.form:
		ui.toast("В облике зверя палочка не слушается", 2.4)
		return
	if world.depths.active:
		world.cast(cursor, assist)
		return
	if not world.can_aim():
		return
	var hit: WandAim = world.pick(cursor, assist)
	var lamp: bool = hit.kind == WandAim.Target.LAMP
	if not assist and lamp:
		world.cast_at(hit)
		return
	if world.friends.touch(self, hit):
		return
	if not world.clock.current:
		if world.playroom.cast(hit):
			return
		if not lamp and world.seals.use(self):
			return
		if not lamp and world.studios.use(self, Vector2.INF if assist else cursor):
			return
		if not hit.has_target() and world.keep.use(self):
			return
		if world.target >= 15 and world.target <= SpellCourse.POTIONS_TUTOR:
			conversation(world.target)
			return
		if world.lodging.use(self, Vector2.INF if assist else cursor):
			return
	world.cast_at(hit)


func _interact() -> void:
	if world.hours.active or world.hours.near_gate:
		world.hours.use(self)
		return
	if world.spire.towers.active:
		world.spire.towers.use(self)
		return
	if world.clouds.active or world.clouds.near_island():
		world.clouds.use(self)
		return
	if world.depths.active or world.depths.can_enter():
		world.depths.use(self)
		return
	if world.cup.playing:
		world.cup.act()
		return
	if world.cup.stands.use(self) or world.airschool.use(self):
		return
	if world.cup.available():
		world.cup.offer(self)
		return
	if world.flight.active:
		world.flight.use()
		return
	if world.clock.current:
		if world.clock.current.place == "bells":
			world.clock.current.replay()
		return
	if MoleBurrow.available(world):
		MoleBurrow.enter(self)
		return
	if world.locals.open(self):
		return
	if world.rail.use(self):
		return
	if world.rail.place != RailJourney.Place.GROUNDS:
		if world.rail.place in [RailJourney.Place.ROAD, RailJourney.Place.TOWN]:
			world.flight.use()
		return
	if world.depths.river.messenger.near():
		world.depths.river.messenger.open(self)
		return
	if world.thicket.use(self):
		return
	if world.fox.use(self):
		return
	if world.grove.use(self) or world.north.use(self) or world.spire.use(self):
		return
	if world.friends.use(self):
		return
	if world.chime.use(self) or world.forest.use(self):
		return
	if world.buildings.near():
		Brewing.new(self)
		return
	if world.errands.cast(Vector2(viewport.size) * 0.5, true):
		return
	if world.seals.use(self):
		return
	if world.studios.nearby and world.studios.use(self):
		return
	if world.pupils.addressed():
		conversation(world.target)
		return
	if world.studios.use(self) or world.keep.use(self):
		return
	if world.lodging.use(self) or (world.lodging.room and world.target < 0):
		return
	if world.playroom.use():
		return
	if world.near_star():
		world.collect_star()
	elif world.clock.room and (world.target < 0 or world.pupils.has(world.target)):
		command("trial")
	elif world.target >= 0:
		conversation(world.target)
	elif not world.flight.use():
		ui.toast("Открой карту или выбери задание в дневнике")


func conversation(index: int) -> void:
	if index < 0 or index >= world.people.size() or world.in_dialogue():
		return
	if index >= 15 and index < 19:
		if index == 18 and world.target == index and world.airschool.next():
			world.airschool.invite(self)
		elif world.target == index:
			LessonSheet.new(self, index - 15)
		else:
			command("school/%d" % (index - 15))
		return
	if index >= 19 and index <= SpellCourse.POTIONS_TUTOR:
		_magic_lesson(index)
		return
	controls.clear()
	world.talk(index)
	if world.pupils.has(index) and not world.friends.meeting(index):
		world.pupils.talk.converse(self, index)
		return
	var info: Dictionary = School.inhabitants[index]
	if world.friends.meeting(index):
		world.friends.talk(menu, index)
		return
	if index == ChimeStory.FELIX:
		world.chime.talk(menu)
		return
	if index in [1, 5]:
		world.errands.talk(menu, index)
		return
	if index in [2, 3, 4]:
		var place: String = School.TRIALS[index - 2]
		var guidance: Array[String] = [
			"В атласе заклинаний кто-то перепутал «летать» и «читать». Перелови все пять книг за 32 секунды!",
			"Удерживай палочку, чтобы луна взошла. Когда кольцо станет бирюзовым, отпусти. Повтори это трижды.",
			"Снежинка, звезда и сердце. У каждого колокола свой голос. Послушай три мелодии и сыграй каждую следом за мной."
		]
		menu.open("talk", str(info.name), str(info.role), guidance[index - 2])
		menu.conversation = true
		menu.add(
			"trial" if world.clock.room else "to/" + place, ClockTrial.NAMES[place], place, "", true
		)
		menu.add("close", "До встречи!", "right")
		return
	var line: String = "Видишь лунные часы? Ищи три печати в тайных башнях и Большом зале."
	if index == 0:
		if save.seals.size() == 3:
			line = "Я снова слышу часы! Когда часы пробьют полночь, загадай желание. Одно, самое заветное."
		else:
			line = "С начала учебного года часы молчат. Найди три печати у моих коллег. Начни с книг, пока они не вылетели в окно!"
	menu.open("talk", str(info.name), str(info.role), line)
	menu.conversation = true
	if index == 0:
		if save.seals.size() == 3:
			if "mentor" not in save.medals:
				menu.add("mentor", "Принять звезду наставницы", "star8", "", true)
		else:
			var id: String = world.clock.next_seal()
			menu.add("to/" + id, "В путь · " + str(context.paths.site(id).get("title", id)), id)
		menu.add("journal", "Дневник", "journal")
	else:
		menu.add("map", "Покажи дорогу", "map")
	menu.add("close", "До встречи", "right")


func _magic_lesson(resident: int) -> void:
	var course: int = SpellCourse.taught_by(resident)
	if world.target != resident:
		var place: int = SpellCourse.POTIONS_PLACE if course < 0 else SpellCourse.PLACES[course]
		command("school/%d" % place)
	elif course < 0:
		SpellPractice.new(self, SpellCourse.POTION, SpellPractice.Mode.LESSON)
	else:
		SpellSyllabus.greet(self, course)


func _close() -> void:
	world.close_talk()
	menu.close()
	sound.listen(world, _audio_mode())
	ui.reset_focus()
	controls.clear()


func _graphics_button() -> void:
	var label: String = "Полная графика" if save.economy else "Лёгкая графика"
	if PhoneGraphics.enabled:
		label = "Больше эффектов" if save.economy else "Режим телефона"
	menu.add("quality", label, "quality")


func _updates_changed() -> void:
	var version := context.updates.available
	if menu and menu.page == "updates":
		context.updates.show_updates(menu)
	elif menu and menu.page == "pause" and not context.updates.checking:
		_pause()
	elif ui and version and version != _announced_version:
		ui.toast("Доступна версия " + version + " · Обновить в меню паузы", 6.0)
		_announced_version = version


func _pause() -> void:
	context.cancel_sleep(save.player)
	world.clock.drop()
	var subtitle: String = save.hero_name() + " · " + School.date(save.day)
	if save.house:
		subtitle += " · Факультет «" + str(School.house(save.house).name) + "»"
	menu.open("pause", "Пауза", subtitle)
	menu.add("close", "Продолжить", "right", "", true)
	if context.updates and not world.depths.staged and not world.depths.battling:
		var version := context.updates.available
		if version:
			menu.add("updates", "Обновить игру", "switch", "Доступна версия " + version, true)
		else:
			menu.add("updates", "Обновления", "switch", "Версия " + context.updates.current)
	if world.spire.towers.active or world.hours.active:
		if world.hours.reading.visible:
			menu.add("hour-map", "Верхняя библиотека", "map", world.traveller.location)
			menu.add("hour-leave", "К винтовой лестнице", "ascend")
		elif world.hours.active:
			menu.add("hour-map", "Палаты времени", "map", world.hours.progress())
			menu.add("hour-leave", "Под лестницу", "hourglass")
		else:
			menu.add("crown-map", "План башен", "map")
			menu.add("crown-leave", "Вернуться во двор", "yard")
		menu.add("photo", "Фоторежим", "camera")
		menu.add("saves", "Сохранения", "journal")
		menu.add("controls", "Управление", "keys")
		_graphics_button()
		menu.add("mix", "Громкость", "levels")
		return
	if world.clouds.active:
		menu.add("cloud-map", "Воздушный замок", "map", world.clouds.caption())
		menu.add("cloud-leave", "Покинуть замок", "wing", "Взлететь на грифоне")
		menu.add("photo", "Фоторежим", "camera")
		menu.add("saves", "Сохранения", "journal")
		menu.add("controls", "Управление", "keys")
		_graphics_button()
		menu.add("mix", "Громкость", "levels")
		return
	if world.depths.staged:
		_scene_pause()
		return
	if world.depths.battling:
		menu.add("reef-retreat", "Отступить", "left")
		menu.add("controls", "Управление", "keys")
		_graphics_button()
		menu.add("mix", "Громкость", "levels")
		menu.add("sound", "Включить звук" if save.muted else "Выключить звук", "sound")
		return
	if world.depths.away:
		if save.river_step in ["brewed", "surfaced"]:
			var note: String = (
				"К берегу у ферм" if save.river_step == "surfaced" else "Зелье сварится без тебя"
			)
			menu.add("reef-exit", "Всплыть", "waves", note)
		else:
			menu.add("reef-postpone", "Отложить историю", "waves", "Вернуться к озеру")
	elif world.depths.below:
		menu.add("reef-exit", "Всплыть", "waves")
	if world.cup.stands.seated:
		menu.add("cup-stand", "Встать с трибуны", "left")
	if world.cup.playing:
		menu.add("broom", "Выйти из матча", "broom")
	if world.airschool.active:
		menu.add("wind-stop", "Прервать урок ветра", "left", "Начать снова можно в любой момент")
	if world.errands.lake.active:
		menu.add("leave_lake", "Завершить ловлю", "waves")
	if world.clock.current:
		menu.add("trial_help", "Правила испытания", "journal")
		menu.add("stop_trial", "Прервать испытание", "left")
	menu.add("photo", "Фоторежим", "camera", "Изменить ракурс и сохранить снимок")
	menu.add("saves", "Сохранения", "journal", "Загрузить или перенести игру")
	context.web.offer(menu)
	if not PhoneGraphics.enabled:
		menu.add("duo", "Играть одному" if context.ledger.duo else "Второй игрок", "switch")
	menu.add("edit", "Изменить героя", "crest")
	if not save.house and save.day == 0:
		menu.add("sort", "Выбрать факультет", "star8")
	elif save.house:
		menu.add("residence", "К своей гостиной", "house-" + save.house)
	menu.add("inventory", "Инвентарь", "satchel")
	if not world.cup.playing:
		menu.add("journal", "Дневник", "journal")
		if not world.depths.active and not world.rail.visit.touring():
			menu.add("map", "Карта мира", "map")
			menu.add("schedule", "Расписание", "academy")
			menu.add("calendar", "Времена года", "hourglass")
	if save.has_all() and not world.depths.active and not world.cup.playing:
		menu.add("finale", "Семь огней · Посмотреть финал", "star8")
	if "brew" in save.medals:
		menu.add("aurora", "Сезонное небо" if save.aurora else "Северное сияние", "star8")
	menu.add("controls", "Управление", "keys")
	_graphics_button()
	menu.add("mix", "Громкость", "levels")
	menu.add("sound", "Включить звук" if save.muted else "Выключить звук", "sound")
	menu.add("restart", "Начать заново", "hourglass")


## Everything here works without leaving the scene of the king's betrayal.
func _scene_pause() -> void:
	menu.add("reef-skip", "Пропустить сцену", "switch")
	menu.add("saves", "Сохранения", "journal", "Загрузить или перенести игру")
	if not PhoneGraphics.enabled:
		menu.add("duo", "Играть одному" if context.ledger.duo else "Второй игрок", "switch")
	menu.add("controls", "Управление", "keys")
	_graphics_button()
	menu.add("mix", "Громкость", "levels")
	menu.add("sound", "Включить звук" if save.muted else "Выключить звук", "sound")


func _map(section: String = "") -> void:
	if world.rail.riding():
		if world.rail.seated():
			world.rail.offer(self)
			return
		menu.open("map", "Звёздный экспресс", world.rail.stop_name())
		menu.add("coach-exit", "К выходу", "express")
		for number: int in range(1, 4):
			menu.add("coach-seat/" + str(number), "Купе №%d" % number, "star8")
		return
	WorldAtlas.new(self, section)


func _journal() -> void:
	AwardJournal.open(self)


func _schedule() -> void:
	var passed: int = 0
	for id: int in range(8):
		passed += int(id in save.lessons)
	var result: String = "Все уроки пройдены" if passed == 8 else "Пройдено %d из 8" % passed
	menu.open("schedule", "Расписание", School.date(save.day) + " · " + result)
	world.cup.schedule(menu)
	world.airschool.schedule(menu)
	# The tournament hint is above the lesson list. Start keyboard
	# navigation on the first subject of the day.
	menu.reset_focus("school/%d" % (save.day % 4))
	var campus: Dictionary = School.campus
	for i: int in range(4):
		var id: int = (save.day + i) % 4
		var lesson: Dictionary = campus.places[id]
		var way: String = "налево" if lesson.side < 0 else "направо"
		var house: int = world.pupils.life.house_in(id)
		if house >= 0:
			way = "сейчас «%s»" % School.info.houses[house].name
		menu.add(
			"school/%d" % id,
			str(lesson.title),
			Lesson.SYMBOLS[id],
			"%s · %d-й этаж · %s" % [lesson.teacher, lesson.floor, way],
			false,
			save.lessons.has(id)
		)
	SpellSyllabus.schedule(self)
	menu.add("school/4", "Сад светлячков", "spring", "Оркестр, краски, прятки, башня и батут")
	var places: Array = campus.places
	for id: int in range(5, places.size()):
		if id in SpellCourse.PLACES or id == SpellCourse.POTIONS_PLACE:
			continue
		var destination: Dictionary = places[id]
		menu.add(
			"school/%d" % id,
			str(destination.title),
			str(destination.icon),
			str(destination.teacher)
		)


func _change_day(day: int) -> void:
	save.change_day(day)
	world.sync_season()
	context.ledger.store()
	_close()
	sound.play("star", 0.86, 0.82)
	var today: String = "Сегодня · " + School.date(save.day)
	if save.day == 21 and not save.friendship:
		ui.toast(today + " · Эмма ждёт на берегу Лунного озера", 5.6)
	elif HouseCup.morning(save.day, context.clock):
		ui.toast(today + " · Турнир! Карта · Долина · Квиддич", 4.6)
	elif save.day in School.MATCH_DAYS:
		ui.toast("Утро прошло. Выбери в календаре день перед матчем и выспись.", 5.2)
	else:
		ui.toast(today)


func _inventory() -> void:
	SatchelPage.new(self)


func guide_house() -> void:
	var spot: Dictionary = context.paths.waypoints.get(save.house, {})
	if not spot.is_empty():
		go_to("residence", "Тайный вход", spot)


func go_to(id: String, title: String, data: Dictionary) -> void:
	if world.clouds.active:
		world.clouds.map(menu)
		return
	world.cup.stands.stand()
	world.finale.pending = false
	world.attending = false
	_close()
	world.clock.cancel()
	if world.rail.in_station():
		world.rail.guide(id == "station")
		if id != "station":
			ui.toast("К замку · Спустись по лестнице")
		return
	if world.rail.place in [RailJourney.Place.TOWN, RailJourney.Place.ROAD]:
		if world.flight.active:
			world.skyway.fly(-1)
		else:
			world.skyway.hike(-1, id, title, data)
		return
	if world.rail.away():
		if world.rail.riding() and not world.rail.seated():
			world.rail.coach.guide(0)
		elif world.rail.place == RailJourney.Place.TOWN:
			world.rail.visit.guide("platform")
		ui.toast("Сначала вернись к замку")
		return
	var point: Vector2 = SchoolPaths.flat(School.point(data))
	var angle: float = data.get("angle", 0.0)
	if id == "pitch" and context.ledger.duo:
		var field: BroomStadium.Field = context.paths.pitch
		var lane: float = field.lane_offset * (1 if save.player else -1)
		point += SchoolPaths.flat(field.pose.basis.z) * lane
	if world.flight.active:
		world.flight.guide(id, title, point, angle)
		return
	if world.traveller.guide(id, title, point, angle):
		ui.task_title = title
		ui.task_text = "В пути · по стрелке"
	else:
		ui.toast("Сюда нет пути отсюда")


func command(key: String) -> void:
	if context.slumber() > 0:
		return
	if transfer:
		transfer.choose(key)
		return
	if wardrobe:
		wardrobe.chosen.emit(key)
		return
	if world.finale.active:
		if key in ["skip", "pause"]:
			world.finale.stop()
		return
	if menu and menu.visible and menu.activity and menu.activity.choose(self, key):
		return
	var action: String = key.get_slice("/", 0)
	if action == "talk_near":
		action = "use"
	var value: String = key.get_slice("/", 1)
	if _handle_context_action(key, action, value):
		return
	_dispatch_action(key, action, value)


func _handle_context_action(key: String, action: String, value: String) -> bool:
	if world.hours.active and world.hours.command(self, key, action):
		return true
	if world.spire.towers.active and world.spire.towers.command(self, action):
		return true
	if world.clouds.in_transit():
		return true
	if action.begins_with("cloud-"):
		world.clouds.command(self, key)
		return true
	if world.clouds.active:
		match action:
			"map", "atlas", "journal", "journal_card", "schedule", "calendar", "friend-notes":
				world.close_talk()
				world.clouds.map(menu)
				return true
			"griffin":
				_close()
				world.clouds.depart()
				return true
			"broom":
				_close()
				ui.toast("Из Воздушного замка можно вылететь на грифоне")
				return true
			"jump":
				world.traveller.jump()
				return true
			"wind", "learn", "to", "school", "travel_day", "walk", "fly", "residence", "finale":
				_close()
				ui.toast("Вернись к грифону у южной арки, чтобы спуститься к школе")
				return true
	if world.depths.staged and action not in SCENE_ACTIONS:
		return true
	if world.depths.battling and world.depths.mission.control(self, key):
		return true
	if action.begins_with("reef-"):
		world.depths.command(self, key)
		return true
	if (
		world.depths.active
		and (
			action
			in [
				"hero",
				"edit",
				"sort",
				"stars",
				"trial",
				"ice",
				"person",
				"glade",
				"chime-duet",
				"broom",
				"jump",
				"griffin",
				"to",
				"air_race",
				"travel_day",
				"walk",
				"fly",
				"school",
				"residence",
				"map",
				"calendar",
				"schedule",
				"friend-guide",
				"friend-notes",
				"chime-guide",
				"aurora"
			]
		)
	):
		_close()
		ui.toast(
			(
				"Сначала отложи историю в меню паузы"
				if world.depths.away
				else "Сначала всплыви у пристани"
			)
		)
		return true
	if (
		world.cup.playing
		and (
			action
			in [
				"calendar",
				"map",
				"journal",
				"journal_card",
				"schedule",
				"school",
				"residence",
				"to",
				"air_race",
				"travel_day"
			]
		)
	):
		_close()
		ui.toast("Сначала заверши матч или сойди с метлы · " + ("0" if save.player else "X"))
		return true
	if world.airschool.active and action in AirSchool.AWAY:
		if world.flight.active:
			_close()
			ui.toast("Сначала приземлись или прерви урок в меню паузы")
			return true
		world.airschool.stop()
	if (
		world.rail.visit.touring()
		and (
			action
			in [
				"map",
				"rail-card",
				"walk",
				"fly",
				"walk-map",
				"sky-map",
				"town",
				"school",
				"residence",
				"to",
				"edit",
				"jump",
				"broom",
				"griffin",
				"calendar",
				"travel_day"
			]
		)
	):
		_close()
		ui.toast("Сначала заверши прогулку")
		return true
	if action in ["rail-home", "rail-0", "rail-1", "rail-stand"]:
		world.rail.choose(self, action)
		return true
	if (
		world.rail.place != RailJourney.Place.GROUNDS
		and action in ["sort", "stars", "trial", "ice", "person", "glade", "chime-duet", "air_race"]
	):
		_close()
		ui.toast("Сначала вернись в долину")
		return true
	if action == "cup-watch":
		if menu.visible and menu.page in ["cup", "schedule"] and menu.has_action(action):
			world.cup.stands.directions(self)
		return true
	if world.cup.stands.seated:
		if action == "cast":
			world.cup.stands.cheer()
			return true
		if action in ["cup-stand", "jump"]:
			_close()
			world.cup.stands.stand()
			return true
		if (
			action
			in [
				"hero",
				"edit",
				"broom",
				"griffin",
				"travel_day",
				"sort",
				"finale",
				"air_race",
				"walk",
				"fly",
				"stars",
				"person",
				"chime-guide",
				"glade"
			]
		):
			world.cup.stands.stand()
	if action in ["cup-seeker", "cup-chaser", "cup-practice"]:
		world.cup.choose(self, action)
		return true
	if (
		world.flight.active
		and (
			action
			in ["hero", "edit", "sort", "stars", "trial", "ice", "person", "glade", "chime-duet"]
		)
	):
		_close()
		ui.toast("Сначала приземлитесь")
		return true
	if action == "iva" and (not save.has_all() or not menu.visible or menu.page != "finale"):
		return true
	if action in ["hero", "iva", "edit"] and not world.lodging.can_change():
		_close()
		ui.toast("Поменять героя можно в гостиной или за пределами спальни.")
		return true
	if action == "sound":
		save.muted = not save.muted
		context.ledger.store()
		if menu.visible:
			_pause()
		return true
	if action == "duo":
		context.set_duo(not context.ledger.duo)
		return true
	if world.assembly:
		match action:
			"advance":
				world.assembly.act()
			"skip":
				if context.ledger.duo and not save.house:
					world.assembly.invite()
				else:
					world.assembly.finish()
			"house":
				world.assembly.choose(value.to_int())
		return true
	if action == "back":
		command(menu.previous if menu.previous else "close")
		return true
	if action == "lake" and menu.page == "friendship":
		command("to/lake")
		return true
	if action == "local-next":
		world.locals.again(self)
		return true
	if world.pupils.talk.command(self, action):
		return true
	if action == "forest-lights":
		world.forest.guide(self)
		return true
	if action.begins_with("thicket-"):
		world.thicket.command(self, key)
		return true
	if action.begins_with("fox-"):
		world.fox.command(self, key)
		return true
	if action == "spire-go" and menu.has_action(key):
		world.spire.guide(self, value.to_int())
		return true
	if action == "north-answer":
		NorthRiddles.answer(self, key)
		return true
	if action == "north-go" and menu.has_action(key):
		world.north.guide(self, value.to_int())
		return true
	if action.begins_with("friend-"):
		world.friends.command(self, action)
		return true
	if action.begins_with("chime-"):
		world.chime.command(self, action)
		return true
	if menu.conversation and action not in ["close", "glade"]:
		world.close_talk()
	return false


func _dispatch_action(key: String, action: String, value: String) -> void:
	match action:
		"close":
			_close()
		"pause":
			_pause()
		"finale":
			if save.has_all():
				world.finale.request(self)
		"hero", "iva":
			_close()
			save.hero = 2 if action == "iva" else (save.hero + 1) % (3 if save.has_all() else 2)
			world.traveller.dress()
			sound.play("star")
			world.effects.celebrate(world.traveller.hero.position)
			context.ledger.store()
		"photo":
			if not world.depths.battling and (not world.depths.active or world.depths.depth == 1):
				_close()
				ui.pockets.cancel()
				_drags.clear()
				PhotoStudio.new(self)
		"pause_game", "menu":
			_pause()
		"quality":
			save.economy = not save.economy
			resize_game()
			context.ledger.store()
			_pause()
		"edit":
			design(true)
		"sort":
			if save.day == 0 and not save.house:
				go_to("yard", "Распределение", context.paths.site("yard"))
				world.attending = true
		"controls":
			SchoolHandbook.new(self)
		"mix":
			VolumeMixer.new(self)
		"updates":
			context.updates.show_updates(menu)
		"check-updates":
			context.updates.check(true)
		"download-update":
			context.updates.download_patch()
		"install-update":
			if not context.ledger.store():
				menu.description = "Не удалось сохранить игру."
			elif context.updates.install() != OK:
				menu.description = "Не удалось открыть установщик. Скачайте полный APK."
			menu.queue_redraw()
		"release-page":
			if not context.ledger.store():
				menu.description = "Не удалось сохранить игру."
			elif context.updates.open_release() != OK:
				menu.description = "Не удалось открыть ссылку."
			menu.queue_redraw()
		"web-install", "web-update":
			context.web.run(action)
			_pause()
		"saves":
			_saves()
		"restart":
			(
				menu
				. open(
					"restart",
					"Начать заново?",
					"Новый учебный год",
					"Для этого героя начнётся новый год. Общее время вернётся к рассвету. Настройки сохранятся, а в меню сохранений останется копия.",
					"pause"
				)
			)
			menu.add("pause", "Отмена", "left")
			menu.add("reset", "Начать заново", "hourglass")
		"reset":
			if not menu.visible or menu.page != "restart":
				return
			if context.ledger.exchange(save.player, save.reset(), 0):
				context.reload(save.player)
			else:
				menu.open(
					"reset-error",
					"Не удалось начать заново",
					"Сохранения",
					"Не получилось сохранить копию. Прогресс остался прежним.",
					"pause"
				)
				menu.add("pause", "Назад", "left")
		_:
			_navigation_action(key, action, value)


func _navigation_action(key: String, action: String, value: String) -> void:
	match action:
		"residence":
			guide_house()
		"map", "rail-card":
			_map()
		"sky-map", "walk-map":
			_map("sky" if action == "sky-map" else "walk")
		"walk", "fly":
			_close()
			if action == "walk":
				if not world.skyway.hike(value.to_int()):
					ui.toast(
						"Сначала приземлись" if world.flight.active else "Здесь начинается путь"
					)
			elif (not world.flight.active or world.flight.eagle) and not save.knows("griffin"):
				world.airschool.brief(self, "griffin")
			elif not world.skyway.fly(value.to_int()):
				ui.toast("Для взлёта выйди на открытое место")
		"rail-map":
			_map("rail")
		"town":
			_close()
			if world.rail.place == RailJourney.Place.TOWN:
				world.rail.visit.guide(value)
		"coach-exit", "coach-seat":
			_close()
			if world.rail.riding() and not world.rail.seated():
				world.rail.coach.guide(value.to_int() if action == "coach-seat" else 0)
		"schedule":
			_schedule()
		"inventory":
			_inventory()
		"calendar":
			var invitation: bool = value == "emma" and menu.page == "journal"
			SchoolAlmanac.new(self, invitation)
		"travel_day":
			if value.is_valid_int() and value.to_int() >= 0 and value.to_int() < School.YEAR:
				_change_day(value.to_int())
		"journal", "journal_card":
			_journal()
		"to":
			var site: Dictionary = context.paths.site(value)
			if not site.is_empty():
				go_to(value, str(site.title), site)
		"school":
			var rooms: Dictionary = School.campus
			var room: Dictionary = rooms.places[value.to_int()]
			var desk: Dictionary = context.paths.stop(value.to_int())
			if not desk.is_empty():
				go_to(key, str(room.title), desk)
		"stars":
			if save.caught.size() == 9 and menu.visible and menu.page == "journal":
				command("to/yard")
				return
			_close()
			if world.mark_star():
				ui.task_title = "Звёздная россыпь"
			else:
				ui.toast("Все звёзды зажжены")
		"cancel_route":
			world.attending = false
			world.finale.pending = false
			world.traveller.cancel()
			world.guided_star = -1
			ui.task_title = "Тайна лунных часов"
			ui.task_text = ""
		_:
			_activity_action(key, action, value)


func _activity_action(key: String, action: String, value: String) -> void:
	match action:
		"person":
			conversation(value.to_int())
		"use", "cup-invite":
			_interact()
		"again":
			Pastime.new(self, value.to_int())
		"glade":
			world.forest.use(self)
		"aurora":
			if "brew" in save.medals:
				save.aurora = not save.aurora
				context.ledger.store()
				world.quality()
				_pause()
		"errand":
			_close()
			save.errands = true
			context.ledger.store()
			ui.toast("Огни долины · Выберите маяк в дневнике заданий", 4.1)
		"keeper":
			_close()
			if save.beacons.size() == 3:
				world.errands.award("keeper", "Огни долины")
		"skater":
			_close()
			if save.lake_best > 0:
				world.errands.award("skater", "Озёрные светлячки")
		"ice":
			_close()
			ui.toast("", 0)
			world.errands.lake.begin()
		"leave_lake":
			world.errands.lake.cancel()
			_close()
		"mentor":
			if save.seals.size() == 3 and "mentor" not in save.medals:
				_close()
				world.errands.award("mentor", Belongings.TITLES.mentor)
		"study":
			SpellSyllabus.command(self, key)
		"trial":
			_close()
			ui.toast("", 0)
			world.clock.begin()
		"trial_help":
			var current: ClockTrial = world.clock.current
			if current:
				menu.open(
					"trial_help",
					ClockTrial.NAMES[current.place],
					"Испытание",
					ClockTrial.RULES[current.place]
				)
				menu.add("close", "Продолжить", "right", "", true)
				menu.add("stop_trial", "Прервать испытание", "left")
		"stop_trial":
			world.clock.cancel()
			_close()
		"replay":
			var current: ClockTrial = world.clock.current
			if current and current.place == "bells" and not current.finished:
				current.replay()
		"note":
			world.clock.note(value.to_int())
		"1", "2", "3":
			world.clock.note(action.to_int() - 1)
		_:
			_flight_and_spell_action(action, value)


func _flight_and_spell_action(action: String, value: String) -> void:
	match action:
		"griffin", "broom":
			_close()
			if world.cup.playing:
				world.cup.leave()
				world.flight.land()
			elif not world.flight.active and not world.airschool.can_summon(action):
				if world.airschool.active:
					ui.toast("Сначала закончи упражнение")
				else:
					world.airschool.brief(self, action)
			else:
				world.flight.toggle(action == "broom")
		"wind":
			if value:
				world.airschool.brief(self, value)
			else:
				world.airschool.open(self)
		"wind-start":
			world.airschool.begin(self, value)
		"wind-letter":
			_close()
			if world.target == 18:
				LessonSheet.new(self, 3)
		"wind-stop":
			_close()
			world.airschool.stop()
		"air_race":
			if world.flight.active and not world.flight.broom and not world.flight.eagle:
				_close()
				world.flight.use()
			else:
				command("to/perch")
		"spellbook":
			SpellIndex.open(self, value)
		"learn":
			SpellIndex.learn(self, value)
		"spell", "form":
			_close()
			_magic(action, value)
		"cast":
			if not world.flight.active:
				_spell(Vector2(viewport.size) * 0.5, true)
		"jump":
			if not world.flight.active and not world.rail.seated():
				if world.playroom.leap():
					return
				if world.flight.spread_wings():
					ui.toast("", 0)
				else:
					world.traveller.jump()


## Learned spells. A spell without its lesson opens the book at the right page.
func _magic(action: String, id: String) -> void:
	var dock: SpellBar = ui.spells
	if not dock.available(world):
		return
	if action == "form":
		dock.open = false
		world.spells.transform(self, id)
	elif id == "form":
		if world.spells.forms() or world.traveller.form:
			dock.toggle_forms(self)
		else:
			SpellIndex.open(self, "mouse")
	elif id in Spellbook.CHARMS:
		dock.open = false
		if world.spells.knows(id):
			world.spells.charm(self, id)
		else:
			SpellIndex.open(self, id)


func press(key: StringName, down: bool) -> void:
	if key.is_empty() or (not down and controls.held(key)):
		return
	if transfer:
		if down:
			if key == &"pause":
				transfer.choose("back")
			else:
				transfer.navigate(key)
		return
	if menu and menu.visible and menu.activity and menu.activity.press(self, key, down):
		return
	if not down:
		if world and key == &"cast" and not is_menu():
			world.clock.release()
		return
	sound.unlock()
	if wardrobe:
		if key == &"pause" and wardrobe.editing:
			_dismiss()
		else:
			wardrobe.navigate(key)
		return
	if world.finale.active:
		if key == &"pause":
			command("skip")
		return
	if world.assembly:
		if key == &"pause":
			command("skip")
		elif key == &"sound":
			command("sound")
		elif world.assembly.state == &"choice":
			var digit: int = String(key).to_int()
			if digit >= 1 and digit <= 4:
				world.assembly.choose(digit - 1)
			elif key in [&"up", &"left", &"right", &"down"]:
				var step: int = 1 if key == &"right" or key == &"down" else -1
				if context.ledger.duo and key in [&"up", &"down"] and SortingPanel.grid(size):
					step *= 2
				ui.focus_action(
					"house/%d" % posmod(ui.focused.get_slice("/", 1).to_int() + step, 4)
				)
			elif key in [&"use", &"jump"]:
				world.assembly.choose(ui.focused.get_slice("/", 1).to_int())
		elif key in [&"use", &"jump"]:
			command("advance")
		return
	if menu.visible:
		if key == &"pause":
			command("back")
		elif String(key) == menu.page:
			_close()
		elif (
			key in [&"map", &"schedule", &"calendar", &"journal", &"inventory"]
			and not menu.conversation
			and (
				not menu.activity
				or menu.activity is SatchelPage
				or menu.activity is IllustratedBook
			)
		):
			command(String(key))
		else:
			menu.navigate(key)
		return
	if ui.spells.ringing(world):
		key = Controls.BELLS.get(key, key)
	elif ui.spells.press(self, key):
		return
	command(String(key))


func pointer_down(index: int, point: Vector2, finger: bool) -> void:
	if ui:
		ui.reticle.forget()
	if context.slumber() > 0:
		return
	sound.unlock()
	var drag: Gesture = Gesture.new()
	drag.start = point
	drag.last = point
	drag.key = panel().action_at(point)
	_drags[index] = drag
	if transfer:
		return
	if wardrobe:
		wardrobe.release_name()
		return
	if finger:
		ui.touch_mode = true
	if is_menu():
		if menu.activity and menu.activity.captures_pointer(drag.key):
			drag.captured = true
			menu.activity.sample(index, drag.key, true, point, point)
		return
	if drag.key == InventoryTray.KEY:
		ui.pockets.start(index, point)
		return
	if world.depths.battling or world.depths.staged:
		return
	if not drag.key and world.clock.lift():
		drag.key = "cast"
		controls.touch["cast"] = true
		return
	if drag.key in ["jump", "cast", "guide"]:
		controls.touch[drag.key] = true
		press(drag.key, true)
		return
	if (
		finger
		and _stick == -42
		and not drag.key
		and point.x < size.x * 0.43
		and point.y > size.y * 0.45
	):
		_stick = index
		ui.touch_origin = point
		ui.touch_active = true


func pointer_move(index: int, point: Vector2) -> void:
	if not _drags.has(index):
		panel().point_at(point)
		if index < 0 and is_playing():
			ui.reticle.cursor = point
		return
	var drag: Gesture = _drags[index]
	if drag.key == InventoryTray.KEY:
		ui.pockets.drag(index, point)
		return
	if drag.captured:
		if menu and menu.activity:
			menu.activity.sample(index, menu.action_at(point), true, point, drag.last)
			drag.last = point
		return
	var shift: Vector2 = point - drag.last
	drag.last = point
	drag.moved = drag.moved or drag.start.distance_to(point) > 6.0
	if transfer:
		if drag.moved:
			transfer.scroll_by(-shift.y)
	elif wardrobe:
		if wardrobe.portrait.has_point(drag.start):
			wardrobe.angle += shift.x * 0.014
	elif index == _stick:
		controls.stick = ((point - ui.touch_origin) / (ui.stick_radius() * 0.86)).limit_length()
	elif menu.visible and drag.moved:
		menu.scroll_by(-shift.y)
	elif (
		not world.assembly
		and not world.finale.active
		and not drag.key
		and drag.moved
		and not world.depths.battling
		and not world.depths.staged
	):
		if world.flight.active:
			world.flight.orbit(shift)
		else:
			world.traveller.orbit(shift)


func pointer_up(index: int, point: Vector2) -> void:
	if not _drags.has(index):
		return
	var drag: Gesture = _drags[index]
	_drags.erase(index)
	if drag.key == InventoryTray.KEY:
		ui.pockets.release(index, self)
		return
	if drag.captured:
		if menu and menu.activity:
			menu.activity.sample(index, drag.key, false, point, drag.last)
		return
	if index == _stick:
		_stick = -42
		ui.touch_active = false
		controls.stick = Vector2.ZERO
		# A stationary tap outside the painted stick still targets the
		# world, even on the left side of a small touchscreen.
		if drag.start.distance_to(ui.stick_area().get_center()) <= ui.stick_radius():
			return
	if drag.key in ["jump", "cast", "guide"]:
		_release_button(drag.key)
		return
	if drag.moved:
		return
	if ui and ui.spells.open and not drag.key and not is_menu():
		# A tap beside the animals folds them without casting.
		ui.spells.open = false
		return
	if drag.key:
		if panel().action_at(point) == drag.key:
			command(drag.key)
	elif is_playing() and not world.flight.active:
		var cursor: Vector2 = point / size * Vector2(viewport.size)
		if world.depths.battling:
			world.depths.mission.arena.click(cursor)
		else:
			_spell(cursor, false)


func cancel_pointer(index: int) -> void:
	if not _drags.has(index):
		return
	var drag: Gesture = _drags[index]
	_drags.erase(index)
	if drag.captured and menu and menu.activity:
		menu.activity.sample(index, drag.key, false, drag.last, drag.last)
	if ui and ui.pockets.pointer == index:
		ui.pockets.cancel()
	if _stick == index:
		_stick = -42
		ui.touch_active = false
		controls.stick = Vector2.ZERO
	if drag.key in ["jump", "cast", "guide"]:
		_release_button(drag.key)


func _release_button(key: String) -> void:
	for other: Gesture in _drags.values():
		if other.key == key:
			return
	controls.touch[key] = false
	press(key, false)


func wheel(amount: float) -> void:
	if ui:
		ui.reticle.forget()
	if transfer:
		transfer.scroll_by(amount * 48)
	elif menu and menu.visible and menu.activity is PhotoStudio:
		var photo: PhotoStudio = menu.activity
		photo.adjust_zoom(exp(-amount * 0.12))
	elif menu and menu.visible:
		menu.scroll_by(amount * 48)
	elif is_playing() and not world.flight.active:
		world.traveller.zoom(amount * 0.52)
