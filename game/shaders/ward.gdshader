shader_type spatial;
render_mode unshaded, cull_back, depth_draw_never, blend_add, shadows_disabled;

uniform vec3 tint : source_color = vec3(0.45, 0.85, 1.0);
uniform float strength : hint_range(0.0, 1.0) = 1.0;
uniform float seconds = 0.0;
varying vec3 place;

void vertex() {
	place = VERTEX;
}

void fragment() {
	float edge = 1.0 - abs(dot(normalize(NORMAL), VIEW));
	float rim = pow(edge, 2.6);
	// Two crossing sets of threads slide over the sphere like a woven charm.
	float turn = atan(place.x, place.z);
	float weave = pow(0.5 + 0.5 * sin(turn * 9.0 + place.y * 8.0 + seconds * 1.3), 14.0);
	weave += pow(0.5 + 0.5 * sin(turn * 9.0 - place.y * 8.0 - seconds * 1.1), 14.0);
	float wave = exp(-pow((fract(seconds * 0.42) * 2.6 - 1.3 - place.y) * 5.0, 2.0));
	ALBEDO = mix(tint, vec3(1.0), rim * 0.45);
	ALPHA = strength * clamp(rim * 0.72 + weave * 0.16 * (0.3 + edge) + wave * 0.12, 0.0, 0.9);
}
