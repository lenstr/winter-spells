class_name RailService
extends RefCounted

## Distance is measured from the first end of the actual track. The doors
## open only once the wheels have stopped, and close before departure.
var bridge: RailBridge
var engine: ExpressTrain
var lead: float = -8
var opening: float = 0
var express: bool = false
var hold: float = 0
var time: float = 0


func _init(line: RailBridge, train: ExpressTrain) -> void:
	bridge = line
	engine = train


func docked() -> bool:
	return opening > 0.97


func bring_back() -> void:
	lead = bridge.stop
	opening = 1
	hold = 8
	express = false
	if engine:
		engine.update_cars(lead, opening, time)


func advance(delta: float, waiting: bool) -> void:
	time += delta
	var gap: float = bridge.stop - lead
	if gap > 0:
		var speed: float = minf(19 if waiting else 11, sqrt(14 * gap))
		lead = minf(bridge.stop, lead + delta * speed * (3 if express else 1))
		if lead == bridge.stop:
			express = false
			hold = 7.5
	elif lead == bridge.stop and (hold > 0 or waiting):
		hold = maxf(0, hold - delta)
		opening = minf(1, opening + delta * 1.8)
	elif opening > 0:
		opening = maxf(0, opening - delta * 1.8)
	else:
		var departure: float = minf(12, 1.8 + (lead - bridge.stop) * 0.84)
		lead += delta * departure * (4 if express else (2 if waiting else 1))
		if lead > bridge.length + 26:
			lead = -12
	if engine and bridge.visible:
		engine.update_cars(lead, opening, time)
