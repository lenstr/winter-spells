class_name SatchelPage
extends SchoolActivity


class Contents:
	extends SpellPage
	var bag: Belongings
	var across: int = 1
	var spacing: float = 74

	func _ready() -> void:
		mouse_filter = Control.MOUSE_FILTER_IGNORE
		clip_contents = true

	func fit(area: Rect2, offset: float) -> float:
		position = area.position
		size = area.size
		across = 2 if size.x >= 553 else 1
		spacing = 64 if size.y < 230 and bag.items.size() > 4 else 74
		var rows: int = ceili(float(bag.items.size()) / across)
		var total: float = maxf(0, rows * spacing - 7 - size.y)
		scroll = clampf(offset, 0, total)
		queue_redraw()
		return total

	func _draw() -> void:
		var step: float = (size.x + 10) / across
		for i: int in range(bag.items.size()):
			var x: float = (i % across) * step
			var y: float = floorf(float(i) / across) * spacing - scroll
			if y + spacing < 0 or y > size.y:
				continue
			var item: Belongings.Item = bag.items[i]
			var box: Rect2 = Rect2(x, y, step - 10, spacing - 7)
			var centre: Vector2 = box.position + Vector2(33, box.size.y * 0.5)
			var accent: Color = Color("2d665d") if item.award else Color("53445a")
			var fill: Color = Color("1a3943") if item.award else Color("252f50")
			frame(box, fill, accent, 12)
			draw_circle(centre, 21, Color("141c38"))
			draw_arc(centre, 20.5, 0, TAU, 32, Color("d4ae748c"), 1.1, true)
			Belongings.draw_icon(self, item.icon, centre, 28)
			var label: Rect2 = Rect2(box.position.x + 65, centre.y - 24, box.size.x - 72, 25)
			words(label, item.title, 17, PAPER, BOLD, HORIZONTAL_ALIGNMENT_LEFT)
			label.position.y += 23
			words(
				label,
				item.detail,
				14,
				MINT if item.award else Color("dfd0c1"),
				TEXT,
				HORIZONTAL_ALIGNMENT_LEFT
			)


var bag: Belongings = Belongings.new()
var content: Contents
var _save: Progress


func _init(player: PlayerScreen) -> void:
	quiet = true
	_save = player.save
	bag.refresh(_save)
	player.controls.clear()
	player.menu.open("inventory", "Инвентарь", _save.hero_name())
	player.menu.activity = self
	player.menu.reset_focus("pin")
	content = Contents.new()
	content.bag = bag
	player.menu.add_child(content)


func choose(player: PlayerScreen, key: String) -> bool:
	if key != "pin":
		return false
	var shown: bool = _save.tray.x >= 0
	_save.tray = -Vector2.ONE if shown else Vector2(0 if _save.player else 1, 0)
	player.context.ledger.store()
	player.menu.focus_action("pin")
	return true


func advance(_page: SchoolMenu, _delta: float) -> void:
	pass


func press(player: PlayerScreen, action: StringName, down: bool) -> bool:
	if not down or action not in [&"up", &"down"]:
		return false
	var menu: SchoolMenu = player.menu
	if action == &"down" and menu.scroll < menu.max_scroll:
		menu.scroll_by(content.spacing)
		return true
	if action == &"up" and menu.scroll > 0:
		menu.scroll_by(-content.spacing)
		return true
	return false


func finish() -> void:
	if is_instance_valid(content):
		content.hide()
		content.queue_free()


func paint(page: SchoolMenu) -> void:
	var wide: bool = page.size.x >= 650 and bag.items.size() > 1
	var rows: int = ceili(bag.items.size() / (2.0 if wide else 1.0))
	var desired: float = minf(696, rows * 74 + 293)
	var width: float = 766 if wide else 515
	page.subtitle = page.shorten(
		_save.hero_name().to_upper(), page.BOLD, 13, minf(width, page.size.x) - 132
	)
	var box: Rect2 = sheet(page, Vector2(width, desired))
	var short: bool = box.size.y < 348
	var narrow: bool = box.size.x < 449
	var pinned: bool = _save.tray.x >= 0
	var line: Rect2 = Rect2(box.position, Vector2(box.size.x, 42 if short else 48))
	var focus: bool = page.highlighted("pin")
	page.frame(
		line,
		Color("38344d") if focus else Color("202a48"),
		page.GOLD if focus else page.EDGE,
		12,
		2 if focus else 1
	)
	var centre: Vector2 = line.position + Vector2(23, line.size.y * 0.5)
	var slot: Rect2 = Rect2(centre - Vector2.ONE * 11, Vector2.ONE * 22)
	page.frame(slot, page.GOLD if pinned else page.DARK, page.GOLD, 6)
	if pinned:
		page.icon("done", centre, 17, page.DARK)
	page.words(
		line.grow_individual(-45, 0, -8, 0),
		"Показывать инвентарь на экране",
		14 if narrow else 17,
		page.PAPER,
		page.BOLD,
		HORIZONTAL_ALIGNMENT_LEFT
	)
	page.hit("pin", line)
	var y: float = line.end.y + 8
	if not short:
		var tip: String = "Закрой окно и перетащи панель с предметами в удобное место."
		var note: Rect2 = Rect2(box.position.x + 5, y, box.size.x - 10, 49)
		y += (
			page.lines(
				note,
				tip,
				13 if narrow else 15,
				Color("d9cbd2"),
				page.TEXT,
				HORIZONTAL_ALIGNMENT_CENTER
			)
			+ 12
		)
	var cta: Rect2 = Rect2(
		box.position.x, box.end.y - (39 if short else 46), box.size.x, 39 if short else 46
	)
	page.button("journal", cta, "Дневник заданий", false, "journal", 16, page.BOLD)
	var area: Rect2 = Rect2(box.position.x, y, box.size.x - 10, maxf(60, cta.position.y - y - 12))
	page.max_scroll = content.fit(area, page.scroll)
	page.scroll = content.scroll
	if page.max_scroll > 0:
		var track: Rect2 = Rect2(area.end.x + 5, y, 4, area.size.y)
		var thumb: float = maxf(25, track.size.y * track.size.y / (track.size.y + page.max_scroll))
		var slide: float = (track.size.y - thumb) * page.scroll / page.max_scroll
		page.frame(track, Color("404461"), Color.TRANSPARENT, 2)
		page.frame(
			Rect2(track.position + Vector2(0, slide), Vector2(4, thumb)),
			page.GOLD,
			Color.TRANSPARENT,
			2
		)
