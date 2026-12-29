shader_type spatial;
render_mode unshaded, cull_disabled, blend_add, depth_draw_never, shadows_disabled;

float grain_at(vec2 point) {
	vec3 seed = fract(vec3(point.xyx)*0.1031);
	seed += dot(seed, seed.yzx + 33.33);
	return fract((seed.x+seed.y)*seed.z);
}

float grain(vec2 point) {
	vec2 origin = floor(point);
	vec2 blend = smoothstep(vec2(0.0),vec2(1.0),fract(point));
	float left = mix(grain_at(origin),grain_at(origin+vec2(0.0,1.0)),blend.y);
	float right = mix(grain_at(origin+vec2(1.0,0.0)),grain_at(origin+vec2(1.0)),blend.y);
	return mix(left,right,blend.x);
}

void vertex() {
	VERTEX.x += sin(TIME*2.55 + (1.0-UV.y)*5.3)*(1.0-UV.y)*0.071;
	VERTEX.z += 0.093*cos(UV.x*12.0+TIME*2.1);
}

void fragment() {
	vec2 uv = vec2(UV.x,1.0-UV.y);
	vec2 drift = vec2(uv.x*8.0,uv.y*2.9-TIME*2.7);
	float noise = grain(drift)*0.72+grain(drift*2.21)*0.28;
	float edge = pow(abs(uv.x-0.5)*2.0,2.0)*0.66;
	float fire = noise-uv.y*0.918-edge+0.172;
	float heat = smoothstep(-0.02,0.81,fire);
	ALBEDO = mix(vec3(1.86,0.12,0.008),vec3(4.0,2.44,0.39),heat);
	ALPHA = smoothstep(0.0,0.139,fire)*smoothstep(0.0,0.17,uv.y)*(1.0-smoothstep(0.757,1.0,uv.y));
}
