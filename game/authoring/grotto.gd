@tool
class_name MoonGrotto
extends Node3D

@export_range(16.0, 100.0, 1) var view_range: float = 60
var grille: MoonGrille
var crab_area: EncounterZone
var shark_area: EncounterZone
var left: WorldAnchor
var right: WorldAnchor
var _crystals: Array[CaveCrystal] = []
var _facets: Array[WorldAnchor] = []
var _lights: Glints


func _ready() -> void:
	for item: Node in find_children("*", "", true, false):
		if item is CaveCrystal:
			_crystals.append(item as CaveCrystal)
		elif item is EncounterZone:
			var section: EncounterZone = item
			if section.key == "shark":
				shark_area = section
			else:
				crab_area = section
		elif item is MoonGrille:
			grille = item as MoonGrille
		elif item is WorldAnchor:
			var anchor: WorldAnchor = item
			if anchor.key == "lair_left":
				left = anchor
			elif anchor.key == "lair_right":
				right = anchor
			elif anchor.key == "lilac":
				_facets.append(anchor)
	if not Engine.is_editor_hint():
		_lights = Glints.new()
		_lights.setup(_crystals.size() + _facets.size(), 0.74, 0.091, 0.18)
		add_child(_lights)
		_lights.begin()
		for crystal: CaveCrystal in _crystals:
			_lights.put(to_local(crystal.to_global(crystal.tip)), 4.36, crystal.light_color)
		for point: WorldAnchor in _facets:
			_lights.put(to_local(point.global_position), 3.1, Color("a179ff"))
		_lights.end()


func approach(point: Vector3) -> void:
	var relative: Vector3 = to_local(point)
	visible = relative.z < view_range
