shader_type spatial;
render_mode unshaded, cull_disabled;
uniform vec3 tint : source_color = vec3(0.26,0.96,0.92);
uniform float pulse = 0.0;

void vertex() {
	vec2 local = UV - 0.5;
	VERTEX.y += 0.012 * cos(length(local)*29.0 - TIME*2.7) + 0.006 * sin(local.x*20.0 + TIME*3.0);
}

void fragment() {
	vec2 local = UV - 0.5;
	float r = length(local);
	if (r > 0.5) {
		discard;
	}
	float a = atan(local.y,local.x) + TIME*0.52 + r*8.0;
	float flow = sin(a*4.0 + cos(a*3.0 + TIME*0.4) + r*12.0);
	float ribbon = pow(max(0.0,flow),5.0);
	float sparks = pow(max(0.0,cos(a*7.0 + TIME*0.96)*sin(r*42.0 - TIME*2.0)),4.0);
	vec3 liquid = tint*(0.47+0.93*(1.0-r)+ribbon+sparks+pulse);
	ALBEDO = liquid+vec3(0.7,0.89,1.0)*(ribbon*0.65+sparks);
}
