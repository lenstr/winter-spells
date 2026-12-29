shader_type spatial;
render_mode unshaded, cull_disabled, blend_add, depth_draw_never, shadows_disabled, fog_disabled;

uniform float show_time = 0.0;
uniform float period = 10.8;
varying vec3 ribbon;
varying vec3 radiance;
varying float glint;

vec3 trajectory(vec3 destination, vec4 motion, float t) {
	if (motion.w < 0.0) {
		vec3 start = vec3(sign(destination.x) * 4.7, 5.43, -10.4);
		vec3 p = mix(start, destination, t);
		p.y += 3.5 * t * (1.0 - t);
		p.x += 0.07 * sin(14.0 * t) * sin(PI * t);
		return p;
	}
	float travel = (1.0 - exp(-1.68 * t)) / 1.68;
	return destination + motion.xyz * travel - vec3(0.0, 1.62 * t * t, 0.0);
}

void vertex() {
	vec4 motion = INSTANCE_CUSTOM;
	float cue = COLOR.a * 13.0 - 2.0;
	float age = mod(show_time - cue, period);
	bool flash = motion.w == 0.0;
	bool launch = motion.w < 0.0;
	bool head = VERTEX.z > 0.5;
	float life = flash ? 0.51 : abs(motion.w);
	ribbon = VERTEX;
	radiance = vec3(0.0);
	glint = 0.0;
	if (age >= life || (flash && !head)) {
		POSITION = vec4(2.0, 2.0, 2.0, 1.0);
	} else {
		float lag = head ? 0.0 : VERTEX.y;
		float t = age - lag * min(age, launch ? 0.51 : 0.81);
		float phase = motion.x * 78.0 + 20.0 * age;
		float fade = 1.0 - smoothstep(0.42, 1.0, age / life);
		float flame = launch ? 1.0 : smoothstep(0.0, 0.16, age) * fade;
		float radius = launch ? 0.155 : 0.116;
		vec3 center = MODEL_MATRIX[3].xyz;
		vec3 here = trajectory(center, motion, t);
		vec4 point = VIEW_MATRIX * vec4(here, 1.0);
		radiance = COLOR.rgb * flame;
		glint = launch ? 1.0 : 0.7 + 0.3 * cos(phase);
		if (flash) {
			point.xy += VERTEX.xy * (0.68 + age * 3.1);
			radiance = COLOR.rgb * (1.0 - smoothstep(0.0, life, age));
			glint = 0.72;
		} else if (head) {
			point.xy += VERTEX.xy * radius * (launch ? 2.36 : 1.75);
		} else {
			vec3 shift = trajectory(center, motion, t + 0.01) - here;
			vec2 speed = (VIEW_MATRIX * vec4(shift, 0.0)).xy;
			vec2 side = vec2(-speed.y, speed.x) / max(0.0001, length(speed));
			point.xy += side * VERTEX.x * radius * (1.0 - 0.78 * lag);
		}
		POSITION = PROJECTION_MATRIX * point;
	}
}

void fragment() {
	if (ribbon.z > 0.5) {
		float r = dot(ribbon.xy, ribbon.xy);
		float core = exp(-19.0 * r);
		float halo = exp(-4.4 * r);
		ALBEDO = radiance * glint * (2.5 * halo + 8.0 * core);
	} else {
		float d = ribbon.x * ribbon.x;
		float trail = exp(-1.75 * ribbon.y) * (1.0 - ribbon.y);
		float sparks = pow(0.5 + 0.5 * cos(ribbon.y * 115.0 - glint * 3.0), 5.0);
		float grain = mix(1.0, 0.19 + 2.6 * sparks, smoothstep(0.04, 0.44, ribbon.y));
		ALBEDO = radiance * trail * grain * (0.68 * exp(-3.9 * d) + 4.6 * exp(-31.0 * d));
	}
	ALPHA = 1.0;
}
