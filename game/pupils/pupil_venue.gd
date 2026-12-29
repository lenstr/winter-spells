@tool
class_name PupilVenue
extends Node3D

## A place in the pupils' day. Child spots limit how many of them fit, the
## doors are local points on the way in, and the texts belong to this room.
enum Kind { LESSON, LOUNGE, CLUB, LIBRARY, OPEN }
@export var key: String
@export var kind: Kind = Kind.CLUB
@export_enum("none", "wing", "grove", "star", "tide") var house: String = "none"
## Completes «Сейчас …» and «Потом …», for example «в чайной», «в чайную».
@export var where: String
@export var whither: String
## Walkers pass through the closest door. Without doors they walk straight in.
@export var doors: PackedVector3Array = []
## Points outside the door that everybody passes, counted from the door.
## A room behind a long staircase then shares one search for the climb.
@export var approach: PackedVector3Array = []
## Steps around walls that a straight line from the other rooms does not show.
@export_range(0, 40, 1) var roundabout: float = 0
@export var lines: PackedStringArray = []
## Two remarks per entry separated by a vertical bar.
@export var chatter: PackedStringArray = []
