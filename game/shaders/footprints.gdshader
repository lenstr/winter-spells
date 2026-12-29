shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, shadows_disabled, blend_mix;

uniform sampler2D marks : source_color, filter_linear_mipmap, repeat_disable;
uniform float seconds;
varying float depression;

void vertex() {
	UV.x = 0.5 * (UV.x + INSTANCE_CUSTOM.y);
	float age = max(0.0, seconds - INSTANCE_CUSTOM.x);
	depression = INSTANCE_CUSTOM.z * (1.0 - smoothstep(1.7, 9.5, age));
}

void fragment() {
	vec4 imprint = texture(marks, UV);
	ALBEDO = imprint.rgb;
	ALPHA = imprint.a * depression;
}
