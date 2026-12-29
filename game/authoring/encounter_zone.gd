@tool
class_name EncounterZone
extends SchoolTrigger

## The trigger, retreat point, shot framing and the idle poses can be
## edited as one group. Positive local Z points back towards the palace.
@export_range(0.1, 3.0, 0.01) var arrival_time: float = 0.5
@export_range(0.1, 8.0, 0.01) var warning_time: float = 1.6
@export var preview_enemies: bool = true:
	set(value):
		preview_enemies = value
		if is_inside_tree() and Engine.is_editor_hint():
			for creature: ReefFoe in actors:
				creature.visible = value

var actors: Array[ReefFoe] = []
var wide: WorldAnchor
var narrow: WorldAnchor
var focus: WorldAnchor
var station: WorldAnchor
var retreat: WorldAnchor


func _ready() -> void:
	super._ready()
	for child: Node in get_children():
		if child is ReefFoe:
			var actor: ReefFoe = child
			actors.append(actor)
			actor.visible = Engine.is_editor_hint() and preview_enemies
		elif child is WorldAnchor:
			var marker: WorldAnchor = child
			match marker.key:
				"wide":
					wide = marker
				"narrow":
					narrow = marker
				"look":
					focus = marker
				_:
					if marker.key == key:
						station = marker
					elif marker.key == "withdraw_" + key:
						retreat = marker


func clear() -> void:
	for foe: ReefFoe in actors:
		foe.hide()
