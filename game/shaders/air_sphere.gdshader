shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, shadows_disabled;

void vertex() {
	VERTEX *= 1.0 + 0.025 * sin(TIME * 2.6 + VERTEX.y * 3.0);
}

void fragment() {
	float rim = 1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0);
	vec3 film = 0.72 + 0.28 * cos(rim * 7.0 + TIME * 0.7 + vec3(0.0, 2.1, 4.2));
	float shine = smoothstep(0.93, 0.98, dot(NORMAL, normalize(vec3(-0.45, 0.62, 0.64))));
	ALBEDO = mix(film * vec3(0.75, 1.0, 1.0), vec3(1.0), shine);
	ALPHA = clamp(0.07 + 0.62 * rim * rim * rim + 0.8 * shine, 0.0, 0.9);
}
