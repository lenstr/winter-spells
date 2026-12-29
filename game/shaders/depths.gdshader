shader_type spatial;
render_mode unshaded, cull_front, fog_disabled, shadows_disabled;

uniform vec3 sand : source_color = vec3(0.35,0.585,0.63);
uniform vec3 shallow : source_color = vec3(0.16,0.64,0.84);
uniform vec3 deep : source_color = vec3(0.035,0.185,0.361);
uniform float clarity:hint_range(0.02,0.08) = 0.044;
varying vec3 point;
varying vec3 eye;

void vertex() {
	point=VERTEX;
	eye=(inverse(MODEL_MATRIX)*vec4(CAMERA_POSITION_WORLD,1.0)).xyz;
}

float caustic(vec2 p, float t) {
	vec2 pulse=vec2(0.0);
	for(int i=0;i<3;i++) {
		p=mat2(vec2(0.8,0.6),vec2(-0.6,0.8))*p;
		pulse+=sin(p+0.85*pulse.yx+vec2(t,-t));
		p*=1.63;
		t*=-1.24;
	}
	float filaments=dot(pulse,vec2(0.64,0.78));
	return 0.18/(0.18+filaments*filaments*12.0);
}

void fragment() {
	vec3 ray=normalize(point-eye);
	float surface=smoothstep(0.04,0.52,ray.y);
	float range=distance(point,eye);
	vec3 haze=mix(deep,shallow,smoothstep(-0.35,0.9,ray.y));
	float light=exp(-range*clarity);
	vec2 uv=point.xz+0.34*sin(point.zx*0.82+TIME*0.38);
	float ripple=caustic(uv*1.51,TIME*0.47);
	float bands=sin(point.z*9.0+sin(point.x*2.0+sin(point.z))+0.7*sin(point.x*4.0+point.z));
	vec2 grain=floor(point.xz*94.0);
	float fleck=fract(52.982*fract(dot(grain,vec2(0.06711,0.00583))));
	float nearby=1.0-smoothstep(5.0,19.0,range);
	vec3 bottom=sand*(0.89+ripple*0.38+(bands*0.055+fleck*0.106)*nearby);
	vec3 water=mix(haze,bottom,(1.0-smoothstep(-14.74,-14.5,point.y))*light);
	water=mix(water,vec3(0.22,0.85,1.0)*(0.81+ripple*0.51),surface*light);
	// A short integral in camera space holds the shafts still while orbiting.
	float sum=0.0;
	for(int i=0;i<5;i++) {
		float reach=(float(i)+0.5)*1.3;
		vec3 sample_at=eye+ray*min(reach,range);
		vec2 q=sample_at.xz+sample_at.y*vec2(0.225,0.392);
		float beam=sin(q.y*2.8+TIME*0.43+sin(q.x+TIME*0.22));
		sum+=pow(0.5+0.5*beam,9.0)*(0.58+0.42*cos(q.x*1.3));
	}
	ALBEDO=water+sum*vec3(0.032,0.078,0.092)*smoothstep(-0.77,0.5,ray.y);
}
