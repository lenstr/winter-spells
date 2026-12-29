shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, depth_test_disabled, fog_disabled, shadows_disabled, blend_add;

// Flash on the visible surface only. A light on a thin wall must not
// illuminate the room on its far side. Surface depth and albedo come
// from this player's view before transparent particles are composited.
uniform sampler2D colour : hint_screen_texture, filter_linear, repeat_disable;
uniform sampler2D depths : hint_depth_texture, filter_nearest, repeat_disable;
uniform vec3 normal_world = vec3(0.0, 1.0, 0.0);
uniform vec3 tint : source_color;
uniform float time = 0.0;
uniform float strength = 0.0;

void vertex() {
	POSITION = vec4(VERTEX.xy, 1.0, 1.0);
}

void fragment() {
	float depth = textureLod(depths, SCREEN_UV, 0.0).r;
	vec4 clip = vec4(SCREEN_UV * 2.0 - 1.0, mix(CLIP_SPACE_FAR, 1.0, depth), 1.0);
	vec4 view = INV_PROJECTION_MATRIX * clip;
	vec3 point = (INV_VIEW_MATRIX * view).xyz / max(0.00001, view.w);
	vec3 offset = point - MODEL_MATRIX[3].xyz;
	vec3 face = cross(dFdx(point), dFdy(point));
	face *= inversesqrt(max(0.00000000001, dot(face, face)));
	if (dot(offset, offset) > 12.25 || strength <= 0.0) {
		discard;
	}
	float height = dot(offset, normal_world);
	if (height < -0.11) {
		discard;
	}
	vec3 incoming = normal_world * 0.47 - offset;
	float d2 = max(0.0001, dot(incoming, incoming));
	float alignment = abs(dot(face, incoming)) * inversesqrt(d2);
	vec3 stone = textureLod(colour, SCREEN_UV, 0.0).rgb;
	vec3 surface = (0.12 + stone * 0.84) * (0.45 + 0.55 * alignment);
	float reach = 1.0 - smoothstep(4.0, 11.0, d2);
	float flash = strength * 1.62 * reach / (0.34 + d2);
	// A thin expanding wave crawls over the relief around the strike.
	float r = length(offset - normal_world * height);
	float wave = (r - 0.13 - time * 2.42) / (0.012 + time * 0.08);
	float ripple = 0.23 * exp(-wave * wave) * (1.0 - smoothstep(0.0, 0.15, abs(height)));
	ALBEDO = tint * surface * flash + (tint + 0.26) * ripple * strength;
	ALPHA = smoothstep(-0.11, -0.022, height);
}
