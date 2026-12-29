@tool
class_name SeaDungeon
extends Campus

## The prison beneath the palace. It has its own water, routes and guards,
## so visiting it never changes the reef or the other player's world.
## Where the eye behind the prisoner may go, in the space of the dungeon.
@export var lens_area: AABB = AABB(Vector3(-2.95, 0.7, 0.78), Vector3(5.9, 2.9, 7.7))
var water: Submerged
var spawn: WorldAnchor
var reveal: CameraCue
var guards: Array[PrisonGuard] = []
var microphone: WatchMicrophone
var hole: MouseHole
var _gate: PrisonBars
var _stairs: PackedVector3Array = []
var _lanterns: Array[CellProp] = []
var _glow: Glints


func _ready() -> void:
	super._ready()
	for node: Node in find_children("*", "", true, false):
		if node is Submerged:
			water = node as Submerged
		elif node is CameraCue:
			reveal = node as CameraCue
		elif node is PrisonGuard:
			guards.append(node as PrisonGuard)
		elif node is WatchMicrophone:
			microphone = node as WatchMicrophone
		elif node is MouseHole:
			hole = node as MouseHole
		elif node is PrisonBars and node.name == "Выход":
			_gate = node as PrisonBars
		elif node is Path3D and node.name == "Путь на обед":
			var way: Path3D = node
			for i: int in range(way.curve.point_count):
				_stairs.append(way.to_global(way.curve.get_point_position(i)))
		elif node is CellProp and (node as CellProp).kind == CellProp.Kind.LANTERN:
			_lanterns.append(node as CellProp)
	for anchor: WorldAnchor in anchors:
		if anchor.key == "cell":
			spawn = anchor
	if not Engine.is_editor_hint():
		_glow = Glints.new()
		_glow.setup(_lanterns.size(), 0.86, 0.05, 0.12)
		add_child(_glow)
		_glow.begin()
		for lantern: CellProp in _lanterns:
			var flame: Vector3 = lantern.to_global(Vector3(0, 0.02, 0.46))
			_glow.put(to_local(flame), 1.9, Color(1.0, 0.61, 0.27, 0.72))
		_glow.end()


## Everything moves by the clock of the break, also after loading a game.
func animate_guards(delta: float, seconds: float, prisoner: Vector3, clock: float = 0) -> void:
	var calling: bool = LunchBreak.phase(clock) == LunchBreak.Phase.CALL
	var spoken: float = clock - LunchBreak.WATCH if calling else -1.0
	microphone.advance(delta, seconds, spoken)
	_gate.position.y = LunchBreak.exit_gate(clock) * _gate.height * 0.95
	hole.opened = LunchBreak.grate(clock)
	var attention: Vector3 = microphone.global_position if calling else prisoner
	for i: int in range(guards.size()):
		var absence: float = LunchBreak.absence(clock, i, guards.size())
		guards[i].advance(delta, seconds, attention, absence, _stairs)
