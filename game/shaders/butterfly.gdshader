shader_type spatial;
render_mode cull_disabled, unshaded;

uniform sampler2D pattern : source_color, filter_linear_mipmap, repeat_disable;
uniform float seconds = 0.0;
uniform bool queen = false;

vec2 turn(vec2 p, float angle) {
	float c = cos(angle);
	float s = sin(angle);
	return vec2(p.x*c-p.y*s, p.x*s+p.y*c);
}

void vertex() {
	float t = INSTANCE_CUSTOM.r * TAU + seconds * (0.45 + 0.66 * INSTANCE_CUSTOM.g);
	float reach = 1.25 + 1.39 * INSTANCE_CUSTOM.b;
	float lift = 0.43 * sin(2.7*t) + 0.103 * cos(7.1*t);
	float wing = queen ? 0.21 + 0.31 * sin(2.8 * seconds) : 0.46 + 0.93 * sin(t*19.0);
	float bank = queen ? 0.0 : 0.34*sin(2.0*t);
	float pitch = queen ? 1.09 : 0.3 + 0.22 * cos(t * 2.7);
	float heading = queen ? -PI * 0.5 + 0.53*sin(0.71*seconds) : atan(sin(t), -1.36*cos(2.0*t));
	VERTEX.xy = turn(VERTEX.xy, (INSTANCE_CUSTOM.a > 0.5 ? PI - wing : wing) + bank);
	VERTEX.yz = turn(VERTEX.yz,pitch);
	VERTEX.zx = turn(VERTEX.zx,heading);
	vec3 flight = vec3(cos(t)*reach, lift, sin(2.0*t)*reach*0.68);
	VERTEX += (queen ? vec3(0.0,lift*0.64,0.0) : flight) / length(MODEL_MATRIX[0].xyz);
}

void fragment() {
	vec4 silk = texture(pattern,UV);
	if (silk.a < 0.35) {
		discard;
	}
	ALBEDO = silk.rgb * COLOR.rgb * 1.41;
}
