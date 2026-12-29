shader_type spatial;
render_mode cull_disabled, diffuse_burley;

uniform vec3 drop;
uniform float time;
uniform float flow;

varying float level;

void vertex() {
	// The horizontal component keeps its initial velocity while gravity
	// accelerates the tea downwards between the spout and the cup.
	float t = clamp(0.5 - VERTEX.y, 0.0, 1.0) * flow;
	vec3 centre = drop * vec3(t, t * (0.25 + 0.75 * t), t);
	vec3 axis = normalize(drop * vec3(1.0, 0.25 + 1.5 * t, 1.0));
	vec3 u = normalize(cross(axis, vec3(0.0, 0.0, 1.0)));
	vec3 v = cross(axis, u);
	float ripple = 1.0 + 0.065 * sin(19.0 * t - time * 13.0);
	VERTEX = centre + ripple * (VERTEX.x * u + VERTEX.z * v);
	NORMAL = normalize(NORMAL.x * u + NORMAL.z * v - axis * NORMAL.y);
	level = t;
}

void fragment() {
	float rim = pow(1.0 - abs(dot(VIEW, NORMAL)), 3.0);
	float bubbles = max(0.0, sin(21.0 * level - time * 12.0));
	ALBEDO = vec3(0.63, 0.234, 0.036);
	EMISSION = vec3(0.32, 0.116, 0.019) + vec3(0.55,0.22,0.09) * rim * bubbles;
	ROUGHNESS = 0.2;
	SPECULAR = 0.88;
}
