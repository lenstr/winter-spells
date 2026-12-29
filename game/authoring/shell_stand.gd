@tool
class_name ShellStand
extends WorldPiece

## One of the hermit crab's candidates. The flaw is told once it is tried on.
@export var shell: String:
	set(value):
		shell = value
		if is_inside_tree():
			_offer()
@export var call_name: String
@export_multiline var verdict: String
@export var suitable: bool = false
## How the shell sits on a crab, relative to the joint of the back.
@export var fit: Transform3D = Transform3D.IDENTITY

var offer: Node3D


func _ready() -> void:
	super._ready()
	_offer()


func _offer() -> void:
	if offer:
		offer.hide()
		offer.queue_free()
		offer = null
	if shell.is_empty():
		return
	offer = ArtPack.get_pack("village").make(shell)
	offer.position = Vector3(0, 0.84, 0)
	add_child(offer, false, Node.INTERNAL_MODE_BACK)


func spin(delta: float, near: bool) -> void:
	if offer and offer.visible:
		offer.rotation.y += delta * (0.9 if near else 0.12)
