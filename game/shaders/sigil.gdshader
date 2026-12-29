shader_type spatial;
render_mode unshaded, cull_disabled, blend_add, depth_draw_never, shadows_disabled;
uniform sampler2D seal : source_color, filter_linear_mipmap;
uniform vec3 tint : source_color = vec3(1.0);
uniform float opacity = 1.0;

void fragment() {
	vec4 pixel = texture(seal,UV);
	ALBEDO = pixel.rgb*tint*2.35;
	ALPHA = pixel.a*opacity;
}
