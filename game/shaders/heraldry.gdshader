shader_type spatial;
render_mode cull_disabled, diffuse_burley;

uniform sampler2D velvet : source_color, filter_linear_mipmap_anisotropic;
uniform float shine = 0.23;
uniform float flutter = 0.0;
uniform float phase = 0.0;
uniform bool placard = false;

void vertex() {
	float hem = smoothstep(0.0, 1.54, -VERTEX.y);
	VERTEX.z += flutter * hem * sin(phase + VERTEX.x * 4.7 - VERTEX.y * 1.64);
}

void fragment() {
	vec4 cloth = texture(velvet, UV);
	if (cloth.a < 0.41) {
		discard;
	}
	ALBEDO = placard ? vec3(0.0) : cloth.rgb * 0.79;
	ROUGHNESS = 0.82;
	SPECULAR = 0.16;
	EMISSION = cloth.rgb * shine;
}
