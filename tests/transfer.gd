extends SceneTree

var issues: int = 0


func expect(ok: bool, label: String) -> void:
	if not ok:
		issues += 1
		push_error(label)


func _initialize() -> void:
	var old: Dictionary = {
		"winter-spells.v1":
		JSON.stringify(
			{
				"profile": {"name": "Ярина", "robe": 2, "style": 1, "colour": 4, "slot": 1},
				"hero": 1,
				"caught": [0, 1, 1, 2],
				"seals": ["stars", "hall"],
				"record": 19.2,
				"day": 53,
				"house": "tide",
				"broom": true,
				"beds": {"1": 1},
				"duels": [0, 2],
				"chime": "friends",
				"muted": true,
				"levels": {"score": 35, "effects": 75, "environment": 88},
				"inventoryTray": {"x": 0.2, "y": 0.7}
			}
		),
		"winter-spells.second.v1":
		{
			"hero": 2,
			"caught": range(9),
			"seals": School.TRIALS,
			"record": 24.2,
			"day": 14,
			"house": "star",
			"friendship": "dive",
			"rescue": "pearl",
			"reunited": true,
			"cupWins": [7, 14, 21],
			"lessons": [2, 3],
			"souvenirs": [0, 2, 3],
			"medals": School.AWARDS,
			"lakeBest": 15.8,
			"raceBest": 44.4,
			"aurora": true
		},
		"winter-spells.daylight.v1": "601020"
	}
	var raw: String = JSON.stringify(old)
	var source: YearArchive = YearArchive.decode(raw)
	expect(
		source and source.complete() and source.duo and source.seconds == 600,
		"legacy bundle and clock"
	)
	if not source:
		quit(1)
		return
	expect(
		source.players[0].hero_name() == "Ярина" and source.players[1].hero_name() == "Селена",
		"names and third hero"
	)
	expect(
		source.players[0].tray.is_equal_approx(Vector2(0.2, 0.7)) and source.players[0].broom,
		"tray and broom"
	)
	expect(
		source.players[0].beds == {"1": 1} and source.players[0].levels.effects == 75,
		"bed and mixer"
	)
	expect(
		source.players[1].cup_wins == [7, 14, 21] and source.players[1].reunited,
		"trophy and reunion"
	)
	var cross: Progress = source.copy(1, 0)
	expect(cross.player == 0 and cross.hero_name() == "Ива" and cross.reunited, "change slot")
	expect(source.copy(-1, 0) == null and source.copy(0, 4) == null, "reject unknown slots")
	var first: String = old["winter-spells.v1"]
	var single: YearArchive = YearArchive.decode("\uFEFF" + first, 1)
	expect(
		single != null and single.players[0] == null and single.players[1].hero_name() == "Ярина",
		"single legacy and BOM"
	)
	var second_only: YearArchive = YearArchive.decode(
		JSON.stringify({"winter-spells.second.v1": old["winter-spells.second.v1"]})
	)
	expect(
		second_only and second_only.players[1] and not second_only.complete(), "one missing player"
	)
	for invalid: String in [
		"",
		"[]",
		"42",
		"{",
		"null",
		"false",
		"а".repeat(YearArchive.LIMIT / 2 + 1),
		JSON.stringify({"format": "future", "caught": [], "seals": []}),
		JSON.stringify({"format": YearArchive.FORMAT, "revision": 0, "players": []}),
		JSON.stringify({"winter-spells.v1": first, "winter-spells.second.v1": "!"}),
		JSON.stringify({"winter-spells.v1": first, "winter-spells.daylight.v1": "nan"})
	]:
		expect(YearArchive.decode(invalid) == null, "invalid transfer")
	var folder: String = "user://transfer-%d" % Time.get_ticks_usec()
	var db: Ledger = Ledger.new(folder)
	db.players[0].house = "wing"
	db.elapsed = 413.142
	db.players[1].day = 37
	expect(db.store(), "write initial year")
	var plain: String = db.snapshot()
	var local: String = folder.path_join("file.json")
	expect(ArchivePicker.save_to(local, plain), "export to native file")
	expect(
		not ArchivePicker.save_to(local, raw) and Ledger.read_file(local) == plain,
		"never overwrite a supplied copy"
	)
	expect(db.restore(source, -1, 0, true), "bring two players")
	expect(db.elapsed == 600 and db.duo and db.players[1].reunited, "restore clock and seats")
	for n: int in range(10):
		expect(db.store(), "checkpoint")
	db = Ledger.new(folder)
	var backup: YearArchive = db.previous()
	expect(
		backup and backup.players[0].house == "wing" and backup.players[1].day == 37,
		"undo survives saves and restarts"
	)
	expect(backup and db.restore(backup, -1, 0, true), "return to previous year")
	expect(
		is_equal_approx(db.elapsed, 413.142) and not db.duo and db.players[1].day == 37,
		"restore original two"
	)
	var neighbour: Progress = db.players[1]
	expect(db.restore(source, 0, 0, false), "one slot")
	expect(
		db.players[0].hero_name() == "Ярина" and neighbour == db.players[1] and db.elapsed < 420,
		"keep other in place"
	)
	expect(not db.restore(single, -1, 0, false), "incomplete pair not imported")
	expect(raw == JSON.stringify(old), "never mutate legacy data")
	var protected: String = folder.path_join(Ledger.UNDO + ".new")
	expect(DirAccess.make_dir_absolute(protected) == OK, "inject unavailable undo file")
	var before: String = db.snapshot()
	expect(
		not db.restore(source, -1, 0, true) and db.snapshot() == before, "failed undo aborts import"
	)
	DirAccess.remove_absolute(protected)
	# Deny just the next checkpoint. Keep the last working pair readable.
	var blocked: String = folder.path_join("save-%d.json" % ((db.revision + 1) % 2))
	DirAccess.remove_absolute(blocked)
	expect(DirAccess.make_dir_absolute(blocked) == OK, "inject failed save write")
	expect(
		not db.restore(source, -1, 0, true) and db.snapshot() == before,
		"failed disk write rolls state back"
	)
	DirAccess.remove_absolute(blocked)
	db = Ledger.new(folder)
	expect(db.players[0].hero_name() == "Ярина" and db.players[1].day == 37, "last slot on disk")
	for item: String in DirAccess.get_files_at(folder):
		DirAccess.remove_absolute(folder.path_join(item))
	DirAccess.remove_absolute(folder)
	print("Legacy, transfer, undo and failed writes, failures ", issues)
	quit(1 if issues else 0)
