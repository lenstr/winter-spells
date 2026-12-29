class_name CupArt
extends Node3D

var players: Array[CupRider] = []
var balls: Array[Node3D] = []
var banks: Array[SpectatorBank] = []
var _pack: ArtPack
var _gold: Glints
var _wings: Array[Node3D] = []
var _trail: PackedVector3Array = []


func build(field: BroomStadium) -> void:
	name = "Кубок факультетов"
	field.add_child(self)
	_pack = ArtPack.get_pack("tournament")
	for child: Node in field.find_children("*", "", true, false):
		if child is SpectatorBank:
			var bank: SpectatorBank = child
			bank.fill()
			banks.append(bank)
	for i: int in range(14):
		players.append(CupRider.new(i))
	for id: String in ["quaffle", "bludger", "bludger", "snitch"]:
		var ball: Node3D = _pack.make(id)
		balls.append(ball)
		add_child(ball)
	for side: int in [-1, 1]:
		var feathers: Node3D = _pack.make("feathers")
		feathers.position.x = 0.133 * side
		balls[3].add_child(feathers)
		_wings.append(feathers)
	_gold = Glints.new()
	_gold.setup(30, 1.36, 0.86, 0.26)
	add_child(_gold)


func activate(teams: Array[String]) -> void:
	show()
	for bank: SpectatorBank in banks:
		bank.show()
	for rider: CupRider in players:
		rider.dress(self, _pack, teams[CupMatch.team(rider.index)])
	_trail.clear()


func dismiss() -> void:
	hide()
	for bank: SpectatorBank in banks:
		bank.hide()


func play(time: float, fixture: CupMatch) -> void:
	for bank: SpectatorBank in banks:
		bank.wave(time, fixture.cheer)
	for rider: CupRider in players:
		rider.pose(time, fixture.riders[rider.index], fixture.balls)
	for i: int in range(4):
		balls[i].position = fixture.balls[i]
		balls[i].visible = fixture.in_play(i)
	balls[0].basis = Basis.from_euler(Vector3(0.4, time * 2.4, time), EULER_ORDER_XYZ)
	balls[1].basis = Basis.from_euler(Vector3(time * 4.1, 0.21, 0), EULER_ORDER_XYZ)
	balls[2].basis = Basis.from_euler(Vector3(0.63, -time * 4.8, 0), EULER_ORDER_XYZ)
	balls[3].rotation.y = time * 1.6
	var flap: float = 0.26 + 0.85 * sin(time * 27)
	_wings[0].basis = Basis.from_euler(Vector3(0, PI, flap), EULER_ORDER_XYZ)
	_wings[1].basis = Basis.from_euler(Vector3(0, 0, flap), EULER_ORDER_XYZ)
	if fixture.in_play(3):
		_gold_trail(balls[3].position, time)
	else:
		_trail.clear()
		_gold.begin()
		_gold.end()


func _gold_trail(point: Vector3, time: float) -> void:
	if not _trail.is_empty() and _trail[0].distance_squared_to(point) > 16:
		_trail.clear()
	if _trail.is_empty() or _trail[0].distance_squared_to(point) >= 0.018:
		_trail.insert(0, point)
		if _trail.size() > 26:
			_trail.resize(26)
	_gold.begin()
	_gold.put(point, 2.38, Color("ffbb3aac"))
	_gold.put(point, 1.55, Color(1, 0.94, 0.72, 0.51 + 0.39 * sin(time * 5)))
	for i: int in range(_trail.size()):
		var u: float = i / 26.0
		var phase: float = i * 2.61 + time * 3.1
		var current: Vector3 = _trail[i] + u * Vector3(0.14 * sin(phase), 0.18 * cos(phase), 0)
		_gold.put(current, 0.43, Color(1, 0.65, 0.22, (1 - u) * (1 - u)))
	_gold.end()
