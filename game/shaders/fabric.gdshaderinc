// Displace in bind space. Threads, raised trim and the cloth beneath
// share one wave. Fingers, faces and the rigid boots are never displaced.
uniform vec4 fabric_joints = vec4(-1.0);
uniform vec4 fabric_waves = vec4(0.0);
uniform vec3 fabric_response = vec3(0.0);

vec3 coat_motion(vec3 point) {
	float loose = 1.0 - smoothstep(0.294, 0.914, point.y);
	float phase = fabric_waves.x - 6.76 * point.y + point.x * 4.3;
	float rear = smoothstep(-0.355, 0.251, point.z);
	float fold = sin(phase + 7.0 * point.z) * 0.041;
	vec3 wave = vec3(
		0.044 * cos(phase - 0.18),
		fold + 0.026 * cos(phase) * rear,
		(0.046 * sin(phase) - fold * 0.68) * rear
	);
	wave.x += fabric_response.z * rear * 0.26;
	return wave * loose * fabric_waves.w;
}

vec3 fringe_motion(vec3 point, float strand) {
	vec3 local = point - vec3(-0.135, 1.119, 0.246);
	float along = min(1.16, length(local) * 1.34);
	float wave = fabric_waves.y + strand * 0.92 - along * 7.26;
	return vec3(
		-0.058 * sin(wave) + fabric_response.z * 0.13,
		0.081 * cos(wave + 0.26),
		0.043 * cos(wave - 0.75)
	) * along * along * (fabric_waves.w + 0.17);
}

vec3 hair_motion(vec3 point) {
	vec3 local = point - vec3(0.0, 1.393, -0.018);
	float tip = smoothstep(0.138, 0.517, -local.x) * smoothstep(0.184, 0.38, local.y);
	float phase = fabric_waves.z;
	vec3 hat = vec3(
		cos(phase) * 0.027,
		sin(phase) * 0.062,
		sin(phase + 0.81) * 0.048
	);
	float curl = smoothstep(0.019, 0.15, local.z)
		* (1.0 - smoothstep(-0.231, 0.113, local.y))
		* smoothstep(0.196, 0.342, length(local.xz));
	float flutter = sin(phase * 1.34 + 9.0 * local.x);
	vec3 fringe = vec3(
		0.019 * flutter - 0.11 * fabric_response.z,
		0.012 * cos(phase + 3.6 * local.z),
		-0.065 * fabric_response.y + 0.008 * flutter
	);
	return hat * tip * fabric_waves.w + fringe * curl;
}

vec3 fabric_motion(vec3 point, float bone) {
	if (bone == fabric_joints.x) {
		return coat_motion(point);
	}
	if (bone == fabric_joints.y) {
		return hair_motion(point);
	}
	if (bone == fabric_joints.z || bone == fabric_joints.w) {
		return fringe_motion(point, bone == fabric_joints.z ? 0.0 : 1.0);
	}
	return vec3(0.0);
}
