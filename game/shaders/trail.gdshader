shader_type spatial;
render_mode cull_disabled, blend_mix, depth_draw_never, diffuse_burley;

#include "res://game/shaders/bounced.gdshaderinc"
#include "res://game/shaders/soil.gdshaderinc"

uniform sampler2D paving : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform vec3 path_color : source_color;
uniform bool woodland = false;
uniform bool lane = false;
uniform bool snow = false;
varying vec3 world;

void vertex() {
	world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	vec3 surface;
	float edge = min(UV.x,1.0-UV.x) * 2.0;
	float coverage = smoothstep(0.0,0.25,edge);
	if (woodland) {
		// The dirt remains continuous across forks and sharp turns. The
		// curve controls the width, never the spacing of the gravel.
		vec4 path = soil_sample(world.xz);
		float shoulder = edge + path.b * 0.43 + path.g * 0.32;
		coverage = smoothstep(0.0, 0.52, shoulder);
		float worn = smoothstep(0.26, 0.9, shoulder);
		float clods = path.g * (snow ? 0.42 : 1.09) + path.b * 0.43;
		vec3 bed = mix(vec3(0.72, 0.67, 0.62), vec3(0.98, 0.95, 0.93), worn);
		surface = path_color * bed * (1.0 + clods);
		surface = leaf_litter(surface, path, litter * (1.31 - 0.64 * worn));
		vec2 relief = vec2(dFdx(clods), dFdy(clods));
		NORMAL = normalize(NORMAL - vec3(relief * 0.46, 0.0));
	} else {
		vec3 stone = texture(paving, UV).rgb;
		float grain = dot(stone,vec3(0.21,0.71,0.08));
		vec2 polish = clamp(vec2(dFdx(grain),dFdy(grain)),vec2(-0.2),vec2(0.2));
		NORMAL = normalize(NORMAL-vec3(polish*0.49,0.0));
		vec3 earth = snow ? vec3(0.73,0.79,0.95) : vec3(0.57,0.37,0.22);
		surface = mix(earth,stone,smoothstep(0.0,0.15,edge));
		if (lane) {
			// The narrower lanes have worn shoulders. Powder fills more
			// of the mortar joints in winter than sand does in autumn.
			float wear = sin(27.5 * UV.y) * sin(18.9 * UV.y + 13.1 * UV.x);
			coverage = smoothstep(0.0, 0.42, edge + 0.095 * wear);
			surface = mix(surface, earth, (snow ? 0.6 : 0.21) + 0.08 * wear);
		}
	}
	ALBEDO = surface;
	EMISSION = surface * 0.022;
	vec3 weights = ground_weights(world, CAMERA_VISIBLE_LAYERS);
	float vertical = (INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).y;
	ALBEDO *= 1.0 - 0.42 * weights.b;
	EMISSION += (0.017 + surface) * bounce_light(world, weights, vertical, TIME);
	ROUGHNESS = snow ? 0.79 : 0.89;
	SPECULAR = 0.17;
	ALPHA = COLOR.a * coverage;
}
