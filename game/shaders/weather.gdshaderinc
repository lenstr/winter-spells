// The same deterministic volume is visible to the main and reflected
// cameras. Move each particle in world space before wrapping around the eye.
global uniform vec4 valley_wind;
uniform sampler2D shelter : filter_nearest, repeat_disable, hint_default_black;
uniform vec4 shelter_area = vec4(0.0);
uniform float shelter_scale = 63.75;
uniform vec3 anchor = vec3(0.0);
uniform float seconds = 0.0;
uniform float wind_distance = 0.0;
uniform int distant = 9200;
uniform float storm : hint_range(0.0, 1.0) = 0.0;
uniform float opacity : hint_range(0.0, 1.0) = 1.0;
uniform bool petals = false;
uniform bool fireflies = false;
uniform sampler2D silhouette : source_color, filter_linear_mipmap, repeat_disable;
varying vec3 tint;
varying vec2 spin;
varying float alpha;
varying float blur;

vec3 weather_seed(float index) {
	vec3 seed = fract(vec3(index) * vec3(0.1031, 0.1030, 0.0973));
	seed += dot(seed, seed.yzx + 33.33);
	return fract((seed.xxy + seed.yzz) * seed.zyx);
}

float shelter_height(vec2 at) {
	vec2 uv = (at - shelter_area.xy) / max(vec2(0.01), shelter_area.zw);
	if (shelter_area.z > 0.0 && all(greaterThanEqual(uv, vec2(0.0))) && all(lessThan(uv, vec2(1.0)))) {
		return textureLod(shelter, uv, 0.0).r * shelter_scale;
	}
	return 0.0;
}

void vertex() {
	float id = float(INSTANCE_ID + 891);
	vec3 span = vec3(70.0, 32.0, 70.0);
	float centre_height = 8.0;
	bool close_flurry = false;
#ifndef PETALS
	if (!fireflies) {
		// Near squalls are a second, smaller volume. Changing the gust
		// strength never stretches the trajectories of the distant flakes.
		close_flurry = INSTANCE_ID >= distant;
		if (close_flurry) {
			span = vec3(21.5, 13.5, 21.5);
			centre_height = 3.0;
		} else if (INSTANCE_ID % 5 == 0) {
			span = vec3(44.0, 22.0, 44.0);
			centre_height = 5.0;
		}
	}
#endif
	vec3 birth = weather_seed(id) * span;
	vec3 variety = weather_seed(id + 243.93);
	float phase = variety.y * TAU;
	float gust = sin(seconds * 0.49 + birth.z * 0.185);
	float drift = sin(seconds * 1.52 + phase);
	vec3 p = birth;
	p.x += seconds * 0.271 + drift * 0.29 + gust * 1.12;
	p.z += cos(seconds * 0.83 + phase * 1.7) * 0.43 + 0.29 * gust;
	p.y -= seconds * (0.515 + variety.x * 0.826) + 0.183 * drift;
	float angle = phase + seconds * (0.44 + variety.y);
	float tilt = 1.0;
	float diameter = 0.031 + 0.079 * variety.x * variety.x;
#ifdef PETALS
	p.x += seconds * 0.41 + 0.66 * gust + 0.37 * drift;
	p.z += sin(seconds * 1.71 + phase) * 0.48;
	p.y += seconds * (petals ? 0.18 : 0.05) + 0.21 * sin(phase + seconds * 2.23);
	angle += 0.7 * gust + drift;
	tilt = 0.22 + 0.78 * abs(sin(phase + seconds * (0.78 + variety.x)));
	diameter = (0.145 + variety.x * 0.136) * (petals ? 0.57 : 1.0);
#else
	// Preserve the spread of the original stream, rotating all trajectories
	// with the direction used for the trees and the meadow.
	vec2 flow = valley_wind.xy;
	mat2 heading = mat2(flow, vec2(-flow.y, flow.x));
	mat2 original = mat2(vec2(0.811534, -0.584305), vec2(0.584305, 0.811534));
	vec2 blow = vec2(1.0 + variety.z * 0.38, 0.56 + variety.y * 0.33) * wind_distance;
	blow.x += storm * (drift * 0.34 + gust);
	blow.y += storm * (1.16 * sin(seconds * 1.35 + birth.x * 0.36) + 0.28 * drift);
	p.xz += heading * original * blow;
	p.y -= wind_distance * (0.13 + variety.z * 0.17);
	if (close_flurry) {
		diameter *= 1.3 + 0.8 * storm;
	}
#endif
	vec3 centre = anchor + vec3(0.0, centre_height, 0.0);
	vec3 local = mod(p - centre + span * 0.5, span) - span * 0.5;
	p = centre + local;
	if (fireflies) {
		p.y = 0.68 + birth.y * 0.091 + 0.28 * drift + 0.18 * gust;
		local.y = p.y - anchor.y;
		diameter = 0.29 + variety.x * 0.22;
	}
	vec4 eye = VIEW_MATRIX * vec4(p, 1.0);
	float fade = 1.0 - smoothstep(0.376, 0.499, max(abs(local.x), abs(local.z)) / span.x);
	fade *= 1.0 - smoothstep(0.375, 0.5, abs(local.y) / span.y);
	fade *= smoothstep(0.88, 3.8, -eye.z);
	float roof = shelter_height(p.xz);
	fade *= smoothstep(roof, roof + 0.18, p.y);
	float ruler = VIEWPORT_SIZE.y * abs(PROJECTION_MATRIX[1][1]) / max(0.01, -2.0 * eye.z);
	float pixels = ruler * diameter;
	spin = vec2(cos(angle), sin(angle));
	blur = 1.0 - smoothstep(1.45, 5.7, -eye.z);
	alpha = opacity * fade;
	vec2 corner = VERTEX.xy;
#ifdef PETALS
	vec3 amber = mix(vec3(1.02, 0.27, 0.25), vec3(1.23, 1.39, 0.93), variety.y);
	vec3 rose = mix(vec3(1.0, 0.49, 0.69), vec3(1.15, 1.18, 1.27), variety.y);
	tint = (petals ? rose : amber) * (0.67 + 0.44 * tilt);
	alpha *= smoothstep(0.78, 3.0, pixels);
	corner.x *= tilt;
	corner = mat2(vec2(spin.x,spin.y),vec2(-spin.y,spin.x)) * corner;
#else
	if (fireflies) {
		float pulse = 0.5 + 0.5 * sin(seconds * (1.7 + variety.x) + phase);
		tint = vec3(3.2, 2.26, 0.47) * (0.14 + pulse * pulse);
	} else {
		tint = mix(vec3(0.69, 0.84, 1.0), vec3(1.0, 0.9, 0.79), variety.x);
		tint *= mix(0.63, 1.33, variety.y);
		if (close_flurry) {
			alpha *= 0.56 + 0.42 * storm;
		}
		alpha *= smoothstep(0.13, 1.8, pixels);
		vec2 wind = (VIEW_MATRIX * vec4(1.2322 * flow.x, -0.44, 1.2322 * flow.y, 0.0)).xy;
		corner += wind * dot(wind, corner) * storm * (close_flurry ? 1.65 : 0.64);
	}
#endif
	if (alpha < 0.006) {
		POSITION = vec4(2.0, 2.0, 2.0, 1.0);
	} else {
		eye.xy += corner * clamp(pixels, 1.9, 78.0) / max(0.01, ruler);
		POSITION = PROJECTION_MATRIX * eye;
	}
}

void fragment() {
#ifdef PETALS
	vec4 leaf = texture(silhouette, UV);
	ALBEDO = tint * leaf.rgb;
	ALPHA = alpha * leaf.a;
#else
	vec2 v = UV * 2.0 - 1.0;
	float r2 = dot(v, v);
	float light;
	if (fireflies) {
		light = exp(-r2 * 116.0) + 0.19 * exp(-r2 * 5.0);
	} else {
		vec2 axis = mat2(vec2(spin.x,spin.y),vec2(-spin.y,spin.x)) * v;
		// The squared cosine of three times the angle gives six arms.
		float spoke = axis.x * (axis.x * axis.x - 3.0 * axis.y * axis.y);
		float arms = spoke * spoke / max(0.000001, r2 * r2 * r2);
		float facet = 1.0 - smoothstep(0.016, 0.145 + 0.15 * arms, r2);
		float bokeh = (1.0 - smoothstep(0.35, 1.0, r2)) * 0.32;
		light = mix(facet * 0.68 + exp(-5.4 * r2) * 0.32, bokeh, blur);
	}
	ALBEDO = tint;
	ALPHA = light * alpha;
#endif
}
