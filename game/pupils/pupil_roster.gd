@tool
class_name PupilRoster
extends Node3D

## The school photograph. Every card below is a pupil, in register order.
const SCENE: String = "res://game/pupils/roster.tscn"


class Entry:
	## Position in Stage.people. Named residents keep their people.json row.
	var index: int
	var title: String
	var role: String
	var house: int
	var course: int
	var resident: int
	var hero: int
	var style: int
	var hair: int
	var stature: float
	var pace: float
	var hobby: String
	var lessons: int
	var line: String
	var question: String
	var reply: String
	## Row of the friend in the register, or -1.
	var friend: int = -1
	var mask: int

	func _init(card: PupilCard) -> void:
		title = card.title()
		role = card.role()
		house = card.house
		course = card.course
		resident = card.resident
		hero = card.hero
		style = card.style
		hair = card.hair
		stature = card.stature
		pace = card.pace
		hobby = card.hobby
		lessons = card.lessons
		line = card.line
		question = card.question
		reply = card.reply
		mask = 4 << house
		if hero == 1:
			mask |= SchoolPaths.STUDENT

	func model(season: String) -> String:
		return "%d_%d_%d_%s" % [house, hero, style, season]


static func read(scene: PackedScene = null) -> Array[Entry]:
	var source: PackedScene = scene if scene else load(SCENE)
	var root: Node = source.instantiate()
	var result: Array[Entry] = []
	var rows: Dictionary[Node, int] = {}
	# Everybody without a row in people.json is numbered after the staff, so
	# badges and dialogues can use a single index for the whole school.
	var next: int = School.inhabitants.size()
	for node: Node in root.find_children("*", "Marker3D", true, false):
		var card: PupilCard = node as PupilCard
		if not card:
			continue
		var entry: Entry = Entry.new(card)
		entry.index = card.resident
		if card.resident < 0:
			entry.index = next
			next += 1
		rows[card] = result.size()
		result.append(entry)
	for node: Node in rows:
		var card: PupilCard = node as PupilCard
		result[rows[node]].friend = rows.get(card.get_node_or_null(card.friend), -1)
	root.free()
	return result
