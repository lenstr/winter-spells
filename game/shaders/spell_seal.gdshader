shader_type spatial;
render_mode unshaded, blend_mix, cull_disabled, depth_draw_never, shadows_disabled;

// A closed passage. Shadow, mist and animal magic share one curtain and
// differ in tint and density. It dissolves from the middle when opened.
uniform vec4 tint : source_color = vec4(0.55, 0.42, 1.0, 1.0);
uniform vec4 deep : source_color = vec4(0.05, 0.03, 0.12, 1.0);
uniform float density : hint_range(0.0, 1.0) = 0.9;
uniform float opened : hint_range(0.0, 1.0) = 0.0;
uniform vec2 extent = vec2(3.0, 3.6);

float random(vec2 cell) {
	return fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
}

float mist(vec2 at) {
	vec2 cell = floor(at);
	vec2 f = fract(at);
	f = f * f * (3.0 - 2.0 * f);
	return mix(
		mix(random(cell), random(cell + vec2(1.0, 0.0)), f.x),
		mix(random(cell + vec2(0.0, 1.0)), random(cell + vec2(1.0, 1.0)), f.x),
		f.y
	);
}

void fragment() {
	vec2 at = (UV - 0.5) * extent;
	float slow = mod(TIME, 600.0) * 0.32;
	float swirl = mist(at * 1.5 + vec2(slow, -slow * 1.7));
	swirl = 0.62 * swirl + 0.38 * mist(at * 3.7 + vec2(-slow * 1.4, slow * 2.1) + swirl);
	float ring = length(at + vec2(0.0, 0.1));
	float glow = 0.5 * exp(-pow((ring - 0.82 - 0.05 * sin(slow * 5.0)) * 9.0, 2.0));
	float vein = smoothstep(0.52, 0.86, swirl);
	ALBEDO = mix(deep.rgb, tint.rgb, clamp(vein * 0.72 + glow, 0.0, 1.0));
	float hole = opened * (length(extent) * 0.6 + 0.6);
	float edge = smoothstep(hole - 0.5, hole, ring + swirl * 0.25 + 0.001);
	float rim = opened > 0.0 ? exp(-pow((ring - hole) * 4.0, 2.0)) : 0.0;
	ALBEDO += tint.rgb * rim;
	ALPHA = clamp(mix(density, 1.0, vein * 0.6 + glow), 0.0, 1.0) * mix(1.0, edge, step(0.001, opened));
}
