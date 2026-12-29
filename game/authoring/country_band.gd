@tool
class_name CountryBand
extends SchoolSector

## The valley is a long ribbon. A cliff above a bend should never pop out
## when the traveller turns north or climbs over the river.
@export_range(0, 420, 1) var half_width: float = 0


func near(point: Vector3) -> float:
	return absf(to_local(point).x) - half_width - visible_distance
