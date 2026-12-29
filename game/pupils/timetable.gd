@tool
class_name PupilTimetable
extends Resource

## The school day in seconds of the lunar clock. The younger course takes
## the first and third lessons, the older one the second and fourth.
@export var lessons: PackedVector2Array = [
	Vector2(72, 156), Vector2(188, 270), Vector2(308, 390), Vector2(428, 510)
]
## Rooms of every lesson by their number in campus.json, one for each house.
## The first two lessons are the four old subjects, the next two practical
## magic, so every course has one of each.
@export var rooms: Array[PackedInt32Array] = [
	PackedInt32Array([0, 1, 2, 3]),
	PackedInt32Array([0, 1, 2, 3]),
	PackedInt32Array([18, 19, 20, 21]),
	PackedInt32Array([18, 19, 20, 21])
]
@export_range(400, 600, 1) var evening: float = 505
@export_range(400, 600, 1) var curfew: float = 566
## After midnight the clock stands still until somebody goes to bed. Life
## continues in a cycle of this length.
@export_range(60, 900, 1) var night_cycle: float = 240
@export_range(20, 120, 1) var stay: float = 46
@export_range(1, 2, 0.01) var walking_speed: float = 1.45
## A real walk goes around corners, up the stairs and through doors. These
## numbers turn the straight line into an expected number of steps.
@export_range(1, 2, 0.01) var detour: float = 1.2
@export_range(0, 6, 0.1) var climb: float = 2.0
@export_range(0, 30, 0.5) var corners: float = 10


static func current() -> PupilTimetable:
	return load("res://game/pupils/timetable.tres")


func bell(before: float, now: float) -> int:
	for i: int in range(lessons.size()):
		if before < lessons[i].x and now >= lessons[i].x:
			return i
	return -1


func lesson(clock: float) -> int:
	for i: int in range(lessons.size()):
		if clock >= lessons[i].x and clock < lessons[i].y:
			return i
	return -1


## Houses change places every day and between the two halves of the day.
func room(block: int, house: int, day: int) -> int:
	var row: PackedInt32Array = rooms[block]
	return row[posmod(house + (block >> 1) + day, row.size())]


## Some rooms stay empty while their pupils are taught elsewhere.
func held(room_number: int, clock: float) -> bool:
	var block: int = lesson(clock)
	return block >= 0 and room_number in rooms[block]


## Stage.people row of the professor who works in this room.
static func tutor(room_number: int) -> int:
	if room_number < 4:
		return 15 + room_number
	if room_number == SpellCourse.POTIONS_PLACE:
		return SpellCourse.POTIONS_TUTOR
	return SpellCourse.TUTORS[SpellCourse.PLACES.find(room_number)]


## Room of a professor, or -1 for everybody else.
static func room_of(resident: int) -> int:
	if resident >= 15 and resident < 19:
		return resident - 15
	if resident == SpellCourse.POTIONS_TUTOR:
		return SpellCourse.POTIONS_PLACE
	var course: int = SpellCourse.TUTORS.find(resident)
	return SpellCourse.PLACES[course] if course >= 0 else -1


func travel(from: PupilPlaces.Spot, to: PupilPlaces.Spot) -> float:
	var distance: float = from.at.distance_to(to.at)
	if distance < 6.0:
		return 2.4 + distance * 0.8
	var steps: float = distance * detour + absf(from.level - to.level) * climb
	if from.venue != to.venue:
		steps += corners * smoothstep(6, 16, distance)
		steps += from.venue.roundabout + to.venue.roundabout
	return 4.0 + steps / walking_speed
