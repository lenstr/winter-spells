@tool
class_name BakeryCorner
extends Node3D

## Move the shelf, the pipe panel, the notes and the marks for the kitten
## in this scene. Jars and pipes keep their places on those two pieces.
@export_range(1, 6, 0.1) var reach: float = 2.7


func piece(path: String) -> WorldPiece:
	return get_node(path) as WorldPiece


func mark(path: String) -> Marker3D:
	return get_node(path) as Marker3D
