class_name Wildlife
extends RefCounted

var hares: Array[HareWalk] = []
var patrols: Array[OwlPatrol] = []


func _init(valley: Campus, paths: SchoolPaths) -> void:
	var meadow: SchoolTrigger
	var gardens: Array[SchoolTrigger] = []
	for trigger: SchoolTrigger in valley.triggers:
		if trigger.key == "hare_meadow":
			meadow = trigger
		elif trigger.key == "keep_off_flowers":
			gardens.append(trigger)
	for node: Node in valley.find_children("*", "", true, false):
		if node is HareHome:
			var home: HareHome = node
			hares.append(HareWalk.new(home, paths, meadow, gardens))
		if node is OwlPatrol:
			patrols.append(node as OwlPatrol)


func advance(time: float, delta: float, hero: Vector3, season: String) -> void:
	for animal: HareWalk in hares:
		animal.advance(time, delta, hero, season)
	for route: OwlPatrol in patrols:
		route.fly(time, hero)
