shader_type canvas_item;
render_mode unshaded;

uniform float depth = 1.0;
uniform float crossing = 0.0;
uniform float danger = 0.0;
// A cloud of bubbles hides the change of storey inside a current.
uniform float bubbles = 0.0;
uniform float seconds = 0.0;

float random(vec2 cell) {
	return fract(sin(dot(cell,vec2(12.9898,78.233)))*43758.5453);
}

float cloud(vec2 uv, float size) {
	vec2 cell=floor(uv);
	float seed=random(cell);
	vec2 centre=vec2(0.5)+0.18*vec2(sin(seed*51.0+seconds*2.1),cos(seed*37.0));
	float radius=size*(0.62+0.38*random(cell+7.1));
	float gap=length(fract(uv)-centre);
	float rim=1.0-smoothstep(0.0,0.05,abs(gap-radius));
	float glint=1.0-smoothstep(0.02,0.08,length(fract(uv)-centre+vec2(radius*0.45)));
	return rim*0.55+glint*0.7+0.12*step(gap,radius);
}

void fragment() {
	vec2 edge=UV*2.0-1.0;
	vec3 tint=mix(vec3(0.035,0.23,0.40),vec3(0.295,0.74,0.87),crossing);
	tint=mix(tint,vec3(0.89,0.22,0.25),danger);
	float shade=depth*(0.053+dot(edge,edge)*0.132);
	COLOR=vec4(tint,mix(shade,1.0,max(crossing,danger)));
	if (bubbles>0.0) {
		float aspect=SCREEN_PIXEL_SIZE.y/SCREEN_PIXEL_SIZE.x;
		vec2 at=vec2(UV.x*aspect,UV.y);
		float foam=cloud(at*vec2(4.0)+vec2(0.0,seconds*2.6),0.31);
		foam+=cloud(at*vec2(7.0)+vec2(3.7,seconds*4.4),0.3);
		foam+=0.7*cloud(at*vec2(12.0)+vec2(9.1,seconds*7.0),0.28);
		vec3 water=mix(vec3(0.10,0.50,0.68),vec3(0.36,0.83,0.92),1.0-UV.y);
		vec3 paint=mix(water,vec3(0.90,1.0,1.0),clamp(foam,0.0,1.0));
		float veil=smoothstep(0.0,1.0,bubbles);
		COLOR=mix(COLOR,vec4(paint,1.0),clamp(veil+foam*bubbles*(1.0-veil),0.0,1.0));
	}
}
