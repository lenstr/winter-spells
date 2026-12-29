class_name IllustratedBook
extends SchoolActivity

## Navigation and calendars are modal on their own side of the screen.
## The page is drawn only when the selection, map or window changes.
var player: PlayerScreen
var frame_texture: TextureRect
var cover: ShaderMaterial
var tight: bool
var narrow: bool
var small: bool
var paper: Rect2
var inner: Rect2
var title_band: Rect2
var close_area: Rect2


func _init(owner: PlayerScreen) -> void:
	player = owner
	quiet = true
	frame_texture = TextureRect.new()
	frame_texture.name = "Cover"
	frame_texture.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	frame_texture.mouse_filter = Control.MOUSE_FILTER_IGNORE
	frame_texture.show_behind_parent = true
	frame_texture.texture = player.viewport.get_texture()
	cover = ShaderMaterial.new()
	cover.shader = preload("res://game/shaders/book.gdshader")
	frame_texture.material = cover
	player.menu.add_child(frame_texture)
	frame_texture.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)


func finish() -> void:
	if is_instance_valid(frame_texture):
		frame_texture.hide()
		frame_texture.queue_free()


func advance(_page: SchoolMenu, _delta: float) -> void:
	pass


func layout(page: SchoolMenu, desired: Vector2, category: String = "") -> void:
	tight = page.size.y < 469
	narrow = page.size.x < 561
	small = tight or narrow or page.size.x < 740
	var margin: float = 5 if tight or narrow else 16
	var extent: Vector2 = desired.min(page.size - Vector2.ONE * margin * 2.0)
	paper = Rect2(((page.size - extent) / 2).round(), extent)
	var radius: float = 13 if tight or narrow else 19
	cover.set_shader_parameter("texel", Vector2.ONE / page.size)
	var half: Vector2 = paper.size * 0.5
	var mid: Vector2 = paper.get_center()
	cover.set_shader_parameter("paper", Vector4(mid.x, mid.y, half.x, half.y))
	cover.set_shader_parameter("edge_radius", radius)
	page.frame(paper, Color.TRANSPARENT, Color("d4a2668e"), radius)
	stitch(page, paper.grow(-6), 0.23)
	var padding: float = 10 if tight or narrow else 21
	var heading: float = 41 if tight else 61 if narrow else 78
	var extra: float = clampf((paper.size.y - 472) * 0.28, 0, 29) if not narrow and category else 0
	if not category.is_empty():
		heading += (15 if tight else 19) + extra
	inner = paper.grow_individual(-padding, -heading, -padding, -padding)
	page.page_rect = paper
	var side: float = 34 if tight else 38
	close_area = Rect2(paper.end.x - side - 6, paper.position.y + 5, side, side)
	var wide: float = paper.size.x - 2 * (side + 5)
	var height: float = 31 if tight else 38 if narrow else 44
	title_band = Rect2(
		mid.x - wide * 0.5,
		paper.position.y + extra * 0.47 + (4 if tight else 16 if narrow else 25),
		wide,
		height
	)
	if not tight:
		var top: Vector2 = Vector2(mid.x, paper.position.y + extra * 0.47 + (12 if narrow else 19))
		for sign_value: float in [-1, 1]:
			page.draw_line(
				top + Vector2(sign_value * 12, 0),
				top + Vector2(sign_value * 52, 0),
				Color("ebb97177"),
				1
			)
		badge(page, top, 4.0 if narrow else 5.0, page.GOLD)
	page.words(
		title_band, page.title, 23 if tight else 28 if narrow else 34, page.PAPER, page.DISPLAY
	)
	if category:
		var subtitle: Rect2 = Rect2(title_band.position.x, title_band.end.y - 3, wide, 19)
		page.words(subtitle, category, 13 if tight else 16, page.GOLD, page.BOLD)
	if page.highlighted("back"):
		page.draw_circle(close_area.get_center(), side * 0.45, Color("ffd98634"))
		page.draw_arc(close_area.get_center(), side * 0.45, 0, TAU, 32, page.GOLD, 1, true)
	page.icon("cross", close_area.get_center(), 16 if tight else 19, page.PAPER)
	page.hit("back", close_area)


static func texture(page: SpellPage, art: Texture2D, area: Rect2, mirror: bool = false) -> void:
	var size: Vector2 = art.get_size()
	var factor: float = minf(area.size.x / size.x, area.size.y / size.y)
	var rect: Rect2 = Rect2(area.get_center() - size * factor * 0.5, size * factor)
	if mirror:
		rect.size.x = -rect.size.x
	page.draw_texture_rect(art, rect, false)


static func pinpoint(page: SpellPage, at: Vector2, yaw: float, radius: float) -> void:
	page.draw_set_transform(at, -yaw, Vector2.ONE * radius)
	var head: PackedVector2Array = PackedVector2Array(
		[Vector2(0, -1), Vector2(0.75, 0.65), Vector2(0, 0.32), Vector2(-0.75, 0.65)]
	)
	page.draw_colored_polygon(head, Color("ffb747"))
	head.append(head[0])
	page.draw_polyline(head, Color("fff4bf"), 0.084, true)
	page.draw_set_transform(Vector2.ZERO)


static func painting_at(
	page: SpellPage, art: Texture2D, area: Rect2, top_only: bool = false, tint: Color = Color.WHITE
) -> void:
	var radius: float = minf(13.0, minf(area.size.x, area.size.y) * 0.4)
	var inset: Rect2 = area.grow(-radius)
	var corners: PackedVector2Array = PackedVector2Array(
		[
			inset.position,
			Vector2(inset.end.x, inset.position.y),
			inset.end,
			Vector2(inset.position.x, inset.end.y)
		]
	)
	var crop: Vector2 = Vector2.ONE
	if top_only:
		var ratio: Vector2 = area.size / art.get_size()
		crop = ratio / maxf(ratio.x, ratio.y)
	var polygon: PackedVector2Array = []
	var texcoords: PackedVector2Array = []
	for i: int in range(4):
		if top_only and i >= 2:
			polygon.append(Vector2(area.end.x if i == 2 else area.position.x, area.end.y))
			continue
		for j: int in range(8):
			var angle: float = (float(i) + float(j) / 7.0 - 2.0) * PI * 0.5
			polygon.append(corners[i] + Vector2.from_angle(angle) * radius)
	for at: Vector2 in polygon:
		texcoords.append((at - area.get_center()) * crop / area.size + Vector2.ONE * 0.5)
	page.draw_colored_polygon(polygon, tint, texcoords, art)


static func stitch(page: SpellPage, rect: Rect2, amount: float) -> void:
	var color: Color = Color("f1c987", amount)
	var span: float = 9
	for y: float in [rect.position.y, rect.end.y]:
		page.draw_dashed_line(
			Vector2(rect.position.x + span, y), Vector2(rect.end.x - span, y), color, 1, 3
		)
	for x: float in [rect.position.x, rect.end.x]:
		page.draw_dashed_line(
			Vector2(x, rect.position.y + span), Vector2(x, rect.end.y - span), color, 1, 3
		)
