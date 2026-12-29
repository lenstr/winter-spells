shader_type spatial;
render_mode unshaded, shadows_disabled;

// A separate finish for the cavern. The colour of the sun above the lake
// must not tint a creature's teeth or its eyes at sunset.
#ifdef PALETTE
#include "res://game/shaders/joints.gdshaderinc"
#endif

uniform sampler2D lint : filter_linear_mipmap, repeat_enable;
uniform bool shark = false;
uniform vec3 response = vec3(0.0);

varying vec3 skin;
varying float caustic;

void vertex() {
	skin = VERTEX;
#ifdef PALETTE
	mat4 pose = skin_matrix(CUSTOM0, CUSTOM1);
	VERTEX = (vec4(VERTEX, 1.0) * pose).xyz;
	NORMAL = normalize(NORMAL * mat3(pose));
#endif
	// Bands move across the animal while the markings stay on its skin.
	float t = response.x;
	vec3 p = VERTEX * (shark ? 2.8 : 5.2);
	float current = sin(p.x + p.z * 0.53 + 0.91 * t);
	float wave = sin(p.z - p.y + current - t * 0.59) + cos(p.x + p.y * 0.54 + t);
	caustic = 1.0 / (1.0 + 29.0 * wave * wave);
}

vec3 hide_colour(vec3 dye, vec3 point) {
	// Curved tiger stripes, with a pale stripe along the lateral line.
	float blue = smoothstep(0.12, 0.35, dye.b - dye.r);
	float back = smoothstep(-0.02, 0.33, point.y);
	float flank = 1.0 - smoothstep(0.71, 1.19, point.z);
	float stripe = sin(11.0 * point.z - 1.7 * point.y + sin(5.1 * point.y));
	float marking = smoothstep(0.24, 0.96, stripe) * blue * flank * back;
	dye = mix(dye, dye * vec3(0.48, 0.57, 0.76), 0.78 * marking);
	float line = point.y - 0.03 - 0.038 * sin(5.2 * point.z);
	float band = 1.0 - smoothstep(0.006, 0.032, abs(line));
	float tip = smoothstep(0.91, 1.27, max(abs(point.x), abs(point.y)));
	return dye + vec3(0.09, 0.37, 0.35) * blue * (band * flank + tip);
}

vec3 carapace_colour(vec3 dye, vec3 point) {
	float claw = smoothstep(0.45, 0.66, abs(point.x));
	float red = smoothstep(0.25, 0.69, dye.r - dye.g * 0.61);
	float arc = length(vec2(abs(point.x) - 0.8, point.y - 0.4));
	float scallop = 1.0 - smoothstep(0.005, 0.019, abs(arc - 0.25));
	float hem = 1.0 - smoothstep(0.002, 0.011, abs(point.y + 0.144));
	vec3 gold = vec3(1.0, 0.78, 0.34);
	return mix(dye, gold, (claw * scallop * 0.59 + (1.0 - claw) * hem * 0.72) * red);
}

void fragment() {
	vec3 n = normalize(NORMAL);
	vec3 dye = clamp(COLOR.rgb, vec3(0.0), vec3(1.0));
	dye = shark ? hide_colour(dye, skin) : carapace_colour(dye, skin);
	float bright = smoothstep(0.18, 0.53, max(dye.r, max(dye.g, dye.b)));
	vec3 key = normalize(vec3(-0.47, 0.73, 0.56));
	float diffuse = max(dot(n, key), 0.0);
	float top = max(0.0, n.y);
	float bounce = max(0.0, -n.y);
	float edge = 1.0 - clamp(dot(VIEW, n), 0.0, 1.0);
	float rim = edge * edge;
	float wet = clamp(dot(n, normalize(key + VIEW)), 0.0, 1.0);
	// Fine grain on the shell catches light at close range. The ripples
	// are independent of this texture, which moves with the skeleton.
	vec2 uv = skin.xy + vec2(0.68, 0.41) * skin.z;
	float grain = texture(lint, uv * (shark ? 0.36 : 0.59)).g - 0.5;
	grain *= 1.0 - smoothstep(2.0, 9.0, -VERTEX.z);
	float gloss = pow(wet, 48.0) * (0.29 + grain * 0.28) + pow(wet, 9.0) * 0.064;
	float violet = max(0.0, dot(n, vec3(0.87, 0.32, -0.37)));
	vec3 light = vec3(0.73, 0.68, 0.77) + vec3(0.41, 0.44, 0.47) * diffuse;
	light += vec3(0.03, 0.19, 0.24) * bounce;
	vec3 colour = dye * (light + 0.09 * grain);
	colour += vec3(0.87, 0.98, 1.0) * gloss * bright;
	colour += vec3(0.42, 0.25, 0.64) * violet * violet * bright;
	colour += vec3(0.18, 0.84, 0.92) * caustic * (0.08 + top * 0.27) * bright;
	vec3 outline = mix(vec3(0.12, 0.62, 0.86), vec3(1.0, 0.3, 0.08), response.y);
	colour += outline * rim * (0.46 + response.y * 0.43) * bright;
	float pulse = 0.5 + 0.5 * sin(response.x * 10.0);
	colour += vec3(0.51, 0.094, 0.018) * response.y * (0.16 + 0.5 * pulse) * bright;
	ALBEDO = mix(colour, vec3(0.87, 0.99, 1.0), response.z * 0.49);
}
