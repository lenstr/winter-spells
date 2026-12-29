class_name LoadTrace
extends RefCounted

## Enabled only by the startup and comparison probes. Keep the timer and the counters
## outside the normal gameplay hot path. Time zero is the engine clock's
## origin, so the first entry includes the engine, imports and script load.
static var enabled: bool = false
static var streaming: bool = false
static var frame: int = -1
static var _previous: int = 0
static var _events: Array[Dictionary] = []
static var _assets: Dictionary[String,Dictionary] = {}


static func start() -> void:
	enabled = true
	mark("main")


static func begin_route(label: String) -> void:
	_previous = Time.get_ticks_usec()
	enabled = true
	streaming = true
	frame = -1
	mark(label)


static func mark(label: String) -> void:
	if not enabled:
		return
	var now: int = Time.get_ticks_usec()
	var result: Dictionary = {
		"event": label,
		"ms": snappedf(now * 0.001, 0.01),
		"step": snappedf((now - _previous) * 0.001, 0.01),
		"resources": int(Performance.get_monitor(Performance.OBJECT_RESOURCE_COUNT)),
		"nodes": int(Performance.get_monitor(Performance.OBJECT_NODE_COUNT)),
	}
	_events.append(result)
	_previous = now


static func asset(kind: String, key: String, start_usec: int, bytes: int = 0) -> void:
	if not enabled:
		return
	var duration: int = Time.get_ticks_usec() - start_usec
	if streaming and duration >= 750:
		var event: Dictionary = {
			"frame": frame,
			"kind": kind,
			"key": key,
			"usec": duration,
			"bytes": bytes,
		}
		_events.append(event)
	var entry: Dictionary = _assets.get(
		kind, {"usec": 0, "max": 0, "bytes": 0, "count": 0, "name": ""}
	)
	entry.usec = School.integer(entry.usec) + duration
	entry.bytes = School.integer(entry.bytes) + bytes
	entry.count = School.integer(entry.count) + 1
	if duration > School.integer(entry.max):
		entry.max = duration
		entry.name = key
	_assets[kind] = entry


static func dump() -> void:
	if not enabled:
		return
	enabled = false
	streaming = false
	frame = -1
	for event: Dictionary in _events:
		print("LOADING ", JSON.stringify(event))
	for kind: String in _assets:
		print("LOADING_COST ", kind, " ", JSON.stringify(_assets[kind]))
	_events.clear()
	_assets.clear()
