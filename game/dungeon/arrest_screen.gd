class_name ArrestScreen
extends RefCounted

## Frame, subtitles and blackout of the king's scene. Everything is drawn in
## the view of one player, so the other half of a split screen stays open.


static func draw(page: GameOverlay, arrest: RoyalArrest) -> void:
	var band: float = roundf(page.size.y * 0.082 * arrest.bars)
	var night: Color = Color("05070f")
	page.draw_rect(Rect2(0, 0, page.size.x, band), night)
	page.draw_rect(Rect2(0, page.size.y - band, page.size.x, band), night)
	var line: String = arrest.subtitle()
	if line:
		if arrest.cue.beat == CameraCue.Beat.PEARL:
			_snap(page, line, arrest.elapsed - RoyalArrest.CRACK, band)
		else:
			_speech(page, arrest.cue.speaker, line)
	if arrest.shade > 0:
		page.draw_rect(Rect2(Vector2.ZERO, page.size), Color(0, 0, 0, arrest.shade))
	# The touch area remains active in the dark, only its picture fades.
	var small: bool = page.short_view()
	var corner: Rect2 = Rect2(page.size.x - (47 if small else 58), 7 if small else 12, 44, 44)
	if small:
		corner.size = Vector2(40, 40)
	var clear: float = 1 - arrest.shade
	if clear > 0.02:
		var edge: Color = page.GOLD if page.highlighted("pause") else page.EDGE
		page.frame(corner, Color(0.09, 0.11, 0.21, 0.74 * clear), Color(edge, edge.a * clear), 14)
		page.icon("pause", corner.get_center(), 21, Color(page.PAPER, clear))
	page.hit("pause", corner.grow(4))


## The text rests on the lower band, leaving the faces open.
static func _speech(page: GameOverlay, speaker: String, line: String) -> void:
	var phone: bool = page.size.x < 565 or page.size.y < 430
	var point: int = 18 if phone else 24
	var room: float = minf(page.size.x - 28, 1000) - 36
	var text: Vector2 = page.BOLD.get_multiline_string_size(
		line, HORIZONTAL_ALIGNMENT_CENTER, room, point
	)
	var caption: float = 0.0 if speaker.is_empty() else 25.0
	var span: Vector2 = Vector2(maxf(text.x, 120) + 36, text.y + caption + 21)
	var base: float = page.size.y - (10 if phone else 14)
	var plate: Rect2 = Rect2(Vector2((page.size.x - span.x) * 0.5, base - span.y).round(), span)
	page.frame(plate, Color("0b1126d9"), Color("e6ad7166"), 16, 1, 6)
	if caption > 0:
		page.words(
			Rect2(plate.position + Vector2(0, 7), Vector2(span.x, 24)),
			speaker,
			16 if phone else 18,
			page.GOLD,
			page.DISPLAY
		)
	page.lines(
		Rect2(plate.position + Vector2(18, caption + 9), Vector2(span.x - 36, text.y)),
		line,
		point,
		page.PAPER,
		page.BOLD,
		HORIZONTAL_ALIGNMENT_CENTER
	)


## The crack is also readable with the sound turned off.
static func _snap(page: GameOverlay, line: String, age: float, band: float) -> void:
	var pop: float = 1 + 0.36 * exp(-age * 9) * cos(age * 19)
	var point: float = minf(62, page.size.x * 0.13) * pop
	var height: float = point * 1.5
	var area: Rect2 = Rect2(0, page.size.y * 0.79 - band - height * 0.5, page.size.x, height)
	var alpha: float = smoothstep(0, 0.05, age)
	page.words(
		area, line, point, Color(page.GOLD, alpha), page.DISPLAY, HORIZONTAL_ALIGNMENT_CENTER, true
	)
