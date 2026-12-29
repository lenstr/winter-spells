shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled;

// A miniature cast in coloured enamel. Engraved borders catch the light
// in the same direction as the bright band that travels across the glass.
void fragment() {
	vec3 n = normalize(NORMAL);
	vec3 pigment = COLOR.rgb;
	float t = TIME * 0.67;
	vec3 key = normalize(vec3(-0.49 + 0.28 * sin(t), 0.62, 0.53));
	vec3 half_way = normalize(key + vec3(0., 0., 1.));
	float edge = 1.0 - clamp(n.z, 0.0, 1.0);
	float diffuse = 0.53 + 0.64 * max(dot(n, key), 0.0);
	float pearl = pow(max(dot(n, half_way), 0.0), 19.0);
	float glint = pow(max(dot(n, half_way), 0.0), 93.0);
	vec3 cool = vec3(0.52, 0.74, 1.0);
	vec3 warm = vec3(1.0, 0.83, 0.49);
	vec3 rim = mix(cool, warm, smoothstep(0.1, 0.3, pigment.r - pigment.b));
	ALBEDO = pigment * diffuse + rim * edge * 0.27;
	ALBEDO += vec3(0.98, 1.0, 0.96) * (pearl * 0.33 + glint * 0.76);
}
