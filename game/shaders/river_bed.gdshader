shader_type spatial;
render_mode cull_disabled, specular_disabled;

// Sand, pebbles and moving light on the bed of the river. The alpha of the
// vertex colour separates the soft bed from the mossy banks.
varying vec3 place;
varying float shore;

void vertex() {
	place = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	shore = COLOR.a;
}

vec2 hash(vec2 p) {
	p = fract(p * vec2(0.1031, 0.1130));
	p += dot(p, p.yx + 33.33);
	return fract((p.xx + p.yx) * p.xy);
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
	// Small numbers keep the pattern sharp far from the origin.
	vec2 at = mod(place.xz, 1024.0) + vec2(0.0, place.y * 0.7);
	float range = length(VERTEX);
	float close = 1.0 - smoothstep(9.0, 26.0, range);
	float ripples = sin(at.y * 5.2 + 1.7 * sin(at.x * 0.7) + 0.8 * sin(at.x * 2.3 + at.y));
	vec3 tone = COLOR.rgb;
	tone *= 1.0 + 0.055 * ripples * close * (1.0 - shore);
	tone *= 0.93 + 0.14 * sin(at.x * 0.43 + 2.0 * sin(at.y * 0.21)) * sin(at.y * 0.37);
	// Every second cell holds a rounded pebble of its own colour.
	vec2 cell = floor(at * 1.9);
	vec2 inside = fract(at * 1.9) - 0.5;
	vec2 dice = hash(cell);
	vec2 off = inside - (dice - 0.5) * 0.44;
	float size = 0.09 + 0.17 * dice.x;
	float stone = 1.0 - smoothstep(size * 0.78, size, length(off * vec2(1.0, 1.25)));
	// On a steep bank the flat pattern would stretch into streaks.
	float up = clamp((INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).y, 0.0, 1.0);
	stone *= smoothstep(0.6, 0.85, up);
	stone *= step(mix(0.62, 0.35, shore), dice.y) * close;
	vec3 pebble = mix(vec3(0.36, 0.47, 0.52), vec3(0.72, 0.66, 0.52), dice.x);
	pebble *= 0.86 + 0.5 * clamp(-off.y / size, -0.4, 0.6);
	tone = mix(tone, pebble * (0.45 + tone), stone * 0.8);
	float moss = smoothstep(0.25, 0.9, sin(at.x * 1.7 + sin(at.y * 1.1)) * sin(at.y * 2.1 + at.x * 0.6));
	tone = mix(tone, tone * vec3(0.72, 1.24, 0.66), moss * shore * 0.7);
	float light = caustic(at * 1.35 + 0.2 * sin(at.yx * 0.8 + TIME * 0.35), TIME * 0.5);
	ALBEDO = tone;
	ROUGHNESS = 1.0;
	EMISSION = tone * (0.12 + 0.34 * light * (0.35 + 0.65 * up));
}
