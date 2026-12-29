shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled;

// UV.x runs across the stream and UV.y is the distance from its source in
// metres. The crest is a real swell, so the pearl can ride on its front.
uniform float crest = -9.0;
uniform float inward = 1.0;
uniform float strength : hint_range(0.0, 1.0) = 1.0;
uniform vec4 deep : source_color = vec4(0.03, 0.27, 0.5, 1.0);
uniform vec4 shallow : source_color = vec4(0.16, 0.74, 0.84, 1.0);
uniform vec4 foam : source_color = vec4(0.9, 1.0, 0.97, 1.0);
varying float swell;

void vertex() {
	float gap = (UV.y - crest) * inward;
	float front = exp(-gap * gap * (gap > 0.0 ? 9.0 : 1.7));
	swell = front * strength;
	float bank = 1.0 - pow(abs(UV.x * 2.0 - 1.0), 3.0);
	VERTEX.y += (0.17 * swell + 0.012 * sin(UV.y * 9.0 - TIME * 2.6 * inward)) * bank;
}

void fragment() {
	float side = abs(UV.x * 2.0 - 1.0);
	float flow = UV.y - TIME * 0.62 * inward;
	float web = sin(flow * 11.0 + sin(UV.x * 9.0 + TIME) * 1.6);
	web = max(web, sin(flow * 7.3 - UV.x * 12.0 + sin(TIME * 0.7) * 2.0));
	float ripple = smoothstep(0.86, 0.97, web);
	vec3 water = mix(deep.rgb, shallow.rgb, 0.25 + 0.4 * swell + 0.35 * ripple);
	float lace = smoothstep(0.62, 0.9, swell + 0.16 * sin(UV.x * 34.0 + TIME * 5.0));
	float edge = smoothstep(0.8, 0.94, side + 0.035 * sin(UV.y * 13.0 + TIME * 1.6));
	ALBEDO = mix(water, foam.rgb, max(lace * strength, edge * 0.72));
	ALPHA = (0.84 + 0.12 * swell) * (1.0 - smoothstep(0.955, 1.0, side));
}
