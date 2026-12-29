uniform sampler2D matrices : filter_nearest, repeat_disable;

// The three texture pixels are the rows of an affine 3x4 transform.
// Right multiplication avoids transposing the matrix in the shader.
mat4 joint(float key) {
	int row = int(key);
	return mat4(
		texelFetch(matrices, ivec2(0, row), 0),
		texelFetch(matrices, ivec2(1, row), 0),
		texelFetch(matrices, ivec2(2, row), 0),
		vec4(0.0, 0.0, 0.0, 1.0)
	);
}

mat4 skin_matrix(vec4 bones, vec4 weights) {
	mat4 skin = joint(bones.x) * weights.x;
	if (weights.y > 0.0) {
		skin += joint(bones.y) * weights.y;
	}
	if (weights.z > 0.0) {
		skin += joint(bones.z) * weights.z;
	}
	if (weights.w > 0.0) {
		skin += joint(bones.w) * weights.w;
	}
	return skin;
}
