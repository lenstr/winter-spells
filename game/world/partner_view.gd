class_name PartnerView
extends RefCounted

var _world: Stage
var _partner_model: String


func _init(world: Stage) -> void:
	_world = world


## Equal coordinates are possible in parallel train journeys and behind
## different secret entrances. Resolve the place before mirroring any pose.
static func together(stage: Stage, other: Stage) -> bool:
	if not other or stage.finale.active or other.finale.active:
		return false
	if stage.assembly or other.assembly:
		return stage.assembly != null and other.assembly != null
	if not stage.traveller.hero.visible or not other.traveller.hero.visible:
		return false
	if stage.hours.active or other.hours.active:
		return (
			stage.hours.active and other.hours.active
			and stage.hours.reading.visible == other.hours.reading.visible
		)
	if stage.spire.towers.active or other.spire.towers.active:
		return (
			stage.spire.towers.active and other.spire.towers.active
			and stage.spire.towers.level == other.spire.towers.level
		)
	if stage.clouds.in_transit() or other.clouds.in_transit():
		return false
	if stage.clouds.active or other.clouds.active:
		return stage.clouds.active and other.clouds.active
	if stage.depths.below or other.depths.below:
		return (
			stage.depths.below
			and other.depths.below
			and not stage.depths.battling
			and not other.depths.battling
			and not stage.depths.staged
			and not other.depths.staged
			and stage.depths.captive == other.depths.captive
		)
	if stage.rail.riding() or other.rail.riding():
		return (
			stage.rail.riding()
			and other.rail.riding()
			and stage.rail.town == other.rail.town
			and stage.rail.coach.destination == other.rail.coach.destination
		)
	if stage.lodging.room or other.lodging.room:
		return _residence(stage.lodging) == _residence(other.lodging)
	return _place(stage) == _place(other)


static func _residence(home: HouseLife) -> String:
	if not home.gate or not home.room:
		return ""
	var name: String = "lounge" if home.room == "inside_stairs" else home.room
	return home.gate.house + "/" + name


static func _place(stage: Stage) -> String:
	if stage.flight.active:
		return ""
	var walker: Traveller = stage.traveller
	var zone: String = walker.paths.zone(walker.point, walker.secret_mask)
	if zone in ["library_stair", "library_upper"]:
		return "hall"
	if zone in ["mill", "cottage", "bells", "stars", "hall"]:
		return zone
	if (
		zone.begins_with("class")
		or zone.begins_with("floor")
		or zone.begins_with("keep")
		or zone in ["main_stairs", "summit_stairs", "atrium", "aurora", "spiral", "cellar"]
	):
		return "school"
	return ""


static func blocks_view(stage: Stage, centre: Vector3, radius: float) -> bool:
	var eye: Vector3 = stage.camera.global_position
	var self_at: Vector3 = stage.traveller.hero.global_position + Vector3.UP * 1.04
	var closest: Vector3 = Geometry3D.get_closest_point_to_segment(centre, eye, self_at)
	return (
		eye.distance_squared_to(centre) < pow(radius + 0.63, 2)
		or closest.distance_squared_to(centre) < radius * radius
	)


func _create_partner(index: int) -> void:
	_world.partner = SchoolActor.new()
	_world.partner.name = "Partner"
	_world.partner_pet = SchoolActor.new()
	_world.partner_pet.name = "Companion"
	_world.add_child(_world.partner)
	_world.add_child(_world.partner_pet)
	_world.partner_tracks = MultiMeshInstance3D.new()
	_world.partner_tracks.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_world.add_child(_world.partner_tracks)
	_world.partner_mount = SkyRider.new()
	_world.add_child(_world.partner_mount)
	_world.partner_mount.setup(index == 1, null)


func _dress_partner(other: Stage) -> void:
	var companion: Traveller = other.traveller
	var current: String = (
		companion.hero.model_key + str(other.save.profile.colour if other.save.profile else 0)
	)
	if _partner_model == current:
		return
	_partner_model = current
	_world.partner.outfit(other.save, companion.season)
	_world.partner_pet.show_model("mounts", "fox_" + companion.season)


func _hide_partner() -> void:
	if _world.lake:
		_world.lake.detach_guest()
	if not _world.partner:
		return
	_world.partner.hide()
	_world.partner_pet.hide()
	_world.partner_tracks.hide()
	_world.partner_mount.hide()


func _waiting_partner(other: Stage) -> void:
	_hide_partner()
	_dress_partner(other)
	_world.partner.global_transform = _world.assembly.hall.partner.global_transform
	_world.partner.target = _world.assembly.hall.hover.global_position
	_world.partner.time = _world.assembly.time
	_world.partner.animate(0)
	_world.partner.show()


func refresh(other: Stage) -> void:
	if _world.rail.visit.trip:
		_world.rail.visit.trip.mirror(null, false)
	_world.flight.neighbouring_griffin = Vector3.INF
	if other and not _world.partner:
		_create_partner(other.save.player)
	if not PartnerView.together(_world, other):
		_hide_partner()
		return
	if _world.assembly:
		_waiting_partner(other)
		return
	var companion: Traveller = other.traveller
	var distance: float = companion.hero.position.distance_to(_world.traveller.hero.position)
	var range_limit: float = 116.0 if other.flight.active else 57.0
	if distance > range_limit:
		_hide_partner()
		return
	if _world.lake:
		_world.lake.guest(_world, other)
	if other.flight.active and not other.flight.broom and not other.flight.eagle:
		# Independent of screen culling, even while the other mount is
		# between the camera and its owner during simultaneous take-off.
		_world.flight.neighbouring_griffin = other.flight.mount.griffin.position
	if _world.rail.visit.trip:
		_world.rail.visit.trip.mirror(other.rail.visit.trip, true)
	_world.partner_tracks.visible = (
		_world._season == "winter" and companion.season == "winter" and companion.snow.visible
	)
	if _world.partner_tracks.visible and _world.partner_tracks.multimesh != companion.snow.multimesh:
		_world.partner_tracks.multimesh = companion.snow.multimesh
		_world.partner_tracks.material_override = companion.snow.material_override
	var stance: Vector3 = companion.hero.global_position + Vector3.UP * 1.04
	var crowded: bool = distance < 0.92 or PartnerView.blocks_view(_world, stance, 0.6)
	_world.partner.visible = not crowded
	var mounted: bool = other.flight.active and not other.flight.eagle
	_world.partner_mount.mirror(other.flight.mount, _world.partner.visible and mounted)
	var pet_at: Vector3 = companion.pet.global_position + Vector3.UP * 0.316
	_world.partner_pet.visible = (
		_world.partner.visible
		and companion.pet.visible
		and distance < 31
		and not PartnerView.blocks_view(_world, pet_at, 0.34)
	)
	if not _world.partner.visible:
		return
	_dress_partner(other)
	_copy_pose(_world.partner, companion.hero)
	if _world.partner_pet.visible:
		_copy_pose(_world.partner_pet, companion.pet)


func _copy_pose(actor: SchoolActor, other: SchoolActor) -> void:
	actor.transform = other.transform
	if actor.coat and other.fabric:
		other.fabric.apply(actor.coat)
	for i: int in range(other.rig.get_bone_count()):
		actor.rig.set_bone_pose(i, other.rig.get_bone_pose(i))
	if other.guise:
		actor.disguise().mirror(other.guise)
