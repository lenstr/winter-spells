shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, depth_test_disabled, fog_disabled, shadows_disabled;

// Keep the scene's point-light shadow maps, including self-shadowing and
// intervening architecture. Only soften pixels spanning a caster silhouette.
uniform sampler2D depth_map : hint_depth_texture, filter_nearest, repeat_disable;
uniform sampler2D colour : hint_screen_texture, filter_linear, repeat_disable;
uniform sampler2D left_mask : filter_linear, repeat_disable, hint_default_transparent;
uniform sampler2D right_mask : filter_linear, repeat_disable, hint_default_transparent;
uniform mat4 left_eye;
uniform mat4 right_eye;
uniform vec4 left_shape;
uniform vec4 right_shape;
uniform float left_reach = 6.6;
uniform float right_reach = 6.6;
uniform vec3 actor;
uniform float softness = 1.0;
uniform bool guide_only = false;

void vertex() {
	POSITION = vec4(VERTEX.xy, 1.0, 1.0);
}

const mat2 TURN = mat2(vec2(-0.737369, 0.67549), vec2(-0.67549, -0.737369));

// X is the distance to the caster, Y is the camera's focal length in
// UVs, Z is the luminous radius and W is the contribution of the lamp.
float contour(sampler2D silhouette, mat4 eye, vec4 shape, float reach, vec3 point) {
	if (shape.w <= 0.0) {
		return 0.0;
	}
	vec3 p = (eye * vec4(point, 1.0)).xyz;
	float along = -p.z;
	float behind = along - shape.x;
	if (behind < -0.22 || along < 0.1 || along > reach) {
		return 0.0;
	}
	vec2 uv = vec2(0.5) + vec2(p.x, -p.y) * (shape.y / along);
	if (min(uv.x, uv.y) < -0.05 || max(uv.x, uv.y) > 1.05) {
		return 0.0;
	}
	float centre = textureLod(silhouette, uv, 0.0).a;
	if (guide_only) {
		return centre * smoothstep(-0.22, 0.17, behind);
	}
	float spread = softness * shape.z * max(0.0, behind) / max(0.2, shape.x);
	float radius = shape.y * spread / along;
	if (radius < 0.0015) {
		return 0.0;
	}
	float coverage = centre;
	vec2 axis = vec2(0.0, 1.0);
	for (int i = 0; i < 12; i++) {
		axis = TURN * axis;
		vec2 offset = radius * axis * sqrt((float(i) + 0.5) / 12.0);
		coverage += textureLod(silhouette, uv + offset, 0.0).a;
	}
	coverage /= 13.0;
	float transition = smoothstep(0.012, 0.39, min(coverage, 1.0 - coverage));
	return transition * spread * clamp(3.1 * shape.w, 0.0, 1.0);
}

vec3 at_depth(vec2 uv, mat4 inverse_lens, float far_z) {
	float depth = textureLod(depth_map, uv, 0.0).r;
	vec4 clip = vec4(uv * 2.0 - 1.0, mix(far_z, 1.0, depth), 1.0);
	vec4 view = inverse_lens * clip;
	return view.xyz / max(0.00001, view.w);
}

void fragment() {
	vec3 local = at_depth(SCREEN_UV, INV_PROJECTION_MATRIX, CLIP_SPACE_FAR);
	vec3 point = (INV_VIEW_MATRIX * vec4(local, 1.0)).xyz;
	vec3 face = cross(dFdx(local), dFdy(local));
	face *= inversesqrt(max(0.00000000001, dot(face, face)));
	vec3 delta = point - actor;
	// Never project a contour over the caster itself.
	float detached = smoothstep(0.31, 0.65, length(delta.xz));
	float floor_mask = 1.0 - smoothstep(0.11, 0.44, delta.y);
	float falloff = max(detached, floor_mask);
	float spread = 0.0;
	if (dot(delta, delta) < 52.0 && falloff > 0.0) {
		spread = max(
			contour(left_mask, left_eye, left_shape, left_reach, point),
			contour(right_mask, right_eye, right_shape, right_reach, point)
		);
	}
	if (spread < 0.0001) {
		discard;
	}
	if (guide_only) {
		ALBEDO = vec3(0.0);
		ALPHA = spread * falloff * 0.51;
	} else {
		// Limit neighbours to the same plane and colour family. This
		// preserves a sharp step, grout line or border on the carpet.
		vec3 base = textureLod(colour, SCREEN_UV, 0.0).rgb;
		vec3 chroma = base / max(0.15, base.r + base.g + base.b);
		float radius = min(0.022, spread * PROJECTION_MATRIX[1][1] * 0.36 / max(0.23, -local.z));
		vec2 extent = radius * vec2(VIEWPORT_SIZE.y / VIEWPORT_SIZE.x, 1.0);
		vec2 axis = vec2(0.0, 1.0);
		vec3 sum = base;
		float total = 1.0;
		for (int i = 0; i < 12; i++) {
			axis = TURN * axis;
			float ring = (float(i) + 0.5) / 12.0;
			vec2 uv = SCREEN_UV + extent * axis * sqrt(ring);
			vec3 other = at_depth(uv, INV_PROJECTION_MATRIX, CLIP_SPACE_FAR);
			float gap = abs(dot(face, other - local));
			vec3 lit = textureLod(colour, uv, 0.0).rgb;
			vec3 tint = lit / max(0.15, lit.r + lit.g + lit.b);
			float weight = (1.0 - smoothstep(0.008, 0.034, gap)) * (1.0 - 0.51 * ring);
			weight *= 1.0 - smoothstep(0.094, 0.22, distance(chroma, tint));
			sum += lit * weight;
			total += weight;
		}
		ALBEDO = sum / total;
		ALPHA = 0.97 * falloff;
	}
}
