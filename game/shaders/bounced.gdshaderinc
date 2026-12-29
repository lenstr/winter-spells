// The same material can be shared by two schools in different seasons.
// Light is projected into the current world's editable XZ footprint.
global uniform sampler2D bounce_left : filter_linear, repeat_disable, hint_default_black;
global uniform sampler2D bounce_right : filter_linear, repeat_disable, hint_default_black;
global uniform vec4 estate_left;
global uniform vec4 estate_right;

vec3 ground_weights(vec3 point, uint layers) {
	uint side = layers & 786432u;
	bool editor = side == 786432u && estate_left.z < 0.0;
	if (!editor && side != 262144u && side != 524288u) {
		return vec3(0.0);
	}
	vec4 area = side == 524288u ? estate_right : estate_left;
	if (area.w <= 0.0 || point.y < -1.6 || point.y > 9.0) {
		return vec3(0.0);
	}
	vec2 uv = (point.xz - area.xy) / abs(area.zw);
	if (min(uv.x, uv.y) < 0.0 || max(uv.x, uv.y) > 1.0) {
		return vec3(0.0);
	}
	return side == 524288u
		? textureLod(bounce_right, uv, 0.0).rgb
		: textureLod(bounce_left, uv, 0.0).rgb;
}

vec3 bounce_light(vec3 point, vec3 weights, float vertical, float seconds) {
	vec3 amber = weights.r * vec3(1.12, 0.52, 0.155);
	vec3 sky = weights.g * vec3(0.083, 0.346, 0.82);
	float air = 1.0 - smoothstep(3.0, 9.0, point.y);
	float slope = 0.62 + 0.48 * clamp(vertical, 0.0, 1.0);
	float shimmer = 0.996 + 0.024 * sin(point.x * 1.8 + seconds * 3.2);
	return (amber * shimmer + sky) * air * slope;
}
