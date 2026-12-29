shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, blend_mix, shadows_disabled;

uniform vec2 source;
uniform vec2 looking;
uniform float angle;
uniform float reach;
uniform float notice;
uniform bool searching = false;
uniform int shade_count = 0;
uniform vec4 shades[4];
varying vec2 point;

void vertex() {
	point=VERTEX.xz;
}

bool shaded(vec2 to) {
	vec2 ray=to-source;
	ray+=vec2(lessThan(abs(ray),vec2(1e-5)))*1e-4;
	for (int i=0;i<shade_count;i++) {
		vec2 a=(shades[i].xy-shades[i].zw-source)/ray;
		vec2 b=(shades[i].xy+shades[i].zw-source)/ray;
		vec2 low=min(a,b);
		vec2 high=max(a,b);
		float entry=max(low.x,low.y);
		float leave=min(high.x,high.y);
		if (entry<leave && leave>0.0 && entry<1.0) {
			return true;
		}
	}
	return false;
}

void fragment() {
	vec2 gap=point-source;
	float r=length(gap);
	float ahead=dot(gap,looking)/max(0.0001,r);
	float arc=smoothstep(angle-0.017,angle+0.015,ahead);
	float centre=1.0-smoothstep(0.98,1.05,r);
	float rim=1.0-smoothstep(0.0,0.07,abs(r-reach+0.09));
	float side=1.0-smoothstep(0.0,0.05,abs(ahead-angle-0.02)*r);
	float inside=1.0-smoothstep(reach-0.05,reach,r);
	float pulse=0.92+0.08*sin(TIME*5.5);
	// Red spreads from the guard. The alarm starts when it touches you.
	float spread=1.0-smoothstep(-0.03,0.05,r-notice*reach);
	float front=(1.0-smoothstep(0.0,0.09,abs(r-notice*reach)))*step(0.02,notice);
	vec3 calm=searching ? vec3(1.0,0.46,0.08) : vec3(1.0,0.72,0.16);
	ALBEDO=mix(calm,vec3(1.0,0.12,0.16),spread);
	ALBEDO=mix(ALBEDO,vec3(1.0,0.96,0.86),0.7*max(front,max(rim,side*0.7)));
	float body=mix(0.52,0.66,spread);
	float beam=arc*inside*clamp(body+0.42*max(max(rim,front),side*0.7),0.0,0.95);
	ALPHA=shaded(point) ? 0.0 : pulse*max(beam,centre*0.34);
}
