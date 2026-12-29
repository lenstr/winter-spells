class_name HouseCup
extends RefCounted

## Each camera has its own presentation. A single CupMatch in SchoolSession
## advances after both pilots have supplied their poses for this frame.
var stands: Grandstand
var playing: CupMatch
var shown: CupMatch
var stadium: BroomStadium
var art: CupArt
var rider: int = -1
var _stage: Stage
var _session: SchoolSession
var _slot: int
var _waiting: CupMatch
var _targets: Array[Vector3] = []
var _lineup: Array[Transform3D] = []
var _hits: int = 0
var _goals: int = 0
var _saves: int = 0


func _init(world: Stage) -> void:
	_stage = world
	_slot = world.save.player
	_session = world.context
	stadium = world.valley.sector("stadium") as BroomStadium
	stands = Grandstand.new(world, stadium)
	if not stadium:
		return
	_lineup = CupStart.lineup(stadium)
	for hoop: PitchHoop in world.flight.field.goals:
		if hoop.end * 3 + hoop.lane != _targets.size():
			_targets.clear()
			return
		_targets.append(stadium.to_local(hoop.center()))


static func morning(day: int, elapsed: float) -> bool:
	return day in School.MATCH_DAYS and elapsed >= 0 and elapsed < 300


static func next_day(day: int) -> int:
	for next: int in School.MATCH_DAYS:
		if next > day:
			return next
	return School.MATCH_DAYS[0]


func open() -> bool:
	var date: int = _stage.save.day
	if not stadium or _targets.size() != 6 or _lineup.size() != 14:
		return false
	var current: CupMatch = _session.fixtures.get(date)
	return (current != null and not current.finished()) or morning(date, _session.clock)


func available() -> bool:
	var walker: Traveller = _stage.traveller
	return (
		_stage.save.knows("team")
		and not _stage.airschool.active
		and not _stage.flight.active
		and not stands.seated
		and walker.air_time <= 0
		and walker.paths.on_field(walker.point)
		and open()
	)


func schedule(menu: SchoolMenu) -> void:
	var today: bool = open()
	var day: int = _stage.save.day
	var when: String = "сегодня" if today else School.date(next_day(day)) + " утром"
	var note: String = "Первые пять минут дня"
	if not today and _session.clock >= 300:
		note = "Выбери канун матча и выспись в спальне"
	if today and not _stage.save.knows("team"):
		note = "Играть можно после тренировки, смотреть — с трибуны"
	menu.add("to/pitch" if today else "calendar", "Квиддич · " + when, "broom", note, today)
	_stand_button(menu)


func _stand_button(menu: SchoolMenu) -> void:
	var house: String = _stage.save.house
	if house and stands.home() and not _stage.flight.active and not _stage.rail.away():
		menu.add(
			"cup-watch",
			"На трибуну · " + str(School.house(house).name),
			"house-" + house,
			"Путь к своему гербу"
		)


func _fixture() -> CupMatch:
	var date: int = _stage.save.day
	var current: CupMatch = _session.fixtures.get(date)
	if current and not current.finished():
		return current
	var home: String = _stage.save.house
	if home.is_empty():
		home = School.HOUSES[0]
	var away: String = ""
	if _session.ledger.duo:
		away = _session.ledger.players[1 - _slot].house
	if not away or away == home:
		var month: int = floori(date / 7.0)
		var opponent: int = (School.HOUSES.find(home) + 1 + month % 3) % School.HOUSES.size()
		away = School.HOUSES[opponent]
	if not _waiting or date != _waiting.day or _waiting.houses != [home, away]:
		_waiting = CupMatch.new(date, _targets, _lineup, [home, away])
	return _waiting


## A private field of one pupil. It never enters the shared fixtures.
func training() -> TeamDrill:
	if not stadium or _targets.size() != 6 or _lineup.size() != 14:
		return null
	var home: int = maxi(0, School.HOUSES.find(_stage.save.house))
	var away: int = (home + 1) % School.HOUSES.size()
	return TeamDrill.new(_targets, _lineup, [School.HOUSES[home], School.HOUSES[away]])


func offer(player: PlayerScreen) -> void:
	if not available():
		return
	var fixture: CupMatch = _fixture()
	var header: String = "Матч уже идёт" if not fixture.empty() else "Кубок факультетов"
	var key: String = "Enter" if _slot else "F"
	if player.controls.device >= 0:
		key = "кнопка действия"
	var rules: String = "В каждой команде семь игроков. Ловец хватает снитч на лету и завершает матч. Побеждает команда с наибольшим счётом."
	rules += (
		"\nОхотник ведёт квоффл. Пас, перехват и бросок — %s. Вратарь защищает кольца, загонщики отбивают бладжеры. Берегись удара!"
		% key
	)
	_stage.traveller.cancel()
	player.controls.clear()
	player.menu.open("cup", "Выбери роль", School.date(fixture.day) + " · " + header, rules)
	player.menu.fixture = fixture
	player.menu.add("cup-seeker", "Ловец", "wing", "Догони снитч · +150", true)
	player.menu.add("cup-chaser", "Охотник", "broom", "Забивай голы · +10")
	player.menu.add("cup-practice", "Свободный полёт", "right", "Тренировка без счёта")
	player.menu.add("wind/team", "Повторить тренировку", "academy", "Правила, пас, защита и снитч")
	_stand_button(player.menu)


func choose(player: PlayerScreen, action: String) -> void:
	if playing or player.menu.page != "cup" or not player.menu.visible:
		return
	player.command("close")
	if action == "cup-practice":
		_stage.flight.toggle(true)
		return
	if not available():
		player.ui.toast("Утро закончилось. Следующий турнир отмечен в календаре.")
		return
	var fixture: CupMatch = _fixture()
	var side: int = 1 if fixture.houses[1] == player.save.house else 0
	var role: CupMatch.Position = (
		CupMatch.Position.SEEKER if action == "cup-seeker" else CupMatch.Position.CHASER
	)
	rider = fixture.join(_slot, role, side)
	var house: String = fixture.houses[CupMatch.team(rider)]
	if not _stage.flight.launch(true, house):
		fixture.leave(_slot)
		rider = -1
		return
	playing = fixture
	_session.fixtures[fixture.day] = fixture
	_waiting = null
	_stage.flight.field.confined = true
	_hits = fixture.riders[rider].hits
	_goals = fixture.score[0] + fixture.score[1]
	_saves = fixture.saves
	prepare(true)
	var tip: String = (
		"Лети за золотым снитчем!" if role == CupMatch.Position.SEEKER else "Веди квоффл к кольцам!"
	)
	player.ui.toast(str(School.house(house).name) + " · " + tip, 2.2)


func leave() -> void:
	stands.stand()
	if not playing:
		return
	playing.leave(_slot)
	if playing.empty() and _session.fixtures.get(playing.day) == playing:
		_session.fixtures.erase(playing.day)
	playing = null
	rider = -1
	_stage.flight.field.confined = false
	_stage.traveller.hero.carrying_ball = false
	_stage.traveller.controls.clear()


func hint() -> String:
	if not playing or playing.riders[rider].slowed > 0:
		return ""
	return playing.action_label(rider)


func act() -> void:
	if hint().is_empty():
		return
	var message: String = playing.action(rider)
	if message:
		_stage.notice.emit(message)
	else:
		_stage.sound.play("lift", 0.39, 1.65)


func prepare(active: bool) -> void:
	if stands.seated:
		# A second player may start another round while we are still
		# watching the result of the last one.
		var live: CupMatch = _session.fixtures.get(_stage.save.day)
		if live and live != stands.fixture and not live.finished():
			stands.watch(live)
		if not stands.fixture and active and open():
			var match_today: CupMatch = _fixture()
			_session.fixtures[match_today.day] = match_today
			_waiting = null
			stands.watch(match_today)
		if stands.fixture:
			stands.fixture.running[_slot] = active
		return
	if not playing:
		return
	var pilot: Pilot = _stage.flight
	if not pilot.active or not pilot.broom or pilot.landing.is_finite():
		leave()
		return
	playing.running[_slot] = active
	var seat: CupMatch.Rider = playing.riders[rider]
	seat.position = stadium.to_local(pilot.at)
	seat.yaw = pilot.yaw - stadium.global_rotation.y


func draw_match(player: PlayerScreen) -> void:
	if not stadium:
		return
	var fixture: CupMatch = stands.fixture if stands.seated else playing
	if _stage.airschool.drill:
		fixture = _stage.airschool.drill
	if not fixture and open():
		var at: Vector3 = stadium.to_local(_stage.traveller.hero.position)
		if absf(at.x) < 90 and absf(at.z) < 78:
			fixture = _fixture()
	if not fixture:
		if shown:
			art.dismiss()
			shown = null
		return
	if not art:
		art = CupArt.new()
		art.build(stadium)
	if shown != fixture:
		art.activate(fixture.houses)
		shown = fixture
	if not playing or player.is_playing():
		art.play(_stage.time, fixture)
	if playing and player.is_playing():
		if fixture.finished():
			_finish(player)
		else:
			_feedback(player)


func _feedback(player: PlayerScreen) -> void:
	var pilot: Pilot = _stage.flight
	var seat: CupMatch.Rider = playing.riders[rider]
	_stage.traveller.hero.carrying_ball = seat.carrying
	if seat.hits != _hits:
		_hits = seat.hits
		pilot.field.slow(seat.slowed)
		_stage.sound.play("wand", 0.51, 0.6)
		_stage.effects.burst(pilot.at + Vector3.UP, Color("908fea"), 28, 0.98, 0.65)
	var total: int = playing.score[0] + playing.score[1]
	if total != _goals:
		_goals = total
		_stage.sound.play("star", 0.59, 1.14)
		player.ui.toast("Гол!  +10", 1.2)
	if playing.saves != _saves:
		_saves = playing.saves
		player.ui.toast("Вратарь отбил квоффл!", 1.3)


func _finish(player: PlayerScreen) -> void:
	var side: int = CupMatch.team(rider)
	var margin: int = playing.score[side] - playing.score[1 - side]
	var title: String = "Ничья" if margin == 0 else ("Победа!" if margin > 0 else "Матч окончен")
	if margin > 0:
		if not player.save.cup_wins.has(playing.day):
			player.save.cup_wins.append(playing.day)
			_session.ledger.store()
		_stage.effects.celebrate(_stage.flight.at)
	_stage.sound.play("seal" if margin > 0 else "star")
	var left: String = School.house(playing.houses[0]).name
	var right: String = School.house(playing.houses[1]).name
	var catcher: String = left if CupMatch.team(playing.caught_by) == 0 else right
	var who: String = (
		"Снитч у тебя!" if playing.caught_by == rider else "Снитч у команды «%s»!" % catcher
	)
	var result: CupMatch = playing
	var report: String = who + " Ловля принесла 150 очков."
	report += (
		"\nПобедных турниров · %d\nСледующий матч · %s утром"
		% [player.save.cup_wins.size(), School.date(next_day(playing.day))]
	)
	leave()
	_stage.flight.land()
	player.ui.toast("", 0)
	player.menu.open("cup-result", title, "Кубок факультетов · " + School.date(result.day), report)
	player.menu.fixture = result
	player.menu.add("close", "Вернуться на поле", "broom", "", true)
