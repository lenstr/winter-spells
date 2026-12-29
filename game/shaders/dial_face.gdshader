shader_type spatial;
render_mode unshaded, shadows_disabled;

uniform bool garden = false;
uniform sampler2D flecks: filter_linear_mipmap, repeat_enable;

float border(float position, float centre, float width, float feather) {
	return 1.0 - smoothstep(width, width + feather, abs(position - centre));
}

void fragment() {
	vec2 p = UV - 0.5;
	vec2 corner = max(vec2(0.), abs(p) - 0.397);
	float d = 0.102 - length(corner);
	if (d < 0.) {
		discard;
	}
	float r = length(p);
	float a = atan(p.y, p.x + 0.00001);
	float antialias = max(fwidth(p.x), fwidth(p.y));
	float wave = sin(TIME * 0.42 + 7.0 * p.y + sin(p.x * 6.0));
	vec2 grain = texture(flecks, UV * 1.6).ga;
	vec3 night = vec3(0.041, 0.062, 0.161);
	vec3 blue = garden ? vec3(0.094, 0.34, 0.32) : vec3(0.118, 0.25, 0.52);
	vec3 shade = mix(night, blue, (0.74 + 0.09 * wave) * (1.0 - smoothstep(0., 0.61, r)));
	shade *= 0.87 + 0.22 * grain.x;
	vec3 gold = vec3(1.0, 0.77, 0.4) * (0.84 + 0.21 * cos(4.0 * a + TIME * 0.3));
	float ring = garden ? 0.336 + 0.055 * cos(7.0 * a + 1.57) : 0.361;
	float decoration = border(r, ring, 0.0006, antialias);
	decoration += border(r, ring + 0.042, 0.0008, antialias);
	decoration += border(r, 0.208 + 0.076 * sin(8.0 * a), 0.0003, antialias) * 0.42;
	if (!garden) {
		float ticks = smoothstep(0.81, 1.0, cos(a * 80.0));
		decoration += ticks * border(r, 0.378, 0.008, antialias);
	}
	shade = mix(shade, gold, clamp(decoration * 0.21, 0., 1.));
	float line = border(d, 0.022, 0.0009, antialias) * 0.72;
	line += border(d, 0.01, 0.003, antialias);
	shade = mix(shade, gold, line);
	ALBEDO = shade;
}
