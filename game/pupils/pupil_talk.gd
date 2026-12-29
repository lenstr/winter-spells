class_name PupilTalk
extends RefCounted

## Conversations of one player with the pupils. The words follow the errand,
## the place and the friends of this very day.
static var TEXT: Dictionary = School.read("pupils")

var stage: Stage
var school: Classmates:
	get:
		return stage.pupils
var _talks: Dictionary[int, int] = {}
## The personal story has been told in this conversation.
var _told: bool = false


func _init(world: Stage) -> void:
	stage = world


static func _fill(text: String, venue: PupilPlaces.Venue, friend: String = "") -> String:
	return text.format({"where": venue.where, "whither": venue.whither, "friend": friend})


static func _pick(lines: Variant, seed_value: int) -> String:
	var options: Array = lines
	return options[posmod(seed_value, options.size())]


static func _whither(visit: PupilDay.Visit) -> String:
	return "в спальню" if visit.purpose == &"bed" else visit.spot.venue.whither


## What a pupil says depends on the errand, the place and the hour. A second
## conversation reaches the personal line of the card.
func line(index: int) -> String:
	var pupil: Pupil = school.find(index)
	var entry: PupilRoster.Entry = pupil.entry
	var talks: int = _talks.get(index, 0)
	var turn: int = pupil.row + talks + school.life.day
	var visit: PupilDay.Visit = pupil.current()
	var venue: PupilPlaces.Venue = visit.spot.venue
	if pupil.state in [Pupil.State.WALK, Pupil.State.READY]:
		var kind: String = visit.purpose
		var road: Dictionary = TEXT.road
		if kind == "study" or (kind == "company" and not road.has(kind)):
			kind = "lounge" if kind == "study" else "walk"
		if venue.kind == PupilVenue.Kind.LOUNGE and kind in ["club", "library", "walk", "evening"]:
			kind = "lounge"
		return _pick(road[kind], turn).format({"whither": _whither(visit)})
	var spot: PupilPlaces.Spot = visit.spot
	if visit.purpose == &"watch" and spot.evening_line:
		return spot.evening_line
	if spot.line and talks % 2 == 0:
		return spot.line
	if entry.line and talks % 3 == 1:
		return entry.line
	match visit.purpose:
		&"company":
			var friend: String = school.life.pupils[entry.friend].entry.title
			return _pick(TEXT.company, turn).format({"friend": friend})
		&"bed", &"night", &"study":
			if turn % 3 != 0 or visit.purpose == &"bed":
				return _pick(TEXT[str(visit.purpose)], turn)
	if venue.lines.is_empty():
		return entry.line if entry.line else spot.line
	return venue.lines[posmod(turn, venue.lines.size())]


func _walk(index: int) -> PupilPlaces.Walk:
	return school.life.paths.pupils.walks.get(school.find(index).entry.resident)


func question(index: int) -> String:
	var walk: PupilPlaces.Walk = _walk(index)
	return walk.question if walk else school.find(index).entry.question


func reply(index: int) -> String:
	var walk: PupilPlaces.Walk = _walk(index)
	return walk.reply if walk else school.find(index).entry.reply


## Read from the actual day, so the answer can be checked by following.
func plans(index: int) -> String:
	var pupil: Pupil = school.find(index)
	var words: Dictionary = TEXT.plans
	var walking: bool = pupil.state in [Pupil.State.WALK, Pupil.State.READY]
	var visit: PupilDay.Visit = pupil.current()
	var before: PupilPlaces.Venue = visit.spot.venue
	var text: String = str(words.going if walking else words.now)
	var parts: PackedStringArray = [
		text.format({"where": before.where, "whither": _whither(visit)})
	]
	var row: int = pupil.visit
	while parts.size() < 3:
		var next: int = pupil.day.following(row)
		if next <= row:
			break
		row = next
		visit = pupil.day.visits[row]
		if visit.from >= School.DAY - 40:
			parts.append(str(words.sleep))
			break
		if visit.spot.venue == before:
			continue
		before = visit.spot.venue
		text = str(words.next if parts.size() == 1 else words.after)
		parts.append(text.format({"whither": _whither(visit)}))
	return " ".join(parts)


func _about_friend(index: int) -> String:
	var pupil: Pupil = school.find(index)
	if pupil.entry.friend < 0:
		return ""
	var friend: Pupil = school.life.pupils[pupil.entry.friend]
	var venue: PupilPlaces.Venue = friend.current().spot.venue
	if stage.friends.meeting(friend.entry.index) or venue == pupil.current().spot.venue:
		return ""
	var key: int = pupil.row + school.life.day
	return _fill(_pick(TEXT.friend, key), venue, friend.entry.title)


func converse(player: PlayerScreen, index: int) -> void:
	var entry: PupilRoster.Entry = school.find(index).entry
	var house: String = School.info.houses[entry.house].name
	var role: String = "Ученица" if entry.hero == 0 else "Ученик"
	var opening: String = line(index)
	_told = opening == entry.line or entry.line.is_empty() or _walk(index) != null
	player.sound.play("pages", 0.47, 1.14)
	player.menu.open("talk", entry.title, "%s · «%s»" % [role, house], opening)
	player.menu.conversation = true
	_personal(player, index, true)
	player.menu.add("pupil-plans", "Куда ты потом?", "compass")
	player.menu.add("close", "До встречи!", "right")
	_talks[index] = _talks.get(index, 0) + 1


## The question belongs to the story of the pupil. When the talk began with
## the place or the errand, the story comes first.
func _personal(player: PlayerScreen, index: int, first: bool) -> void:
	if _told:
		player.menu.add("ask", question(index), "conversation", "", first)
	else:
		player.menu.add(
			"pupil-news", _pick(TEXT.news, school.find(index).row), "conversation", "", first
		)


func command(player: PlayerScreen, key: String) -> bool:
	var index: int = stage.talking
	if not school.has(index) or stage.friends.meeting(index) or not player.menu.conversation:
		return false
	var text: String = ""
	match key:
		"ask":
			text = reply(index)
		"pupil-news":
			text = school.find(index).entry.line
			_told = true
		"pupil-plans":
			text = plans(index)
			var about: String = _about_friend(index)
			if about:
				text += " " + about
		_:
			return false
	stage.reply()
	player.menu.open("talk", player.menu.title, player.menu.subtitle, text)
	player.menu.conversation = true
	if key != "ask":
		_personal(player, index, true)
	if key != "pupil-plans":
		player.menu.add("pupil-plans", "Куда ты потом?", "compass", "", key == "ask")
	player.menu.add("close", "До встречи!", "right")
	return true
