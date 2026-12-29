class_name RiverLens
extends DiveLens

## The usual underwater boom, limited by the banks instead of palace walls.


func _init(walker: Traveller, scene: RiverScene, paths: RiverPaths) -> void:
	super(walker, scene, paths, [], null)
	_open.append("river")


func obstructed(eye: Vector3) -> bool:
	return _walker.paths.lens_blocked(eye, 0)
