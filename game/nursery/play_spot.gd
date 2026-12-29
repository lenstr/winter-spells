@tool
class_name PlaySpot
extends Node3D

## A group of toys in the room scene. Its look, targets and reach are edited
## here. The behaviour belongs to a PlayCorner with the same name as `game`.
@export_enum("mushrooms", "caterpillar", "dragon", "turtles", "moon") var game: String = "mushrooms"
## A short explanation, shown when a pupil first comes near.
@export_multiline var greeting: String = ""
## Size of every target for a pointer or a finger, in metres.
@export_range(0.05, 1.0, 0.01) var touch_radius: float = 0.3

## Camera tilt while a pupil stands at these toys. Lower is steeper.
@export_range(-0.82, 0.44, 0.01) var view_tilt: float = -0.16
## The same for a low screen, such as a phone held sideways.
@export_range(-0.82, 0.44, 0.01) var low_view_tilt: float = -0.5
## How far the picture rises above the buttons of a small upright phone.
## Zero suits toys that are high above the floor.
@export_range(0, 1, 0.05) var view_rise: float = 1.0

@onready var reach: SchoolTrigger = $Reach
