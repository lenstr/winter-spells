shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled, shadows_disabled, fog_disabled;

// Prints light up one after another as the spell runs along the trail.
uniform vec4 tint : source_color = vec4(0.13, 0.52, 1.0, 1.0);
uniform float front = 0.0;
uniform float fade : hint_range(0.0, 1.0) = 0.0;
varying float shown;
varying float spark;

void vertex() {
	float along = INSTANCE_CUSTOM.x;
	float age = front - along;
	shown = smoothstep(0.0, 0.7, age) * fade;
	spark = exp(-max(0.0, age) * 1.4) + 0.16 * sin(TIME * 3.1 - along * 1.7);
	VERTEX *= 0.72 + 0.28 * shown + 0.16 * exp(-pow(age - 0.7, 2.0) * 3.0);
}

void fragment() {
	ALBEDO = mix(tint.rgb, vec3(0.82, 0.97, 1.0), clamp(spark, 0.0, 0.85));
	ALPHA = shown * tint.a;
}
