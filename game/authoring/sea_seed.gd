@tool
class_name SeaSeed
extends Marker3D

enum Kind { SCHOOL, JELLY, PEARL }

@export var species: Kind = Kind.SCHOOL
@export var tint: Color = Color.WHITE
## Each row stores angular offset, radius of orbit, depth and scale.
@export var seeds: PackedVector4Array = []
