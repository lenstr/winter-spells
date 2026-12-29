shader_type spatial;
render_mode diffuse_burley;

// Editor view of a single toy part. The game casts these colours into
// vertices and draws them with the shared school material.
uniform vec4 top : source_color = vec4(1.0);
uniform vec4 bottom : source_color = vec4(1.0);
uniform vec2 span = vec2(0.0, 1.0);
uniform float glow = 0.0;
uniform float gilding = 0.0;
varying float rise;

void vertex() {
	rise = clamp((VERTEX.y - span.x) / span.y, 0.0, 1.0);
}

void fragment() {
	vec3 dye = mix(bottom.rgb, top.rgb, rise);
	ALBEDO = dye * (1.0 - step(0.001, glow));
	EMISSION = dye * glow;
	METALLIC = gilding * 0.65;
	ROUGHNESS = 0.82 - 0.62 * gilding;
}
