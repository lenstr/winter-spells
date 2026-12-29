class_name SpellImpact
extends RefCounted

## Closest physical hit on a finite ray. The normal points back toward
## the caster, including when a two-sided card is hit from behind.
var origin: Vector3
var end: Vector3
var normal: Vector3 = Vector3.ZERO
var fraction: float = 1
var arc_limit: float = INF
var _span: Vector3
var _length_squared: float


func _init(from: Vector3, to: Vector3) -> void:
	origin = from
	end = to
	_span = to - from
	_length_squared = maxf(0.0000001, _span.length_squared())


func has_surface() -> bool:
	return normal != Vector3.ZERO


func point() -> Vector3:
	return origin + _span * fraction


func offer(where: Vector3, facing: Vector3) -> void:
	var t: float = (where - origin).dot(_span) / _length_squared
	accept(t, facing)


func accept(t: float, facing: Vector3) -> void:
	if t < 0 or t > fraction or facing.is_zero_approx():
		return
	fraction = t
	normal = facing.normalized()
	if normal.dot(_span) > 0:
		normal = -normal


## Keep the hot core and the start of the spark burst in front of stone.
func hotspot() -> Vector3:
	return point() + normal * 0.058
