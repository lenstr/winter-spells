class_name HeroView
extends RefCounted

## Shared meshes see both player uniforms. Bits 19 and 20 identify a
## gameplay camera, including a photo taken with it. Ordinary editor and
## portrait cameras keep both bits, reflection and shadow passes neither.
const CASTER: int = 1 << 17
const FIRST: int = 1 << 18
const SECOND: int = 1 << 19
const RESERVED: int = FIRST | SECOND
const SUBJECTS: Array[StringName] = [&"wizard_left", &"wizard_right"]


static func bind(lens: Camera3D, slot: int) -> void:
	lens.cull_mask = (lens.cull_mask & ~RESERVED) | (SECOND if slot == 1 else FIRST)


static func follow(hero: Node3D, slot: int, enabled: bool) -> void:
	var chest: Vector3 = hero.global_position + Vector3.UP * 1.14
	var focus: Vector4 = Vector4(chest.x, chest.y, chest.z, 1 if enabled else 0)
	RenderingServer.global_shader_parameter_set(SUBJECTS[slot], focus)
