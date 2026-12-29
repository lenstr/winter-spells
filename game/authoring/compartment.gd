@tool
class_name Compartment
extends WorldPiece

## The two benches in a compartment have opposite seats. The seat, companion
## and camera markers remain children of their own sofa.
@export_range(1, 12) var number: int = 1
@export_node_path("Node3D") var first: NodePath = ^"Слева"
@export_node_path("Node3D") var second: NodePath = ^"Справа"
@export_node_path("Marker3D") var corridor: NodePath = ^"Встать"


func bench(slot: int) -> Node3D:
	return get_node(first if slot == 0 else second) as Node3D


func exit_marker() -> Marker3D:
	return get_node(corridor) as Marker3D
