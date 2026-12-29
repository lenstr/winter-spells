shader_type spatial;
render_mode unshaded, cull_disabled, blend_add, depth_draw_never, shadows_disabled, fog_disabled;

uniform vec4 tint : source_color = vec4(0.35, 0.94, 1.0, 1.0);
uniform float diameter = 0.39;
uniform float time_override = -1.0;
uniform int flight = 0;
uniform float ascent = 1.0;

varying float strength;

void vertex() {
	float t = time_override >= 0.0 ? time_override : TIME;
	vec3 origin = MODEL_MATRIX[3].xyz;
	float pulse;
	float diameter_scale = 1.0;
	if (flight == 0) {
		float phase = INSTANCE_CUSTOM.x + t;
		pulse = pow(max(0.0, sin(phase * 2.07)), 12.0);
		origin.y += sin(phase) * 0.118;
		diameter_scale = INSTANCE_CUSTOM.y;
	} else {
		float rise = fract(INSTANCE_CUSTOM.x + t * INSTANCE_CUSTOM.y);
		float spin = t * 0.093;
		float start = atan(MODEL_MATRIX[2].x, MODEL_MATRIX[2].z);
		float arm = INSTANCE_CUSTOM.z + rise * 0.14 * sin(7.0 * (spin + start));
		float level = flight == 2 ? rise * rise * rise : rise;
		vec3 local = vec3(sin(spin) * arm, ascent * level, cos(spin) * arm);
		origin += mat3(MODEL_MATRIX) * local;
		float flicker = 0.84 + 0.36 * cos(4.0 * t + start * 3.0);
		pulse = INSTANCE_CUSTOM.w * sin(PI * rise) * flicker;
	}
	vec3 centre = (VIEW_MATRIX * vec4(origin, 1.0)).xyz;
	float gap = -centre.z;
	float near = smoothstep(0.57, 1.86, gap);
	float far = 1.0 - smoothstep(43.0, 61.0, gap);
	strength = pulse * near * far;
	float size = min(diameter * diameter_scale, max(0.0, gap) * 0.114);
	// A dormant mote is a degenerate quad and consumes no fill rate.
	size *= smoothstep(0.003, 0.022, strength);
	vec3 point = centre + vec3(VERTEX.xy * size, 0.0);
	POSITION = PROJECTION_MATRIX * vec4(point, 1.0);
}

void fragment() {
	vec2 d = abs(2.0 * UV - 1.0);
	// A pair of inward quadratic arcs form each of the four points.
	vec2 arc = sqrt(d);
	float outline = arc.x + arc.y;
	float blur = max(0.048, fwidth(outline) * 0.57);
	float star = 1.0 - smoothstep(0.91 - blur, 0.99 + blur, outline);
	float halo = pow(max(0.0, 1.0 - length(d)), 3.2);
	ALBEDO = tint.rgb * (star * 2.41 + halo * 0.98);
	if (flight != 0) {
		float glow = 1.0 - smoothstep(0.07, 0.94, length(d));
		ALBEDO = tint.rgb * (glow * glow * 2.0 + star * 1.84);
	}
	ALPHA = strength * tint.a;
}
