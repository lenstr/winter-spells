shader_type spatial;
render_mode unshaded, cull_disabled, fog_disabled;

uniform sampler2D panorama : source_color, filter_linear_mipmap, repeat_enable;
uniform float offset = 0.0;
uniform float night = 0.0;

void fragment() {
	vec3 mountains = texture(panorama, UV + vec2(offset,0.0)).rgb;
	ALBEDO = mountains * mix(vec3(0.94), vec3(0.18,0.22,0.48), night);
}
