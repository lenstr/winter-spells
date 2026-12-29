class_name Playroom
extends Node

## Connects the toys of the firefly garden with one pupil's controls,
## screen and sound. It is a node, so corners may refer back to it.
const SOUNDS: Dictionary[StringName, AudioStreamWAV] = {
	&"note": preload("res://assets/sound/nursery/note.wav"),
	&"bass": preload("res://assets/sound/nursery/bass.wav"),
	&"croak": preload("res://assets/sound/nursery/croak.wav"),
	&"pop": preload("res://assets/sound/nursery/pop.wav"),
	&"boing": preload("res://assets/sound/nursery/boing.wav"),
	&"giggle": preload("res://assets/sound/nursery/giggle.wav"),
	&"drip": preload("res://assets/sound/nursery/drip.wav"),
	&"splat": preload("res://assets/sound/nursery/splat.wav"),
	&"clack": preload("res://assets/sound/nursery/clack.wav"),
	&"slide": preload("res://assets/sound/nursery/slide.wav"),
	&"whirl": preload("res://assets/sound/nursery/whirl.wav"),
	&"tada": preload("res://assets/sound/nursery/tada.wav"),
}
const HEARING: float = 13.0
## A tap on empty space must not catch a firefly behind another toy.
const NEAR_BUG: float = 0.17
const IDLE: float = 3.2
## Let the name of the room fade before explaining a toy.
const GREET: float = 2.0
const BUILD_USEC: int = 1600
const ASIDE: float = 0.4
## Height of the buttons on an upright phone, in points from the bottom,
## and the place of the lowest toys as a share of the screen height.
const CONTROLS: float = 240.0
const TOYS: float = 0.76

var stage: Stage
var play: Playtime
var room: SchoolSector
var corners: Array[PlayCorner] = []
var leaping: bool = false
var _models: Array[ToyModel] = []
var _built: int = 0
var _inside: bool = false
var _idle: float = 0.0
var _pointer: ToyModel
var _halo: ToyModel
var _point_size: float = 0.0
var _ring_size: float = 0.0
var _here: PlayCorner
var _rest: float = 0.0
var _turned: float = 0.0
var _tilted: float = 0.0
var _tilt_before: float = 0.0
var _raised: bool = false
var _steered: bool = false


func _init(world: Stage) -> void:
	stage = world
	play = world.context.playtime
	room = world.garden.room
	if not room:
		return
	for node: Node in room.get_children():
		if node is PlaySpot:
			corners.append(_corner_for(node as PlaySpot))
	for node: Node in room.find_children("*", "Node3D", true, false):
		if node is ToyModel:
			_models.append(node as ToyModel)
	_pointer = room.get_node_or_null("Pointer")
	_halo = room.get_node_or_null("Halo")
	if _pointer:
		_pointer.hide()
		_halo.hide()


func _corner_for(spot: PlaySpot) -> PlayCorner:
	match spot.game:
		"caterpillar":
			return CaterpillarCorner.new(spot, self)
		"dragon":
			return DragonCorner.new(spot, self)
		"turtles":
			return TurtleCorner.new(spot, self)
		"moon":
			return MoonCorner.new(spot, self)
	return MushroomBand.new(spot, self)


func live() -> bool:
	return _inside and play.present(stage.save.player)


func advance(delta: float) -> void:
	if not room:
		return
	_build()
	var hero: Vector3 = stage.traveller.hero.global_position
	var inside: bool = room.visible and room.global_position.distance_to(hero) < HEARING
	if not inside:
		if _inside:
			_inside = false
			leaping = false
			play.leave(stage.save.player)
			stage.traveller.view_drop = 0.0
		return
	_inside = true
	play.tick(stage.save.player, delta, stage.sound.audible() and stage.sound.gain("effects") > 0)
	for corner: PlayCorner in corners:
		corner.advance(delta)
	_cues(delta, hero)
	_look_past(delta, hero)
	_lift_picture(delta)


## Cast the toys a few at a time while the room is still behind the door.
func _build() -> void:
	if _built == _models.size():
		return
	if not room.visible and room.near(stage.traveller.hero.position) > room.warm_distance + 5:
		return
	var until: int = Time.get_ticks_usec() + BUILD_USEC
	while _built < _models.size():
		_models[_built].cast()
		_built += 1
		if not room.visible and Time.get_ticks_usec() > until:
			return


## The nearest group within reach. A toy in front of the pupil is
## preferred to one at the same distance behind their back.
func _corner() -> PlayCorner:
	if not live():
		return null
	var hero: Vector3 = stage.traveller.hero.global_position
	var forward: Vector3 = Vector3.FORWARD.rotated(Vector3.UP, stage.traveller.heading)
	var result: PlayCorner
	var closest: float = INF
	for corner: PlayCorner in corners:
		if not corner.contains(hero):
			continue
		var index: int = corner.choose(hero)
		var gap: float = 1.6
		if index >= 0:
			var offset: Vector3 = corner.foot(index) - hero
			offset.y = 0
			var ahead: float = forward.dot(offset.normalized())
			gap = maxf(0, offset.length() - corner.bulk(index)) * (1.35 - 0.45 * ahead)
		if gap < closest:
			closest = gap
			result = corner
	return result


func near_toys() -> bool:
	return live() and _here != null


## Keep the centres of playable objects clear even when a classmate
## standing behind a mushroom or a pot has something to say.
func reserve_toys(page: GameOverlay) -> void:
	if not live() or stage.reachable.is_empty():
		return
	var view: Rect2 = Rect2(Vector2.ZERO, page.size)
	var half: Vector2 = Vector2.ONE * (21.0 if page.touch_mode else 14.0)
	for corner: PlayCorner in corners:
		for index: int in range(corner.item_count()):
			var at: Vector3 = corner.item_at(index)
			if not at.is_finite():
				continue
			var point: Vector2 = stage.project(at, page.size)
			if view.has_point(point):
				page.reserved.append(Rect2(point - half, half * 2))


func hint() -> String:
	var corner: PlayCorner = _corner()
	if corner:
		var index: int = corner.choose(stage.traveller.hero.global_position)
		return corner.caption(index) if index >= 0 else ""
	var garden: FireflyGarden = stage.garden
	if not garden.active(stage.traveller):
		return ""
	return "Ещё раз" if garden.count == garden.flowers.size() else "Поймать светлячка"


## The action button uses the nearest toy. Away from all of them it still
## catches fireflies as before.
func use() -> bool:
	var corner: PlayCorner = _corner()
	if corner:
		var index: int = corner.choose(stage.traveller.hero.global_position)
		if index >= 0:
			_touch(corner, index)
		return true
	if not stage.garden.active(stage.traveller):
		return false
	stage.garden.capture(stage)
	return true


func consider(aim: WandAim) -> void:
	if not live():
		return
	var base: int = 0
	for corner: PlayCorner in corners:
		for index: int in range(corner.item_count()):
			var at: Vector3 = corner.item_at(index)
			if at.is_finite() and not aim.assisted:
				aim.offer(WandAim.Target.TOY, base + index, at, corner.spot.touch_radius)
		base += corner.item_count()


## A spell aimed at a toy works from anywhere in the room.
func cast(hit: WandAim) -> bool:
	if hit.assisted:
		return use()
	if live() and hit.kind == WandAim.Target.TOY:
		var index: int = hit.index
		for corner: PlayCorner in corners:
			if index < corner.item_count():
				_touch(corner, index)
				return true
			index -= corner.item_count()
	var garden: FireflyGarden = stage.garden
	if not garden.active(stage.traveller):
		return false
	var limit: float = maxf(hit.viewport.y * NEAR_BUG, 48 * hit.pixel_scale)
	return garden.capture(stage, hit.cursor, limit)


func leap() -> bool:
	if not live():
		return false
	for corner: PlayCorner in corners:
		if corner is MoonCorner and (corner as MoonCorner).above(stage.traveller.hero.position):
			(corner as MoonCorner).leap()
			return true
	return false


func _touch(corner: PlayCorner, index: int) -> void:
	_idle = 0.0
	var at: Vector3 = corner.item_at(index)
	if not at.is_finite():
		return
	if not corner is MoonCorner:
		stage.traveller.cancel()
		stage.effects.cast(
			stage.traveller.hero, at, stage.effects.wand_color, Callable(), 0.26
		)
	corner.touch(index)


## Positions the shared pointer above the next useful item and a ring
## around the one that the action button would use now.
func _cues(delta: float, hero: Vector3) -> void:
	_idle += delta
	var corner: PlayCorner = _corner()
	if corner != _here:
		_here = corner
		_idle = 1.5
	var stranger: bool = corner and not corner.greeted and not corner.spot.greeting.is_empty()
	if stranger and _idle > GREET and not stage.in_dialogue():
		corner.greeted = true
		stage.notice.emit(corner.spot.greeting)
	if not _pointer:
		return
	var hinted: int = corner.suggestion() if corner else -1
	var show_point: bool = hinted >= 0 and _idle > IDLE
	if show_point:
		var at: Vector3 = corner.item_at(hinted)
		if at.is_finite():
			at.y += corner.pointer_lift(hinted) + 0.07 * sin(play.time * 5.0)
			_pointer.global_position = at
		else:
			show_point = false
	_point_size = PlayCorner.ease_to(_point_size, 1.0 if show_point else 0.0, 9, delta)
	_pointer.visible = _point_size > 0.02
	_pointer.scale = Vector3.ONE * maxf(0.001, _point_size)
	_pointer.rotation.y += delta * 2.2
	var chosen: int = corner.choose(hero) if corner and not corner is MoonCorner else -1
	if chosen >= 0 and corner.caption(chosen).is_empty():
		chosen = -1
	if chosen >= 0:
		var at: Vector3 = corner.foot(chosen)
		at.y = room.global_position.y + 0.06
		var step: float = _halo.global_position.distance_to(at)
		var follow: float = 1.0 if _ring_size < 0.05 or step > 2.5 else 1.0 - exp(-delta * 16)
		_halo.global_position = _halo.global_position.lerp(at, follow)
	_ring_size = PlayCorner.ease_to(_ring_size, 1.0 if chosen >= 0 else 0.0, 12, delta)
	_halo.visible = _ring_size > 0.02
	var radius: float = corner.spot.touch_radius * 1.35 if corner else 0.4
	_halo.scale = Vector3.ONE * maxf(0.001, _ring_size * radius * (1 + 0.04 * sin(play.time * 4)))
	_halo.rotation.y = play.time * 0.5


## A pupil right in front of a toy hides it from the camera, and on a low
## screen the action button covers what is left. While they stand still,
## turn the view a little and look from higher up. A step brings the usual
## height back. After any look or drag the camera is left alone.
func _look_past(delta: float, hero: Vector3) -> void:
	var walker: Traveller = stage.traveller
	var moving: bool = walker.velocity.length_squared() > 0.02 or not walker.destination.is_empty()
	if moving or not _here or _here is MoonCorner or stage.in_dialogue():
		if _raised and not _steered and walker.destination.is_empty():
			walker.tilt = PlayCorner.ease_to(walker.tilt, _tilt_before, 4.0, delta)
			_raised = absf(walker.tilt - _tilt_before) > 0.004
		_rest = 0.0
		_remember(walker)
		_steered = false
		return
	_rest += delta
	if _rest < 0.35:
		# The arrival of a guided walk still finishes its own turn.
		_remember(walker)
		return
	if not walker.yaw == _turned or not walker.tilt == _tilted:
		_steered = true
		_raised = false
	var index: int = _here.choose(hero)
	if _steered or index < 0:
		return
	var gap: Vector3 = _here.foot(index) - hero
	if not gap.is_finite():
		return
	if not _raised:
		_raised = true
		_tilt_before = walker.tilt
	var bearing: float = atan2(-gap.x, -gap.z)
	var away: float = angle_difference(bearing, walker.yaw)
	if away > -ASIDE * 0.7 and away < ASIDE:
		var turn: float = (ASIDE - away) * (1.0 - exp(-delta * 3.2))
		walker.yaw += minf(turn, delta * 0.7)
	var extent: Vector2 = stage.camera.get_viewport().get_visible_rect().size
	var low: bool = DialogueBar.short_view(extent / stage.pixel_scale)
	var height: float = _here.spot.low_view_tilt if low else _here.spot.view_tilt
	walker.tilt = PlayCorner.ease_to(walker.tilt, height, 2.6, delta)
	_remember(walker)


## The buttons of an upright phone keep their size on a small screen and
## would cover the toys around the pupil's feet. Raise the whole picture.
func _lift_picture(delta: float) -> void:
	var walker: Traveller = stage.traveller
	var goal: float = 0.0
	if _here and not stage.in_dialogue():
		var extent: Vector2 = stage.camera.get_viewport().get_visible_rect().size
		var focal: float = extent.y * 0.5 / tan(deg_to_rad(stage.camera.fov) * 0.5)
		var rise: float = crowding(extent / stage.pixel_scale) * stage.pixel_scale
		goal = atan(rise / focal) * _here.spot.view_rise
	walker.view_drop = PlayCorner.ease_to(walker.view_drop, goal, 3.2, delta)


## Points by which low toys would sink behind the controls.
static func crowding(extent: Vector2) -> float:
	if extent.x >= 565 or extent.y < 500:
		return 0.0
	return maxf(0, CONTROLS - extent.y * (1.0 - TOYS))


func _remember(walker: Traveller) -> void:
	_turned = walker.yaw
	_tilted = walker.tilt


## Louder near the toy, silent for a pupil elsewhere in the castle.
func ring(key: StringName, volume: float, pitch: float, at: Vector3) -> void:
	var sound: Soundscape = stage.sound
	if not play.ear(stage.save.player) or sound.gain("effects") <= 0 or not sound.active:
		return
	var ear: Vector3 = stage.traveller.hero.global_position + Vector3.UP * 1.4
	var gap: float = ear.distance_to(at)
	var level: float = volume * clampf(1.15 - gap / 11.0, 0.12, 1.0)
	sound.play_stream(SOUNDS[key], level, pitch)
