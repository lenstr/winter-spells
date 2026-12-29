shader_type spatial;
render_mode unshaded, cull_disabled, blend_add, depth_draw_never, shadows_disabled;
uniform vec3 tint : source_color;

void fragment() {
	float edge = 1.0 - abs(2.0 * UV.y - 1.0);
	float strength = 1.0 - UV.x;
	ALBEDO = mix(tint, vec3(1.0,0.94,0.69), edge*edge*0.52)*1.6;
	ALPHA = edge * edge * strength * strength;
}
