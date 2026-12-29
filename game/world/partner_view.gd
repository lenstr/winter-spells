class_name PartnerView
extends RefCounted


## Equal coordinates are possible in parallel train journeys and behind
## different secret entrances. Resolve the place before mirroring any pose.
static func together(stage: Stage, other: Stage) -> bool:
	if not other or stage.finale.active or other.finale.active:
		return false
	if stage.assembly or other.assembly:
		return stage.assembly != null and other.assembly != null
	if not stage.traveller.hero.visible or not other.traveller.hero.visible:
		return false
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
