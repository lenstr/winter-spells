shader_type spatial;
render_mode diffuse_burley;

uniform sampler2D patchwork : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D grass : source_color, filter_linear_mipmap_anisotropic, repeat_enable;

void fragment() {
	vec3 field = texture(patchwork,UV).rgb;
	vec3 blades = texture(grass,UV*29.0).rgb;
	ALBEDO = COLOR.rgb * field * (0.53 + 0.84 * blades);
	ROUGHNESS = 0.92;
	SPECULAR = 0.12;
}
