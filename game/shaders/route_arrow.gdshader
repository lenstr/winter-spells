shader_type spatial;
render_mode unshaded, cull_disabled, blend_premul_alpha, depth_draw_never, shadows_disabled, fog_disabled;

// The needle of the compass, drawn as a distance field on a single quad.
// Its edge stays smooth on a phone without multisampling, the dark rim
// separates it from bright sand and the halo from a dark hall.
uniform vec3 bright : source_color = vec3(1.0, 0.96, 0.74);
uniform vec3 sky : source_color = vec3(0.35, 0.9, 1.0);
uniform vec3 rim : source_color = vec3(0.02, 0.2, 0.27);
uniform vec3 halo : source_color = vec3(0.32, 0.89, 1.0);
uniform float seconds = 0.0;
varying float shown;
varying float pulse;

const vec2 TIP = vec2(0.0, 0.66);
const vec2 TAIL = vec2(0.45, -0.31);
const vec2 NOTCH = vec2(0.0, -0.02);

void vertex() {
	// Red holds the place in the row, alpha the strength of this arrow.
	float beat = 0.5 + 0.5 * cos(COLOR.r + seconds * 4.4);
	pulse = beat * beat * beat;
	VERTEX *= 1.0 + 0.13 * pulse;
	float gap = -(MODELVIEW_MATRIX * vec4(0.0, 0.0, 0.0, 1.0)).z;
	shown = COLOR.a * smoothstep(0.9, 2.0, gap);
}

float segment(vec2 p, vec2 a, vec2 b) {
	vec2 along = b - a;
	return length(p - a - along * clamp(dot(p - a, along) / dot(along, along), 0.0, 1.0));
}

float side(vec2 p, vec2 a, vec2 b) {
	return (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
}

void fragment() {
	vec2 p = vec2(UV.x * 2.0 - 1.0, 1.0 - UV.y * 2.0);
	vec2 q = vec2(abs(p.x), p.y);
	float range = min(segment(q, TIP, TAIL), segment(q, TAIL, NOTCH));
	bool inside = side(q, TIP, TAIL) < 0.0 && side(q, TAIL, NOTCH) < 0.0;
	float d = (inside ? -range : range) - 0.045;
	float edge = max(fwidth(p.y), fwidth(p.x)) * 0.9;
	float body = 1.0 - smoothstep(-edge, edge, d);
	float cover = 1.0 - smoothstep(-edge, edge, d - 0.048);
	float ridge = smoothstep(-edge, edge, p.x);
	vec3 metal = mix(bright, sky, 0.22 + 0.68 * ridge);
	metal *= 0.9 + 0.16 * p.y + 0.24 * pulse;
	// A four-point spark follows the needle, including on vertical lifts.
	vec2 ray = sqrt(abs(p + vec2(0.0, 0.46)));
	float star = 1.0 - smoothstep(0.44 - edge, 0.49 + edge, ray.x + ray.y - pulse * 0.1);
	float glow = (1.0 - smoothstep(0.16, 0.99, length(p))) * (1.0 - cover);
	glow *= 0.32 + 0.47 * pulse;
	ALBEDO = (mix(rim, metal, body) * cover + halo * glow + bright * star) * shown;
	ALPHA = min(1.0, cover * 0.97 + glow * 0.44 + star) * shown;
}
