shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, shadows_disabled, blend_add, fog_disabled;

varying vec3 light;
varying float power;
varying float side;
varying float filament;

void vertex() {
	vec3 start = MODEL_MATRIX[3].xyz;
	vec3 span = MODEL_MATRIX[2].xyz;
	float width = max(length(span), 0.02);
	float phase = INSTANCE_CUSTOM.x;
	float arc = INSTANCE_CUSTOM.y;
	float seconds = INSTANCE_CUSTOM.z;
	float band = VERTEX.z;
	float tail = VERTEX.x;
	float age = min(phase, min(0.71, 3.7 / width));
	float t = phase - tail * age;
	vec3 p = start + span * t;
	p.y += sin(PI * t) * arc;
	vec3 tangent = span + vec3(0.0, PI * arc * cos(PI * t), 0.0);
	vec3 x = MODEL_MATRIX[0].xyz;
	vec3 y = MODEL_MATRIX[1].xyz;
	float turn = tail * 12.06 + band * PI + seconds * 7.3;
	float twist = smoothstep(0.02, 0.36, tail) * sin(PI * t);
	float radius = (0.03 + 0.13 * tail) * twist;
	filament = step(0.5, band);
	p += (x * cos(turn) + y * sin(turn)) * radius * filament;
	vec3 eye = normalize(CAMERA_POSITION_WORLD - p);
	vec3 facing = cross(eye, tangent);
	facing = dot(facing, facing) > 0.00001 ? normalize(facing) : x;
	float breadth = mix(0.079, 0.019, filament) * (1.0 - 0.71 * tail);
	p += VERTEX.y * breadth * facing;
	vec4 camera = VIEW_MATRIX * vec4(p, 1.0);
	light = mix(COLOR.rgb, vec3(1.0), 0.16 * filament);
	power = smoothstep(0.0, 0.044, phase) * (1.0 - smoothstep(0.1, 1.0, tail));
	power *= smoothstep(0.34, 1.42, -camera.z);
	side = VERTEX.y;
	POSITION = PROJECTION_MATRIX * camera;
}

void fragment() {
	float squared = side * side;
	float core = exp(-squared * 39.0);
	float veil = exp(-squared * 3.68);
	ALBEDO = light * (0.84 * veil + core) + vec3(0.95 * core);
	ALPHA = power * mix(0.93, 0.69, filament);
}
