@tool
extends MeshInstance3D

## The masonry and glazing belong to the exterior. Only the furniture and
## inner trim can disappear when the room is streamed out.
const BAYS: int = 12
const DOOR: int = 6
const RADIUS: float = 9.69


func _ready() -> void:
	var room: SchoolSector = get_node("../Interior")
	transform = room.transform
	var panels: SurfaceTool = SurfaceTool.new()
	panels.begin(Mesh.PRIMITIVE_TRIANGLES)
	var half_width: float = RADIUS * tan(PI / BAYS)
	for index: int in range(BAYS):
		if index == DOOR:
			continue
		var turn: Basis = Basis(Vector3.UP, TAU * index / BAYS)
		for uv: Vector2 in [
			Vector2.ZERO, Vector2.RIGHT, Vector2.DOWN, Vector2.DOWN, Vector2.RIGHT, Vector2.ONE
		]:
			var x: float = (2 * uv.x - 1) * half_width
			var y: float = uv.y * 7.98
			panels.set_uv(Vector2(x, y))
			panels.set_normal(turn * Vector3.FORWARD)
			panels.add_vertex(turn * Vector3(x, y, -RADIUS))
	mesh = panels.commit()
	var glass: ShaderMaterial = ShaderMaterial.new()
	glass.shader = preload("res://game/shaders/tower_windows.gdshader")
	material_override = glass
	room.visibility_changed.connect(_refresh.bind(room, glass))
	_refresh(room, glass)


func _refresh(room: SchoolSector, glass: ShaderMaterial) -> void:
	glass.set_shader_parameter("furnished", room.visible)
