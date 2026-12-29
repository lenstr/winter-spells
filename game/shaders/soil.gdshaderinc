// The small strokes stay anchored to the ground across neighbouring
// meshes. A second, turned layer breaks up repetition at the larger scale.
uniform sampler2D soil : filter_linear_mipmap_anisotropic, repeat_enable;
uniform float litter = 0.0;

vec4 soil_sample(vec2 point) {
	vec2 wide = mat2(vec2(0.064, 0.047), vec2(-0.047, 0.064)) * point;
	vec4 patch = texture(soil, wide);
	vec2 offset = vec2(0.019, -0.027) * (patch.b - 0.5);
	vec4 fine = texture(soil, point * 0.182 + offset);
	return vec4(fine.rg - 0.5, (patch.b - 0.5) + 0.51 * (fine.b - 0.5), 1.0 - fine.a);
}

vec3 leaf_litter(vec3 base, vec4 soil_mask, float amount) {
	vec3 ochre = vec3(1.38, 0.96, 0.52);
	vec3 gold = vec3(1.92, 1.42, 0.73);
	vec3 leaf = mix(ochre, gold, clamp(soil_mask.g + 0.56, 0.0, 1.0));
	return base * mix(vec3(1.0), leaf, amount * soil_mask.a);
}
