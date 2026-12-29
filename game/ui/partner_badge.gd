class_name PartnerBadge
extends RefCounted

## Keep the name out of the faces and away from touch targets. Attach
## the label to the actual posed head, even while swimming or riding.
var text: String = ""
var rect: Rect2
var own_face: Rect2
var partner_face: Rect2


func clear() -> void:
	text = ""
	rect = Rect2()


func _face(page: GameOverlay, head: Vector3, hat: bool) -> Rect2:
	var centre: Vector2 = page.stage.project(head, page.size)
	if not centre.is_finite():
		return Rect2()
	var side: Vector3 = page.stage.camera.global_basis.x
	var edge: Vector2 = page.stage.project(head + side * 0.47, page.size)
	var radius: float = maxf(8, edge.distance_to(centre))
	var top: float = radius * (2.12 if hat else 1.38)
	return Rect2(centre - Vector2(radius, top), Vector2(2 * radius, top + radius))


func _free(page: GameOverlay, candidate: Rect2, toast: Rect2) -> bool:
	if not Rect2(Vector2(4, 4), page.size - Vector2(8, 8)).encloses(candidate):
		return false
	if candidate.intersects(own_face) or candidate.intersects(partner_face):
		return false
	if toast.intersects(candidate) or page.reef_info.intersects(candidate):
		return false
	return page.marker_free(candidate)


func _position(page: GameOverlay, toast: Rect2, span: Vector2) -> Rect2:
	var point: Vector2 = partner_face.get_center()
	var x: float = clampf(point.x - span.x * 0.5, 6, page.size.x - span.x - 6)
	var y: float = partner_face.position.y - span.y - 3
	var proposal: Rect2 = Rect2(Vector2(x, y).round(), span)
	if _free(page, proposal, toast):
		return proposal
	for move: Vector2 in [Vector2(0, -12), Vector2(-13, -3), Vector2(13, -3), Vector2(0, -24)]:
		var shifted: Rect2 = Rect2(proposal.position + move, span)
		if _free(page, shifted, toast):
			return shifted
	# On the far side of the player's hat there may be room a little higher.
	if proposal.intersects(own_face):
		proposal.position.y = roundf(own_face.position.y - span.y - 3)
		if _free(page, proposal, toast):
			return proposal
	var side: float = 1 if point.x < page.size.x * 0.5 else -1
	for signum: float in [side, -side]:
		var offset: float = (partner_face.size.x + span.x) * 0.5 + 5
		proposal.position = (
			Vector2(point.x + signum * offset - span.x * 0.5, point.y - span.y * 0.82).round()
		)
		if _free(page, proposal, toast):
			return proposal
	return Rect2()


func paint(page: GameOverlay, toast: Rect2) -> void:
	var scene: Stage = page.stage
	var actor: SchoolActor = scene.partner
	if not actor or not actor.is_visible_in_tree() or not actor.rig:
		return
	var head: Vector3 = actor.joint(&"head", Vector3.UP * 0.12)
	if not Rect2(Vector2.ZERO, page.size).has_point(scene.project(head, page.size)):
		return
	if Sightline.impact(scene, scene.camera.global_position, head) != INF:
		return
	if scene.depths.below and not scene.depths.trial.clear(scene.camera.global_position, head):
		return
	var mine: SchoolActor = scene.traveller.hero
	own_face = _face(
		page, mine.joint(&"head", Vector3.UP * 0.12), mine.model_key.ends_with("_winter")
	)
	partner_face = _face(page, head, actor.model_key.ends_with("_winter"))
	var buddy: Progress = scene.context.ledger.players[1 - page.save.player]
	var point: int = 14 if page.short_view() else 16
	var label: String = page.shorten(
		buddy.hero_name(), page.DISPLAY, point, minf(231, page.size.x * 0.42)
	)
	var width: float = maxf(
		52, page.DISPLAY.get_string_size(label, HORIZONTAL_ALIGNMENT_LEFT, -1, point).x + 20
	)
	rect = _position(page, toast, Vector2(ceilf(width), point + 12))
	if rect.has_area():
		text = label
		page.frame(rect, Color("121530e6"), page.EDGE, 15, 1, 3)
		page.words(rect.grow(-4), text, point, page.PAPER, page.DISPLAY)
