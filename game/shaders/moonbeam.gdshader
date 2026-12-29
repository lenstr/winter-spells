shader_type spatial;
render_mode unshaded, blend_mix, cull_disabled, depth_draw_never, shadows_disabled, fog_disabled, skip_vertex_transform;

// A ribbon between two points that always turns its flat side to the eye.
uniform vec3 start;
uniform vec3 end;
uniform vec4 tint : source_color = vec4(1.0, 0.97, 0.84, 1.0);
uniform float width = 0.19;
uniform float strength = 1.0;
varying vec2 at;
varying float reach;

void vertex() {
	vec3 a = (VIEW_MATRIX * vec4(start, 1.0)).xyz;
	vec3 b = (VIEW_MATRIX * vec4(end, 1.0)).xyz;
	vec3 along = b - a;
	reach = length(along);
	vec3 middle = mix(a, b, VERTEX.x);
	vec3 side = normalize(cross(along, middle));
	at = vec2(VERTEX.x, VERTEX.y);
	// Across the lake the ribbon keeps a readable thickness.
	float spread = width * max(1.0, length(middle) / 15.0);
	VERTEX = middle + side * VERTEX.y * spread;
	NORMAL = vec3(0.0, 0.0, 1.0);
}

void fragment() {
	float across = abs(at.y);
	float core = smoothstep(0.34, 0.0, across);
	float haze = pow(max(0.0, 1.0 - across), 2.4);
	float metres = at.x * reach;
	float dust = 0.5 + 0.5 * sin(metres * 5.3 - TIME * 3.4 + sin(metres * 1.7 + at.y * 4.0) * 2.0);
	ALBEDO = mix(tint.rgb, vec3(1.0), core * 0.5);
	ALPHA = clamp(core * 0.95 + haze * (0.24 + 0.3 * dust), 0.0, 1.0) * strength;
}
