@tool
class_name SecretVisitor
extends RefCounted

## What a lock may know about its guest. Room scenes depend on this small
## interface only. They must not pull the whole running world into the editor.
func crest() -> String:
	return ""


## Riddles already solved at this door, from zero to three.
func rounds() -> int:
	return 0


func feet() -> Vector3:
	return Vector3.ZERO


func wand() -> Vector3:
	return feet() + Vector3.UP * 1.45


func yaw() -> float:
	return 0


func turn(_angle: float) -> void:
	pass


func speed() -> float:
	return 0


func jumping() -> bool:
	return false


func casting() -> bool:
	return false


## The player is turning the view with keys or the right stick.
func steering() -> bool:
	return false


func camera() -> Camera3D:
	return null


func rest() -> void:
	pass


func say(_text: String, _seconds: float) -> void:
	pass


func fire(_at: Vector3, _color: Color) -> void:
	pass


func burst(_at: Vector3, _color: Color, _count: int, _spread: float, _seconds: float) -> void:
	pass


func play(_key: String, _volume: float = 0.58, _pitch: float = 1.0) -> void:
	pass


func splash(_entry: bool, _effort: float) -> void:
	pass
