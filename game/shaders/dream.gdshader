shader_type canvas_item;
render_mode unshaded;

uniform float sunrise;
uniform float drift;
uniform float aspect;

void fragment() {
	vec2 night_centre = UV - vec2(0.5, 0.43);
	float depth = length(night_centre * vec2(1.34, 1.27));
	vec3 night = mix(vec3(0.212, 0.306, 0.537), vec3(0.09, 0.114, 0.286), clamp(depth / 0.48, 0.0, 1.0));
	night = mix(night, vec3(0.031, 0.055, 0.149), smoothstep(0.48, 0.92, depth));
	vec3 day = mix(vec3(0.22, 0.263, 0.451), vec3(0.745, 0.443, 0.522), smoothstep(0.0, 0.3, UV.y));
	day = mix(day, vec3(0.98, 0.686, 0.506), smoothstep(0.3, 0.44, UV.y));
	day = mix(day, vec3(0.427, 0.263, 0.4), smoothstep(0.44, 0.6, UV.y));
	day = mix(day, vec3(0.11, 0.11, 0.275), smoothstep(0.6, 0.84, UV.y));
	vec2 from_sun = (UV - vec2(0.5, 0.34)) * vec2(aspect, 1.0);
	float distance_to_sun = length(from_sun);
	vec3 gold = mix(vec3(1.0, 0.968, 0.682), vec3(1.0, 0.704, 0.408), smoothstep(0.0, 0.23, distance_to_sun));
	day = mix(day, gold, 1.0 - smoothstep(0.04, 0.58, distance_to_sun));
	float direction = atan(from_sun.y, from_sun.x) - drift * 0.21;
	float beam = pow(max(0.0, sin(18.0 * direction)), 1.6);
	day += vec3(0.17, 0.15, 0.1) * beam * (1.0 - smoothstep(0.04, 0.77, distance_to_sun));
	float noise = fract(52.982 * fract(dot(FRAGCOORD.xy, vec2(0.06711, 0.005838)))) - 0.5;
	COLOR = vec4(mix(night, day, sunrise) + 0.027 * noise, COLOR.a);
}
