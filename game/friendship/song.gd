class_name SongChapter
extends FriendChapter

## Sonya only trusts someone who can play the secret song on the belfry.
const FORGIVE: float = 1.7
const KEYS: Array[String] = ["1", "2", "3"]
const PARTNER_KEYS: Array[String] = ["[", "]", "\\"]
const PAD: Array[Vector2] = [Vector2.UP, Vector2.LEFT, Vector2.RIGHT]
var melody: FriendMelody = FriendMelody.new()
var _stumble: float = 0
var _applause: float = 0
var _glow: PackedFloat32Array = [0.0, 0.0, 0.0]


func step() -> String:
	if not done("asked"):
		return "asked"
	return "trail" if done("song") else "song"


func playing() -> bool:
	return save.friendship == "sonya" and step() == "song" and _here() and not world.clock.current


func _here() -> bool:
	return world.clock.room != null and world.clock.room.key == "bells"


func listen() -> void:
	melody.reset()
	world.notice.emit("Соня слушает. Сыграй песенку на колоколах!")


## Every free stroke of a bell comes here from the lunar clock.
func rang(bell: int) -> void:
	if not playing():
		return
	_glow[bell] = 1
	match melody.strike(bell):
		FriendMelody.Outcome.WRONG:
			_stumble = FORGIVE
			world.sound.play("wand", 0.45, 0.79)
			var lines: Array = FriendshipStory.TEXT.song.wrong
			world.notice.emit(str(lines[melody.broken]))
		FriendMelody.Outcome.DONE:
			finish("song")
			_applause = 1.35
			world.sound.play("seal")
			world.effects.celebrate(world.traveller.hero.position)
			world.notice.emit(str(FriendshipStory.TEXT.song.done))


func advance(delta: float) -> void:
	_stumble = maxf(0, _stumble - delta)
	for i: int in range(3):
		_glow[i] = maxf(0, _glow[i] - delta * 2.4)
	if not _here():
		melody.reset()
	if _applause <= 0:
		return
	_applause -= delta
	if _applause <= 0 and save.friendship == "sonya":
		story.called.emit(FriendshipStory.SONYA)


func paint(page: GameOverlay) -> void:
	if not playing():
		return
	_keys(page)
	var lines: Array = FriendshipStory.TEXT.song.lines
	var tight: bool = page.size.x < 565 or page.size.y < 505
	var rect: Rect2 = card(page, Vector2(302, 82) if tight else Vector2(302, 160))
	var shake: float = sin(_stumble * 34) * 4 * _stumble / FORGIVE
	var row: Rect2 = Rect2(
		rect.position + Vector2(14, 10), Vector2(rect.size.x - 28, 21 if tight else 22)
	)
	if tight:
		page.words(row, str(lines[melody.line()]), 15, page.GOLD, page.BOLD)
	else:
		for i: int in range(lines.size()):
			var now: bool = i == melody.line()
			var tint: Color = page.GOLD if now else Color(page.PAPER, 0.75)
			page.words(
				row,
				str(lines[i]),
				15,
				tint,
				page.BOLD if now else page.TEXT,
				HORIZONTAL_ALIGNMENT_LEFT
			)
			row.position.y += 23
	var spread: float = minf(47, (rect.size.x - 24) / 5)
	for i: int in range(FriendMelody.SONG.size()):
		var at: Vector2 = Vector2(rect.get_center().x + (i - 2) * spread + shake, rect.end.y - 26)
		var heard: bool = i < melody.place
		var bell: int = FriendMelody.SONG[i]
		var color: Color = ClockPanel.COLORS[bell] if heard else page.EDGE
		if _stumble > 0:
			color = Color("ff8d77")
		page.draw_circle(at, 17, Color(color, 0.24 if heard else 0.08))
		page.draw_arc(
			at, 17, 0, TAU, 32, color, 2.0 if i == melody.place or heard else 1.0, true
		)
		if heard:
			page.icon(ClockPanel.SYMBOLS[bell], at, 21, color)
		elif i == melody.place:
			page.words(Rect2(at - Vector2(16, 16), Vector2(32, 32)), "?", 19, page.GOLD, page.BOLD)


func _keys(page: GameOverlay) -> void:
	var cell: float = 62
	var top: float = page.prompt_top() - 60
	for i: int in range(3):
		var area: Rect2 = Rect2(page.size.x * 0.5 + (i - 1.5) * cell + 4, top, cell - 8, 50)
		var tint: Color = ClockPanel.COLORS[i]
		var lit: bool = _glow[i] > 0.4
		page.frame(area, tint if lit else page.INK, tint, 14, 2 if lit else 1, 7)
		var ink: Color = page.INK if lit else tint
		var label: Color = page.INK if lit else page.PAPER
		var foot: Vector2 = Vector2(area.get_center().x, area.end.y - 10)
		page.hit("note/%d" % i, area)
		# Each player reads the binding of the device in their own hands.
		if page.controls.device >= 0:
			SchoolActivity.arrow(page, foot, PAD[i], 6, label)
		elif page.touch_mode:
			page.icon(ClockPanel.SYMBOLS[i], area.get_center(), 30, ink)
			continue
		else:
			var binding: String = PARTNER_KEYS[i] if save.player else KEYS[i]
			page.words(Rect2(foot - Vector2(20, 8), Vector2(40, 16)), binding, 13, label, page.BOLD)
		page.icon(ClockPanel.SYMBOLS[i], area.get_center() - Vector2(0, 6), 24, ink)
