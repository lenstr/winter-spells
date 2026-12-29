shader_type spatial;
render_mode unshaded, cull_back, depth_draw_never, shadows_disabled, fog_disabled, blend_mix;

uniform float flare = 1.0;
uniform float wind = 0.13;
uniform vec3 ember : source_color = vec3(1.0, 0.2, 0.018);
varying float heat;
varying float edge;

void vertex() {
	float t = TIME + dot(MODEL_MATRIX[3].xz, vec2(0.37, 0.51));
	float phase = COLOR.r * TAU;
	float h = UV.y;
	float roll = sin(7.7 * t - h * 4.7 + phase) + 0.42 * cos(13.1 * t + phase - h * 8.33);
	float bend = 0.085 * h * h + 0.031 * h;
	VERTEX.y *= flare * (0.95 + 0.093 * roll + 0.08 * sin(5.36 * t + phase));
	VERTEX.x += bend * roll;
	VERTEX.z += bend * (0.46 * sin(9.42 * t - h * 6.72 - phase) + wind);
	float gust = 0.77 + 0.27 * sin(t * 3.8) + 0.12 * sin(t * 9.0);
	VERTEX += (vec4(0.16 * gust * h * h * wind, 0.0, 0.0, 0.0) * MODEL_MATRIX).xyz;
	heat = (0.86 - h * 0.72) + 0.113 * sin(3.0 * TAU * UV.x + h * 6.6 - t * 9.4 + phase);
	edge = smoothstep(0.11, 0.59, COLOR.g);
}

void fragment() {
	float fall = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 2.0);
	float white = smoothstep(0.34, 0.82, heat - 0.38 * fall);
	vec3 orange = mix(ember * 1.33, vec3(1.75, 0.69, 0.082), smoothstep(0.15, 0.69, heat));
	ALBEDO = mix(orange, vec3(3.7, 2.8, 1.15), white);
	ALPHA = (0.81 + 0.17 * edge - 0.26 * fall) * (1.0 - smoothstep(0.81, 1.0, UV.y));
}
