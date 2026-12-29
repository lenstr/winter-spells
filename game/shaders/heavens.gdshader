shader_type sky;

uniform sampler2D panorama : source_color, filter_linear_mipmap, repeat_disable;
uniform vec3 zenith : source_color = vec3(0.28, 0.125, 0.557);
uniform vec3 horizon : source_color = vec3(1.0, 0.396, 0.196);
uniform vec3 sunlight : source_color = vec3(1.0, 0.596, 0.18);
uniform vec3 sun_ray = vec3(0.52, 0.29, -0.85);
uniform float daylight : hint_range(0, 1) = 0.0;
uniform float sunset : hint_range(0, 1) = 0.0;
uniform float canopy : hint_range(0, 1) = 0.0;
uniform float darkness : hint_range(0, 1) = 0.0;
uniform float aurora : hint_range(0, 1) = 0.0;
uniform float winter : hint_range(0, 1) = 0.0;
uniform float height_fog : hint_range(0, 1) = 0.0;
uniform float vapour = 0.0;
uniform vec3 mist : source_color = vec3(0.91, 0.61, 0.55);

float random_point(vec2 cell) {
	vec3 seed = fract(vec3(cell.xyx) * vec3(0.1031, 0.11369, 0.13787));
	seed += dot(seed, seed.yzx + 19.19);
	return fract((seed.x + seed.y) * seed.z);
}

vec3 ribbons(vec3 ray, float clock) {
	float angle = atan(ray.z, ray.x);
	vec3 polar = vec3(0.0);
	for (int i = 0; i < 3; i++) {
		float offset = float(i);
		float drift = clock * 0.22 + offset * 4.49;
		float roll = sin(3.0 * angle + drift) * 0.061 + sin(7.0 * angle - drift * 0.74) * 0.029;
		float folds = sin(8.0 * angle + sin(3.0 * angle + drift) * 3.0 - drift * 0.57) * 0.037;
		float h = ray.y - 0.18 - 0.108 * offset - roll - folds;
		float strand = angle * 177.0 + sin(angle * 16.0 + drift) * 4.0 + h * 6.0;
		float threads = 0.8 + 0.12 * sin(strand) + 0.08 * cos(strand * 2.39);
		float intensity = 0.54 + 0.37 * sin(4.0 * angle + drift);
		float edge = smoothstep(-0.057, 0.028, h) * exp(-max(0.0, h) * 9.4);
		vec3 hue = mix(vec3(0.08, 0.95, 0.74), vec3(0.42, 0.16, 0.97), smoothstep(0.0, 0.24, h));
		polar += hue * edge * threads * intensity;
	}
	return polar * smoothstep(0.05, 0.12, ray.y);
}

void sky() {
	vec3 ray = EYEDIR;
	float longitude = atan(ray.z, -ray.x) / PI + 0.12;
	float latitude = 0.855 - 1.9 * asin(clamp(ray.y, -1.0, 1.0)) / PI;
	vec2 uv = vec2(1.0 - abs(mod(longitude, 2.0) - 1.0), clamp(latitude, 0.0, 1.0));
	vec3 paint = texture(panorama, uv).rgb;
	vec3 pigment = pow(paint, vec3(2.2));
	float rise = smoothstep(0.14, 0.94, ray.y);
	float glow = pigment.r - 0.43 * pigment.b;
	float cloud = smoothstep(0.055, 0.78, glow + 0.05 * rise);
	vec3 sun = normalize(sun_ray);
	float separation = length(ray - sun);
	vec3 air = mix(horizon, zenith, rise);
	vec3 cloud_light = mix(horizon * 0.33 + zenith * 0.48, sunlight * 1.15 + horizon * 0.23,
			smoothstep(0.13, 0.53, pigment.g));
	air = mix(air, cloud_light, cloud * 0.87);
	air *= 0.71 + pigment.g * 0.45 + pigment.r * 0.26;
	float peaks = (1.0 - smoothstep(0.15, 0.25, ray.y)) * (1.0 - smoothstep(0.14, 0.63, glow));
	air = mix(air, paint * vec3(0.87, 0.96, 0.95) + horizon * pigment.g * 0.4, peaks);
	float disc = 1.0 - smoothstep(0.039, 0.044, separation);
	float scatter = 0.42 / (1.0 + separation * separation * 23.0) + 1.2 * exp(-separation * 19.0);
	float low_sun = sunset * exp(-separation * 2.7);
	vec3 sunspot = sunlight * (scatter + disc * 1.7) * (1.0 - peaks);
	air += sunspot;
	vec3 frost = paint * vec3(1.0, 0.92, 1.0);
	vec3 noon = mix(zenith, horizon, clamp(1.0 - ray.y * 1.5, 0.0, 1.0));
	noon = mix(noon, paint.bbb * vec3(1.12, 1.09, 1.19), cloud * 0.72);
	frost = mix(frost, noon * 0.68 + frost * 0.32, daylight * (1.0 - peaks) * 0.7);
	frost += sunspot * (0.13 + daylight * 0.47);
	frost *= mix(vec3(1.0), vec3(1.15, 0.64, 0.62), sunset * (0.61 + 0.26 * cloud));
	air = mix(air, frost, winter);
	air += vec3(0.62, 0.24, 0.05) * low_sun * (1.0 + 1.5 * cloud);
	vec3 night = paint * vec3(0.23, 0.26, 0.52) + vec3(0.022, 0.041, 0.109);
	float night_weight = max(darkness, aurora);
	air = mix(air, night, night_weight);
	if (winter + night_weight > 0.001) {
		float moon_gap = length(ray - normalize(vec3(-0.74, 0.42, 0.86)));
		float moon = 1.0 - smoothstep(0.053, 0.055, moon_gap);
		float craters = sin(153.0 * ray.x) * cos(176.0 * ray.z) + 0.64 * cos(249.0 * ray.y + 191.0 * ray.z);
		float moonshine = moon * (0.75 + craters * 0.083) + 0.49 * exp(-12.0 * moon_gap);
		air += vec3(1.0, 0.89, 0.62) * moonshine * max(winter, night_weight);
		vec2 chart = ray.xz * 133.0 / max(0.1, ray.y + 0.86);
		float star = smoothstep(0.94, 1.0, random_point(floor(chart)));
		star *= 1.0 - smoothstep(0.02, 0.15, length(fract(chart)-0.5));
		air += star * vec3(0.94, 0.87, 0.67) * max(0.46 * winter, night_weight) * smoothstep(0.12, 0.2, ray.y);
	}
	if (aurora > 0.0) {
		air += aurora * ribbons(ray, TIME);
	}
	vec3 veiled = mix(mist, vec3(0.033, 0.052, 0.131), smoothstep(0.02, 0.78, ray.y));
	air = mix(air, veiled + 0.11 * min(air, vec3(1.0)), canopy * 0.94);
	float scattering = vapour * (1.0 - smoothstep(0.06, 0.66, ray.y));
	vec3 haze = mix(vec3(0.23, 0.106, 0.043), vec3(0.014, 0.014, 0.107), winter);
	air += haze * scattering;
	air = mix(air, 1.22 * mist, 0.21 * scattering * peaks);
	COLOR = mix(air, mist, height_fog * (1.0 - smoothstep(-0.035, 0.165, ray.y)));
}
