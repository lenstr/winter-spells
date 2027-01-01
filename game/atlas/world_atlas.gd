class_name WorldAtlas
extends IllustratedBook

## A map is a view of the current player's Stage. Stopping in a compartment
## or leaving a guided tour is handled by the corresponding travel system.
const WING_ROOMS: Array[int] = [10, 7, 13, 14, 9, 6, 8, 5, 12, 11]
const WING_HINTS: Array[String] = [
	"Отправить письма",
	"Липовая галерея",
	"Звёздная галерея",
	"Налить чай",
	"Галерея приливов",
	"Завести часы",
	"Разобрать письма",
	"Испечь печенье",
	"Западная галерея",
	"Восточная галерея"
]
## The tower, the fourth floor and the cellar, from top to bottom.
const UPPER_ROOMS: Array[int] = [20, 19, 18, 21]
const UPPER_ZONES: Array[String] = [
	"atrium", "summit_stairs", "aurora", "spiral", "cellar", "class18", "class19", "class20", "class21"
]
const ACTIONS: Dictionary[String,String] = {
	"town": "atlas/town",
	"valley": "atlas/valley",
	"castle": "atlas/castle",
	"rail": "rail-map",
	"sky": "sky-map",
	"walk": "walk-map",
	"wings": "atlas/wings",
	"upper": "atlas/upper",
	"spire0": "atlas/spire0",
	"spire1": "atlas/spire1",
	"spire2": "atlas/spire2",
	"spire3": "atlas/spire3",
	"north0": "atlas/north0",
	"north1": "atlas/north1",
	"north2": "atlas/north2",
	"north3": "atlas/north3"
}
const DIRECTIONS: Dictionary[StringName,Vector2] = {
	&"up": Vector2.UP, &"down": Vector2.DOWN, &"left": Vector2.LEFT, &"right": Vector2.RIGHT
}
var section: String
var atlas: IllustratedChart
var paper_art: Texture2D
var tabs: Array[SchoolMenu.Option] = []
var stops: Array[SchoolMenu.Option] = []
var links: Array[SchoolMenu.Option] = []
var selected: String
var here: String
var hint: String
var surface: Rect2
var sky_position: Vector2
var west: bool
var _artwork: Dictionary[String,Texture2D] = {}


func _init(owner: PlayerScreen, requested: String = "") -> void:
	super(owner)
	var page: SchoolMenu = owner.menu
	page.open("map", "Карта мира")
	page.activity = self
	_visit(requested if requested else _local(), not requested.is_empty())


func _local() -> String:
	var stage: Stage = player.world
	if (
		stage.flight.active
		and (stage.flight.voyage >= -1 or stage.rail.place == RailJourney.Place.ROAD)
	):
		return "sky"
	match stage.rail.place:
		RailJourney.Place.TOWN:
			return "town"
		RailJourney.Place.ROAD:
			return "walk"
		RailJourney.Place.STATION:
			return "rail"
	var walker: Traveller = stage.traveller
	var zone: String = walker.paths.zone(walker.point, walker.secret_mask)
	if (
		not stage.flight.active
		and (
			zone in ["east", "west", "westSecret", "eastSecret"]
			or zone.begins_with("workshop")
			or zone.begins_with("bridge_")
			or zone.begins_with("vestibule_")
		)
	):
		return "wings"
	if not stage.flight.active and zone.begins_with("spire"):
		if zone == "spire_sky":
			return "spire2" if walker.point.x < 0 else "spire3"
		var id: int = zone.trim_prefix("spire").trim_prefix("_step").to_int()
		return "spire%d" % ((2 if id >= 20 else 0) + (1 if id % 4 >= 2 else 0))
	if not stage.flight.active and zone.begins_with("north"):
		if zone == "north_walk":
			return "north0" if walker.point.x < 0 else "north2"
		var room: int = NorthPlan.EXHIBITS.find(zone.substr(5).to_int())
		return "north%d" % ((2 if room >= 20 else 0) + (1 if room % 4 >= 2 else 0))
	if not stage.flight.active and zone in UPPER_ZONES:
		return "upper"
	if not stage.flight.active and zone.begins_with("keep"):
		return "castle"
	return "valley"


func _visit(id: String, turned: bool = true) -> void:
	var page: SchoolMenu = player.menu
	var rail: RailJourney = player.world.rail
	var local: bool = rail.place == RailJourney.Place.TOWN
	section = id
	if id == "town" and not local:
		section = "valley"
	var name: String = section
	if section == "town":
		name = "harbour" if rail.town else "flowers"
	elif section in ["wings", "upper"] or section.begins_with("north") or section.begins_with("spire"):
		name = "castle"
	paper_art = art(name)
	page.title = "Карта мира"
	page.subtitle = player.world.traveller.location
	page.hits.clear()
	page.entries.clear()
	tabs.clear()
	stops.clear()
	links.clear()
	here = ""
	hint = ""
	atlas = null
	if local:
		_tab("town", "Город", "spring")
	_tab("valley", "Долина", "map")
	_tab("castle", "Замок", "yard")
	_tab("rail", "Поезд", "express")
	if player.world.skyway.available():
		_tab("walk" if section == "walk" else "sky", "Полёт", "wing")
	selected = ACTIONS["castle" if name == "castle" else section]
	match section:
		"valley":
			_valley()
		"town":
			_town()
		"castle":
			_castle()
		"wings":
			_wings()
		"spire0", "spire1", "spire2", "spire3":
			_spire(section.right(1).to_int())
		"north0", "north1", "north2", "north3":
			_north(section.right(1).to_int())
		"upper":
			_upper()
		"rail":
			_railway()
		"sky", "walk":
			_long_distance()
	page.description = hint
	var initial: String = selected if turned else here
	if not initial and not stops.is_empty():
		initial = stops[0].key
	page.reset_focus(initial)


func art(id: String) -> Texture2D:
	if not _artwork.has(id):
		_artwork[id] = load("res://assets/atlas/" + id + ".webp") as Texture2D
	return _artwork[id]


func _tab(id: String, title: String, symbol: String) -> void:
	var page: SchoolMenu = player.menu
	page.add(ACTIONS[id], title, symbol)
	tabs.append(page.entries[-1])


func _stop(
	key: String, label: String, symbol: String, note: String = "", done: bool = false
) -> void:
	var page: SchoolMenu = player.menu
	page.add(key, label, symbol, note, false, done)
	stops.append(page.entries[-1])


func _link(key: String, label: String, icon: String) -> void:
	var page: SchoolMenu = player.menu
	page.add(key, label, icon)
	links.append(page.entries[-1])


func _guide() -> String:
	return player.controls.guide_key(player.save.player)


func _valley() -> void:
	var paths: SchoolPaths = player.context.paths
	var walker: Traveller = player.world.traveller
	var point: Vector2 = walker.point
	var rail: RailJourney = player.world.rail
	if rail.place != RailJourney.Place.GROUNDS and paths.site("station"):
		point = SchoolPaths.flat(School.point(paths.site("station")))
	elif walker.area & SchoolPaths.INSIDE and not walker.room and paths.site("hall"):
		point = SchoolPaths.flat(School.point(paths.site("hall")))
	atlas = IllustratedChart.new(paths, "valley", point)
	here = "to/" + atlas.nearest
	for key: String in paths.map_keys():
		var marker: Dictionary = paths.site(key)
		var symbol: String = marker.icon
		var save: Progress = player.save
		var complete: bool = key in save.seals or ValleyErrands.LIGHTS.find(key) in save.beacons
		if key == "brew":
			complete = "brew" in save.medals
		if key == "lake" and walker.season == "winter":
			symbol = "snow"
		_stop("to/" + key, str(marker.title), symbol, "", complete)
	hint = "Иди по стрелке или удерживай " + _guide() + ". Крестик отменяет путь."
	if rail.in_station():
		hint = "Указатель ведёт на перрон. К замку спустись по лестнице."
	_link("grove-guide", "Чащобник", "forest")
	if player.save.house:
		_link("residence", "В гостиную", "house-" + player.save.house)
	if player.world.skyway.available():
		_link("walk-map", "Пешком", "meadow")


func _castle() -> void:
	var places: Array = School.campus.places
	var save: Progress = player.save
	for i: int in [1, 0, 3, 2]:
		var place: Dictionary = places[i]
		_stop(
			"school/%d" % i,
			str(place.title),
			Lesson.SYMBOLS[i],
			str(place.teacher),
			i in save.lessons
		)
	for i: int in [16, 15]:
		var hall: Dictionary = places[i]
		_stop("school/%d" % i, str(hall.title), str(hall.icon), str(hall.action))
	var walker: Traveller = player.world.traveller
	match walker.paths.zone(walker.point, walker.secret_mask):
		"keep_west":
			here = "school/15"
		"keep_east", "keep_parlour":
			here = "school/16"
	_stop("to/hall", "Большой зал", "hall", "Под часами")
	var gallery: bool = save.house in ["star", "grove", "tide"]
	if gallery:
		_stop("atlas/wings", "Крылья замка", "wing", "К галереям")
	elif save.house:
		_stop(
			"residence", str(School.house(save.house).name), "house-" + save.house, "За стеллажом"
		)
	elif save.day == 0:
		_stop("sort", "Факультет", "academy", "Распределение")
	else:
		_stop("to/yard", "Двор замка", "yard", "Главный вход")
	if gallery:
		_link("residence", str(School.house(save.house).name), "house-" + save.house)
	else:
		_link("atlas/wings", "Крылья замка", "wing")
	_link("atlas/upper", "Верхние этажи", "ascend")
	_link("hour-gate", "Палаты времени", "hourglass")
	_link("school/4", "Сад светлячков", "spark")
	_link("schedule", "Уроки", "academy")


func _wings() -> void:
	var places: Array = School.campus.places
	var walker: Traveller = player.world.traveller
	var closest: float = 5.0
	for i: int in WING_ROOMS:
		var place: Dictionary = places[i]
		var marker: Dictionary = player.context.paths.stop(i)
		var key: String = "school/%d" % i
		_stop(key, str(place.title), str(place.icon), WING_HINTS[i - 5])
		if marker:
			var gap: float = walker.point.distance_to(SchoolPaths.flat(School.point(marker)))
			if gap < closest:
				here = key
				closest = gap
	_link("atlas/castle", "Классы", "academy")
	_link("atlas/north0", "Огни Севера", "star8")
	_link("hour-gate", "Палаты времени", "hourglass")
	_link("atlas/spire0", "Шпиль", "ascend")
	if player.save.house:
		_link("residence", "К своей гостиной", "house-" + player.save.house)


func _spire(index: int) -> void:
	var walker: Traveller = player.world.traveller
	var zone: String = walker.paths.zone(walker.point, walker.secret_mask)
	player.menu.title = "Шпиль · Ноты %d / 40" % player.save.spire_chimes.size()
	var base: int = (20 if index >= 2 else 0) + (index % 2) * 2
	for row: int in range(4, -1, -1):
		for col: int in range(2):
			var id: int = base + row * 4 + col
			var key: String = "spire-go/%d" % id
			var note: String = "Высота %d м" % SpirePlan.level(id)
			_stop(key, SpirePlan.NAMES[id], "bells", note, id in player.save.spire_chimes)
			if zone in ["spire%d" % id, "spire_step%d" % id]:
				here = key
	_link("atlas/wings", "Крылья", "wing")
	for i: int in range(4):
		if i != index:
			var title: String = ("Запад" if i % 2 == 0 else "Восток") + (" I–V" if i < 2 else " VI–X")
			_link("atlas/spire%d" % i, title, "ascend")


func _north(index: int) -> void:
	var walker: Traveller = player.world.traveller
	var zone: String = walker.paths.zone(walker.point, walker.secret_mask)
	var west_side: bool = index < 2
	var base: int = (0 if west_side else 20) + (index % 2) * 2
	player.menu.title = "Огни Севера · %d / 40" % player.save.north_lights.size()
	for row: int in range(4, -1, -1):
		for col: int in range(2):
			var cell: int = base + row * 4 + (1 - col if west_side else col)
			var id: int = NorthPlan.EXHIBITS[cell]
			var key: String = "north-go/%d" % id
			var slot: int = NorthPlan.LOCKS.find(id)
			var note: String = ""
			var icon: String = NorthPlan.ICONS[NorthPlan.THEMES[id]]
			if slot >= 0:
				icon = "keys"
				note = "Ключ · " + NorthPlan.NAMES[NorthPlan.KEYS[slot]]
			_stop(key, NorthPlan.NAMES[id], icon, note, id in player.save.north_lights)
			if zone == "north%d" % id:
				here = key
	_link("atlas/wings", "Крылья", "wing")
	for i: int in range(4):
		if i != index:
			_link("atlas/north%d" % i, ("Запад" if i < 2 else "Восток") + (" I" if i % 2 == 0 else " II"), "star8")


func _upper() -> void:
	var places: Array = School.campus.places
	var save: Progress = player.save
	var walker: Traveller = player.world.traveller
	var zone: String = walker.paths.zone(walker.point, walker.secret_mask)
	for i: int in UPPER_ROOMS:
		var place: Dictionary = places[i]
		var course: int = SpellCourse.PLACES.find(i)
		var done: bool = course >= 0 and SpellCourse.complete(save, course)
		_stop("school/%d" % i, str(place.title), str(place.icon), str(place.teacher), done)
		if zone == "class%d" % i:
			here = "school/%d" % i
	_link("atlas/castle", "Классы и Большой зал", "academy")
	_link("spire-go/40", "Десять башен", "ascend")
	_link("school/4", "Сад светлячков", "spark")


func _railway() -> void:
	var rail: RailJourney = player.world.rail
	_stop("to/station", "Звёздный мост", "express", "Станция у замка")
	_stop("rail-route/0", RailJourney.NAMES[1], "spring", "Цветущие холмы")
	_stop("rail-route/1", RailJourney.NAMES[2], "waves", "Морской берег")
	if rail.place == RailJourney.Place.TOWN:
		here = "rail-route/%d" % rail.town
		hint = "Иди к табличке «К поезду». Для возвращения выбери «Звёздный мост»."
	else:
		here = "to/station" if rail.in_station() else ""
		hint = "Пройди на станцию, сядь в купе и выбери остановку."


func _town() -> void:
	var rail: RailJourney = player.world.rail
	var paths: SchoolPaths = rail.visit.paths
	player.menu.title = rail.stop_name()
	var walker: Traveller = player.world.traveller
	atlas = IllustratedChart.new(paths, "harbour" if rail.town else "flowers", walker.point)
	for key: String in paths.map_keys():
		var mark: Dictionary = paths.site(key)
		_stop("town/" + key, str(mark.title), str(mark.icon))
	if atlas.distance < (3.8 if rail.town else 4.0):
		here = "town/" + atlas.nearest
	hint = "Выбери место. Держи " + _guide() + ", чтобы идти по стрелке."
	_link("walk-map", "Пешком", "meadow")


func _long_distance() -> void:
	var air: bool = section == "sky"
	var skyway: Skyway = player.world.skyway
	skyway.prepare()
	var walker: Traveller = player.world.traveller
	var stops_x: Array[float] = []
	var prefix: String = "fly/" if air else "walk/"
	for i: int in range(-1, 2):
		var place: Vector2 = skyway.destination(i) if air else skyway.road_stop(i)
		stops_x.append(place.x)
		var distance: float = walker.point.distance_to(place)
		var key: String = prefix + str(i)
		var name: String = "Замок" if i == -1 else Skyway.TITLES[i + 1]
		_stop(key, name, Skyway.ICONS[i + 1], "%d м" % roundi(distance))
		if distance < 5.0:
			here = key
	var leg: int = 0 if walker.point.x < stops_x[1] else 1
	var progress: float = clampf(
		inverse_lerp(stops_x[leg], stops_x[leg + 1], walker.point.x), 0.0, 1.0
	)
	var height: float = 100 if air else -36
	sky_position = Vector2(
		(136 + 264 * (leg + progress)) / 800.0,
		(115 - 2 * height * progress * (1.0 - progress)) / 440.0
	)
	var direction: float = -sin(walker.heading)
	west = walker.point.x >= stops_x[2] if absf(direction) < 0.001 else direction < 0
	if air:
		hint = "Выбери место для полёта на грифоне или метле."
		_link("walk-map", "Пешком", "meadow")
	else:
		player.menu.title = "Пешком через фермы"
		hint = "Выбери место. Удерживай " + _guide() + ", чтобы идти по дороге."
		_link("sky-map", "По воздуху", "wing")


func choose(owner: PlayerScreen, key: String) -> bool:
	if not owner.menu.has_action(key):
		return false
	if key == "grove-guide":
		owner.world.grove.guide(owner)
		return true
	if key == "hour-gate":
		var gate: Vector2 = owner.context.paths.passage
		owner.go_to("hour-gate", "Под лестницей", {"x": gate.x, "z": gate.y})
		return true
	for id: String in ACTIONS:
		if key == ACTIONS[id]:
			_visit(id)
			return true
	var rail: RailJourney = owner.world.rail
	var route: bool = key.begins_with("rail-route/")
	if not route and key != "to/station":
		return false
	var stop: int = key.get_slice("/", 1).to_int() if route else -1
	if rail.place == RailJourney.Place.TOWN:
		if stop == rail.town:
			_visit("town")
		else:
			owner.command("town/platform")
	elif route:
		owner.command("to/station")
	else:
		return false
	if route and (rail.place != RailJourney.Place.TOWN or rail.town != stop):
		owner.ui.toast("Сначала к поезду · " + RailJourney.NAMES[stop + 1])
	return true


func press(owner: PlayerScreen, action: StringName, down: bool) -> bool:
	if not down or not DIRECTIONS.has(action):
		return false
	var page: SchoolMenu = owner.menu
	var current: String = page.focused
	var axis: Vector2 = DIRECTIONS[action]
	var step: int = 1 if action in [&"down", &"right"] else -1
	for i: int in range(tabs.size()):
		if tabs[i].key != current:
			continue
		if action == &"down":
			if section == "valley" and page.has_action("to/hall"):
				page.focus_action("to/hall")
			elif not stops.is_empty():
				page.focus_action(stops[0].key)
		elif action != &"up":
			page.focus_action(tabs[posmod(i + step, tabs.size())].key)
		return true
	if section == "valley" and current.begins_with("to/"):
		if action == &"up" and current == "to/hall":
			page.focus_action("atlas/castle")
			return true
		var candidate: String = atlas.next(current.get_slice("/", 1), axis)
		if candidate:
			page.focus_action("to/" + candidate)
		elif action == &"up":
			page.focus_action(selected)
		elif action == &"down" and not links.is_empty():
			page.focus_action(links[0].key)
		return true
	for i: int in range(links.size()):
		if current != links[i].key:
			continue
		if action == &"up" and not stops.is_empty():
			page.focus_action(stops[-1].key)
		elif action == &"down":
			page.focus_action(selected)
		else:
			page.focus_action(links[posmod(i + step, links.size())].key)
		return true
	for i: int in range(stops.size()):
		if current == stops[i].key:
			var next: int = i + step
			if next >= 0 and next < stops.size():
				page.focus_action(stops[next].key)
			elif next >= stops.size() and not links.is_empty():
				page.focus_action(links[0].key)
			else:
				page.focus_action(selected)
			return true
	page.focus_action(selected)
	return true


func paint(page: SchoolMenu) -> void:
	var height: float = 680
	if page.size.x < 561 and page.size.y > 700:
		height = 756
	layout(page, Vector2(942, height))
	var ribbon: float = 34 if tight else 43 if small else 49
	var gap: float = 5 if tight else 9 if small else 13
	var margin: float = 35 if tight else 46 if small else 52
	if links.is_empty():
		margin = 29 if tight else 38
	if narrow and not tight and hint and links.size() > 0:
		margin += 34
	if tight and links.is_empty() and inner.size.y < 255:
		margin = 0
	var head: Rect2 = Rect2(inner.position, Vector2(inner.size.x, ribbon))
	var footer: Rect2 = Rect2(inner.position.x, inner.end.y - margin, inner.size.x, margin)
	surface = inner.grow_individual(0, -ribbon - gap, 0, -margin)
	# Move the ribbon into the title band on especially short phones.
	if tight and inner.size.y < 265:
		head.position = Vector2(inner.position.x, paper.position.y + 6)
		head.size.x -= 40
		surface.position.y -= ribbon + gap
		surface.size.y += ribbon + gap
		page.frame(head.grow(2), Color("18213a"), Color.TRANSPARENT, 2)
	AtlasInk.tabs(page, self, head)
	painting_at(page, paper_art, surface)
	page.frame(surface, Color.TRANSPARENT, Color("d6b77f91"), 12)
	stitch(page, surface.grow(-6), 0.38)
	match section:
		"valley":
			AtlasInk.valley(page, self)
		"castle", "wings", "north0", "north1", "north2", "north3", "spire0", "spire1", "spire2", "spire3":
			AtlasInk.castle(page, self)
		"upper":
			AtlasInk.upper(page, self)
		"rail":
			AtlasInk.rail(page, self)
		"town":
			AtlasInk.town(page, self)
		"sky", "walk":
			AtlasInk.journey(page, self)
	if margin > 0:
		AtlasInk.footer(page, self, footer)
