shader_type spatial;
render_mode unshaded, cull_disabled, blend_add, depth_draw_never, shadows_disabled;
uniform float seconds;
varying float opacity;

void vertex() {
	float t = seconds - INSTANCE_CUSTOM.x;
	opacity = INSTANCE_CUSTOM.y * (1.0 - smoothstep(0.1,2.1,t));
}

void fragment() {
	float thickness = abs(UV.x * 2.0 - 1.0);
	float edge = 1.0 - smoothstep(0.0,1.0,thickness);
	ALBEDO = vec3(0.37,1.12,1.3);
	ALPHA = opacity * (0.22 * edge + 0.61 * pow(edge,8.0));
}
