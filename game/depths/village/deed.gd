class_name VillageDeed
extends RefCounted

## One neighbourly errand. Several may be under way at once, because every
## errand owns its props and the state of a single player's reef.
var key: String
var title: String
var host: VillageResident.Villager
var active: bool = false
## The owner stores its children, including while it is being built.
## Do not keep a retired profile alive through this back reference.
var _parent_ref: WeakRef
var life: VillageLife:
	get:
		var parent: VillageLife = _parent_ref.get_ref()
		return parent
var stage: Stage
var done: bool:
	get:
		return key in stage.save.village


func _init(village: VillageLife) -> void:
	_parent_ref = weakref(village)
	stage = village.stage
	setup()


func setup() -> void:
	pass


## The first line of the host, or nothing to keep their usual greeting.
func greeting() -> String:
	return ""


## Adds this errand to a conversation with any resident of the lake.
func offer(_menu: SchoolMenu, _resident: WaterResident) -> void:
	pass


func command(_player: PlayerScreen, _verb: String, _value: String) -> void:
	pass


func advance(_delta: float, _busy: bool) -> void:
	pass


func hint() -> String:
	return ""


func use(_player: PlayerScreen) -> bool:
	return false


func cast(_cursor: Vector2, _assist: bool) -> bool:
	return false


## A short reminder for the plate in the corner of the screen.
func guide() -> String:
	return ""


## Called on the way to the surface and before a battle in the grotto.
func rest() -> void:
	pass


func hero() -> Vector3:
	return stage.traveller.hero.position


func begin() -> void:
	active = true
	life.focus = self
	stage.sound.play("pages", 0.5, 1.12)


func complete(message: String) -> void:
	active = false
	if life.focus == self:
		life.focus = null
	life.reward(self, message)


## Flat distance on the lake bed. Swimming higher never hides a prop.
func gap(at: Vector3) -> float:
	return SchoolPaths.flat(hero()).distance_to(SchoolPaths.flat(at))
