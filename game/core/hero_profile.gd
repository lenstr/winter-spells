class_name HeroProfile
extends RefCounted

var name: String
var slot: int = 0
var style: int = 0
var colour: int = 0
var robe: int = 0


static func fresh(player: int) -> HeroProfile:
	var profile: HeroProfile = HeroProfile.new()
	profile.name = School.SECOND[0] if player else School.FIRST[0]
	profile.robe = player
	profile.colour = player
	return profile


static func clean(input: String) -> String:
	var filter: RegEx = RegEx.create_from_string("[^\\p{L}\\p{M} ’'-]")
	return filter.sub(input, "", true).left(50)


static func has_letter(text: String) -> bool:
	return RegEx.create_from_string("\\p{L}").search(text) != null


static func index(value: Variant, bound: int, fallback: int = 0) -> int:
	if value is int or value is float:
		var numeric: float = value
		if numeric >= 0 and numeric < bound and numeric == floorf(numeric):
			return int(numeric)
	return fallback


static func decode(data: Variant) -> HeroProfile:
	if not data is Dictionary:
		return null
	var value: Dictionary = data
	if not value.get("name") is String:
		return null
	var profile: HeroProfile = HeroProfile.new()
	profile.name = clean(str(value.name)).strip_edges()
	profile.slot = index(value.get("slot"), 2, -1)
	if profile.slot < 0 or not has_letter(profile.name):
		return null
	profile.robe = index(value.get("robe"), 6)
	profile.colour = index(value.get("colour"), 6)
	profile.style = index(value.get("style"), 3)
	return profile


func encode() -> Dictionary:
	return {"name": name, "slot": slot, "style": style, "colour": colour, "robe": robe}
