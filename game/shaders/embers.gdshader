shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, shadows_disabled, fog_disabled, blend_add;

uniform float wind = 0.15;
varying float glow;
varying float red;

float hash(float n) {
	vec3 v = fract(n * vec3(0.11369, 0.31787, 0.11773));
	v += dot(v, v.yzx + 19.19);
	return fract((v.x + v.y) * v.z);
}

void vertex() {
	float i = float(INSTANCE_ID + 53);
	float seed = hash(i);
	float t = TIME + dot(MODEL_MATRIX[3].xz, vec2(0.37, 0.51));
	float age = fract(t * (0.56 + hash(31.7 * i) * 0.8) + seed * 5.85);
	float slip = age * (0.19 + age * 0.25);
	float spin = TAU * seed + (hash(i + 57.0) - 0.5) * 5.1 * age;
	vec3 p = vec3(sin(spin), 0.0, cos(spin)) * slip;
	p.y = 0.19 + age * (0.81 + 0.66 * seed) + 0.06 * sin(9.0 * age + 2.1 * i);
	vec4 centre = MODEL_MATRIX * vec4(p, 1.0);
	centre.x += wind * age * age;
	vec4 eye = VIEW_MATRIX * centre;
	float diameter = 0.018 + 0.037 * hash(i * 3.7);
	eye.xy += VERTEX.xy * vec2(1.0, 1.23 + 0.75 * seed) * diameter;
	glow = smoothstep(0.04, 0.22, age) * (1.0 - smoothstep(0.33, 1.0, age));
	glow *= smoothstep(0.2, 1.3, -eye.z);
	red = age;
	POSITION = PROJECTION_MATRIX * eye;
}

void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	ALBEDO = mix(vec3(2.4, 1.22, 0.29), vec3(1.28, 0.093, 0.02), red);
	ALPHA = glow * (1.0 - smoothstep(0.0, 0.96, dot(p, p)));
}
