shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, blend_add;

uniform float seconds;
uniform bool breath = false;
varying float life;

void vertex() {
	float t=fract(seconds*INSTANCE_CUSTOM.y+INSTANCE_CUSTOM.x);
	life=smoothstep(0.0,0.17,t)*(1.0-smoothstep(0.77,1.0,t));
	vec3 center=MODEL_MATRIX[3].xyz;
	center.y+=(breath?2.45:9.6)*t;
	center.x+=sin(t*8.6+INSTANCE_CUSTOM.x*9.92)*(breath?0.087:0.36);
	center.z+=cos(t*6.28+INSTANCE_CUSTOM.x*7.9)*0.09;
	float size=INSTANCE_CUSTOM.z*(0.47+0.77*t);
	vec3 point=(VIEW_MATRIX*vec4(center,1.0)).xyz+VERTEX*size;
	POSITION=PROJECTION_MATRIX*vec4(point,1.0);
}
void fragment() {
	vec2 d=UV*2.0-1.0;
	float r=length(d);
	float band=1.0-smoothstep(0.032,0.16,abs(r-0.77));
	float highlight=1.0-smoothstep(0.08,0.25,length(d+vec2(0.34,0.37)));
	ALBEDO=vec3(0.67,0.97,1.0);
	ALPHA=life*(0.32*band+0.84*highlight+0.072*(1.0-smoothstep(0.5,0.75,r)));
}
