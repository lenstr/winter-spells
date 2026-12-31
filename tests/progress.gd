extends SceneTree

var _errors: int = 0


func expect(condition: bool, label: String) -> void:
	if not condition:
		_errors += 1
		push_error(label)


func _initialize() -> void:
	_studies()
	_sky()
	var profile: HeroProfile = HeroProfile.fresh(0)
	profile.name = "Мира-Светлая"
	var save: Progress = Progress.new(0)
	save.profile = profile
	save.house = "wing"
	save.lessons = [2, 3]
	save.chime = "truth"
	save.friendship = "dive"
	save.rescue = "pearl"
	save.reunited = true
	save.village = ["lamps", "tea"]
	save.cup_wins = [3]
	save.broom = true
	save.beds["0"] = 2
	save.passages = {"grove": 1, "star": 3}
	save.souvenirs = [1, 3]
	save.tray = Vector2(0.25, 0.5)
	save.levels["score"] = 44
	save.caught = [1, 2]
	save.award("mentor")
	var json: String = JSON.stringify(save.encode())
	var loaded: Progress = Ledger.imported(json, 0)
	expect(loaded != null and loaded.encode() == save.encode(), "round trip")
	expect(
		loaded.reset().tray == save.tray and loaded.reset().levels["score"] == 44,
		"persistent preferences"
	)
	expect(loaded.village == save.village, "good deeds of the underwater village")
	var early: Progress = Ledger.imported('{"caught":[],"seals":[],"friendship":"sonya","village":["tea"]}', 0)
	expect(early.village.is_empty(), "no deeds before the first dive")
	var altered: Progress = Ledger.imported(
		'{"caught":[],"seals":[],"friendship":"dive","village":["tea","tea","bogus",4]}', 0
	)
	expect(altered.village == ["tea"], "unknown deeds are ignored")
	expect(loaded.reset().house == "" and loaded.reset().medals.is_empty(), "new year")
	expect(Ledger.imported("not JSON", 1) == null, "reject malformed")
	expect(loaded.rescue == "pearl" and not loaded.captive, "legacy reward")
	var fate: Progress = Progress.decode(save.encode(), 0)
	fate.rescue = "prison"
	fate.captive = true
	var jailed: Progress = Ledger.imported(JSON.stringify(fate.encode()), 0)
	_escape(jailed.encode())
	expect(jailed.rescue == "prison" and jailed.captive, "wake up in the dungeon")
	expect(not jailed.reunited, "no reunion without the bracelet")
	expect(jailed.reset().rescue.is_empty() and not jailed.reset().captive, "leave with a new year")
	jailed.captive = false
	jailed = Progress.decode(jailed.encode(), 0)
	expect(jailed.rescue == "prison" and not jailed.captive, "postponed story")
	for stage: String in ["", "return", "pearl"]:
		var data: Dictionary = fate.encode()
		data.rescue = stage
		expect(not Progress.decode(data, 0).captive, "no cell without an arrest " + stage)
	var old: Progress = Ledger.imported(
		'{"caught":[1,1,7,90],"seals":["stars","bogus"],"day":91,"hero":2}', 1
	)
	expect(old != null and old.caught == [1, 7] and old.day == 0 and old.hero == 0, "legacy")
	expect(old.passages.is_empty(), "an older save solves the riddles first")
	var odd: Progress = Ledger.imported(
		'{"caught":[],"seals":[],"passages":{"tide":2,"star":9,"grove":"yes","attic":1}}', 0
	)
	expect(odd.passages == {"tide": 2}, "reject impossible riddle rounds")
	expect(HeroProfile.clean("  Эмма! 123") == "  Эмма ", "letters")
	expect(HeroProfile.clean("а".repeat(75)).length() == 50, "name length")
	var left: Controls = Controls.new()
	var right: Controls = Controls.new()
	var seats: Array[Controls] = [left, right]
	Controls.assign(seats, [4])
	expect(right.device == 4 and left.device == -1, "solo pad")
	Controls.assign(seats, [4, 7])
	expect(right.device == 4 and left.device == 7, "second pad")
	Controls.assign(seats, [7])
	expect(right.device == -1 and left.device == 7, "unplug right")
	Controls.assign(seats, [])
	Controls.assign(seats, [7, 9])
	expect(left.device == 7 and right.device == 9, "two pads at once")
	var folder: String = "user://test-%d" % Time.get_ticks_usec()
	var ledger: Ledger = Ledger.new(folder)
	ledger.players[0] = save
	ledger.store()
	ledger.players[1].house = "tide"
	ledger.store()
	var test: Ledger = Ledger.new(folder)
	expect(test.players[0].house == "wing" and test.players[1].house == "tide", "separate slots")
	var latest: FileAccess = FileAccess.open(folder.path_join("save-0.json"), FileAccess.WRITE)
	latest.store_string("{")
	latest.close()
	test = Ledger.new(folder)
	expect(
		test.revision == 1 and test.players[0].reunited and test.players[1].house.is_empty(),
		"rollback"
	)
	for file: String in ["save-0.json", "save-1.json"]:
		DirAccess.remove_absolute(ProjectSettings.globalize_path(folder.path_join(file)))
	DirAccess.remove_absolute(ProjectSettings.globalize_path(folder))
	print("Progress, input and recovery failures ", _errors)
	quit(_errors)


func _studies() -> void:
	var first: Progress = Progress.new()
	first.house = "wing"
	var previous: Dictionary = first.encode()
	previous.erase("skills")
	var veteran: Progress = Progress.decode(previous, 0)
	expect(veteran.skills == ["broom", "griffin", "team"], "legacy flight privileges")
	var learner: Progress = Progress.decode(first.encode(), 0)
	expect(learner.skills.is_empty(), "sorting does not teach spells")
	learner.learn("mouse")
	learner.learn("mouse")
	learner.learn("secret")
	learner.lessons = [4, 7]
	var again: Progress = Ledger.imported(JSON.stringify(learner.encode()), 0)
	expect(again.lessons == [4, 7], "new lessons recorded")
	again.change_day(1)
	expect(again.lessons.is_empty() and again.skills == ["mouse"], "knowledge survives midnight")
	expect(not again.reset().knows("mouse"), "fresh start")


func _escape(data: Dictionary) -> void:
	data.erase("cellElapsed")
	data.cellSeconds = 903.25
	var cell: Progress = Progress.decode(data, 0)
	expect(cell.cell_seconds == 18.25 and cell.captive, "resume old lunch announcement")
	expect(Progress.decode(cell.encode(), 0).cell_seconds == 18.25, "migrate only once")
	data.cellSeconds = 700
	expect(Progress.decode(data, 0).cell_seconds == 14, "ring soon after a long wait")
	data.cellSeconds = 8
	expect(Progress.decode(data, 0).cell_seconds == 8, "keep a short wait")
	data.cellSeconds = 1016.5
	expect(Progress.decode(data, 0).cell_seconds == LunchBreak.EMPTY + 100, "keep old break")
	cell.river_step = "crabs"
	cell.river_distance = 721.5
	cell.river_crabs = [0, 2, 0, 5]
	var current: Progress = Ledger.imported(JSON.stringify(cell.encode()), 0)
	expect(current.river_distance == 721.5 and current.captive, "resume river")
	expect(current.river_crabs == [0, 2] and current.cell_seconds == 0, "remember distinct crabs")
	current.river_step = "surfaced"
	expect(not Progress.decode(current.encode(), 0).captive, "surface ends confinement")


func _sky() -> void:
	var save := Progress.new()
	save.friendship = "dive"
	save.rescue = "pearl"
	save.met_sky_king = true
	save.cloud_seals = [1, 3, 4, 5]
	save.sky_friends = [1, 2]
	var before: Progress = Progress.decode(save.encode(), 0)
	expect(not before.met_sky_king and before.cloud_seals.is_empty(), "Emma must receive her bracelet")
	save.reunited = true
	save.learn("tailwind")
	save.sky_letters = [0, 2, 3, 9]
	save.sky_delivered = [0, 1, 2]
	save.sky_races = [1, 1, 8]
	save.sky_plume = "comet"
	var old: Progress = Progress.decode(save.encode(), 0)
	expect(old.met_sky_king and old.sky_friends == [1, 2] and old.knows("tailwind"), "old ending")
	expect(old.cloud_seals == [1, 3, 5], "remove the sun but preserve the crown")
	expect(old.sky_delivered == [0, 2] and old.sky_letters == [0, 2, 3], "only found letters can arrive")
	expect(old.sky_races == [1] and old.sky_plume == "comet", "keep the earned plume")
	save.rescue = "prison"
	save.river_step = "surfaced"
	save.river_letter = "read"
	save.heist = "return"
	var earlier: Progress = Progress.decode(save.encode(), 0)
	expect(not earlier.reunited and earlier.sky_friends.is_empty(), "no castle after the heist alone")
	save.heist = "done"
	var latest: Progress = Progress.decode(save.encode(), 0)
	expect(latest.reunited and latest.cloud_seals == [1, 3, 5], "new ending")
	expect(not latest.reset().met_sky_king, "a new game hides the castle")
