shader_type spatial;
render_mode unshaded, cull_disabled, blend_add, depth_draw_never, shadows_disabled, fog_disabled;

#include "res://game/shaders/canopy.gdshaderinc"
uniform bool garland = false;
uniform vec4 hue : source_color = vec4(1.0);
uniform float flare = 0.0;
uniform float gain = 1.0;
uniform float flicker = 0.0;
uniform float lens_bias = 0.0;
uniform float softness = 0.0;
uniform float radius_scale = 1.0;
varying float strength;

void vertex() {
	vec3 center = MODELVIEW_MATRIX[3].xyz;
	float radius = length(MODEL_MATRIX[0].xyz);
	float limit = lens_bias > 0.0 ? 0.76 : 0.56;
	float reach = min(radius * radius_scale, max(0.01, -center.z * limit));
	// Illuminate the front of the glass, keeping depth testing against
	// intervening arches and foliage. A distant glow cannot grow past
	// the size of the lamp's casing toward the camera.
	float gap = max(0.0, -center.z);
	float offset = min(gap * 0.22, min(radius * 0.23, lens_bias));
	center *= 1.0 - offset / max(0.01, gap);
	strength = smoothstep(0.17, 1.48, -center.z) * gain;
	strength *= 1.0 + flicker * sin(TIME * 4.7 + MODEL_MATRIX[3].x * 1.3 + MODEL_MATRIX[3].z * 2.8);
	if (garland) {
		uint side = CAMERA_VISIBLE_LAYERS & 786432u;
		if (side == 262144u || side == 524288u) {
			vec4 hero = side == 262144u ? wizard_left : wizard_right;
			strength *= 1.0 - bough_coverage(MODEL_MATRIX[3].xyz, CAMERA_POSITION_WORLD, -INV_VIEW_MATRIX[2].xyz, hero);
		}
		strength *= 1.0 - smoothstep(44.0, 57.0, gap);
	}
	POSITION = PROJECTION_MATRIX * vec4(center + vec3(VERTEX.xy * reach, 0.0), 1.0);
}

void fragment() {
	vec2 p = abs(UV * 2.0 - 1.0);
	float falloff = max(0.0, 1.0 - length(p));
	float arms = pow(max(0.0, 1.0 - sqrt(p.x) - sqrt(p.y)), 0.65);
	float fall = mix(falloff * falloff * falloff, falloff * falloff, softness);
	float light = fall + flare * (0.25 * pow(falloff, 12.0) + 2.4 * arms);
	ALBEDO = COLOR.rgb * hue.rgb * light * strength;
	ALPHA = COLOR.a * hue.a;
}
