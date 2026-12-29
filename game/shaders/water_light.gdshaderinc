// The same sky colours and solar position illuminate the liquid and
// frozen surface. At a low angle the highlight stretches along the water.
uniform vec3 sun_ray = vec3(0.52, 0.29, -0.85);
uniform vec3 sunlight : source_color = vec3(1.0, 0.76, 0.48);
uniform float darkness : hint_range(0.0, 1.0) = 0.0;
uniform float polar : hint_range(0.0, 1.0) = 0.0;

float glint_path(vec3 ray, vec3 light, float width) {
	vec3 gap = ray - normalize(light);
	float feather = mix(0.24, 0.97, smoothstep(0.05, 0.74, light.y));
	float radius = dot(gap.xz, gap.xz) + gap.y * gap.y * feather;
	return exp(-radius * width) + 0.19 * exp(-radius * width * 0.19);
}

vec3 sheen(vec3 ray, vec3 echo, float width, float level) {
	float night = max(darkness, polar);
	// A bright patch in the mirror helps distinguish open sky from
	// a tower in front of the sun. The distant sky has no capture.
	float visible = smoothstep(0.18, 0.78, dot(echo, vec3(0.36, 0.54, 0.1)));
	float exposure = mix(1.0, 0.14 + 0.86 * visible, level);
	float day = glint_path(ray, sun_ray, width) * (1.0 - night);
	float moon = glint_path(ray, vec3(-0.74, 0.42, 0.86), width * 1.18) * night;
	vec3 dawn = mix(vec3(0.99, 0.95, 0.85), sunlight, 0.56);
	return exposure * (dawn * day + vec3(0.58, 0.74, 0.99) * moon * 0.79);
}
