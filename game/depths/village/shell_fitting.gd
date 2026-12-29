class_name ShellFitting
extends VillageDeed

## Proshka tries on whatever the hero brings. Each wrong shell has a fault
## that can be seen beforehand, and he explains it without any penalty.
const WISHES: String = (
	"Чайник тесноват, и крышка всё время съезжает. Мне бы раковину! "
	+ "Чтобы ниоткуда не дуло, обе клешни пролезали и море внутри шумело."
)
const TRYING: float = 3.4

var _near: ShellStand
var _tried: ShellStand
var _trial: float = 0
var _said: Array[String] = []


func setup() -> void:
	key = "shell"
	title = "Раковина для Прошки"
	host = VillageResident.Villager.PROSHKA
	if done:
		for stand: ShellStand in life.stands:
			if stand.suitable:
				_dress(stand)


func _owner() -> VillageResident:
	return life.who(host)


func _dress(stand: ShellStand) -> void:
	var crab: VillageResident = _owner()
	if not crab:
		return
	var body: SeaFigure = crab.figure
	if stand:
		body.wear(ArtPack.get_pack("village").make(stand.shell), stand.fit)
	else:
		body.wear(null, Transform3D.IDENTITY)
	for other: ShellStand in life.stands:
		other.offer.visible = other != stand


func greeting() -> String:
	if active and _trial > 0:
		return "Погоди, погоди, я верчусь перед зеркалом!"
	if active:
		return "На подставках четыре раковины. Обойди каждую и рассмотри. Я верю твоим глазам, свои у меня на стебельках качаются."
	if done:
		return "Тс-с, слышишь? Море внутри шумит! Теперь я сплю как рак на перине."
	return WISHES


func offer(menu: SchoolMenu, resident: WaterResident) -> void:
	if resident != _owner() or done or _trial > 0:
		return
	if active:
		menu.add("reef-v/shell/wish", "Напомни, какая нужна", "conversation", "", true)
	else:
		menu.add("reef-v/shell/start", "Давай подберём!", "shell", "", true)


func command(player: PlayerScreen, verb: String, _value: String) -> void:
	match verb:
		"start":
			if done:
				return
			begin()
			life.speak(
				player,
				life.dive.speaker,
				"Ура! Раковины на подставках. Посмотри со всех сторон и покажи ту, что подойдёт."
			)
		"wish":
			life.speak(
				player, life.dive.speaker, "Чтобы не дуло. Чтобы вошли обе клешни. И чтобы море шумело!"
			)


func advance(delta: float, busy: bool) -> void:
	_near = null
	for stand: ShellStand in life.stands:
		if not stand.is_visible_in_tree():
			return
		var close: bool = gap(stand.global_position) < 1.45
		stand.spin(delta, close)
		if active and close and not busy and _trial <= 0 and stand.offer.visible:
			_near = stand
	if _trial <= 0:
		return
	_trial -= delta
	var crab: VillageResident = _owner()
	# Turn to the show, unless the player prefers to look elsewhere.
	var walker: Traveller = stage.traveller
	if not busy and walker.controls.look().length() < 0.1 and TRYING - _trial < 1.6:
		var toward: Vector3 = crab.position_now() - hero()
		# Slightly to the side, or the hat would hide the small crab.
		var bearing: float = atan2(-toward.x, -toward.z) + 0.45
		walker.yaw = lerp_angle(walker.yaw, bearing, 1 - exp(-delta * 4))
	crab.figure.wave = maxf(crab.figure.wave, 0.7 * absf(sin(_trial * 5)))
	if _trial <= 0:
		_judge()


func hint() -> String:
	return "Примерить · " + _near.call_name if _near else ""


func use(_player: PlayerScreen) -> bool:
	if not _near:
		return false
	_tried = _near
	_trial = TRYING
	_dress(_tried)
	stage.sound.play("lift", 0.42, 1.2)
	stage.effects.burst(_owner().aim(), Color("ffd9b8"), 26, 1.0, 0.8)
	stage.notice.emit("Прошка примеряет · " + _tried.call_name)
	return true


func _judge() -> void:
	if _tried.suitable:
		complete("В самый раз! Прошка дома.")
		return
	stage.sound.play("wand", 0.4, 0.62)
	stage.notice.emit("«" + _tried.verdict + "»")
	if _tried.shell not in _said:
		_said.append(_tried.shell)
	_dress(null)


func guide() -> String:
	return "Раковина для Прошки · осмотри подставки"


func rest() -> void:
	if _trial > 0:
		_trial = 0
		if _tried and not _tried.suitable:
			_dress(null)
		elif _tried:
			complete("В самый раз! Прошка дома.")
