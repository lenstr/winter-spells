shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, shadows_disabled;

uniform float seconds = 0.0;
varying float strength;

void vertex() {
	float t = max(0.0, seconds - INSTANCE_CUSTOM.x);
	vec3 velocity = INSTANCE_CUSTOM.yzw;
	float life = 2.0 * velocity.y / 9.81;
	vec3 centre = MODEL_MATRIX[3].xyz + velocity * t;
	centre.y -= 4.905 * t * t;
	velocity.y -= 9.81 * t;
	strength = 1.0 - smoothstep(0.69, 1.0, t / max(0.001, life));
	// Stretch along the instantaneous projected velocity, including
	// the falling half of the arc, and round each drop at its apex.
	vec2 travel = (mat3(VIEW_MATRIX) * velocity).xy;
	float speed = length(travel);
	vec2 up = speed > 0.001 ? travel / speed : vec2(0.0, 1.0);
	vec2 offset = mat2(vec2(up.y, -up.x), up) * vec2(VERTEX.x, VERTEX.y * (1.0 + 0.49 * speed));
	vec4 position = VIEW_MATRIX * vec4(centre, 1.0);
	float size = length(MODEL_MATRIX[0].xyz);
	size = min(size, max(0.0, -position.z * 0.027)) * step(0.001, strength);
	position.xy += offset * size;
	POSITION = PROJECTION_MATRIX * position;
}

void fragment() {
	vec2 at = UV * 2.0 - 1.0;
	float rim = length(at);
	float spark = 1.0 - smoothstep(0.04, 0.34, length(at + vec2(0.23, 0.43)));
	float shell = smoothstep(0.32, 0.87, rim) + 0.66 * max(0.0, at.y);
	ALBEDO = COLOR.rgb * (0.53 + 0.52 * shell) + vec3(1.0, 1.19, 1.36) * spark;
	ALPHA = COLOR.a * strength * (0.82 + 0.17 * spark) * (1.0 - smoothstep(0.68, 1.0, rim));
}
