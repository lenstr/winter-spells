shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, depth_test_disabled, fog_disabled, shadows_disabled;

// The two split-screen views have their own depth and colour buffers.
// Blur only beyond the subject. Out-of-focus lights receive slightly
// more weight than their dark surroundings, as in a bright lens.
uniform sampler2D colour : hint_screen_texture, filter_linear_mipmap, repeat_disable;
uniform sampler2D distances : hint_depth_texture, filter_nearest, repeat_disable;
uniform float plane = 3.0;
uniform float strength = 1.0;

void vertex() {
	POSITION = vec4(VERTEX.xy, 1.0, 1.0);
}

void fragment() {
	vec2 uv = SCREEN_UV;
	float depth = textureLod(distances, uv, 0.0).r;
	vec4 clip = vec4(uv * 2.0 - 1.0, mix(CLIP_SPACE_FAR, 1.0, depth), 1.0);
	vec4 view = INV_PROJECTION_MATRIX * clip;
	float z = -view.z / max(0.00001, view.w);
	float amount = smoothstep(0.6, 4.7, z - plane) * strength;
	vec3 centre = textureLod(colour, uv, 0.0).rgb;
	vec3 result = centre;
	if (amount > 0.005) {
		vec2 radius = (VIEWPORT_SIZE.y / VIEWPORT_SIZE) * (0.0085 * amount);
		float level = log2(max(1.0, VIEWPORT_SIZE.y * radius.y * 0.56));
		vec3 sum = vec3(0.0);
		float weight = 0.0;
		vec2 axis = vec2(0.0, 1.0);
		for (int i = 0; i < 13; i++) {
			axis = mat2(vec2(-0.737369,0.67549), vec2(-0.67549,-0.737369)) * axis;
			vec2 tap = uv + axis * radius * sqrt((float(i) + 0.5) / 13.0);
			vec3 sample_colour = textureLod(colour, tap, level).rgb;
			float light = max(sample_colour.r, max(sample_colour.g, sample_colour.b));
			float power = 1.0 + 1.7 * pow(light, 4.0);
			sum += power * sample_colour;
			weight += power;
		}
		result = mix(centre, sum / weight, smoothstep(0.0, 0.48, amount));
	}
	ALBEDO = result;
	ALPHA = 1.0;
}
