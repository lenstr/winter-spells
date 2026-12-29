shader_type spatial;
render_mode unshaded, cull_front, fog_disabled, shadows_disabled;

// The shell travels with the swimmer. Looking up shows the rippling surface
// at a fixed height, looking ahead shows the haze of the current reach.
uniform vec3 haze : source_color = vec3(0.03, 0.36, 0.5);
uniform vec3 daylight : source_color = vec3(0.3, 0.86, 1.0);
uniform float ceiling = 0.0;
uniform float reach = 48.0;
varying vec3 point;

void vertex() {
	point = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

float caustic(vec2 p, float t) {
	vec2 pulse = vec2(0.0);
	for (int i = 0; i < 3; i++) {
		p = mat2(vec2(0.8, 0.6), vec2(-0.6, 0.8)) * p;
		pulse += sin(p + 0.85 * pulse.yx + vec2(t, -t));
		p *= 1.63;
		t *= -1.24;
	}
	float filaments = dot(pulse, vec2(0.64, 0.78));
	return 0.18 / (0.18 + filaments * filaments * 12.0);
}

void fragment() {
	vec3 eye = CAMERA_POSITION_WORLD;
	vec3 ray = normalize(point - eye);
	vec3 colour = haze;
	float height = ceiling - eye.y;
	if (ray.y > 0.01 && height > 0.0) {
		float range = height / ray.y;
		vec2 at = mod(eye.xz, 1024.0) + ray.xz * range;
		float ripple = caustic(at * 0.92 + 0.3 * sin(at.yx * 0.6 + TIME * 0.4), TIME * 0.62);
		float swell = 0.5 + 0.5 * sin(at.x * 0.5 + 1.6 * sin(at.y * 0.31 + TIME * 0.2));
		vec3 bright = daylight * (0.5 + 0.26 * swell + 0.62 * ripple);
		// Straight above, the whole sky fits into a round bright window.
		bright += daylight * 0.32 * smoothstep(0.55, 0.95, ray.y);
		float clear = 1.0 - smoothstep(6.0, reach, range);
		colour = mix(haze, bright, clear * clear);
	}
	float sum = 0.0;
	for (int i = 0; i < 4; i++) {
		vec3 sample_at = eye + ray * (float(i) + 0.6) * 1.9;
		vec2 q = mod(sample_at.xz, 1024.0) + sample_at.y * vec2(0.24, 0.4);
		float beam = sin(q.y * 1.9 + TIME * 0.36 + sin(q.x * 0.8 + TIME * 0.2));
		sum += pow(0.5 + 0.5 * beam, 9.0) * (0.58 + 0.42 * cos(q.x * 1.1));
	}
	ALBEDO = colour + sum * daylight * 0.075 * smoothstep(-0.6, 0.45, ray.y);
}
