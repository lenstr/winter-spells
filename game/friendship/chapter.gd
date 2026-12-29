class_name FriendChapter
extends RefCounted

## One place of the bracelet story. The story picks the chapter, the
## chapter owns its scene, prompts, casting and the small card on screen.
## The owner stores its children, including while it is being built.
## Do not keep a retired profile alive through this back reference.
var _parent_ref: WeakRef
var story: FriendshipStory:
	get:
		var parent: FriendshipStory = _parent_ref.get_ref()
		return parent
var world: Stage
var save: Progress


func _init(owner: FriendshipStory) -> void:
	_parent_ref = weakref(owner)
	world = owner.world
	save = owner.world.save


func done(deed: String) -> bool:
	return deed in save.deeds


func finish(deed: String) -> void:
	if not done(deed):
		save.deeds.append(deed)
		story.store()


## The key of the current step in friendship.json.
func step() -> String:
	return ""


func progress() -> int:
	return 0


func advance(_delta: float) -> void:
	pass


func hint() -> String:
	return ""


func use(_player: PlayerScreen) -> bool:
	return false


func consider(_aim: WandAim) -> void:
	pass


## A tap or a cast. True when the story has used it up.
func touch(_player: PlayerScreen, _aim: WandAim) -> bool:
	return false


func paint(_page: GameOverlay) -> void:
	pass


func guide(_player: PlayerScreen) -> bool:
	return false


## Room for a small card that keeps clear of the task plate, the compass
## and the thumb stick on every screen.
static func card(page: GameOverlay, extent: Vector2) -> Rect2:
	var narrow: bool = page.size.x < 565
	var at: Vector2 = Vector2(17, 155 if page.size.y > 420 else 70)
	if narrow:
		at = Vector2(14, 129)
		if page.stage.traveller.destination:
			at.y = 141
	if page.short_view():
		at = Vector2(7, 100)
	elif page.controls.device >= 0 and not narrow:
		at.y += 17
	var rect: Rect2 = Rect2(at, extent.min(Vector2(page.size.x - at.x * 2, extent.y)))
	var message: Rect2 = page.popup()
	if message.intersects(rect.grow(4)):
		rect.position.y = message.end.y + 7
	page.frame(rect, Color("141832e4"), page.EDGE, 13, 1, 7)
	page.reserved.append(rect)
	return rect
