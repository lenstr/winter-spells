class_name Progress
extends RefCounted

const CHANNELS: Array[String] = ["score", "environment", "effects"]
const CHIME: Array[String] = ["bells", "stones", "return", "friends", "truth"]
const FRIENDSHIP: Array[String] = ["sonya", "trail", "bakery", "rolls", "moon", "amulet", "dive"]
## Finished parts of the bracelet story. A chapter resumes at the first
## missing one, so closing the game never repeats a solved riddle.
const DEEDS: Array[String] = [
	"asked",
	"song",
	"paw0",
	"paw1",
	"paw2",
	"baker",
	"note0",
	"note1",
	"note2",
	"jars",
	"heat",
	"bun0",
	"bun1",
	"bun2",
	"shell",
]
const RESCUE: Array[String] = ["crabs", "shark", "return", "pearl", "prison"]
const SKILLS: Array[String] = [
	"broom", "griffin", "team", "shield", "vision", "mouse", "cat", "dog", "eagle", "fox", "fish", "mole",
	"tailwind", "starstep"
]
const RIVER: Array[String] = ["current", "aunt", "crabs", "brewed", "surfaced"]
const HIDDEN_ROOMS: Array[String] = ["paintings", "burrow", "nest", "shadows"]
const ROUNDS: int = 3
const VILLAGE: Array[String] = ["hide", "shell", "post", "lamps", "tea", "stars", "feast"]

var player: int = 0
var profile: HeroProfile
var hero: int = 0
var house: String = ""
var attended: bool = false
var day: int = 0
var beds: Dictionary[String, int] = {}
var broom: bool = false
## Solved rounds of the riddle at each common room. One is enough for the
## door to remember its owner. Each of the first three lights a keepsake.
var passages: Dictionary[String, int] = {}
var cup_wins: Array[int] = []
var lessons: Array[int] = []
var skills: Array[String] = []
var open_rooms: Array[String] = []
var caught: Array[int] = []
var seals: Array[String] = []
var medals: Array[String] = []
var souvenirs: Array[int] = []
var duels: Array[int] = []
var beacons: Array[int] = []
## Lost minutes of the great dial, found in the tall halls.
var minutes: Array[int] = []
var errands: bool = false
var letter: bool = false
var friendship: String = ""
var deeds: Array[String] = []
var rescue: String = ""
var reunited: bool = false
var met_sky_king: bool = false
var cloud_seals: Array[int] = []
var sky_friends: Array[int] = []
var sky_letters: Array[int] = []
var sky_delivered: Array[int] = []
var sky_races: Array[int] = []
var sky_plume: String = ""
## Resume inside the cell or along the river instead of in the courtyard.
var captive: bool = false
var cell_seconds: float = 0.0
var river_step: String = ""
var river_letter: String = ""
var heist: String = ""
var thicket: String = ""
var fox: String = ""
var fox_lights: Array[int] = []
var borrowed_broom: bool = false
var grove_lights: Array[int] = []
var grove_step: int = 0
var spire_chimes: Array[int] = []
var crown_lights: Array[int] = []
var hour_lights: Array[int] = []
var north_lights: Array[int] = []
var river_crabs: Array[int] = []
var river_distance: float = 0.0
## An actual stop on the new route. Zero can also mean the headwaters.
var river_checkpoint: bool = false
var village: Array[String] = []
var chime: String = ""
var race_best: float = 0
var lake_best: float = 0
var record: float = 0
var muted: bool = false
var levels: Dictionary[String, int] = {"score": 100, "environment": 100, "effects": 100}
var _desktop_economy: bool = false
var _phone_economy: bool = true
var economy: bool:
	get:
		return _phone_economy if PhoneGraphics.enabled else _desktop_economy
	set(value):
		if PhoneGraphics.enabled:
			_phone_economy = value
		else:
			_desktop_economy = value
var aurora: bool = false
var tray: Vector2 = -Vector2.ONE


func _init(slot: int = 0) -> void:
	player = slot


func hero_name(id: int = -1) -> String:
	if id < 0:
		id = hero
	if profile and profile.slot == id:
		return profile.name
	return School.SECOND[id] if player else School.FIRST[id]


func outfit() -> String:
	if profile and profile.slot == hero:
		return "%d_%d" % [profile.robe, profile.style]
	return "right" if player else "left"


func award(id: String) -> bool:
	if id not in School.AWARDS or id in medals:
		return false
	medals.append(id)
	if id == "brew":
		aurora = true
	return true


func change_day(next: int) -> void:
	next = posmod(next, School.YEAR)
	if next != day:
		lessons.clear()
	day = next


func has_all() -> bool:
	return medals.size() == School.AWARDS.size()


func knows(id: String) -> bool:
	return id in skills


func learn(id: String) -> void:
	if id in SKILLS and not knows(id):
		skills.append(id)


func reset() -> Progress:
	var fresh: Progress = Progress.new(player)
	fresh.levels.assign(levels)
	fresh.muted = muted
	fresh._desktop_economy = _desktop_economy
	fresh._phone_economy = _phone_economy
	fresh.tray = tray
	return fresh


static func _flag(value: Variant) -> bool:
	if value is bool:
		return value
	return false


static func _number(value: Variant, fallback: float = 0) -> float:
	if value is int or value is float:
		var amount: float = value
		if is_finite(amount):
			return maxf(amount, -1 if fallback < 0 else 0)
	return fallback


static func _enum(value: Variant, choices: Array[String]) -> String:
	if value is String and value in choices:
		return str(value)
	return ""


static func _numbers(data: Variant, choices: Array) -> Array[int]:
	var result: Array[int] = []
	if data is Array:
		var values: Array = data
		var indexes: Dictionary[int, bool] = {}
		for value: Variant in values:
			var index: int = HeroProfile.index(value, maxi(School.YEAR, choices.size()), -1)
			if index >= 0:
				indexes[index] = true
		for i: int in choices:
			if indexes.has(i):
				result.append(i)
	return result


static func _names(data: Variant, choices: Array[String]) -> Array[String]:
	var result: Array[String] = []
	if data is Array:
		var values: Array = data
		for id: String in choices:
			if id in values:
				result.append(id)
	return result


static func decode(data: Variant, slot: int) -> Progress:
	if not data is Dictionary:
		return null
	var src: Dictionary = data
	if not src.get("caught") is Array or not src.get("seals") is Array:
		return null
	var save: Progress = Progress.new(slot)
	save.profile = HeroProfile.decode(src.get("profile"))
	save.day = HeroProfile.index(src.get("day"), School.YEAR)
	save.house = _enum(src.get("house"), School.HOUSES)
	save.attended = _flag(src.get("attended"))
	if not save.house.is_empty():
		save.broom = _flag(src.get("broom"))
		if src.get("beds") is Dictionary:
			var beds_data: Dictionary = src.beds
			for i: int in range(3):
				var selected: int = HeroProfile.index(beds_data.get(str(i)), 3, -1)
				if selected != -1:
					save.beds[str(i)] = selected
	if src.get("passages") is Dictionary:
		var rounds: Dictionary = src.passages
		for id: String in School.HOUSES:
			var count: int = HeroProfile.index(rounds.get(id), ROUNDS + 1)
			if count > 0:
				save.passages[id] = count
	save.cup_wins = _numbers(src.get("cupWins"), School.MATCH_DAYS)
	save.caught = _numbers(src.get("caught"), range(9))
	save.medals = _names(src.get("medals"), School.AWARDS)
	if save.caught.size() == 9:
		save.award("stars")
	save.seals = _names(src.get("seals"), School.TRIALS)
	save.hero = HeroProfile.index(src.get("hero"), 3 if save.has_all() else 2)
	save.lessons = _numbers(src.get("lessons"), range(8))
	save.skills = _names(src.get("skills"), SKILLS)
	save.open_rooms = _names(src.get("openRooms"), HIDDEN_ROOMS)
	# Previously sorted players already had access to both mounts and the cup.
	if not src.has("skills") and not save.house.is_empty():
		save.skills = ["broom", "griffin", "team"]
	save.spire_chimes = _numbers(src.get("spireChimes"), range(SpirePlan.NAMES.size()))
	save.crown_lights = _numbers(src.get("crownLights"), range(CrownPlan.COUNT * CrownPlan.STOREYS))
	save.hour_lights = _numbers(src.get("hourLights"), range(HourPlan.NAMES.size()))
	save.north_lights = _numbers(src.get("northLights"), range(NorthPlan.NAMES.size()))
	save.thicket = _enum(
		src.get("thicket"), ["canopy", "flight", "centaur", "gnome", "hat", "return", "done"]
	)
	if save.thicket in ["flight", "centaur", "gnome", "hat", "return"]:
		save.borrowed_broom = _flag(src.get("borrowedBroom"))
	save.fox = _enum(src.get("fox"), ["whistle", "den", "friend"])
	if save.fox == "den":
		save.fox_lights = _numbers(src.get("foxLights"), range(3))
	elif save.fox == "friend":
		save.fox_lights = [0, 1, 2]
	save.grove_lights = _numbers(src.get("groveLights"), range(3))
	save.grove_step = HeroProfile.index(src.get("groveStep"), 4, 0)
	save.souvenirs = _numbers(src.get("souvenirs"), range(4))
	save.duels = _numbers(src.get("duels"), range(3))
	save.beacons = _numbers(src.get("beacons"), range(3))
	save.minutes = _numbers(src.get("minutes"), range(7))
	save.friendship = _enum(src.get("friendship"), FRIENDSHIP)
	if not save.friendship.is_empty():
		save.deeds = _names(src.get("friendDeeds"), DEEDS)
	if save.friendship == "dive":
		save.village = _names(src.get("village"), VILLAGE)
		save.rescue = _enum(src.get("rescue"), RESCUE)
		save.reunited = save.rescue == "pearl" and _flag(src.get("reunited"))
		if save.rescue == "prison":
			save._restore_escape(src)
	if save.reunited:
		save.met_sky_king = _flag(src.get("metSkyKing"))
		# Keep the original crown id. Retire only the sun, even in old saves.
		save.cloud_seals = _numbers(src.get("cloudSeals"), SkyRiddles.STATIONS)
		save.sky_letters = _numbers(src.get("skyLetters"), range(6))
		save.sky_delivered = _numbers(src.get("skyDelivered"), save.sky_letters)
		save.sky_races = _numbers(src.get("skyRaces"), range(2))
		save.sky_plume = _enum(src.get("skyPlume"), save.plumes())
		save.sky_friends = _numbers(src.get("skyFriends"), range(4))
	save.chime = _enum(src.get("chime"), CHIME)
	save.errands = _flag(src.get("errands"))
	save.letter = _flag(src.get("letter"))
	save.record = _number(src.get("record"))
	save.race_best = _number(src.get("raceBest"))
	save.lake_best = _number(src.get("lakeBest"))
	save.muted = _flag(src.get("muted"))
	save._desktop_economy = _flag(src.get("economy"))
	save._phone_economy = not _flag(src.get("phoneHigh"))
	save.aurora = "brew" in save.medals and _flag(src.get("aurora", true))
	if src.get("levels") is Dictionary:
		var level_data: Dictionary = src.levels
		for id: String in CHANNELS:
			save.levels[id] = roundi(minf(100, _number(level_data.get(id), 100)))
	if src.get("inventoryTray") is Dictionary:
		var item: Dictionary = src.inventoryTray
		var x: float = _number(item.get("x"), -1)
		var y: float = _number(item.get("y"), -1)
		if x >= 0 and x <= 1 and y >= 0 and y <= 1:
			save.tray = Vector2(x, y)
	return save


func _restore_escape(src: Dictionary) -> void:
	river_step = _enum(src.get("riverStep"), RIVER)
	if river_step == "surfaced":
		river_letter = _enum(src.get("riverLetter"), ["waiting", "arrived", "read"])
		if river_letter.is_empty():
			river_letter = "waiting"
		if river_letter == "read":
			heist = _enum(src.get("heist"), ["bracelet", "gallery", "chamber", "return", "done"])
			reunited = heist == "done"
	captive = river_step != "surfaced" and _flag(src.get("captive"))
	if river_step.is_empty():
		if src.has("cellElapsed"):
			cell_seconds = minf(LunchBreak.LENGTH, _number(src.get("cellElapsed")))
		else:
			# Old saves had a 900-second watch. Preserve a break in progress
			# and let a pupil who already waited hear the bell on the next tick.
			var elapsed: float = _number(src.get("cellSeconds"))
			if elapsed < 900:
				cell_seconds = minf(elapsed, LunchBreak.WATCH - 1)
			else:
				cell_seconds = minf(LunchBreak.LENGTH, LunchBreak.WATCH + elapsed - 900)
		return
	river_distance = minf(1000.0, _number(src.get("riverDistance")))
	river_checkpoint = _flag(src.get("riverCheckpoint")) and src.has("riverDistance")
	if river_step in ["crabs", "brewed", "surfaced"]:
		river_crabs = _numbers(src.get("riverCrabs"), range(3))


func plumes() -> Array[String]:
	var gifts: Array[String] = []
	if sky_delivered.size() == 6:
		gifts.append("aurora")
	if 0 in sky_races:
		gifts.append("blossom")
	if 1 in sky_races:
		gifts.append("comet")
	return gifts


func encode() -> Dictionary:
	var data: Dictionary = {
		"profile": profile.encode() if profile else null,
		"hero": hero,
		"day": day,
		"house": house,
		"attended": attended,
		"beds": beds,
		"broom": broom,
		"passages": passages,
		"cupWins": cup_wins,
		"lessons": lessons,
		"skills": skills,
		"openRooms": open_rooms,
		"caught": caught,
		"seals": seals,
		"medals": medals,
		"souvenirs": souvenirs,
		"duels": duels,
		"beacons": beacons,
		"minutes": minutes,
		"errands": errands,
		"letter": letter,
		"chime": chime,
		"friendship": friendship,
		"friendDeeds": deeds,
		"rescue": rescue,
		"reunited": reunited,
		"metSkyKing": met_sky_king,
		"cloudSeals": cloud_seals,
		"skyFriends": sky_friends,
		"skyLetters": sky_letters,
		"skyDelivered": sky_delivered,
		"skyRaces": sky_races,
		"skyPlume": sky_plume,
		"captive": captive,
		"cellElapsed": cell_seconds,
		"riverStep": river_step,
		"riverLetter": river_letter,
		"heist": heist,
		"thicket": thicket,
		"fox": fox,
		"foxLights": fox_lights,
		"borrowedBroom": borrowed_broom,
		"groveLights": grove_lights,
		"groveStep": grove_step,
		"spireChimes": spire_chimes,
		"crownLights": crown_lights,
		"hourLights": hour_lights,
		"northLights": north_lights,
		"riverDistance": river_distance,
		"riverCheckpoint": river_checkpoint,
		"riverCrabs": river_crabs,
		"village": village,
		"record": record,
		"raceBest": race_best,
		"lakeBest": lake_best,
		"muted": muted,
		"levels": levels,
		"economy": _desktop_economy,
		"phoneHigh": not _phone_economy,
		"aurora": aurora
	}
	if tray.x >= 0:
		data["inventoryTray"] = {"x": tray.x, "y": tray.y}
	return data
