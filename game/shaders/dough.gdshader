shader_type spatial;
render_mode unshaded, cull_back;

// One soft bun under a fixed warm lamp. The crust has to match its sample
// on the page exactly, so the room light never tints it.
uniform vec4 crust : source_color = vec4(0.98, 0.93, 0.82, 1.0);
uniform vec4 dough : source_color = vec4(0.99, 0.94, 0.84, 1.0);
uniform float heat : hint_range(0.0, 1.0) = 0.0;
varying vec3 at;

float speck(vec3 p) {
	vec3 cell = floor(p);
	float seed = fract(sin(dot(cell, vec3(12.98, 78.23, 37.71))) * 43758.5);
	vec3 local = fract(p) - 0.5;
	return smoothstep(0.34, 0.2, length(local)) * step(0.83, seed);
}

// The page shows the same crust without tone mapping. Undo the camera
// curve of lighting.tscn (Reinhard, white 2.21), leaving a little headroom
// so a pale bun does not bloom like a lamp.
vec3 exposed(vec3 shown) {
	const float WHITE = 4.884;
	vec3 y = shown * 0.72;
	vec3 rest = 1.0 - y;
	return 0.5 * WHITE * (sqrt(rest * rest + 4.0 * y / WHITE) - rest);
}

void vertex() {
	at = VERTEX;
}

void fragment() {
	vec3 light = normalize(vec3(-0.42, 0.76, 0.5));
	float lit = dot(NORMAL, light);
	float side = 1.0 - max(0.0, dot(NORMAL, VIEW));
	float top = smoothstep(0.0, 0.07, at.y);
	vec3 base = mix(mix(dough.rgb, crust.rgb, 0.5), crust.rgb, top);
	base = mix(base, vec3(1.0, 0.98, 0.93), speck(at * 46.0) * 0.65 * top);
	base *= mix(vec3(0.62, 0.47, 0.46), vec3(1.0), smoothstep(-0.35, 0.62, lit));
	base += vec3(1.0, 0.86, 0.62) * pow(max(0.0, lit), 14.0) * 0.16;
	base *= 1.0 - 0.26 * pow(side, 2.0);
	base += vec3(1.0, 0.42, 0.1) * heat * 0.2 * pow(side, 2.0);
	ALBEDO = exposed(base);
}
