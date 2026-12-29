shader_type spatial;
render_mode unshaded, cull_back, depth_draw_never, blend_mix;

void fragment() {
	float edge = 1.0 - max(0.0,dot(NORMAL,VIEW));
	float crest = pow(edge,1.4);
	float spec = pow(max(0.0,dot(NORMAL, normalize(vec3(-0.3,0.48,0.82)))), 64.0);
	vec3 film = mix(vec3(0.21,0.75,1.0),vec3(1.0,0.62,0.98),0.5+0.5*sin(16.0*edge+TIME*1.1));
	ALBEDO = film*(0.6+crest) + vec3(1.7*spec);
	ALPHA = min(0.93,0.11+crest*0.92+spec);
}
