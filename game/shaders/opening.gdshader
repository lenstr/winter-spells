shader_type spatial;
render_mode unshaded, cull_disabled;

uniform float radius = 2.08;
uniform float seconds = 0.0;
varying vec2 point;

void vertex() {
	point=VERTEX.xz;
}

float lace(vec2 p, float t) {
	vec2 w=sin(p.yx*1.07+t*0.45)+0.4*cos(p*1.61-t*0.58);
	return 1.0-smoothstep(0.025,0.20,abs(sin(p.x+w.x)+cos(p.y+w.y)));
}

void fragment() {
	float d=length(point);
	float angle=atan(point.y,point.x);
	float edge=smoothstep(radius*0.53,radius,d);
	float wave=0.5+0.5*sin(17.0*d-2.9*seconds+sin(angle*3.0));
	float glint=lace(point*4.1,seconds)+0.56*lace(point.yx*6.7,-seconds);
	vec3 water=mix(vec3(0.006,0.091,0.22),vec3(0.015,0.66,0.85),edge);
	water+=vec3(0.13,0.57,0.81)*(0.29*glint+0.16*pow(wave,7.0));
	water+=vec3(0.16,1.2,1.7)*edge*edge*(0.68+glint);
	ALBEDO=water;
}
