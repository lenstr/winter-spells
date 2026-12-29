@tool
class_name CellProp
extends Node3D

## Furniture of the dungeon. Every piece stands on or hangs from its origin.
enum Kind { BENCH, CHAIN, LANTERN, BOWL, STAIRS, MOONBEAM, PILLAR }

@export var kind: Kind = Kind.BENCH:
	set(value):
		kind = value
		_queue()
## Width, height and depth of the stairs, the beam or the bench. The height
## of a chain is its length.
@export var extent: Vector3 = Vector3(2.1, 0.62, 0.95):
	set(value):
		extent = value.max(Vector3.ONE * 0.05)
		_queue()
@export var tint: Color = Color(0.075, 0.17, 0.235):
	set(value):
		tint = value
		_queue()
@export_range(3, 20, 1) var count: int = 7:
	set(value):
		count = value
		_queue()
## Horizontal drift of the lower end of a beam of light.
@export var lean: Vector2 = Vector2.ZERO:
	set(value):
		lean = value
		_queue()

const BRASS: Color = Color(0.32, 0.2, 0.066)
const IRON: Color = Color(0.13, 0.15, 0.16)
var _art: MeshInstance3D
var _pending: bool = false


func _ready() -> void:
	_build()


func _queue() -> void:
	if not is_inside_tree() or _pending:
		return
	_pending = true
	_build.call_deferred()


func _build() -> void:
	_pending = false
	if _art:
		_art.queue_free()
	var work: StoneMesh = StoneMesh.new()
	var style: String = "coral"
	match kind:
		Kind.BENCH:
			_bench(work)
		Kind.CHAIN:
			_chain(work)
		Kind.LANTERN:
			_lantern(work)
		Kind.BOWL:
			_bowl(work)
		Kind.STAIRS:
			_stairs(work)
			style = "slate"
		Kind.PILLAR:
			_pillar(work)
			style = "slate"
		Kind.MOONBEAM:
			style = "add"
			_art = _beam()
			return
	_art = StoneMesh.attach(self, work, style)


func _bench(work: StoneMesh) -> void:
	var slab: Vector3 = Vector3(extent.x, 0.2, extent.z)
	work.block(Transform3D(Basis.IDENTITY, Vector3(0, extent.y - 0.1, 0)), slab, 0.05, tint * 1.25)
	for side: int in [-1, 1]:
		var leg: Vector3 = Vector3(0.34, extent.y - 0.2, extent.z * 0.82)
		var at: Vector3 = Vector3(side * (extent.x * 0.5 - 0.33), leg.y * 0.5, 0)
		work.block(Transform3D(Basis.IDENTITY, at), leg, 0.05, tint)
	# Bundles of dry kelp serve as a mattress.
	var strands: int = 11
	for i: int in range(strands):
		var z: float = extent.z * (0.86 * (i + 0.5) / strands - 0.43)
		var path: PackedVector3Array = []
		var radii: PackedFloat32Array = []
		for step: int in range(7):
			var x: float = extent.x * (step / 6.0 - 0.5) * 0.94
			var wave: float = 0.021 * sin(step * 1.7 + i * 2.3)
			path.append(Vector3(x, extent.y + 0.045 + absf(wave), z + wave))
			radii.append(0.062 if step > 0 and step < 6 else 0.03)
		var shade: Color = Color(0.05, 0.2, 0.13).lerp(Color(0.115, 0.27, 0.12), (i % 3) * 0.5)
		work.tube(path, radii, 6, shade)
	for i: int in range(7):
		var angle: float = PI * (i / 6.0 - 0.5) * 0.86
		var from: Vector3 = Vector3(-extent.x * 0.5 + 0.1, extent.y + 0.12, 0)
		var out: Vector3 = Vector3(cos(angle) * 0.44, 0.1 - 0.04 * absf(angle), sin(angle) * 0.42)
		work.tube(
			[from, from + out * 0.6 + Vector3.UP * 0.04, from + out],
			[0.035, 0.085, 0.05],
			7,
			Color(0.52, 0.33, 0.36) if i % 2 else Color(0.63, 0.46, 0.44)
		)


func _chain(work: StoneMesh) -> void:
	work.block(
		Transform3D(Basis.IDENTITY, Vector3(0, 0, 0.03)),
		Vector3(0.26, 0.26, 0.09),
		0.03,
		IRON,
		-0.4
	)
	var links: int = maxi(3, roundi(extent.y / 0.15))
	for i: int in range(links):
		var centre: Vector3 = Vector3(0, -0.1 - i * extent.y / links, 0.12)
		_ring(work, centre, Vector2(0.052, 0.094), 0.017, i % 2 == 0, IRON)
	_ring(work, Vector3(0, -0.23 - extent.y, 0.12), Vector2(0.15, 0.13), 0.036, true, IRON * 1.2)


func _ring(
	work: StoneMesh, centre: Vector3, size: Vector2, thick: float, front: bool, colour: Color
) -> void:
	var path: PackedVector3Array = []
	var radii: PackedFloat32Array = []
	for i: int in range(13):
		var angle: float = TAU * i / 12
		var flat: Vector2 = Vector2(cos(angle) * size.x, sin(angle) * size.y)
		path.append(centre + (Vector3(flat.x, flat.y, 0) if front else Vector3(0, flat.y, flat.x)))
		radii.append(thick)
	work.tube(path, radii, 6, colour, -0.45)


func _lantern(work: StoneMesh) -> void:
	work.block(
		Transform3D(Basis.IDENTITY, Vector3(0, 0, 0.05)),
		Vector3(0.3, 0.62, 0.12),
		0.05,
		BRASS,
		-0.7
	)
	var path: PackedVector3Array = []
	var radii: PackedFloat32Array = []
	for i: int in range(9):
		var angle: float = PI * (i / 8.0) - PI * 0.5
		path.append(Vector3(0, 0.17 + 0.17 * sin(angle), 0.1 + 0.28 * (i / 8.0) + 0.1 * cos(angle)))
		radii.append(0.034)
	work.tube(path, radii, 7, BRASS, -0.75)
	var centre: Vector3 = Vector3(0, 0.02, 0.4)
	work.ball(centre, Vector3.ONE * 0.165, Color(1.0, 0.62, 0.24), 2.1, 14)
	for i: int in range(6):
		var angle: float = TAU * i / 6
		var rib: PackedVector3Array = []
		var wide: PackedFloat32Array = []
		for step: int in range(7):
			var polar: float = PI * step / 6
			rib.append(
				(
					centre
					+ (
						Vector3(sin(polar) * cos(angle), cos(polar) * 1.24, sin(polar) * sin(angle))
						* 0.2
					)
				)
			)
			wide.append(0.017)
		work.tube(rib, wide, 5, BRASS, -0.8)
	work.ball(centre + Vector3.UP * 0.25, Vector3(0.095, 0.05, 0.095), BRASS * 1.2, -0.8, 10)
	work.ball(centre + Vector3.DOWN * 0.27, Vector3(0.045, 0.075, 0.045), BRASS * 1.2, -0.8, 8)


func _bowl(work: StoneMesh) -> void:
	var ridges: int = 11
	for i: int in range(ridges):
		var angle: float = PI * (i + 0.5) / ridges
		var path: PackedVector3Array = []
		var radii: PackedFloat32Array = []
		for step: int in range(6):
			var t: float = step / 5.0
			var reach: float = 0.05 + 0.4 * t
			path.append(Vector3(cos(angle) * reach, 0.045 + 0.17 * t * t, sin(angle) * reach - 0.2))
			radii.append(lerpf(0.018, 0.064, t))
		var shell: Color = Color(0.6, 0.4, 0.36) if i % 2 else Color(0.7, 0.55, 0.48)
		work.tube(path, radii, 6, shell)
	work.ball(Vector3(0, 0.085, 0.02), Vector3(0.27, 0.04, 0.2), Color(0.06, 0.34, 0.42), 0, 12)


func _stairs(work: StoneMesh) -> void:
	for i: int in range(count):
		var high: float = extent.y * (i + 1) / count
		var size: Vector3 = Vector3(extent.x, high, extent.z / count + 0.03)
		var at: Vector3 = Vector3(0, high * 0.5, -extent.z * (i + 0.5) / count)
		var fade: float = 1 - 0.5 * float(i) / count
		work.block(Transform3D(Basis.IDENTITY, at), size, 0.045, tint * (1.4 * fade))


func _pillar(work: StoneMesh) -> void:
	for i: int in range(count):
		var tall: float = extent.y / count
		var grow: float = 1.24 if i == 0 or i == count - 1 else 1.0 if i % 2 else 0.94
		var size: Vector3 = Vector3(extent.x * grow, tall + 0.01, extent.z * grow)
		var turn: Basis = Basis(Vector3.UP, 0.018 * sin(i * 2.7))
		var shade: Color = tint * (1.0 + 0.12 * sin(i * 4.1))
		work.block(Transform3D(turn, Vector3.UP * tall * (i + 0.5)), size, 0.07, shade)


## Two crossed sheets and a pool on the floor. All of them fade at the edges.
func _beam() -> MeshInstance3D:
	var surface: SurfaceTool = SurfaceTool.new()
	surface.begin(Mesh.PRIMITIVE_TRIANGLES)
	surface.set_normal(Vector3.UP)
	surface.set_uv2(Vector2(1.0, 0))
	var foot: Vector3 = Vector3(lean.x, -extent.y, lean.y)
	for sheet: int in range(3):
		var angle: float = PI * sheet / 3.0
		var flat: Vector3 = Vector3(cos(angle), 0, sin(angle))
		for row: int in range(6):
			for column: int in range(4):
				for step: Vector2i in [
					Vector2i(0, 0),
					Vector2i(1, 0),
					Vector2i(1, 1),
					Vector2i(0, 0),
					Vector2i(1, 1),
					Vector2i(0, 1)
				]:
					var down: float = (row + step.y) / 6.0
					var across: float = (column + step.x) / 2.0 - 1
					var wide: float = lerpf(extent.x, extent.z, down) * 0.5
					var glow: float = (1 - across * across) * (1 - smoothstep(0.35, 1, down))
					surface.set_color(Color(tint, glow * 0.24))
					surface.add_vertex(foot * down + flat * across * wide)
	for i: int in range(24):
		for corner: int in [0, 1, 2]:
			var angle: float = TAU * (i + (1 if corner == 2 else 0)) / 24
			var rim: Vector3 = Vector3(cos(angle) * extent.z, 0, sin(angle) * extent.z) * 0.62
			surface.set_color(Color(tint, 0.42 if corner == 0 else 0.0))
			surface.add_vertex(foot + Vector3.UP * 0.035 + (Vector3.ZERO if corner == 0 else rim))
	var part: MeshInstance3D = MeshInstance3D.new()
	part.mesh = surface.commit()
	part.material_override = StoneMesh.material("add")
	part.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	part.layers = PlanarReflection.INTERIOR
	add_child(part, false, Node.INTERNAL_MODE_BACK)
	return part
