class_name BunBaking
extends CraftBench

## Three friends, three crusts. The colour is the timer, and a bun taken
## out too early simply goes back in.
const BUNS: Array[Texture2D] = [
	preload("res://assets/crests/pastry0.svg"),
	preload("res://assets/crests/pastry1.svg"),
	preload("res://assets/crests/pastry2.svg")
]
const OWNERS: Array[String] = ["Соне", "Эмме", "Тебе"]
const CRUSTS: Array[String] = ["светлая", "золотая", "карамельная"]
var practice: bool = false
var oven: BunOven
var ready: Array[bool] = [false, false, false]
var _band: bool = false
var _slide: float = 0
var _smoke: float = 0


func _init(player: PlayerScreen, again: bool = false) -> void:
	super(player, "Булочки для друзей", player.world.friends.bakery.tray, Vector2(2.3, 1.75))
	practice = again
	focus = Vector3(0, 0.34, 0)
	distance = 2.6
	tilt = 0.2
	if not again:
		for i: int in range(3):
			ready[i] = bakery.done("bun%d" % i)
	bakery.serve(ready)
	_pick()
	menu.reset_focus("oven")


func _pick() -> void:
	oven = null
	for i: int in range(3):
		if not ready[i]:
			oven = BunOven.new(i)
			said = (
				"%s нравится %s корочка. Поставь булочку в печь!"
				% [["Соне", "Эмме", "Тебе"][i], CRUSTS[i]]
			)
			return
	won = true
	said = "Три булочки готовы!"
	menu.reset_focus("bench-done")


func act(_player: PlayerScreen, key: String) -> bool:
	if key != "oven":
		return false
	if won or not oven:
		return true
	if not oven.baking:
		oven.shut()
		said = "Смотри на корочку. Когда станет как на образце — доставай!"
		stage.sound.play("kindle", 0.5)
		return true
	_judge(oven.pull())
	return true


func press(player: PlayerScreen, action: StringName, down: bool) -> bool:
	# A steady finger on the button matters here, whatever is focused.
	if down and not won and action in [&"jump", &"use"]:
		return act(player, menu.focused if menu.focused in ["back", "bench-hint"] else "oven")
	return super.press(player, action, down)


func _judge(outcome: BunOven.Outcome) -> void:
	# The first try is by eye. A miss brings out the marked scale.
	_band = outcome != BunOven.Outcome.READY
	match outcome:
		BunOven.Outcome.READY:
			ready[oven.bun] = true
			stage.sound.play("star", 0.72, 0.94 + 0.13 * oven.bun)
			stage.effects.burst(
				board.to_global(Vector3(0, 0.3, 0.1)), Conjuring.AMBER, 60, 1.2, 0.9
			)
			if not practice:
				bakery.finish("bun%d" % oven.bun)
			_pick()
			if won:
				stage.sound.play("seal")
				stage.effects.burst(
					board.to_global(Vector3(0, 0.5, -0.3)), Conjuring.AMBER, 90, 1.6, 1.2
				)
		BunOven.Outcome.PALE:
			said = "Ещё бледная! Верни её в печь."
			stage.sound.play("pop", 0.5, 0.9)
		BunOven.Outcome.DARK:
			said = "Слишком румяная: здесь нужна %s. Тесто ещё есть!" % CRUSTS[oven.bun]
			stage.sound.play("oops", 0.55)
			_smoke = 1
			oven.fresh()
		BunOven.Outcome.BURNT:
			said = "Ой, уголёк! Слепим новую и попробуем ещё раз."
			stage.sound.play("oops", 0.6, 0.86)
			_smoke = 2
			oven.fresh()


func advise() -> void:
	_band = true
	said = "Каёмка на шкале показывает, когда доставать: %s." % CRUSTS[oven.bun]
	stage.sound.play("star", 0.5, 1.2)


func leave(player: PlayerScreen) -> void:
	if not practice:
		super.leave(player)


func work(delta: float) -> void:
	_smoke = maxf(0, _smoke - delta)
	if not oven:
		bakery.pose_buns(ready, -1, 0, 0)
		return
	if oven.advance(delta):
		_judge(oven.pull())
	_slide = move_toward(_slide, 1 if oven.baking else 0, delta * 2.6)
	bakery.pose_buns(ready, oven.bun, smoothstep(0, 1, _slide), oven.brown)
	if _smoke > 0 and randf() < delta * 24:
		stage.effects.burst(
			board.to_global(Vector3(0, 0.4, -0.2)), Color("6c6480"), 3, 0.5, 1.0, 1.4
		)


## The same crust colours tint the dough, the sample and the scale.
static func crust(brown: float) -> Color:
	var colors: Array[Color] = [
		Color("fff4dc"), Color("ffe2a4"), Color("f8a836"), Color("bf6120"), Color("35190f")
	]
	var at: float = clampf(brown, 0, 0.999) * 4
	var index: int = int(at)
	return colors[index].lerp(colors[index + 1], at - index)


## The brightness of the crust on screen, the counterpart of dough.gdshader.
static func swatch(brown: float) -> Color:
	return (crust(brown).srgb_to_linear() * Color(0.72, 0.72, 0.72)).linear_to_srgb()


func content(page: SchoolMenu, rect: Rect2, short: bool) -> void:
	var third: float = rect.size.x / 3
	var tall: float = 66 if short else 92
	for i: int in range(3):
		var plate: Rect2 = Rect2(rect.position + Vector2(third * i, 0), Vector2(third - 6, tall))
		var current: bool = oven != null and oven.bun == i
		var edge: Color = page.MINT if ready[i] else page.GOLD if current else page.EDGE
		var fill: Color = Color("3a2a44") if current else Color("222b4a")
		page.frame(plate, fill, edge, 12, 2 if current else 1)
		var goal: Color = swatch(BunOven.GOALS[i])
		var at: Vector2 = plate.position + Vector2(plate.size.x * 0.5, 22 if short else 32)
		page.draw_circle(at, 15 if short else 22, goal)
		page.draw_arc(at, 15 if short else 22, 0, TAU, 40, Color("fff3d3a0"), 1.2, true)
		if ready[i]:
			page.icon("done", at, 19 if short else 26, Color("235b40"))
		var low: float = plate.end.y - (26 if short else 34)
		var line: Rect2 = Rect2(plate.position.x + 2, low, third - 10, 14)
		page.words(line, OWNERS[i], 13 if short else 15, page.PAPER, page.BOLD)
		line.position.y += 12 if short else 15
		page.words(line, CRUSTS[i], 11 if short else 12, page.GOLD)
	var y: float = rect.position.y + tall + (8 if short else 14)
	if oven:
		_scale(page, Rect2(rect.position.x + 2, y, rect.size.x - 4, 14 if short else 18))
		y += 24 if short else 32
	say(page, rect, y, short)


func _scale(page: SchoolMenu, rect: Rect2) -> void:
	for i: int in range(28):
		var piece: Rect2 = Rect2(
			rect.position + Vector2(rect.size.x * i / 28, 0),
			Vector2(rect.size.x / 28 + 1, rect.size.y)
		)
		page.draw_rect(piece, swatch(i / 28.0))
	page.draw_rect(rect, page.EDGE, false, 1)
	if _band:
		var goal: float = BunOven.GOALS[oven.bun]
		var band: Rect2 = Rect2(
			rect.position + Vector2(rect.size.x * (goal - BunOven.MARGIN), -3),
			Vector2(rect.size.x * BunOven.MARGIN * 2, rect.size.y + 6)
		)
		page.frame(band, Color.TRANSPARENT, page.MINT, 6, 3)
	var x: float = rect.position.x + rect.size.x * oven.brown
	page.draw_line(Vector2(x, rect.position.y - 5), Vector2(x, rect.end.y + 5), page.INK, 6)
	page.draw_line(Vector2(x, rect.position.y - 5), Vector2(x, rect.end.y + 5), page.PAPER, 3)


func controls(page: SchoolMenu, rect: Rect2) -> void:
	var small: float = 50
	var main: Rect2 = rect.grow_individual(0, 0, -small - 6, 0)
	var baking: bool = oven != null and oven.baking
	page.button("oven", main, "Достать!" if baking else "В печь", true, "fire", 18)
	page.button(
		"bench-hint", Rect2(main.end.x + 6, rect.position.y, small, rect.size.y), "", false, "bulb"
	)
