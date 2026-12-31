class_name KeepLife
extends RefCounted

## The living part of the tall halls: turning flights, their gates and the
## clockwork, together with the seven minutes lost by the great dial. The
## angle of every stair belongs to the shared map, this is one view of it.
const MINUTES: int = 7
const CALL: String = "Позвать лестницу"
const TURN: String = "Повернуть лестницу"
const ROOMS: Array[String] = ["keep_west", "keep_east", "keep_parlour"]
const OPEN_FROM: Array[String] = ["floor0", "floor14", "main_stairs"]

var engine: StairEngine
var dock: StairEngine.Dock
var span: StairEngine.Span
var minutes: Array[Fugitive] = []
var _stage: Stage
var _sectors: Array[SchoolSector] = []
var _flights: Dictionary[SwingStair, StairEngine.Span] = {}
var _gates: Dictionary[StairDock, StairEngine.Dock] = {}
var _bars: Dictionary[StairDock, Node3D] = {}
var _signals: Dictionary[StairEngine.Wheel, int] = {}
var _wheels: Array[Node3D] = []
var _hung: Node3D
var _hands: Array[Node3D] = []
var _told: bool = false


class Fugitive:
	var index: int
	var root: WorldAnchor
	var wings: Array[Node3D] = []
	var base: Vector3
	var caught: bool = false
	var leaving: float = 0

	func _init(marker: WorldAnchor) -> void:
		index = marker.index
		root = marker
		base = marker.position
		wings.append(marker.get_node("Left") as Node3D)
		wings.append(marker.get_node("Right") as Node3D)

	func at() -> Vector3:
		return root.global_position

	func animate(time: float, delta: float, hero: Vector3) -> void:
		if caught:
			leaving = minf(1, leaving + delta * 2.4)
		root.visible = leaving < 1
		if not root.visible:
			return
		var phase: float = time * 1.1 + index * 2.4
		root.position = (
			base + Vector3(sin(phase) * 0.26, 0.2 * sin(phase * 1.7), cos(phase * 0.8) * 0.26)
		)
		root.position.y += leaving * 1.6
		root.scale = Vector3.ONE * maxf(0.001, 1.25 * (1 - leaving))
		var view: Vector3 = root.get_parent_node_3d().to_local(hero) - root.position
		root.rotation.y = lerp_angle(root.rotation.y, atan2(view.x, view.z), 1 - exp(-delta * 4))
		var flap: float = 0.62 * sin(time * 17 + index)
		wings[0].rotation.y = flap
		wings[1].rotation.y = -flap


func _init(stage: Stage) -> void:
	_stage = stage
	engine = stage.context.paths.machine()
	if not engine:
		return
	for sector: SchoolSector in stage.academy.sectors:
		if sector.key.begins_with("keep"):
			_collect(sector)
			if sector.key in ROOMS:
				_sectors.append(sector)
	for wheel: StairEngine.Wheel in engine.wheels:
		_signals[wheel] = 0
	minutes.sort_custom(func(a: Fugitive, b: Fugitive) -> bool: return a.index < b.index)
	refresh()


func _collect(root: Node) -> void:
	for node: Node in root.get_children():
		if node is SwingStair:
			var flight: SwingStair = node
			for item: StairEngine.Span in engine.spans:
				if item.key == flight.key:
					_flights[flight] = item
		elif node is StairDock:
			var gate: StairDock = node
			for item: StairEngine.Dock in engine.docks:
				if (
					item.level == gate.level
					and item.centre.distance_to(SchoolPaths.flat(gate.global_position)) < 0.1
				):
					_gates[gate] = item
					_bars[gate] = gate.get_node("Gate") as Node3D
		elif node is WorldAnchor:
			var marker: WorldAnchor = node
			if marker.key == "minute":
				minutes.append(Fugitive.new(marker))
		elif node is WorldPiece:
			var piece: WorldPiece = node
			if piece.model.begins_with("gear"):
				_wheels.append(piece)
			elif piece.model == "pendulum":
				_hung = piece
			elif piece.model.begins_with("dial"):
				_hands.append(piece)
		_collect(node)


func refresh() -> void:
	for fugitive: Fugitive in minutes:
		fugitive.caught = fugitive.index in _stage.save.minutes
		fugitive.leaving = 1.0 if fugitive.caught else 0.0


## Call before the hero takes a step, so the steps under the feet and the
## picture of the stair always use the same angle.
func turn(delta: float) -> void:
	if not engine:
		return
	engine.tick(_stage.save.player, delta)
	for flight: SwingStair in _flights:
		flight.rotation.y = _flights[flight].local_angle()
	for gate: StairDock in _gates:
		var bars: Node3D = _bars[gate]
		var low: float = -1.02 if _gates[gate].open else 0.0
		bars.position.y = move_toward(bars.position.y, low, delta * 2.6)
		bars.visible = bars.position.y > -1.0
	if _hung:
		_hung.rotation.z = 0.29 * sin(engine.time * TAU / 6.4)
	var east: StairEngine.Wheel = engine.wheel("east")
	var clockwork: float = engine.time * 0.09 + (east.turn() * 1.3 if east else 0.0)
	for i: int in range(_wheels.size()):
		var gear: WorldPiece = _wheels[i] as WorldPiece
		# Meshing wheels turn against each other at the ratio of their teeth.
		var ratio: float = {"gearLarge": 1.0, "gearSmall": -2.0, "gearCrown": -1.3}[gear.model]
		var angle: float = clockwork * ratio
		if absf(gear.rotation.x) > 1:
			gear.rotation = Vector3(PI / 2, angle, 0)
		else:
			gear.rotation.z = angle
	_dial()


## Until every minute is back, the hands of the great dial hesitate.
func _dial() -> void:
	var now: float = _stage.context.clock
	var lost: int = MINUTES - _stage.save.minutes.size()
	for hand: Node3D in _hands:
		var piece: WorldPiece = hand as WorldPiece
		var turns: float = now / 60.0 if piece.model == "dialMinute" else now / 720.0
		var error: float = 0.0
		if lost > 0:
			error = 0.05 * lost * sin(engine.time * (2.1 if piece.model == "dialMinute" else 0.8))
		hand.rotation.z = turns * TAU + error


func advance(delta: float) -> void:
	if not engine:
		return
	var walker: Traveller = _stage.traveller
	var zone: String = walker.paths.zone(walker.point, walker.secret_mask)
	var inside: bool = zone.begins_with("keep") and walker.paths == _stage.context.paths
	var near: bool = inside
	if not near and not _stage.flight.active and not _stage.rail.away():
		var north: float = walker.point.y
		near = (zone in OPEN_FROM and north > -73) or (zone == "hall" and north < -40)
	for sector: SchoolSector in _sectors:
		sector.asleep = not near
	if near and _stage.context.paths.galleries:
		_stage.context.paths.galleries.warm()
	dock = null
	span = null
	_listen(inside or zone in OPEN_FROM and near)
	for fugitive: Fugitive in minutes:
		if near:
			fugitive.animate(_stage.time, delta, walker.hero.position)
	if not inside and not zone in OPEN_FROM:
		return
	if inside and not _told and _stage.save.minutes.is_empty():
		_told = true
		_stage.notice.emit("Большие часы потеряли семь минут. Они прячутся в этих залах.")
	_touch()
	span = engine.span_for(walker.secret_mask)
	if span and span.wheel.stops == 1:
		span = null
	if span or not inside:
		return
	var closest: float = 2.9
	for item: StairEngine.Dock in engine.docks:
		if item.open or absf(walker.floor_y - engine.base - item.level * StairEngine.STOREY) > 1:
			continue
		var gap: float = item.centre.distance_to(walker.point)
		if gap < closest and (walker.point - item.centre).dot(item.inward) > -0.1:
			closest = gap
			dock = item


func _listen(audible: bool) -> void:
	for wheel: StairEngine.Wheel in _signals:
		var state: int = 2 if wheel.moving() else (1 if wheel.warning() > 0 else 0)
		var before: int = _signals[wheel]
		_signals[wheel] = state
		if state == before or not audible or wheel.stops == 1:
			continue
		var centre: Vector2 = wheel.area.get_center()
		var gap: float = centre.distance_to(_stage.traveller.point)
		var volume: float = 0.62 * (1 - smoothstep(7, 34, gap))
		if volume < 0.05:
			continue
		match state:
			1:
				_stage.sound.play("bell", volume * 0.55, 0.62 if wheel.key == "west" else 0.82)
			2:
				_stage.sound.play("lift", volume, 0.71 if wheel.key == "west" else 0.9)
			0:
				if before == 2:
					_arrive(wheel, volume)


func _arrive(wheel: StairEngine.Wheel, volume: float) -> void:
	_stage.sound.play("bell", volume * 0.7, 0.47 if wheel.key == "west" else 0.58)
	for item: StairEngine.Dock in engine.docks:
		if item.wheel != wheel or not item.open:
			continue
		var height: float = engine.base + item.level * StairEngine.STOREY
		if absf(height - _stage.traveller.floor_y) < 6:
			var at: Vector3 = Vector3(item.centre.x, height + 0.2, item.centre.y)
			_stage.effects.burst(at, Color("ffd28a"), 14, 0.7, 0.7)


func _touch() -> void:
	var hero: Vector3 = _stage.traveller.hero.position + Vector3.UP
	for fugitive: Fugitive in minutes:
		if not fugitive.caught and fugitive.at().distance_to(hero) < 1.15:
			catch_minute(fugitive.index)


func catch_minute(index: int) -> void:
	var save: Progress = _stage.save
	if index in save.minutes or index < 0 or index >= minutes.size():
		return
	save.minutes.append(index)
	save.minutes.sort()
	minutes[index].caught = true
	_stage.effects.burst(minutes[index].at(), Color("ffd77c"), 40, 1.2)
	_stage.sound.play("star", 0.6, 0.86 + 0.07 * save.minutes.size())
	_stage.context.ledger.store()
	if save.minutes.size() < MINUTES:
		_stage.notice.emit("Сбежавшая минута · %d из %d" % [save.minutes.size(), MINUTES])
		return
	_stage.sound.play("seal", 0.7)
	_stage.effects.celebrate(_stage.traveller.hero.position)
	_stage.notice.emit("Большие часы снова идут точно! Лестницы приходят по первому зову.")


func consider(aim: WandAim) -> void:
	if not engine:
		return
	for fugitive: Fugitive in minutes:
		if fugitive.caught or not fugitive.root.is_visible_in_tree():
			continue
		var at: Vector3 = fugitive.at()
		if at.distance_to(_stage.traveller.hero.position) < 15 and _stage.sees(at):
			aim.offer(WandAim.Target.MINUTE, fugitive.index, at, 0.4)


func hint() -> String:
	if span:
		return "" if span.wheel.moving() else TURN
	return CALL if dock else ""


## The same action on a gallery and on the flight itself. Both only ask the
## castle to turn earlier than usual, it never stops in between.
func use(player: PlayerScreen) -> bool:
	var ready: bool = _stage.save.minutes.size() == MINUTES
	if span:
		if span.wheel.moving():
			return false
		_cast(Vector3(span.centre.x, player.world.traveller.floor_y + 2.6, span.centre.y))
		span.wheel.nudge()
		return true
	if not dock:
		return false
	var height: float = engine.base + dock.level * StairEngine.STOREY
	_cast(Vector3(dock.centre.x, height + 1.6, dock.centre.y))
	var held: bool = dock.wheel.called >= 0
	engine.call_dock(dock, ready)
	if not held:
		player.ui.toast("Лестница услышала тебя. Подожди у калитки.", 2.6)
	return true


func _cast(at: Vector3) -> void:
	_stage.sound.play("wand", 0.6, 1.0)
	_stage.effects.cast(_stage.traveller.hero, at, _stage.effects.wand_color)
