shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled, shadows_disabled;

uniform float height = 9.8;
uniform float strength : hint_range(0.0, 2.0) = 1.0;
varying float level;

float random(vec2 cell) {
	return fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
}

float bubbles(vec2 uv, float size) {
	vec2 cell = floor(uv);
	float seed = random(cell);
	vec2 centre = vec2(0.5) + 0.27 * vec2(sin(seed * 51.0 + TIME * 1.7), cos(seed * 37.0));
	float radius = size * (0.45 + 0.55 * random(cell + 7.1));
	float gap = length(fract(uv) - centre);
	float rim = 1.0 - smoothstep(0.0, 0.07, abs(gap - radius));
	float shine = 1.0 - smoothstep(0.0, 0.09, length(fract(uv) - centre + vec2(radius * 0.4)));
	return (rim * 0.62 + shine * 0.5) * step(0.36, seed);
}

void vertex() {
	level = VERTEX.y + height * 0.5;
}

void fragment() {
	float around = UV.x;
	float foam = bubbles(vec2(around * 11.0, level * 1.5 - TIME * 1.9), 0.3);
	foam += 0.7 * bubbles(vec2(around * 17.0 + 3.4, level * 2.3 - TIME * 2.9), 0.27);
	// The streaks have a whole number of turns around the tube.
	float stream = 0.5 + 0.5 * sin(around * TAU * 9.0 + 1.6 * sin(level * 0.9 - TIME * 1.4));
	float facing = abs(dot(normalize(NORMAL), VIEW));
	float edge = 1.0 - smoothstep(0.0, 0.62, facing);
	float ends = smoothstep(0.0, 0.5, level) * (1.0 - smoothstep(height - 2.4, height, level));
	ALBEDO = mix(vec3(0.2, 0.86, 1.0), vec3(0.82, 1.0, 0.98), foam);
	// The lens often passes right through the column.
	float near = smoothstep(0.5, 3.4, length(VERTEX));
	ALPHA = strength * ends * mix(0.12, 0.85, near) * (foam * 0.62 + stream * 0.055 + edge * 0.17 + 0.035);
}
