class_name PlayCorner
extends RefCounted

## Behaviour of one group of toys for one pupil. The shared game in Playtime
## decides what happens, a corner shows it. Items are numbered in the order
## in which they can be touched with a wand.
var spot: PlaySpot
var host: Playroom
var play: Playtime
var stage: Stage
var greeted: bool = false


func _init(scene: PlaySpot, owner_room: Playroom) -> void:
	spot = scene
	host = owner_room
	stage = host.stage
	play = host.play
	_begin()


func _begin() -> void:
	pass


func advance(_delta: float) -> void:
	pass


## Position of an item in the world, or infinity if it cannot be used now.
func item_at(_index: int) -> Vector3:
	return Vector3.INF


## Where an item stands, for choosing between neighbouring toys.
func foot(index: int) -> Vector3:
	return item_at(index)


## Radius in metres subtracted from the distance to a large toy.
func bulk(_index: int) -> float:
	return 0.0


func item_count() -> int:
	return 0


func caption(_index: int) -> String:
	return ""


func touch(_index: int) -> void:
	pass


## The item that the action button would use.
func choose(from: Vector3) -> int:
	var closest: float = INF
	var result: int = -1
	for index: int in range(item_count()):
		var at: Vector3 = item_at(index)
		if not at.is_finite():
			continue
		var gap: float = Vector2(at.x - from.x, at.z - from.z).length_squared()
		if gap < closest:
			closest = gap
			result = index
	return result


## Item for the bobbing pointer. Negative when no hint is needed.
func suggestion() -> int:
	return -1


## Room for the pointer above the item.
func pointer_lift(_index: int) -> float:
	return 0.35


func contains(point: Vector3) -> bool:
	return spot.reach.contains(point)


func piece(path: NodePath) -> Node3D:
	return spot.get_node(path) as Node3D


func place(point: Vector3) -> Vector3:
	return spot.to_global(point)


## Effects are drawn on every screen where a pupil is in the room.
func watching() -> bool:
	return host.live()


static func ease_to(from: float, to: float, rate: float, delta: float) -> float:
	return lerpf(from, to, 1.0 - exp(-rate * delta))


## A soft damped wobble after a touch. Starts and ends at zero.
static func jelly(age: float, strength: float = 0.2, speed: float = 21.0) -> float:
	if age > 1.2:
		return 0.0
	return strength * sin(age * speed) * exp(-age * 5.2)


static func face(node: Node3D, mood: StringName) -> void:
	for child: Node in node.get_children():
		if child.name in [&"Awake", &"Asleep", &"Happy", &"Singing"]:
			var face_now: Node3D = child
			face_now.visible = child.name == mood
