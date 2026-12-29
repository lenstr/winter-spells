extends SchoolProbe

## Every chapter starts in a fresh executable (or page). Nothing here writes
## Progress fields. The next launch has to recover the previous chapter via Ledger.
const Valley = preload("res://game/qa/valley.gd")
const Towers = preload("res://game/qa/rooms.gd")
const Race = preload("res://game/qa/flight.gd")
const Workshop = preload("res://game/qa/lodges.gd")
const Epilogue = preload("res://game/qa/finale.gd")

const GOALS: Dictionary[String,int] = {
	"valley_start": 0,
	"valley_continue": 0,
	"valley_delivery": 2,
	"valley_journal": 3,
	"valley": 0,
	"towers": 3,
	"race": 4,
	"brew": 5,
	"five": 6,
	"nine": 6,
	"finale": 7,
	"again": 7
}


func exercise() -> void:
	var args: PackedStringArray = OS.get_cmdline_user_args()
	if "--collect" in args:
		await _collect_stars(pupil(), 0, 9)
		return
	var start: int = args.find("--campaign")
	var ledger: Ledger = game.session.ledger
	if start < 0 or args.size() < start + 3:
		_expect(false, "supply campaign id and chapter")
		return
	var chapter: String = args[start + 2]
	var current: Progress = ledger.players[0]
	print("CAMPAIGN ", chapter, " · loaded ", ledger.revision, " · ", current.medals)
	_expect(ledger.available and GOALS.has(chapter), "readable campaign")
	if not GOALS.has(chapter):
		return
	_expect(
		(chapter in ["valley", "valley_start"]) == (ledger.revision == 0),
		"only first launch is empty"
	)
	_expect(current.medals.size() == GOALS[chapter], "previous medals")
	if failures:
		return
	var hero: PlayerScreen = pupil()
	match chapter:
		"valley_start", "valley_continue", "valley_delivery", "valley_journal":
			var visit: Valley = Valley.new()
			visit.game = game
			await visit.checkpoint(hero, chapter)
			_collect(visit)
		"valley":
			hero.press(&"hero", true)
			var valley: Valley = Valley.new()
			valley.game = game
			await valley.exercise()
			_collect(valley)
		"towers":
			var towers: Towers = Towers.new()
			towers.game = game
			await towers.exercise()
			_collect(towers)
		"race":
			hero.press(&"griffin", true)
			simulate(hero, 2.1)
			hero.press(&"use", true)
			_expect(hero.world.flight.race.active, "start race above court")
			var race: Race = Race.new()
			race.game = game
			await race._race(hero)
			hero.press(&"griffin", true)
			race._wait_land(hero)
			_collect(race)
		"brew":
			var workshop: Workshop = Workshop.new()
			workshop.game = game
			_expect(journey(hero, "to/hut"), "reach cottage")
			if workshop._brew(hero):
				var lab: Brewing = hero.menu.activity as Brewing
				for i: int in range(3):
					await workshop._mix(hero, lab, i)
				simulate(hero, 0.64)
			_collect(workshop)
		"five":
			await _collect_stars(hero, 0, 5)
		"nine":
			await _collect_stars(hero, 5, 9)
			_expect(
				"stars" in current.medals and "Семь наград" in hero.ui.message,
				"last courtyard star"
			)
		"finale":
			_expect(current.medals == School.AWARDS, "all seven medals after reopen")
			_expect(
				current.record > 0 and current.race_best > 0 and current.lake_best > 0,
				"three records"
			)
			_expect(
				(
					current.seals.size() == 3
					and current.beacons.size() == 3
					and current.caught.size() == 9
				),
				"all counters"
			)
			_expect(current.hero == 1, "same chosen traveller")
			var ending: Epilogue = Epilogue.new()
			ending.game = game
			await ending.ending(hero)
			_collect(ending)
			hero.press(&"hero", true)
			hero.press(&"hero", true)
		"again":
			_expect(current.hero == 2 and current.hero_name() == "Ива", "Iva on fresh launch")
			hero.command("journal")
			_expect(hero.menu.has_action("finale"), "replay still unlocked")
			await _capture("campaign_complete")
	_expect(ledger.store(), "write checkpoint " + chapter)
	print("CAMPAIGN ", chapter, " · saved ", ledger.revision, " · ", current.medals)
	if OS.has_feature("web"):
		# Allow the Web export to complete its IndexedDB sync before teardown.
		await game.get_tree().create_timer(1.0).timeout


func _collect(scenario: SchoolProbe) -> void:
	failures += scenario.failures
	scenario.free()


func _collect_stars(hero: PlayerScreen, first: int, last: int) -> void:
	var save: Progress = hero.save
	var world: Stage = hero.world
	_expect(save.caught.size() == first, "start star count %d" % first)
	hero.command("journal")
	_expect(hero.menu.has_action("stars"), "journal leads to nearest star")
	hero.command("stars")
	for number: int in range(first, last):
		if world.traveller.destination:
			_expect(follow(hero), "approach star %d" % number)
		simulate(hero, 0.34)
		_expect(
			world.near_star() and hero.hint() == "Зажечь звезду", "interaction for star %d" % number
		)
		if not world.near_star():
			return
		var star_id: int = world.guided_star
		var projected: Vector2 = world.project(world.stars[star_id].position, hero.size)
		print("Lookout ", star_id, " at ", world.traveller.point, " screen ", projected)
		_expect(Rect2(Vector2.ZERO, hero.size).has_point(projected), "star in frame %d" % star_id)
		await _capture("campaign_star_%d" % star_id)
		hero.press(&"cast" if number % 2 == 0 else &"use", true)
		simulate(hero, 0.84)
		_expect(
			save.caught.size() == number + 1 and star_id in save.caught, "catch star %d" % star_id
		)
		if number + 1 < last:
			_expect(hero.hint() == "К следующей звезде", "explicit advance")
			hero.press(&"use", true)
		if save.caught.size() != number + 1:
			print(
				"Star missed ",
				star_id,
				" at ",
				world.project(world.stars[star_id].position, hero.size),
				" hero ",
				world.traveller.point
			)
			return
