shader_type spatial;
render_mode unshaded, cull_disabled, blend_add, depth_draw_never, shadows_disabled;

uniform float opacity = 0.65;

void fragment() {
	ALBEDO = vec3(0.56,0.96,1.0);
	ALPHA = opacity;
}
