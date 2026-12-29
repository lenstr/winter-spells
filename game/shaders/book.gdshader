shader_type canvas_item;
render_mode unshaded;

// Sample only this player's 3D viewport. The other half can keep moving
// without its HUD or highlights bleeding through the fold of the book.
uniform vec2 texel;
uniform vec4 paper;
uniform float edge_radius = 18.0;

float grain(vec2 coord) {
	vec3 sample_point = fract(vec3(coord.xyx) * vec3(0.1031, 0.1030, 0.0973));
	sample_point += dot(sample_point, sample_point.yzx + 33.33);
	return fract((sample_point.x + sample_point.y) * sample_point.z) - 0.5;
}

void fragment() {
	vec2 pixel = UV / texel;
	vec2 edge = abs(pixel - paper.xy) - paper.zw + vec2(edge_radius);
	float distance_to_paper = length(max(edge, vec2(0.0))) +
		min(max(edge.x, edge.y), 0.0) - edge_radius;
	vec3 ink = vec3(0.092, 0.123, 0.218);
	ink += vec3(0.021, 0.025, 0.048) * (1.0 - UV.y);
	ink += vec3(0.083) * grain(floor(pixel));
	ink += vec3(0.044, 0.031, 0.026) * exp(-abs(distance_to_paper) * 0.053);
	if (distance_to_paper > -1.0) {
		vec2 d = texel * 2.4;
		vec3 scene = texture(TEXTURE, UV).rgb * 0.12;
		for (int i = 0; i < 12; i++) {
			float angle = float(i) * 2.399963;
			vec2 delta = vec2(cos(angle), sin(angle)) * sqrt(float(i) + 1.0);
			scene += texture(TEXTURE, UV + delta * d).rgb * (0.88 / 12.0);
		}
		float shadow = 1.0 - 0.33 * exp(-abs(distance_to_paper) * 0.04);
		vec3 dusk = scene * vec3(0.46, 0.45, 0.51) * shadow + vec3(0.022, 0.017, 0.059);
		ink = mix(ink, dusk, smoothstep(-1.0, 0.7, distance_to_paper));
	}
	COLOR = vec4(ink, 1.0);
}
