shader_type canvas_item;
render_mode unshaded, blend_add;

// RGB stores three additive weights, not display colours. The radial
// gradient is 0.62 at r = 0.35 and 0.14 at r = 0.72.
void fragment() {
	float r = min(1.0, length(UV * 2.0 - 1.0));
	float gradient = (1.0 - smoothstep(0.0, 1.0, r)) * (1.0 - 0.4 * r);
	COLOR = vec4(COLOR.rgb * gradient, 1.0);
}
