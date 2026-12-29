@tool
class_name MoonGarden
extends Node3D

## Pedestals of the moonbeam puzzle around the lake. Everything is an
## ordinary scene object, only the light between them is drawn in play.
const STONE: float = 1.5
const BOWL: float = 1.42


func mirrors() -> Array[MoonMirror]:
	var result: Array[MoonMirror] = []
	for child: Node in get_children():
		if child is MoonMirror:
			result.append(child as MoonMirror)
	result.sort_custom(func(a: MoonMirror, b: MoonMirror) -> bool: return a.index < b.index)
	return result


func stone() -> Vector3:
	var node: Node3D = $"Лунный камень"
	return node.global_position + Vector3.UP * STONE


func pearl() -> Node3D:
	return $"Лунный камень/Жемчужина" as Node3D


func ring() -> Node3D:
	return $"Кольцо" as Node3D


func bowl() -> Vector3:
	var node: Node3D = $"Ракушка"
	return node.global_position + Vector3.UP * BOWL
