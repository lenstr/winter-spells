shader_type spatial;
render_mode cull_disabled, diffuse_burley;

uniform sampler2D velvet : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D embroidery : source_color, filter_linear_mipmap_anisotropic;
uniform float magic = 0.0;
uniform float bend = 0.0;
uniform vec3 curl = vec3(-0.02, 0.118, 0.024);

void vertex() {
	// The hat is formed by 23 rings. Keep the wide brim fixed while the
	// top rings flex and the hanging star follows the final point.
	float row = 1.0 - UV.y;
	VERTEX += curl * bend * smoothstep(10.0 / 22.0, 1.0, row);
}

void fragment() {
	vec3 cloth = texture(velvet, UV).rgb;
	vec3 thread = texture(embroidery, UV).rgb;
	float fresnel = 1.0 - abs(dot(VIEW, NORMAL));
	float rim = fresnel * fresnel;
	ALBEDO = cloth * (0.97 + 0.13 * rim);
	ROUGHNESS = 0.91;
	SPECULAR = 0.21;
	EMISSION = vec3(1.0, 0.79, 0.45) * thread * (0.91 + 1.63 * magic)
		+ cloth * (0.078 + 0.16 * rim);
}
