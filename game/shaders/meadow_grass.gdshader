shader_type spatial;
render_mode world_vertex_coords, cull_disabled, vertex_lighting, diffuse_lambert, specular_disabled;

global uniform vec4 valley_wind;
uniform vec4 blade_colour : source_color = vec4(0.65, 0.56, 0.26, 1.0);
uniform float blade_height;
uniform vec2 field_centre;
uniform vec2 field_extent;
uniform float span;
uniform mat4 water_space;
uniform mat4 house_space;
uniform vec4 trail_area;
uniform sampler2D trail_cover : filter_nearest, repeat_disable, hint_default_transparent;
uniform sampler2D soil : filter_linear_mipmap_anisotropic, repeat_enable;
varying vec3 stem;

void vertex() {
	// Wrap each tuft only after it has disappeared at the edge of the disk.
	// World positions in the overlap stay fixed when the camera moves.
	vec2 centre = CAMERA_POSITION_WORLD.xz - INV_VIEW_MATRIX[2].xz * 5.2;
	vec3 anchor = MODEL_MATRIX[3].xyz;
	vec2 relative = mod(anchor.xz - centre + 0.5 * span, vec2(span)) - 0.5 * span;
	vec2 root = centre + relative;
	vec2 margin = field_extent - abs(root - field_centre);
	float weight = smoothstep(0.0, 1.3, min(margin.x, margin.y));
	weight *= 1.0 - smoothstep(span * 0.32, span * 0.48, length(relative));
	weight *= 1.0 - smoothstep(6.0, 15.0, CAMERA_POSITION_WORLD.y);
	vec4 site = vec4(root.x, anchor.y, root.y, 1.0);
	vec2 water = (water_space * site).xz / vec2(16.95, 13.1);
	vec2 house = abs((house_space * site).xz) - vec2(4.2, 4.1);
	stem = vec3(0.0);
	weight *= smoothstep(1.0, 1.14, dot(water, water));
	weight *= smoothstep(0.0, 0.75, max(house.x, house.y));
	if (weight > 0.0 && trail_area.z > 0.0) {
		vec2 foot = (root - trail_area.xy) / trail_area.zw;
		weight *= 1.0 - textureLod(trail_cover, foot, 0.0).r;
	}
	if (weight > 0.0) {
		float patchiness = textureLod(soil, root * 0.059, 2.0).b;
		weight *= smoothstep(0.31, 0.74, patchiness + 0.25 * INSTANCE_CUSTOM.b);
		float blade = VERTEX.y - anchor.y;
		float sway = sin(dot(root, vec2(0.85, 0.49)) - TIME * 1.94);
		vec2 bend = valley_wind.xy * valley_wind.z * (0.014 + 0.026 * sway);
		VERTEX.xz = root + (VERTEX.xz - anchor.xz + bend * blade) * weight;
		VERTEX.y = anchor.y + blade * blade_height * weight * (0.44 + 0.92 * INSTANCE_CUSTOM.r);
		vec3 hue = mix(vec3(0.74, 0.89, 0.87), vec3(1.34, 1.14, 1.23), INSTANCE_CUSTOM.g);
		vec3 shade = mix(vec3(0.55, 0.58, 0.41), vec3(1.33, 1.25, 1.04), blade);
		stem = blade_colour.rgb * hue * shade;
	} else {
		VERTEX = site.xyz;
	}
}

void fragment() {
	ALBEDO = stem;
	EMISSION = stem * 0.15;
	ROUGHNESS = 0.92;
}
