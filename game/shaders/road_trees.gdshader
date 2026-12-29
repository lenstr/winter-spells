shader_type spatial;
render_mode cull_disabled, diffuse_burley;

#include "res://game/shaders/breeze.gdshaderinc"

uniform sampler2D bark : source_color, filter_linear_mipmap,repeat_enable;
uniform sampler2D leaves : source_color, filter_linear_mipmap,repeat_enable;
uniform bool flip = false;
varying float branch;

void vertex() {
	branch = step(1.5,abs(UV.y-0.5));
	VERTEX += bend_plant(SAPLING, MODEL_MATRIX, VERTEX, NORMAL, UV, CAMERA_POSITION_WORLD, TIME);
}

void fragment() {
	vec2 grain = vec2(UV.x, (flip ? 3.0-UV.y : UV.y+2.0));
	vec4 pigment = branch > 0.5 ? texture(bark,grain) : texture(leaves,UV);
	if (pigment.a < 0.29) {
		discard;
	}
	ALBEDO = pigment.rgb * (branch > 0.5 ? vec3(0.68,0.49,0.39) : COLOR.rgb);
	EMISSION = ALBEDO * 0.064;
	ROUGHNESS = 0.88;
	SPECULAR = 0.14;
}
