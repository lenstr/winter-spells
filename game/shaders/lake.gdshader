shader_type spatial;
render_mode cull_disabled, unshaded;

#include "res://game/shaders/water_light.gdshaderinc"
global uniform vec4 valley_wind;

uniform sampler2D paint : filter_linear_mipmap, repeat_enable;
uniform sampler2D reflected : source_color, filter_linear, repeat_disable, hint_default_black;
uniform float reflection_level = 0.0;
uniform float seconds = 0.0;
uniform vec3 horizon : source_color = vec3(0.99, 0.58, 0.4);
uniform vec3 zenith : source_color = vec3(0.13, 0.38, 0.66);
uniform float wave_strength = 1.0;
uniform float optical_depth = 1.0;
uniform vec4 wakes[5];
uniform vec4 guest_wakes[5];
uniform float guest_seconds = -1.0;

varying vec3 world;
varying float depth_fraction;

void vertex() {
	world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	// The centre of the triangle fan has depth one. Every point on
	// the irregular shore has depth zero, even after moving the lake.
	depth_fraction = COLOR.a;
}

void ripple(
		vec4 source, vec2 point, float clock, float chop,
		inout vec2 slope, inout float foam) {
	float age = clock - source.z;
	if (age < 0.0 || age >= 1.6 || source.w < 0.01) {
		return;
	}
	vec2 away = point - source.xy;
	float radius = length(away);
	float crest = radius - 0.24 - age * 1.09;
	float strength = source.w * (1.0 - smoothstep(0.05, 1.6, age));
	float pulse = 1.0 - smoothstep(0.0, 0.22, abs(crest));
	float lift = strength * pulse * sin(crest * 21.0);
	slope += lift * away / max(0.01, radius);
	float fringe = abs(crest + 0.045 * chop);
	foam += strength * (1.0 - smoothstep(0.0, 0.067, fringe));
}

// Light from the bed travels further when viewed at a slant. Absorb
// yellows before blues. Leave a moving pattern of caustics in the shallows.
vec3 lake_bed(
		vec3 tint, float depth, float angle, float swell,
		float chop, float fine, float shore) {
	float path = optical_depth * max(0.0, depth) / sqrt(1.0 - 0.55 * angle * angle);
	vec3 through = exp(-vec3(16.2, 6.2, 4.1) * path);
	vec3 stone = mix(vec3(0.38, 0.82, 0.74), vec3(0.75, 0.81, 0.48), shore);
	vec3 blue = tint * vec3(1.06, 0.76, 0.81) + vec3(0.013, 0.071, 0.131);
	float threads = 1.0 - smoothstep(0.0, 0.073, abs(chop + 0.63 * swell));
	float caustic = 1.0 - smoothstep(0.05, 0.48, path);
	vec3 pool = mix(blue, stone, through);
	pool *= 0.95 + 0.21 * swell + 0.22 * chop + 0.13 * fine;
	pool += caustic * threads * vec3(0.12, 0.23, 0.19);
	return pool * mix(vec3(1.0), vec3(0.18, 0.29, 0.52), darkness);
}

vec3 distant_sky(vec3 ray, float height) {
	float rim = 1.0 - smoothstep(0.10, 0.63, ray.y);
	vec3 sky = mix(zenith, horizon * (0.87 + 0.31 * height), rim);
	vec3 night = vec3(0.07, 0.12, 0.29) * (0.64 + 0.36 * rim);
	return mix(sky, night + polar * vec3(0.01, 0.065, 0.06), max(polar, darkness));
}

void fragment() {
	vec2 current = -valley_wind.xy * (0.037 * seconds);
	vec3 swell = texture(paint, world.xz * 0.069 + current).rgb - 0.5;
	vec3 chop = texture(paint, world.zx * 0.124 - current.yx * 0.72).grb - 0.5;
	vec3 fine = texture(paint, world.xz * 0.236 + current.yx * 1.17).rgb - 0.5;
	float height = CAMERA_POSITION_WORLD.y - world.y;
	float detail = 1.0 - smoothstep(13.0, 40.0, height);
	vec2 slope = (swell.rg + chop.rg * 0.57 + fine.rg * 0.31 * detail) * wave_strength;
	float foam = 0.0;
	for (int i = 0; i < 5; i++) {
		ripple(wakes[i], world.xz, seconds, fine.b, slope, foam);
	}
	if (guest_seconds >= 0.0) {
		for (int i = 0; i < 5; i++) {
			ripple(guest_wakes[i], world.xz, guest_seconds, fine.b, slope, foam);
		}
	}
	float depth = depth_fraction + wave_strength * (0.024 * swell.b + 0.011 * chop.b);
	float shore = 1.0 - smoothstep(0.0, 0.079, depth);
	vec3 sight = normalize(CAMERA_POSITION_WORLD - world);
	vec3 normal = normalize(vec3(slope.x * 0.29, 1.0, slope.y * 0.29));
	vec3 ray = reflect(-sight, normal);
	float grazing = 1.0 - clamp(dot(sight, normal), 0.0, 1.0);
	vec3 pool = lake_bed(COLOR.rgb, depth, grazing, swell.b, chop.b, fine.b, shore);

	// Project in the viewing direction so the distortion rotates with
	// the observer, including when a photo is taken from the opposite bank.
	vec3 warp = mat3(VIEW_MATRIX) * vec3(slope.x, 0.0, slope.y);
	vec2 uv = vec2(SCREEN_UV.x, 1.0 - SCREEN_UV.y);
	vec2 shift = vec2(warp.x * 0.064, 0.028 * warp.y - 0.071 * warp.z);
	shift.x *= VIEWPORT_SIZE.y / VIEWPORT_SIZE.x;
	uv += clamp(shift, vec2(-0.078), vec2(0.078));
	vec3 echo = texture(reflected, clamp(uv, vec2(0.002), vec2(0.998))).rgb;
	vec3 sky = distant_sky(ray, swell.b + 0.48 * chop.b);
	// The captured scene has already passed through the compatibility
	// tone mapper once. Recover some light before compositing it again.
	vec3 lit = echo * vec3(1.39, 1.28, 1.30) + 0.086 * sqrt(max(echo, vec3(0.0)));
	sky = mix(sky, min(lit, vec3(1.85)), reflection_level);
	float fresnel = 0.145 + 0.77 * pow(grazing, 2.44);
	vec3 water = mix(pool, sky, fresnel * (1.0 - 0.56 * shore));
	float glitter = smoothstep(0.51, 0.72, slope.y + 0.27 * fine.b) * detail;
	water += sheen(ray, echo, 158.0, reflection_level) * 0.99;
	water += glitter * vec3(0.61, 1.02, 1.16) + foam * vec3(0.41, 0.93, 1.08);
	ALBEDO = water;
}
