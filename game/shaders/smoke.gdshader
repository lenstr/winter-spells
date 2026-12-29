shader_type spatial;
render_mode unshaded, cull_disabled, blend_mix, depth_draw_never, shadows_disabled;
varying float seed;

void vertex() {
	seed = float(INSTANCE_ID)*4.19;
	float size = length(MODELVIEW_MATRIX[0].xyz);
	POSITION = PROJECTION_MATRIX * vec4(MODELVIEW_MATRIX[3].xyz + vec3(VERTEX.xy*size,0.0),1.0);
}

void fragment() {
	vec2 p = UV*2.0-1.0;
	float phase = TIME*0.8 + seed;
	p += 0.09*vec2(sin(phase+p.y*7.0),sin(-phase+p.x*8.0));
	float cloud = smoothstep(0.0,1.0,1.0-length(p));
	ALBEDO = COLOR.rgb;
	ALPHA = cloud*COLOR.a;
}
