// The last component overrides time for an exact pose in the editor or
// a pair of diagnostic captures. Ordinary play uses a continuous GPU clock.
global uniform vec4 valley_wind;

vec2 gust(vec2 point, float t, float flutter) {
	vec2 towards = valley_wind.xy;
	vec2 across = vec2(-towards.y, towards.x);
	float run = dot(point, towards);
	float lane = dot(point, across);
	float front = sin(0.65 * run - 1.84 * t + 0.63 * sin(0.39 * lane + 0.86 * t));
	float eddy = sin(1.83 * run - 0.74 * lane - 3.47 * t);
	float wave = 0.36 + 0.51 * front + flutter * 0.18 * eddy;
	float turn = 0.17 * sin(0.83 * lane - t * 1.49) + 0.11 * eddy * flutter;
	return valley_wind.z * (towards * wave + across * turn);
}

// MultiMeshes contain plants of different heights and orientations. A
// world-space gust must bend even two perpendicular cards in unison.
vec3 to_plant(mat3 basis, vec3 shift) {
	vec3 lengths_squared = vec3(
		dot(basis[0], basis[0]), dot(basis[1], basis[1]), dot(basis[2], basis[2])
	);
	return (shift * basis) / max(lengths_squared, vec3(0.00001));
}

// Growth codes correspond to SurfaceFinish.Growth. The 4-vertex tufts
// have anchors along the bottom edge. Ground litter lies flat.
const int TUFT = 1;
const int PATCH = 2;
const int BOUGH = 3;
const int TREE = 4;
const int SHRUB = 5;
const int SAPLING = 6;

vec3 bend_plant(int growth, mat4 model, vec3 vertex, vec3 normal, vec2 uv, vec3 eye, float clock) {
	if (growth == 0 || valley_wind.z < 0.0001) {
		return vec3(0.0);
	}
	mat3 axes = mat3(model);
	vec3 point = (model * vec4(vertex, 1.0)).xyz;
	float distance_squared = dot(point - eye, point - eye);
	float t = valley_wind.w >= 0.0 ? valley_wind.w : clock;
	if (growth == TUFT || growth == PATCH) {
		// In merged patches the UVs retain the same root convention as
		// the instances. Horizontal leaf litter and paving stay fixed.
		if (uv.y > 0.999 || distance_squared > 9216.0) {
			return vec3(0.0);
		}
		float height = abs(axes[1].y);
		vec2 foot = model[3].xz;
		if (growth == PATCH) {
			if (abs(normal.y) > 0.83) {
				return vec3(0.0);
			}
			height = 0.33;
			foot = point.xz;
		}
		float fade = 1.0 - smoothstep(1225.0, 9216.0, distance_squared);
		float crown = 1.0 - smoothstep(0.0, 1.0, uv.y);
		vec2 lean = gust(foot, t, 1.0) * (0.32 * fade * crown);
		float shorten = sqrt(max(0.0, 1.0 - dot(lean, lean))) - 1.0;
		return to_plant(axes, vec3(lean.x, shorten, lean.y) * height);
	}
	if (distance_squared > 52900.0) {
		return vec3(0.0);
	}
	float height = max(0.0, vertex.y);
	float amplitude = 0.122 * smoothstep(0.31, 7.3, height);
	vec2 trunk = model[3].xz;
	if (growth == BOUGH) {
		// Individual sprays around the crown have no ground vertex.
		amplitude = 0.042 + 0.041 * clamp(1.0 - uv.y, 0.0, 1.0);
	} else if (growth == SHRUB) {
		amplitude = 0.093 * smoothstep(0.11, 1.94, height);
		if (uv.y < -0.5) {
			amplitude *= 0.78;
		}
	} else if (growth == SAPLING) {
		amplitude = 0.018 * length(axes[1]) * smoothstep(0.11,0.96,height);
	}
	float distance_fade = 1.0 - smoothstep(4356.0, 52900.0, distance_squared);
	float flutter = sin(t * 3.15 + dot(point,vec3(1.58,2.1,0.87)));
	vec2 field = gust(trunk, t, 0.43);
	vec2 bend = (field + valley_wind.xy * valley_wind.z * (0.19 * flutter)) * amplitude;
	return to_plant(axes, vec3(bend.x, -0.12 * length(bend), bend.y) * distance_fade);
}
