class_name PupilDay
extends RefCounted

## The errands of one pupil from sunrise to the end of the night cycle.
## Consecutive visits never overlap, and a visit ends early enough to walk.
var visits: Array[Visit] = []
## Visits from this row onwards repeat while the clock stands at midnight.
var night: int = 0


class Visit:
	var spot: PupilPlaces.Spot
	var from: float
	var until: float
	var purpose: StringName


func add(spot: PupilPlaces.Spot, from: float, until: float, purpose: StringName) -> Visit:
	var visit: Visit = Visit.new()
	visit.spot = spot
	visit.from = from
	visit.until = until
	visit.purpose = purpose
	visits.append(visit)
	return visit


func last() -> Visit:
	return visits[-1] if not visits.is_empty() else null


## The visit that is under way, or the one a pupil is walking to.
func at(time: float) -> int:
	for i: int in range(visits.size()):
		if time < visits[i].until:
			return i
	return visits.size() - 1


func following(row: int) -> int:
	return row + 1 if row + 1 < visits.size() else night
