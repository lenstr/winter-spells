// Reconstruct a surface gradient from view-space derivatives. At grazing
// angles the finite bound keeps the relief from inverting the main normal.
#ifdef RELIEF
uniform float relief : hint_range(0.0, 0.12) = 0.0;

vec3 embossed(vec3 point, vec3 normal, float height, float scale) {
	vec3 dx = dFdx(point);
	vec3 dy = dFdy(point);
	vec3 along = cross(dy, normal);
	vec3 across = cross(normal, dx);
	float area = dot(dx, along);
	vec3 rise = dFdx(height) * along + dFdy(height) * across;
	rise *= sign(area) * scale / max(0.0000001, abs(area));
	rise *= inversesqrt(1.0 + 5.2 * dot(rise, rise));
	return normalize(normal - rise);
}
#endif

#ifdef PHOSPHOR
uniform bool luminous = false;
varying vec4 coating;
#endif
#ifdef CARVED
uniform bool cut_pattern = false;
uniform sampler2D pattern : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
#endif

// The mobile Web renderer omits grain and fibres. Keep those samplers and
// their fallback textures out of its material layout.
#if !defined(HANDHELD) || defined(DETAILED_PHONE)
#ifdef GRANULAR
uniform bool granular = false;
uniform sampler2D grit : filter_linear_mipmap_anisotropic, repeat_enable;
uniform bool frozen = false;
uniform bool paving = false;

// Windblown grain stays fixed on a slope. Mipmaps filter the fine structure
// first. Only the rare, sufficiently large crystals produce glints.
vec3 sparkle(vec4 grain, vec3 sight, vec3 pigment, float reach) {
	float angle = dot(sight, vec3(29.0, 43.0, 14.0));
	float phase = sin(angle + grain.g * 52.0 + TIME * 0.79);
	float facet = smoothstep(0.43, 0.93, grain.a);
	float shine = facet * pow(max(0.0, phase), 6.0) * reach;
	return shine * (vec3(0.18, 0.24, 0.35) + 0.47 * pigment);
}
#endif

#ifdef THREADS
#define KNITTED
#elif defined(FELT)
#define KNITTED
uniform bool felt = false;
#endif
#ifdef KNITTED
uniform sampler2D lint : filter_linear_mipmap, repeat_enable;

float nap(vec2 coords, float distance_from_eye) {
	float grain = texture(lint, coords).g;
	return (grain - 0.5) * (1.0 - smoothstep(2.0, 18.0, distance_from_eye));
}
#endif
#endif
