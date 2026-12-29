class_name PearlTrial
extends RefCounted

const SONGS: int = 5
const NOTES: Array[float] = [0.75, 0.84, 1.0, 1.12, 1.26]
const DOOR_TIPS: Array[String] = [
	"Мимо дозора или вверх по лестнице", "Попади чарами в колокол у окна"
]
const INSIDE_TIPS: Array[String] = [
	"Обойди луч со спины дозора", "Спрячься в большой раковине"
]
var lights: int = 0
var storey: int = 0
## Singing shells stay open until the next session, like the two stars.
var songs: int = 0
var gates: Array[RoyalGate] = []
var guards: Array[PalacePatrol] = []
var mosaics: Array[SchoolTrigger] = []
var covers: Array[SchoolTrigger] = []
var bells: Array[SchoolTrigger] = []
var shells: Array[SchoolTrigger] = []
var chart: SchoolTrigger
var active: SchoolTrigger
var shelter: SchoolTrigger
var bell: SchoolTrigger
var shell: SchoolTrigger
var caught: float = 0
var return_point: WorldAnchor
var tide_gate: RoyalGate
var grille: MoonGrille
var _walker: Traveller
var _back: Dictionary[bool,WorldAnchor] = {}
var _stage: Stage


func _init(stage: Stage, root: Campus) -> void:
	_stage = stage
	_walker = stage.traveller
	for element: Node in root.find_children("*", "", true, false):
		if element is MoonGrille:
			grille = element as MoonGrille
		if element is RoyalGate:
			var door: RoyalGate = element
			gates.append(door)
			if door.kind == RoyalGate.Kind.ENTRY:
				tide_gate = door
	for trigger: SchoolTrigger in root.triggers:
		if trigger is PalacePatrol:
			guards.append(trigger as PalacePatrol)
			continue
		match trigger.key:
			"harp", "coral", "books", "gems", "whale", "waltz":
				mosaics.append(trigger)
			"cover":
				covers.append(trigger)
			"lure":
				bells.append(trigger)
			"song":
				shells.append(trigger)
			"chart":
				chart = trigger
	for anchor: WorldAnchor in root.anchors:
		if anchor.key in ["caught_east", "caught_west"]:
			_back[anchor.key.ends_with("east")] = anchor


func access() -> int:
	var entry: int = 3 if lights == 3 else 1
	if grille and grille.open:
		entry |= grille.unlock_mask
	return entry | DepthPaths.MASKS[storey]


func arrived() -> void:
	if not _stage.save.rescue.is_empty():
		lights = 3
	caught = 0
	storey = 0
	return_point = null
	active = null
	shelter = null
	bell = null
	shell = null
	_walker.secret_mask = access()
	for gate: RoyalGate in gates:
		gate.advance(_walker.hero.position, 2, lights)


func move_to(level: int) -> void:
	storey = level
	_walker.secret_mask = access()


## Halfway up the stairs the other storey becomes the current one.
func climb(at: Vector2) -> void:
	var tile: SceneLayout.Shape = _walker.paths.surface(at, access())
	if tile and tile.zone == DepthPaths.STAIRS:
		var level: int = 1 if tile.level(at) > tile.elevation else 0
		if level != storey:
			move_to(level)


func whale_awake() -> bool:
	return songs == (1 << SONGS) - 1


func _eye(at: Vector3) -> Vector3:
	var flat: Vector2 = SchoolPaths.flat(at)
	var mask: int = DepthPaths.MASKS[DepthPaths.storey_at(at.y)]
	return Vector3(at.x, _walker.paths.height(flat, mask) + 1.4, at.z)


func clear(from: Vector3, to: Vector3) -> bool:
	var a: Vector3 = _eye(from)
	var b: Vector3 = _eye(to)
	if _walker.paths.layout.crosses(a, b, SceneLayout.LENS, access()):
		return false
	var steps: int = ceili(a.distance_to(b) / 0.16)
	for i: int in range(1, steps + 1):
		var mid: Vector3 = a.lerp(b, float(i) / steps)
		for gate: RoyalGate in gates:
			if gate.global_position.distance_squared_to(mid) < 119 and gate.blocks(mid, 0.03):
				return false
	return true


func move(at: Vector2, velocity: Vector2, delta: float) -> Vector2:
	var next: Vector2 = _walker.paths.slide(at, velocity * delta, access())
	var point: Vector3 = Vector3(next.x, _walker.floor_y, next.y)
	for gate: RoyalGate in gates:
		if gate.global_position.distance_squared_to(point) > 180:
			continue
		if gate.blocks(point, 0.46):
			var along: Vector3 = gate.to_local(point)
			along.z = gate.to_local(_walker.hero.position).z
			var edge: Vector2 = SchoolPaths.flat(gate.to_global(along))
			return edge if _walker.paths.can_step(edge, access()) else at
	return next


func _inside(places: Array[SchoolTrigger], at: Vector3) -> SchoolTrigger:
	for place: SchoolTrigger in places:
		if place.contains(at):
			return place
	return null


func advance(delta: float, seconds: float, can_catch: bool) -> void:
	var position: Vector3 = _walker.hero.position
	active = _inside(mosaics, position)
	if active:
		_identify(active)
	shelter = _inside(covers, position)
	bell = _inside(bells, position)
	shell = _inside(shells, position)
	if shell and can_catch and not songs & (1 << shell.index):
		sing()
	for gate: RoyalGate in gates:
		gate.advance(position, delta, lights)
	for guard: PalacePatrol in guards:
		_watch(guard, delta, seconds, position, can_catch)
	if caught > 0:
		caught = maxf(0, caught - delta)
		if caught <= 0.36 and return_point:
			storey = 0
			_walker.secret_mask = access()
			_walker.place(
				SchoolPaths.flat(return_point.global_position), return_point.global_rotation.y
			)
			return_point = null


func _watch(
	guard: PalacePatrol, delta: float, seconds: float, position: Vector3, can_catch: bool
) -> void:
	var friendly: bool = (
		not can_catch or bool(lights & (2 if guard.east else 1)) or caught > 0
	)
	var calm: bool = guard.notice <= 0
	var chasing: bool = guard.alert
	var found: bool = guard.advance(delta, seconds, position, friendly, clear, shelter != null)
	if calm and guard.notice > 0:
		_stage.sound.play("bell", 0.3, 1.5)
	if guard.alert and not chasing:
		_stage.sound.play("bell", 0.6, 1.12)
	if found:
		caught = 0.72
		return_point = _back[guard.east]
		_walker.cancel()
		_walker.velocity = Vector2.ZERO
		_stage.sound.play("bell", 0.86, 0.55)


## Every shell sings its own note. All five together wake the whale.
func sing() -> void:
	if not shell:
		return
	_stage.sound.play("star", 0.72, NOTES[shell.index % NOTES.size()])
	var next: int = songs | (1 << shell.index)
	if next == songs:
		return
	songs = next
	_stage.effects.celebrate(shell.global_position + Vector3.UP * 1.1)
	if whale_awake():
		_stage.sound.play("seal", 0.7, 0.7)
		_stage.notice.emit("Стеклянный кит проснулся! Он кружит в парадной галерее")
	else:
		_stage.notice.emit("Раковина поёт · %d из %d" % [heard(), SONGS])


func heard() -> int:
	var count: int = 0
	for i: int in range(SONGS):
		count += (songs >> i) & 1
	return count


func ring(at: SchoolTrigger) -> void:
	_stage.sound.play("bell", 0.9, 0.72)
	for guard: PalacePatrol in guards:
		if guard.contains(at.global_position + Vector3.UP):
			guard.distract(at.global_position)


## A spell can ring the bell from the doorway. The button chooses a bell
## ahead of the pupil, a click has to touch it.
func aim_bell(from: Vector3, ray: Vector3, assist: bool) -> SchoolTrigger:
	var best: SchoolTrigger
	var error: float = 0.95 if assist else 0.12
	for option: SchoolTrigger in bells:
		var at: Vector3 = option.global_position + Vector3.UP * 1.5
		var gap: float = at.distance_to(_walker.hero.position)
		if gap > 13:
			continue
		var miss: float = ray.angle_to(at - from)
		if miss < error and clear(_walker.hero.position, at):
			error = miss
			best = option
	return best


func _identify(star: SchoolTrigger) -> void:
	var next: int = lights
	if star.key == "whale":
		next |= 1
	elif star.key == "waltz":
		next |= 2
	if lights != next:
		lights = next
		_walker.secret_mask = access()
		_stage.sound.play("seal")
		_stage.notice.emit(star.caption + " · " + ("2/2 · Проход открыт" if lights == 3 else "1/2"))


func chasing() -> bool:
	for guard: PalacePatrol in guards:
		if guard.alert:
			return true
	return false


func _guard_hint(place: String) -> String:
	for guard: PalacePatrol in guards:
		if guard.alert:
			return "Погоня! Прячься в раковину!"
		if guard.search_time > 0:
			return "Дозор ищет тебя. Не выходи из укрытия"
		if guard.notice > 0.02 and not shelter:
			return "Тебя замечают! Скорее из луча"
		if guard.lure_time > 0:
			return "Дозор слушает колокол. Плыви!"
		var hall: String = "treasure" if guard.east else "library"
		if guard.cooldown > 0 and place == hall:
			return "Дозор проводил тебя. Попробуй ещё раз"
	return ""


## Several ways lead past the guard. Suggest them in turn.
func _tip(tips: Array[String]) -> String:
	return tips[floori(_stage.time / 6.0) % tips.size()]


func _songs_left() -> String:
	if whale_awake():
		return "Кит проснулся! Он в парадной галерее"
	return "Поющие раковины · %d из %d" % [heard(), SONGS]


func guide() -> String:
	if caught > 0:
		return "Дозор провожает тебя к выходу"
	var zone: String = _walker.paths.zone(_walker.point, access())
	var urgent: String = _guard_hint(zone)
	if urgent:
		return urgent
	if zone == "rear" and lights != 3:
		return "Вход со двора · обогни дворец"
	if zone == "gallery":
		match lights:
			3:
				return "Проход к Нерею открыт"
			2:
				return "1/2 · налево в обсерваторию"
			1:
				return "1/2 · направо в бальный зал"
		return "Зажги звёзды в обоих крыльях · 0/2"
	for gate: RoyalGate in gates:
		if gate.kind == RoyalGate.Kind.SHELL and gate.active:
			return "Раковина открывает тайный ход"
	if storey > 0:
		return _upstairs(zone)
	return _below(zone)


func _upstairs(zone: String) -> String:
	var west: bool = zone in ["west_passage", "west_balcony", "jelly_garden"]
	var ready: bool = bool(lights & (1 if west else 2))
	if zone == DepthPaths.STAIRS:
		return "Наверху парадный ярус"
	if zone.ends_with("passage") and not ready:
		return "Дозор внизу. Плыви к звёздному балкону"
	if zone.ends_with("balcony") and zone != "balcony" and not ready:
		return "Спустись к звезде в пузырьках"
	if zone in ["jelly_garden", "chart_hall"] and not ready:
		return "Тайный ход к звезде за дверью-раковиной"
	if zone == "royal_box":
		return "Королевская ложа над троном"
	return _songs_left()


func _below(zone: String) -> String:
	var done: bool = lights == 3
	var west: bool = zone in ["west", "library", "observatory"]
	var ready: bool = bool(lights & (1 if west else 2))
	if zone == DepthPaths.STAIRS:
		return "Лестница ведёт на парадный ярус"
	if zone in ["west", "east"]:
		if done:
			return "К трону через золотую решётку"
		if ready:
			return "Дозор пропускает тебя"
		if shelter:
			return "В раковине тебя не видно"
		return "Позвони в колокол" if bell else _tip(INSIDE_TIPS)
	if active and active.key in ["whale", "waltz"]:
		return active.caption + (" · 2/2 · к трону" if done else " · 1/2 · в другое крыло")
	if zone in ["observatory", "ballroom"]:
		if done:
			return "К трону через золотую решётку"
		return "Теперь в другое крыло" if ready else "Встань на звезду!"
	if active:
		return active.caption
	if zone in ["library", "treasure"]:
		if ready:
			return "К Нерею через галерею дозора" if done else "Теперь в другое крыло"
		return _tip(DOOR_TIPS)
	if zone in ["harp", "coral"]:
		return "Встань на звезду на полу"
	return ""
