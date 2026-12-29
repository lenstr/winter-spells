@tool
class_name Campus
extends Node3D

## The authored hierarchy is also the runtime source of truth. Editor-only
## lighting and previews have no owner and are never saved into the scene.
@export_enum("Осень", "Зима", "Весна", "Лето") var preview_season: int = 0:
	set(value):
		preview_season = value
		if is_inside_tree() and Engine.is_editor_hint():
			set_season(value)
@export var preview_lighting: bool = true:
	set(value):
		preview_lighting = value
		if is_inside_tree() and Engine.is_editor_hint():
			_editor_light()

var pieces: Array[WorldPiece] = []
var posts: Array[ResidentPost] = []
var anchors: Array[WorldAnchor] = []
var doors: Array[SchoolDoor] = []
var torches: Array[WallTorch] = []
var triggers: Array[SchoolTrigger] = []
var portals: Array[FacultyPortal] = []
var groups: Array[BatchedScenery] = []
var trails: Array[EstateTrail] = []
var fields: Array[MeadowGrass] = []
var trains: Array[ExpressTrain] = []
var sectors: Array[SchoolSector] = []
var _animated: Array[WorldPiece] = []
var _light: Node3D


func _ready() -> void:
	index_scene()
	if not Engine.is_editor_hint():
		_gardens()
	set_season(preview_season)
	if Engine.is_editor_hint():
		_editor_light()
	else:
		# Exterior meshes always follow their authored parent in the editor.
		# At runtime the interior can be culled without losing the skyline.
		for piece: WorldPiece in pieces:
			if piece.exterior:
				_separate_facade(piece)


func _separate_facade(piece: WorldPiece) -> void:
	# Only a streaming sector hides its entire subtree. In an open
	# village the shell stays with its house. Moving its colliders would
	# invalidate the route grid baked from the authored hierarchy.
	var parent: Node = piece.get_parent()
	while parent and parent != self:
		if parent is SchoolSector:
			piece.reparent(self)
			return
		parent = parent.get_parent()


func _gardens() -> void:
	var beds: BatchedScenery
	for piece: WorldPiece in pieces:
		if not piece is GardenBed:
			continue
		if not beds:
			beds = BatchedScenery.new()
			beds.name = "Подлесок"
			beds.patch_size = 64
			beds.draw_distance = 81
			beds.cast_shadows = false
			add_child(beds, false, Node.INTERNAL_MODE_BACK)
			groups.append(beds)
		beds.sources.append(piece)


func link_trails(district: Campus) -> void:
	for trail: EstateTrail in trails:
		trail.bind(district)


func _editor_light() -> void:
	if _light:
		_light.queue_free()
		_light = null
	if preview_lighting:
		var scene: PackedScene = load("res://game/scenes/lighting.tscn")
		_light = scene.instantiate() as Node3D
		add_child(_light)


func index_scene() -> void:
	pieces.clear()
	posts.clear()
	anchors.clear()
	doors.clear()
	torches.clear()
	triggers.clear()
	portals.clear()
	groups.clear()
	trails.clear()
	fields.clear()
	trains.clear()
	sectors.clear()
	_animated.clear()
	_visit(self)


func _visit(root: Node) -> void:
	for node: Node in root.get_children():
		if node is WorldPiece:
			var piece: WorldPiece = node
			pieces.append(piece)
			if not Engine.is_editor_hint():
				if piece.motion:
					_animated.append(piece)
				var watcher: Callable = _track.bind(piece)
				if not piece.appearance_changed.is_connected(watcher):
					piece.appearance_changed.connect(watcher)
			if piece is SchoolDoor:
				var gate: SchoolDoor = piece
				doors.append(gate)
		elif node is WallTorch:
			torches.append(node as WallTorch)
			continue
		elif node is ExpressTrain:
			trains.append(node)
			continue
		elif node is EstateTrail:
			trails.append(node as EstateTrail)
		elif node is MeadowGrass:
			fields.append(node as MeadowGrass)
		elif node is BatchedScenery:
			var group: BatchedScenery = node
			groups.append(group)
		elif node is FacultyPortal:
			var portal: FacultyPortal = node
			portals.append(portal)
		elif node is ResidentPost:
			posts.append(node as ResidentPost)
		elif node is SchoolTrigger:
			var trigger: SchoolTrigger = node
			triggers.append(trigger)
		elif node is SchoolSector:
			var sector: SchoolSector = node
			sectors.append(sector)
		elif node is WorldAnchor:
			var anchor: WorldAnchor = node
			anchors.append(anchor)
			if not anchor is WalkStop:
				continue
		if not node.has_meta("archive"):
			_visit(node)


func set_season(index: int) -> void:
	if Engine.is_editor_hint():
		index_scene()
	for train: ExpressTrain in trains:
		train.set_season(index)
	for trail: EstateTrail in trails:
		trail.set_season(index)
	for field: MeadowGrass in fields:
		field.set_season(index)
	for group: BatchedScenery in groups:
		group.set_season(index)
	for piece: WorldPiece in pieces:
		piece.use_season(index)
	if Engine.is_editor_hint():
		for marker: WorldAnchor in anchors:
			marker.preview_season = index
		for post: ResidentPost in posts:
			post.preview_season = index


func set_banquet(active: bool) -> void:
	if Engine.is_editor_hint():
		# Wall runs are regenerated whenever a gate moves. Use the current
		# pieces, and hide only the generated art so a saved preview never
		# makes an authored object disappear in the normal game.
		index_scene()
	for piece: WorldPiece in pieces:
		if piece.hide_at_banquet:
			if Engine.is_editor_hint():
				if piece.art:
					piece.art.visible = not active
					piece.illumination_changed.emit()
				continue
			var railing: CurtainWall = piece.get_parent() as CurtainWall
			var mounted: bool = railing and not piece is WallPassage
			piece.visible = not active and (not mounted or railing.on_wall(piece))


func find(kind: WorldAnchor.Kind, index: int = 0) -> WorldAnchor:
	for marker: WorldAnchor in anchors:
		if marker.kind == kind and marker.index == index:
			return marker
	return null


func destination(key: String) -> WorldAnchor:
	for marker: WorldAnchor in anchors:
		if marker.kind == WorldAnchor.Kind.DESTINATION and marker.key == key:
			return marker
	return null


func stream(at: Vector3, budget: int = 3, warm_until: int = 0) -> bool:
	var changed: bool = false
	for sector: SchoolSector in sectors:
		# Only a hidden approach may wait. Walking or teleporting into the
		# visible range always finishes the whole room on the current tick.
		var hidden: bool = sector.asleep or sector.near(at) >= 0
		var deadline: int = warm_until if warm_until and hidden else 0
		if sector.stream(at, budget, deadline):
			changed = true
	return changed


func sector(key: String) -> SchoolSector:
	for part: SchoolSector in sectors:
		if part.key == key:
			return part
	return null


func _track(piece: WorldPiece) -> void:
	if piece.motion and piece not in _animated:
		_animated.append(piece)


func animate(time: float) -> void:
	for piece: WorldPiece in _animated:
		if piece.motion and piece.is_visible_in_tree():
			piece.motion.sample(time * piece.speed + piece.phase, piece.magic)
