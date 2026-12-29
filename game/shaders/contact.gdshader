shader_type spatial;
render_mode unshaded, cull_disabled, blend_mix, depth_draw_never, shadows_disabled, fog_disabled;

void fragment() {
	vec2 p = (UV - vec2(0.5)) * 2.0;
	float distance_squared = dot(p,p);
	float core = exp(-12.2 * distance_squared);
	float penumbra = max(0.0, 1.0 - distance_squared);
	ALBEDO = vec3(0.056, 0.023, 0.11);
	ALPHA = COLOR.a * (0.32 * penumbra * penumbra + 0.39 * core);
}
