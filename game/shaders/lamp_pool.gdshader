shader_type spatial;
render_mode unshaded, cull_back, blend_add, depth_draw_never, shadows_disabled, fog_disabled;

// Warm light of a street lantern on the sand. The sea bed is painted by
// the water shader and never receives the lamps of the scene.
varying vec3 world;

void vertex() {
	world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	float r = length(UV * 2.0 - 1.0);
	float falloff = 1.0 - smoothstep(0.0, 1.0, r);
	// The surface of the lake breaks the light into slow, soft ripples.
	float wave = sin(world.x * 2.3 + TIME * 0.8 + sin(world.z * 1.7 - TIME * 0.5) * 1.6);
	wave += sin(world.z * 2.9 - TIME * 0.7 + sin(world.x * 1.3 + TIME * 0.4) * 1.4);
	float ripple = 0.9 + 0.1 * wave;
	float haze = 1.0 - smoothstep(18.0, 46.0, distance(world, CAMERA_POSITION_WORLD));
	ALBEDO = COLOR.rgb * vec3(1.9, 1.35, 0.85);
	ALPHA = COLOR.a * falloff * falloff * ripple * haze;
}
