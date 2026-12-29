shader_type canvas_item;

uniform sampler2D court : source_color, filter_linear, repeat_disable;
uniform vec2 focus = vec2(0.32, 0.45);
uniform float aspect = 1.77;

void fragment() {
	vec2 ratio = vec2(min(1.0, aspect / 1.778), min(1.0, 1.778 / aspect));
	vec2 point = (UV - 0.5) * ratio + 0.5;
	vec2 step_size = vec2(0.0032, 0.0058);
	vec3 backdrop = vec3(0.0);
	for (int x = -2; x <= 2; x++) {
		for (int y = -2; y <= 2; y++) {
			backdrop += texture(court, point + vec2(float(x),float(y)) * step_size).rgb;
		}
	}
	backdrop *= 0.04;
	float distance_to_center = length((UV - focus) * vec2(aspect, 1.0));
	vec3 sun = vec3(1.0, 0.76, 0.36);
	vec3 edges = mix(vec3(0.90, 0.31, 0.058), vec3(0.40, 0.08, 0.073), UV.x);
	vec3 color = mix(backdrop, edges, 0.42);
	color = mix(color, sun, 0.94 * (1.0 - smoothstep(0.0, 0.67, distance_to_center)));
	float grain = fract(52.982 * fract(dot(FRAGCOORD.xy, vec2(0.06711, 0.00583))));
	COLOR = vec4(color + grain * 0.018, 1.0);
}
