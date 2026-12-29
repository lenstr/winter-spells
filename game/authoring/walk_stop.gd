@tool
class_name WalkStop
extends WorldAnchor

## The first marker is the resident's starting position. All other markers
## describe places to visit, with their own text, direction and gesture.
@export_group("Прогулка")
@export_range(0.0, 120, 0.1) var wait_seconds: float = 6.0
@export_multiline var line: String
@export_enum("default", "point", "inspect", "listen", "lookout") var gesture: String = "default"
@export var keep_direction: bool = false
@export var winter_only: bool = false
@export var evening: bool = false
@export_multiline var evening_line: String
@export_enum("default", "point", "inspect", "listen", "lookout")
var evening_gesture: String = "default"
