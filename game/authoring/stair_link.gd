@tool
class_name StairLink
extends Marker3D

## A point on a fixed stair or landing where the compass can pass from the
## network of one storey to the next. Both storeys include this point.
@export_range(0, 2, 1) var lower: int = 0
