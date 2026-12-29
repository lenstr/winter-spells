extends SchoolProbe

## Visit the same six speakers as tests/conversations.ts. Walk in the
## exported game, turn the normal camera and activate the actual badge.
const STOPS: Array[String] = ["yard", "hall", "stars", "bells", "lake", "hut"]
const SPEAKERS: Array[int] = [0, 2, 3, 4, 5, 1]


func exercise() -> void:
	var player: PlayerScreen = pupil()
	if "--yard-faces" in OS.get_cmdline_user_args():
		await _yard_faces(player)
		return
	var other: PlayerScreen = pupil(1) if game.players.size() > 1 else null
	var count: int = 0
	for i: int in range(STOPS.size()):
		var place: String = STOPS[i]
		var id: int = SPEAKERS[i]
		if not journey(player, "to/" + place):
			_expect(false, "arrive " + place)
			return
		var stage: Stage = player.world
		var walker: Traveller = stage.traveller
		var person: SchoolActor = stage.people[id]
		var record: Dictionary = School.inhabitants[id]
		var label: String = str(record.name)
		if other:
			other.world.refresh_partner(stage)
		simulate(player, 0.43)
		_expect(stage.reachable.has(id), "in sight " + label)
		if not stage.reachable.has(id):
			print(
				"HIDDEN ",
				place,
				" hero ",
				walker.hero.position,
				" speaker ",
				person.position,
				" distance ",
				person.position.distance_to(walker.hero.position)
			)
			continue
		var key: String = "person/%d" % id
		var marker: Vector2 = await _find_marker(player, key, person)
		if id in [1, 5]:
			_expect(stage.target == id, "context near " + label)
			player.press(&"use", true)
		elif marker.is_finite():
			player.pointer_down(1, marker, true)
			player.pointer_up(1, marker)
		else:
			_expect(false, "find badge " + label)
			await _capture("missing_" + place)
			continue
		simulate(player, 0.79)
		var menu: SchoolMenu = player.menu
		_expect(menu.visible and menu.conversation and stage.talking == id, "speak " + label)
		if not menu.conversation:
			player.command("close")
			continue
		await _capture("talk_" + place)
		_expect(menu.title == label and not menu.description.is_empty(), "text " + label)
		_check_layout(player, person, label)
		if other:
			_expect(not other.world.in_dialogue() and not other.menu.visible, "local dialogue")
		if id == 0:
			_expect(menu.has_action("journal"), "journal button")
			if menu.hits.has("journal"):
				var cell: Rect2 = menu.hits["journal"]
				player.pointer_down(2, cell.get_center(), true)
				player.pointer_up(2, cell.get_center())
				_expect(menu.page == "journal", "open journal from the reply")
				await _capture("from_mentor")
			else:
				_expect(false, "missing journal button")
		player.command("close")
		simulate(player, 0.56)
		_expect(
			(
				not stage.in_dialogue()
				and not menu.visible
				and walker.hero.visible
				and not stage.lens.visible
			),
			"resume " + place
		)
		count += 1
	_expect(count == 6, "six conversations")
	await _economy(player)


func _find_marker(player: PlayerScreen, key: String, person: SchoolActor) -> Vector2:
	var walker: Traveller = player.world.traveller
	var bounds: Rect2 = Rect2(Vector2.ZERO, player.ui.size)
	var gap: Vector3 = walker.hero.position - person.position
	var toward: float = atan2(gap.x, gap.z)
	for offset: float in [INF, 0.0, 0.11, -0.13, 0.27, -0.37]:
		if is_finite(offset):
			walker.yaw = toward + offset
			walker.tilt = 0.045
			simulate(player, 0.45)
		await _frames(3)
		if not player.ui.hits.has(key):
			continue
		var hit: Rect2 = player.ui.hits[key]
		if (
			bounds.grow(-14).has_point(hit.get_center())
			and player.ui.action_at(hit.get_center()) == key
		):
			return hit.get_center()
	return Vector2.INF


func _check_layout(player: PlayerScreen, person: SchoolActor, label: String) -> void:
	var menu: SchoolMenu = player.menu
	var size: Vector2 = menu.size
	var screen: Rect2 = Rect2(Vector2.ZERO, size)
	var face: Vector2 = player.world.project(person.joint(&"head"), size)
	var box: Rect2 = menu.page_rect
	var eyes: Vector2 = player.world.project(person.joint(&"eyes"), size)
	print(
		"DIALOGUE ",
		label,
		" view ",
		size,
		" face ",
		face,
		" scroll ",
		menu.max_scroll,
		" text ",
		box
	)
	_expect(
		screen.grow(-20).has_point(face) and not box.grow(6).has_point(eyes),
		"speaker visible " + label
	)
	_expect(menu.max_scroll < 2.1, "reply fits " + label)
	for option: SchoolMenu.Option in menu.entries:
		if not menu.hits.has(option.key):
			_expect(false, "no button " + option.key)
			continue
		var region: Rect2 = menu.hits[option.key]
		_expect(
			screen.encloses(region) and box.grow(3).encloses(region), "tap target " + option.key
		)


func _economy(player: PlayerScreen) -> void:
	var stage: Stage = player.world
	_expect(stage.target == 1, "keeper on return")
	player.save.economy = true
	stage.quality()
	player.press(&"use", true)
	simulate(player, 0.63)
	_expect(stage.in_dialogue() and not stage.lens.visible, "economy skips portrait blur")
	player.command("close")
	simulate(player, 0.41)


## The normal third-person lens sees both residents at about eight metres.
## Exercise this distance without ever entering the portrait camera.
func _yard_faces(player: PlayerScreen) -> void:
	var stage: Stage = player.world
	var walker: Traveller = stage.traveller
	walker.place(Vector2(-0.4, 5.2), PI)
	walker.distance = 4.814
	walker.tilt = 0.18
	simulate(player, 1.94)
	_expect(not stage.in_dialogue(), "ordinary walk in the courtyard")
	for index: int in [0, 14]:
		var person: SchoolActor = stage.people[index]
		var at: Vector3 = person.joint(&"eyes")
		_expect(stage.camera.is_position_in_frustum(at), "face on screen " + str(index))
		var part: MeshInstance3D = person.rig.get_child(0) as MeshInstance3D
		_expect(is_equal_approx(part.lod_bias, 1.0), "no dialogue override " + str(index))
		if PhoneGraphics.enabled:
			_walking_detail(person)
	await _capture("yard_faces")
	# Look across the entrance at night. The speaker on the left is close
	# to the edge of the portrait screen, with one eye seen in profile.
	game.session.clock = School.DAY
	walker.place(Vector2(0.74, 7.0), 2.686)
	walker.tilt = -0.32
	walker.follow(0)
	stage._light()
	simulate(player, 1.33)
	_expect(not stage.in_dialogue() and stage.target == 0, "approach the mentor at night")
	await _capture("yard_profile")
	if PhoneGraphics.enabled:
		var resident: SchoolActor = stage.people[0]
		var chest: Vector3 = resident.global_position + Vector3.UP
		stage.camera.global_position = chest + Vector3.BACK * 13.0
		stage.camera.look_at(chest)
		_expect(stage.camera.is_position_in_frustum(chest), "resident visible at thirteen metres")
		for frame: int in range(6):
			resident.animate(1.0 / 60)
			_expect(is_zero_approx(resident._pose_elapsed), "pose on frame " + str(frame))


func _walking_detail(person: SchoolActor) -> void:
	var pack: ArtPack = ArtPack.get_pack("people")
	var first: Dictionary = pack.objects[person.rig.name].surfaces[0].arrays
	var key: String = str(first.vertices) + "." + str(first.indices)
	_expect(pack._phone and pack._phone._ranges.has(key + ".face"), "intermediate face mesh")
	if not pack._phone or not pack._phone._ranges.has(key + ".face"):
		return
	var near: PackedInt32Array = pack._phone.block(key + ".face").to_int32_array()
	var far: PackedInt32Array = pack._phone.block(key).to_int32_array()
	var source: PackedInt32Array = pack.block(first.indices).to_int32_array()
	var joints: PackedInt32Array = pack.block(first.bones).to_int32_array()
	var eye: int = person.rig.find_bone(&"eyes")
	var jaw: int = person.rig.find_bone(&"mouth")
	var visible: int = 0
	var lips: int = 0
	for i: int in range(0, near.size(), 3):
		var bone: int = joints[near[i] * 4]
		if bone == eye:
			visible += 1
		elif bone == jaw:
			lips += 1
	_expect(near.size() < source.size() and near.size() > far.size(), "three levels of detail")
	_expect(visible > 1600 and lips > 300, "round eyes and intact mouth " + person.model_key)
	print("WALK_FACE ", person.model_key, " eyes ", visible, " lips ", lips)
