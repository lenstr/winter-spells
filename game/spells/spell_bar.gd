class_name SpellBar
extends RefCounted

## The dock along the lower edge. It holds learned spells only. Animals
## open in a fan above it, and the world keeps moving meanwhile.
const KEYS: Dictionary[String, Array] = {
	"broom": ["X", "0"],
	"griffin": ["B", "N"],
	"shield": ["1", "["],
	"vision": ["2", "]"],
	"form": ["3", "\\"],
}
const DIGITS: Dictionary[StringName, String] = {&"1": "shield", &"2": "vision", &"3": "form"}
const GAP: float = 5.0
const PAD: float = 7.0

var area: Rect2
var fan: Rect2
var open: bool = false
var raised: bool = false
var slots: Array[String] = []
var picked: int = 0
var choice: int = 0
var _cells: Array[Rect2] = []


static func key_name(id: String, slot: int) -> String:
	return str(KEYS[id][slot]) if KEYS.has(id) else ""


func available(stage: Stage) -> bool:
	return not (
		stage.assembly
		or stage.finale.active
		or stage.in_dialogue()
		or stage.flight.active
		or stage.cup.playing
		or stage.cup.stands.seated
		or stage.clock.current
		or stage.errands.lake.active
		or stage.rail.seated()
		or stage.rail.visit.touring()
		or stage.depths.staged
		or stage.depths.battling
		or (stage.playroom.near_toys() and stage.traveller.form.is_empty())
		or (stage.depths.active and stage.depths.depth < 1)
	)


## In the belfry three bells take the digits and the D-pad. An animal
## cannot ring them, so it keeps the way back to the pupil's shape.
func ringing(stage: Stage) -> bool:
	if not available(stage):
		return true
	var tower: bool = stage.clock.room != null and stage.clock.room.key == "bells"
	return tower and stage.traveller.form.is_empty() and not open


func refresh(stage: Stage) -> void:
	slots.clear()
	if not available(stage):
		open = false
		return
	var book: Spellbook = stage.spells
	if not stage.depths.active:
		for id: String in Spellbook.SUMMONS:
			if id == "broom" and stage.clouds and stage.clouds.active:
				continue
			if book.knows(id) or (id == "broom" and ThicketQuest.can_fly(stage.save)):
				slots.append(id)
	for id: String in Spellbook.LESSON_CHARMS:
		if book.knows(id):
			slots.append(id)
	if book.forms():
		slots.append("form")
	# Both rewards share the book slot, including after the last lesson.
	var awarded: bool = book.knows("tailwind") or book.knows("starstep")
	if book.ahead() or (awarded and not stage.depths.active):
		slots.append("book")
	picked = clampi(picked, 0, maxi(0, slots.size() - 1))


func layout(page: GameOverlay) -> void:
	area = Rect2()
	fan = Rect2()
	_cells.clear()
	refresh(page.stage)
	if slots.is_empty():
		raised = false
		return
	var short: bool = page.short_view()
	var small: bool = page.size.x < 565
	var cell: float = 40.0 if short else 44.0 if small else 46.0 if page.compact else 54.0
	var left: float = 152.0 if page.touch_mode else 18.0
	var right: float = page.size.x - (120.0 if page.compact else 262.0)
	var need: float = _span(cell)
	# Between the stick and the wand if there is room. Otherwise one row
	# higher, still within reach of both thumbs.
	# A phone keeps one place for the jump button however many are learned.
	raised = short or need > right - left or (small and page.touch_mode)
	var bottom: float = page.size.y - (8.0 if page.size.y < 500 else 13.0)
	if raised:
		left = 4
		right = page.size.x - (52.0 if short else 4.0)
		bottom = page.size.y - (100.0 if short else 156.0)
		if need > right - left:
			cell = floorf((right - left - PAD * 2 + GAP) / slots.size() - GAP)
			need = _span(cell)
	var x: float = clampf((page.size.x - need) * 0.5, left, maxf(left, right - need))
	# In the low swim camera the hero's head sits just above the bottom
	# edge. Keep the centre clear when passing a guard or a doorway.
	if page.stage.depths.below and page.size.y < 500 and not raised:
		x = maxf(left, right - need)
	area = Rect2(roundf(x), bottom - cell - PAD * 2, need, cell + PAD * 2)
	for i: int in range(slots.size()):
		var at: Vector2 = area.position + Vector2(PAD + i * (cell + GAP), PAD)
		_cells.append(Rect2(at, Vector2(cell, cell)))
	if open:
		_unfold(page, short, small)


func _span(cell: float) -> float:
	return slots.size() * (cell + GAP) - GAP + PAD * 2


## Keep a full-size touch target even with the woodland form unlocked.
func _columns(page: GameOverlay, count: int) -> int:
	if count * (42 + GAP) - GAP + PAD * 2 > page.size.x - 12:
		return ceili(count / 2.0)
	return count


func _unfold(page: GameOverlay, short: bool, small: bool) -> void:
	var options: Array[String] = page.stage.spells.forms()
	var index: int = slots.find("form")
	if options.is_empty() or index < 0:
		open = false
		return
	choice = clampi(choice, 0, options.size() - 1)
	var columns: int = _columns(page, options.size())
	var rows: int = 1 if columns == options.size() else 2
	var width: float = 48.0 if short else 62.0 if small else 72.0
	width = minf(width, (page.size.x - 12 - PAD * 2 + GAP) / columns - GAP)
	var height: float = 54.0 if short else 72.0
	var extent: Vector2 = Vector2(
		columns * (width + GAP) - GAP + PAD * 2, rows * (height + GAP) - GAP + PAD * 2
	)
	# Beside the wand and the stick when the row is wide enough for that.
	var left: float = 6
	var right: float = page.size.x - 6
	var bottom: float = area.position.y - 11
	if not raised:
		var beside: float = 146.0 if page.touch_mode else 6.0
		if extent.x <= page.size.x - 116 - beside:
			left = beside
			right = page.size.x - 116
		else:
			bottom = minf(bottom, page.size.y - 180)
	var x: float = _cells[index].get_center().x - extent.x * 0.5
	x = clampf(x, left, maxf(left, right - extent.x))
	fan = Rect2(Vector2(x, bottom - extent.y), extent)


## Lift a neighbouring control above the dock.
func clear(rect: Rect2) -> Rect2:
	if area.has_area() and rect.intersects(area.grow(4)):
		rect.position.y = area.position.y - rect.size.y - 6
	return rect


func paint(page: GameOverlay) -> void:
	if not area.has_area():
		return
	page.reserved.append(area)
	page.frame(area, Color("10162ff0"), page.EDGE, 20, 1, 9)
	page.frame(area.grow(-3), Color.TRANSPARENT, Color("ffd07433"), 17)
	for i: int in range(slots.size()):
		_slot(page, i)
	if open:
		_paint_fan(page)
	else:
		_caption(page)


static func action_of(id: String) -> String:
	match id:
		"broom", "griffin":
			return id
		"book":
			return "spellbook"
	return "spell/" + id


func _slot(page: GameOverlay, index: int) -> void:
	var id: String = slots[index]
	var cell: Rect2 = _cells[index]
	var book: Spellbook = page.stage.spells
	var form: String = page.stage.traveller.form
	var action: String = action_of(id)
	var tint: Color = Spellbook.tint(id)
	if id == "broom" and page.save.borrowed_broom:
		tint = Color("bc70ff")
	var lit: bool = book.active(id) or (id == "form" and (open or form))
	var chosen: bool = (
		page.controls.device >= 0 and index == picked and not open and not ringing(page.stage)
	)
	var fill: Color = Color("26315a").lerp(tint, 0.42 if lit else 0.13)
	var border: Color = (
		page.GOLD if lit or chosen or page.highlighted(action) else Color(tint, 0.36)
	)
	page.frame(cell, fill, border, 14, 2 if lit or chosen else 1)
	var picture: String = Spellbook.symbol(form if id == "form" and form else id)
	page.icon(picture, cell.get_center(), cell.size.x * 0.58, tint.lerp(Color.WHITE, 0.3))
	if book.active(id):
		var width: float = (cell.size.x - 18) * book.left(id)
		page.draw_rect(Rect2(cell.position.x + 9, cell.end.y - 6, width, 2.5), tint)
	elif id == "book":
		for i: int in range(Spellbook.SKY_CHARMS.size()):
			var charm: String = Spellbook.SKY_CHARMS[i]
			if book.active(charm):
				var width: float = (cell.size.x - 14) * book.left(charm)
				var bar: Rect2 = Rect2(cell.position.x + 7, cell.end.y - 5 - i * 3, width, 2)
				page.draw_rect(bar, Spellbook.tint(charm))
	page.hit(action, cell)
	_badge(page, id, cell, chosen)


func _badge(page: GameOverlay, id: String, cell: Rect2, chosen: bool) -> void:
	var pad: bool = page.controls.device >= 0
	if (page.touch_mode and not pad) or cell.size.x < 38:
		return
	if ringing(page.stage) and id not in Spellbook.SUMMONS:
		return
	var label: String = key_name(id, page.save.player)
	if pad:
		label = {"broom": "B", "griffin": "Y"}.get(id, "")
	if label.is_empty() and not chosen:
		return
	var badge: Rect2 = Rect2(cell.position + Vector2(-3, -5), Vector2(18, 18))
	page.frame(badge, Color("14172e"), page.GOLD, 6)
	if chosen:
		# The upper arm of the D-pad casts the selected spell.
		SchoolActivity.arrow(page, badge.get_center(), Vector2.UP, 5, page.GOLD)
	else:
		page.words(badge, label, 12, page.GOLD, page.BOLD)


## The name of the spell under the cursor or chosen with the D-pad.
func _caption(page: GameOverlay) -> void:
	if page.action:
		return
	for i: int in range(slots.size()):
		var chosen: bool = page.controls.device >= 0 and i == picked
		if page.hover != action_of(slots[i]) and not (chosen and page.hover.is_empty()):
			continue
		var label: String = Spellbook.TITLES[slots[i]]
		if slots[i] == "broom" and page.save.borrowed_broom:
			label = "Метла Лады"
		if slots[i] == "form" and page.stage.traveller.form:
			label = "Вернуться"
		var width: float = (
			page.BOLD.get_string_size(label, HORIZONTAL_ALIGNMENT_LEFT, -1, 14).x + 22
		)
		var x: float = clampf(_cells[i].get_center().x - width * 0.5, 5, page.size.x - width - 5)
		var box: Rect2 = Rect2(x, area.position.y - 31, width, 25)
		page.frame(box, Color("10162fe6"), page.EDGE, 12, 1, 4)
		page.words(box, label, 14, page.PAPER, page.BOLD)
		return


func _paint_fan(page: GameOverlay) -> void:
	var options: Array[String] = page.stage.spells.forms()
	var tip: Vector2 = Vector2(_cells[slots.find("form")].get_center().x, fan.end.y + 8)
	page.reserved.append(fan)
	page.frame(fan, Color("10162ff7"), page.GOLD, 19, 1, 11)
	page.draw_colored_polygon(
		PackedVector2Array([tip, tip + Vector2(-8, -9), tip + Vector2(8, -9)]), page.GOLD
	)
	var pad: bool = page.controls.device >= 0
	var short: bool = page.short_view()
	var columns: int = _columns(page, options.size())
	var width: float = (fan.size.x - PAD * 2 + GAP) / columns - GAP
	var height: float = 54.0 if short else 72.0
	for i: int in range(options.size()):
		var id: String = options[i]
		var action: String = "form/" + id
		var at: Vector2 = fan.position + Vector2(PAD + (i % columns) * (width + GAP), PAD)
		if i >= columns:
			at += Vector2((columns * 2 - options.size()) * (width + GAP) / 2, height + GAP)
		var cell: Rect2 = Rect2(at, Vector2(width, height))
		var focus: bool = page.hover == action or (i == choice and not page.touch_mode)
		if pad:
			focus = i == choice
		var fill: Color = Color("26315a").lerp(Spellbook.tint(id), 0.36 if focus else 0.12)
		page.frame(cell, fill, page.GOLD if focus else Color("8ff0c455"), 14, 2 if focus else 1)
		var name_height: float = 16 if short else 21
		var middle: Vector2 = Vector2(
			cell.get_center().x, cell.position.y + (cell.size.y - name_height) * 0.5 + 2
		)
		page.icon(Spellbook.symbol(id), middle, 28 if short else 38, page.PAPER)
		page.words(
			Rect2(cell.position.x + 2, cell.end.y - name_height - 2, width - 4, name_height),
			Spellbook.TITLES[id],
			11 if short else 14,
			page.PAPER,
			page.BOLD
		)
		page.hit(action, cell)
		if not pad and not page.touch_mode and page.save.player == 0 and not short:
			var badge: Rect2 = Rect2(cell.position + Vector2(-3, -5), Vector2(18, 18))
			page.frame(badge, Color("14172e"), page.GOLD, 6)
			page.words(badge, str(i + 1), 12, page.GOLD, page.BOLD)


## The first press unfolds the animals. A second one folds them again. In
## an animal's shape the same button simply brings the pupil back.
func toggle_forms(player: PlayerScreen) -> void:
	if player.world.traveller.form:
		open = false
		player.world.spells.transform(player, "")
		return
	open = not open
	choice = 0


func unfold() -> void:
	open = true
	choice = 0


## True when the key belongs to the dock. Digits and the D-pad play bells
## during a trial, so the caller asks only while the dock is available.
func press(player: PlayerScreen, key: StringName) -> bool:
	refresh(player.world)
	if slots.is_empty():
		return false
	if open:
		return _choose(player, key)
	match key:
		&"spell_prev", &"spell_next":
			picked = posmod(picked + (1 if key == &"spell_next" else -1), slots.size())
			player.sound.play("pages", 0.16, 1.5)
			return true
		&"spell_cast":
			player.command(action_of(slots[picked]))
			return true
	if DIGITS.has(key):
		player.command("spell/" + DIGITS[key])
		return true
	return false


func _choose(player: PlayerScreen, key: StringName) -> bool:
	var options: Array[String] = player.world.spells.forms()
	var pad: Dictionary[StringName, bool] = player.controls.buttons
	match key:
		&"pause":
			open = false
			return true
		&"journal", &"broom":
			if pad.get(key, false):
				open = false
				return true
		&"spell_prev", &"spell_next", &"left", &"right":
			var step: int = 1 if key in [&"spell_next", &"right"] else -1
			choice = posmod(choice + step, options.size())
			# The arrow has moved the choice, not the pupil.
			player.controls.keys.erase(key)
			player.sound.play("pages", 0.16, 1.5)
			return true
		&"spell_cast", &"use":
			player.command("form/" + options[choice])
			return true
	var digit: int = String(key).to_int()
	if digit >= 1 and digit <= 9:
		# The second pupil keeps backslash to fold the fan again.
		if player.save.player == 1 and key == &"3":
			open = false
		elif digit <= options.size():
			player.command("form/" + options[digit - 1])
		return true
	return false
