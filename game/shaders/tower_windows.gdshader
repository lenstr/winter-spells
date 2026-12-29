shader_type spatial;
render_mode cull_disabled, depth_prepass_alpha;

uniform bool furnished = false;

varying float distance_fade;

void vertex() {
	float gap = distance(CAMERA_POSITION_WORLD, MODEL_MATRIX[3].xyz);
	distance_fade = smoothstep(15.0, 23.0, gap);
}

void fragment() {
	// Bay coordinates are in metres, with the origin on the sill axis.
	float x = abs(UV.x);
	float y = UV.y;
	float arch = length(vec2(x + 1.74, max(y - 4.35, 0.0))) - 3.74;
	float border = max(arch, 1.18 - y);
	vec2 bricks = UV * vec2(1.34, 2.8);
	bricks.x += 0.5 * mod(floor(bricks.y), 2.0);
	vec2 seam = abs(fract(bricks) - 0.5);
	float mortar = smoothstep(0.44, 0.5, max(seam.x, seam.y));
	vec3 stone = vec3(0.43, 0.36, 0.38) * (1.0 - 0.24 * mortar);
	vec3 brass = vec3(0.84, 0.55, 0.22);
	float trim = 1.0 - smoothstep(0.04, 0.065, abs(border - 0.085));
	ALBEDO = mix(stone, brass, trim);
	ALPHA = 1.0;
	if (border < 0.0) {
		vec2 lead = vec2(UV.x * 1.16 + y * 0.69, UV.x * 1.16 - y * 0.69);
		vec2 grid = abs(fract(lead) - 0.5);
		float edge = max(grid.x, grid.y);
		float bar = 1.0 - smoothstep(0.022, 0.048, abs(x - 0.94));
		float footprint = max(fwidth(lead.x), fwidth(lead.y));
		float width = max(0.018, footprint * 0.5);
		float line = smoothstep(0.48 - width, 0.48 + width, edge);
		line *= 1.0 - smoothstep(0.06, 0.21, footprint);
		vec3 pane = mix(vec3(0.13, 0.19, 0.36), vec3(0.37, 0.49, 0.66), y / 8.0);
		ALBEDO = mix(pane, brass, max(bar, line * 0.65));
		EMISSION = pane * 0.22;
		float opacity = furnished ? mix(0.36, 1.0, distance_fade) : 1.0;
		ALPHA = mix(opacity, 1.0, max(bar, line));
	}
}
