shader_type spatial;

#ifdef HANDHELD
#ifdef TRANSLUCENT
render_mode unshaded, cull_disabled, blend_mix, depth_draw_never;
#elif defined(TWO_SIDED)
render_mode unshaded, cull_disabled;
#else
render_mode unshaded;
#endif
global uniform vec4 phone_left;
global uniform vec4 phone_right;
global uniform vec4 phone_key_left;
global uniform vec4 phone_key_right;
varying vec3 soft_light;
#elif defined(HALO)
render_mode unshaded, cull_disabled, blend_add, depth_draw_never;
#elif defined(ADDITIVE)
render_mode unshaded, cull_disabled, blend_add, depth_draw_never;
#elif defined(TRANSLUCENT)
render_mode cull_disabled, blend_mix, depth_draw_never, diffuse_burley;
#elif defined(TWO_SIDED)
render_mode cull_disabled, diffuse_burley;
#else
render_mode diffuse_burley;
#endif

#include "res://game/shaders/surface.gdshaderinc"
#ifdef FIELD
#include "res://game/shaders/soil.gdshaderinc"
uniform bool snow_cover = false;
#endif
#if !defined(ADDITIVE) && !defined(REEF) && !defined(SWIMMER)
#define BOUNCED
#include "res://game/shaders/bounced.gdshaderinc"
#endif
#ifdef BOUGHS
#include "res://game/shaders/canopy.gdshaderinc"
uniform bool boughs = false;
#endif
#ifdef ACTOR
#ifndef BOUGHS
global uniform vec4 wizard_left;
global uniform vec4 wizard_right;
#endif
uniform bool passer_by = false;
#ifdef HANDHELD
uniform bool portrait_fill = false;
#endif
varying float passage;
#endif
#ifdef WINDSOCK
uniform bool pennant = false;
#endif

uniform sampler2D paint : source_color, filter_linear_mipmap_anisotropic, repeat_enable, hint_default_white;
uniform sampler2D lamp_mask : filter_nearest, repeat_disable, hint_default_white;
uniform vec3 hair : source_color = vec3(0.615686, 0.243137, 0.129412);
uniform vec3 highlights : source_color = vec3(0.807843, 0.396078, 0.196078);
uniform bool tint_hair = false;
global uniform float mirror_left;
global uniform float mirror_right;
#ifdef VERGE
uniform vec4 trail_area = vec4(0.0);
// Only red is sampled. Give this nearest mask a separate zero texture
// so binding it never changes the filtering of the empty bounce map.
uniform sampler2D trail_cover : filter_nearest, repeat_disable, hint_default_transparent;
#endif
#ifdef COSTUME
#include "res://game/shaders/fabric.gdshaderinc"
#endif
#ifdef THREADS
varying vec2 textile;
uniform float weave = 1.0;
#endif
#ifdef CUTOUT
#include "res://game/shaders/breeze.gdshaderinc"
uniform int growth = 0;
uniform bool soft_clip = false;
#endif
#ifdef MIRROR
uniform sampler2D reflected : source_color, filter_linear, repeat_disable, hint_default_black;
uniform float reflection_level = 0.0;
#ifdef ICE
#include "res://game/shaders/water_light.gdshaderinc"
uniform sampler2D frost_grain : filter_linear_mipmap, repeat_enable;
uniform float etching = 1.0;
#else
uniform float varnish_roughness = 0.48;
uniform float varnish_sheen = 0.38;
uniform float reflectivity = 1.0;
#endif
#endif
varying float brilliance;
varying float lit;
varying float gilding;
varying vec3 world;

#ifdef PALETTE
#include "res://game/shaders/joints.gdshaderinc"
uniform vec2 wing_bones = vec2(-1.0);
uniform float wing_flex = 0.0;
#endif

void vertex() {
#ifdef ACTOR
	// A pupil walking across the end of the camera boom can fill the
	// screen with the back of their head. Fade the entire bystander
	// together, and only if the player is still farther down this view.
	passage = 1.0;
	if (passer_by) {
		uint lens = CAMERA_VISIBLE_LAYERS & 786432u;
		if (lens == 262144u || lens == 524288u) {
			vec4 hero = lens == 262144u ? wizard_left : wizard_right;
			vec3 chest = (MODEL_MATRIX * vec4(0.0, 1.12, 0.0, 1.0)).xyz;
			vec3 forward = -INV_VIEW_MATRIX[2].xyz;
			float behind = dot(hero.xyz - chest, forward);
			float size = clamp(length(MODEL_MATRIX[1].xyz), 0.9, 1.3);
			float near_eye = distance(chest, CAMERA_POSITION_WORLD) / size;
			float clear = smoothstep(1.76, 2.53, near_eye);
			passage = mix(1.0, clear, hero.w * smoothstep(0.35, 1.21, behind));
		}
	}
#endif
#ifdef VERGE
	// Sample the root once per vertex, so the entire tuft disappears and
	// no clipped tips remain in the paving as the grass moves in the wind.
	if (trail_area.z>0.0) {
		vec2 foot=(MODEL_MATRIX[3].xz-trail_area.xy)/trail_area.zw;
		if (textureLod(trail_cover,foot,0.0).r>0.5) {
			VERTEX=vec3(0.0);
		}
	}
#endif
#ifdef PALETTE
#ifdef COSTUME
	VERTEX += fabric_motion(VERTEX, CUSTOM0.x);
#endif
	if (CUSTOM0.x == wing_bones.x || CUSTOM0.x == wing_bones.y) {
		float span = abs(VERTEX.x)-0.32;
		float tip = smoothstep(0.72, 3.8, span);
		VERTEX.y += wing_flex*(0.7*tip + (VERTEX.z+0.46)*0.11);
		VERTEX.x -= sign(VERTEX.x)*abs(wing_flex)*0.125*tip;
		float v = clamp((span-0.72)/3.08,0.0,1.0);
		float slope = 0.7*6.0*v*(1.0-v)/3.08;
		NORMAL.xz -= NORMAL.y*wing_flex*vec2(slope*sign(VERTEX.x),0.11);
	}
	mat4 skin = skin_matrix(CUSTOM0, CUSTOM1);
	VERTEX = (vec4(VERTEX, 1.0) * skin).xyz;
	NORMAL = normalize(NORMAL * mat3(skin));
#endif
#ifdef WINDSOCK
	if (pennant) {
		float ripple = TIME * 2.8 - UV.x * 6.4 + VERTEX.y;
		VERTEX.z += UV.x * 0.19 * cos(ripple);
		VERTEX.y += UV.x * 0.098 * sin(ripple);
	}
#endif
#ifdef PHOSPHOR
	// Encoded as the square root of the source radiance divided by four.
	// Use a softer response on the low-dynamic-range compatibility path.
	if (luminous) {
		coating = vec4(pow(CUSTOM2.rgb * 2.0, vec3(1.62)) * 0.42, CUSTOM2.a);
	}
#endif
	brilliance = max(0.0, UV2.x);
	gilding = max(0.0, -UV2.x);
	lit = 1.0;
#ifdef THREADS
	textile = vec2(float(UV2.y == -1.0), float(UV2.y == -2.0));
#endif
	if (UV2.y > 0.5) {
		lit = texelFetch(lamp_mask, ivec2(int(UV2.y + 0.5), 0), 0).r;
		// Switched glass has its own halo. Leave headroom for the glow
		// pass and the lattice instead of clipping the entire pane.
		brilliance = min(brilliance, 0.72 + 0.10 * min(brilliance, 4.0));
	}
	if (tint_hair) {
		if (distance(COLOR.rgb, vec3(0.615686, 0.243137, 0.129412)) < 0.007) {
			COLOR.rgb = hair;
		} else if (distance(COLOR.rgb, vec3(0.807843, 0.396078, 0.196078)) < 0.007) {
			COLOR.rgb = highlights;
		}
	}
#ifdef CUTOUT
	vec3 bend = bend_plant(growth, MODEL_MATRIX, VERTEX, NORMAL, UV, CAMERA_POSITION_WORLD, TIME);
	VERTEX += bend;
	if (growth == TUFT) {
		NORMAL.y -= dot(bend, NORMAL);
	}
#endif
	world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
#ifdef HANDHELD
	// One hemisphere and a warm key. Compute per vertex, keeping the
	// original animated normals and a separate sky for each player.
	bool second = (CAMERA_VISIBLE_LAYERS & 786432u) == 524288u;
	vec4 air = second ? phone_right : phone_left;
	vec4 key = second ? phone_key_right : phone_key_left;
	vec3 facing = normalize(MODEL_NORMAL_MATRIX * NORMAL);
	float sky = facing.y * 0.22 + 0.94;
	float sun = max(0.0, dot(facing, key.xyz));
	float rim = max(0.0, dot(facing, vec3(-0.74, 0.43, -0.51)));
	soft_light = air.rgb * sky + key.w * sun * vec3(1.0, 0.83, 0.65);
	soft_light += rim * vec3(0.155, 0.13, 0.14);
	soft_light += vec3(0.16, 0.066, 0.019) * air.w;
#ifdef ACTOR
#ifdef DETAILED_PHONE
	// A cool edge from the sky separates hair, sleeves and capes from
	// dark trees without illuminating the entire canopy.
	float silhouette = 1.0 - max(0.0, dot(facing, normalize(CAMERA_POSITION_WORLD - world)));
	soft_light += vec3(0.14, 0.18, 0.24) * silhouette * silhouette;
#endif
	// Handheld shading bypasses the portrait lamp. Recreate its warm
	// fill only on the current speaker, with no second lighting pass.
	if (portrait_fill) {
		vec3 towards_eye = normalize(CAMERA_POSITION_WORLD + vec3(0.32, 0.58, 0.0) - world);
		soft_light += vec3(0.32, 0.25, 0.17) * max(0.0, dot(facing, towards_eye));
	}
#endif
#endif
#ifdef REEF
	float current = TIME * 0.87 + dot(world.xz,vec2(0.52,0.38));
	float band=sin(current+world.y)+cos(world.x*2.71-world.z*1.89-current);
	COLOR.rgb*=0.91+0.36/(1.0+19.0*band*band);
#ifdef LIMESTONE
	UV=vec2(world.x+world.z*0.76,world.y+world.z*0.21)*0.21;
#endif
#ifdef KELP
	float frond=smoothstep(-10.45,-8.2,world.y);
	VERTEX.x+=0.19*sin(current+world.y*2.12)*frond;
	VERTEX.z+=0.094*cos(current*1.2+world.y)*frond;
#endif
#endif
#ifdef HALO
	vec4 eye = MODELVIEW_MATRIX * vec4(VERTEX, 1.0);
	vec2 extent = CUSTOM2.xy * vec2(length(MODEL_MATRIX[0].xyz), length(MODEL_MATRIX[1].xyz));
	float depth = max(0.0, -eye.z);
	float bound = max(0.0001, max(extent.x, extent.y));
	extent *= smoothstep(0.21, 1.97, depth) * min(1.0, depth * 0.52 / bound);
	vec2 offset = (UV - vec2(0.5)) * vec2(1.0, -1.0) * extent;
	eye.xy += mat2(CUSTOM2.zw, vec2(-CUSTOM2.w, CUSTOM2.z)) * offset;
	POSITION = PROJECTION_MATRIX * eye;
#endif
}

void fragment() {
#ifdef ACTOR
	if (!IN_SHADOW_PASS && passage < 1.0) {
		float dot_mask = fract(52.982 * fract(dot(floor(FRAGCOORD.xy), vec2(0.06711, 0.005838))));
		if (passage <= dot_mask) {
			discard;
		}
	}
#endif
#if !defined(HANDHELD) || defined(DETAILED_PHONE)
	// The underside of a pier and a swimmer's submerged limbs lie
	// between the mirrored camera and the surface. Keep their true
	// silhouettes above the waterline in each world independently.
	uint echo = CAMERA_VISIBLE_LAYERS & 98304u;
	if (!IN_SHADOW_PASS && (echo == 32768u || echo == 65536u)) {
		float level = echo == 32768u ? mirror_left : mirror_right;
		if (world.y < level - 0.004) {
			discard;
		}
	}
#endif
#ifdef BOUGHS
	if (boughs && !IN_SHADOW_PASS && -VERTEX.z < 15.0) {
		uint side = CAMERA_VISIBLE_LAYERS & 786432u;
		if (side == 262144u || side == 524288u) {
			vec4 subject = side == 262144u ? wizard_left : wizard_right;
			float fade = bough_coverage(world, CAMERA_POSITION_WORLD, -INV_VIEW_MATRIX[2].xyz, subject);
			float grain = fract(52.982 * fract(dot(floor(FRAGCOORD.xy), vec2(0.06711, 0.005838))));
			if (fade > grain) {
				discard;
			}
		}
	}
#endif
#ifdef SWIMMER
	float cover=smoothstep(0.87,1.66,-VERTEX.z);
	float mask=fract(52.982*fract(dot(floor(FRAGCOORD.xy),vec2(0.06711,0.005838))));
	if (cover<=mask) {
		discard;
	}
#endif
#ifdef CUTOUT
	// Low ferns grow past the trunk collider. Give the camera a clear
	// path through them and soften the boundary without a blend pass.
	// A flower at the bank can also grow right through the near plane
	// while the low camera follows a swimmer. Keep it in the mirror.
	bool grass = growth == TUFT && !IN_SHADOW_PASS;
	uint eye = CAMERA_VISIBLE_LAYERS & 786432u;
	grass = grass && (eye == 262144u || eye == 524288u);
	if ((soft_clip || grass) && -VERTEX.z < 3.17) {
		float cover = grass ? smoothstep(0.69, 1.54, -VERTEX.z) : smoothstep(2.26, 3.17, -VERTEX.z);
		float mask = fract(52.982 * fract(dot(floor(FRAGCOORD.xy), vec2(0.06711, 0.005838))));
		if (cover <= mask) {
			discard;
		}
	}
#endif
	vec4 pigment = texture(paint, UV);
#ifdef THREADS
	// A single fabric map serves all seasonal outfits. The UV scale is
	// already in the mesh. Keep faces, eyes and jewellery out of the knit.
	float strand = pigment.r;
	float wool = weave * textile.x;
	vec4 tex = vec4(COLOR.rgb * (1.0 + wool * 1.04 * (strand - 0.835)), COLOR.a);
	vec2 thread_slope = vec2(dFdx(strand), dFdy(strand));
	NORMAL = normalize(NORMAL - vec3(thread_slope * (0.32 * wool), 0.0));
#else
	vec4 tex = pigment * COLOR;
#endif
#ifdef FIELD
	vec4 field = soil_sample(world.xz);
	float detail = 1.0 - smoothstep(13.0, 54.0, -VERTEX.z);
	float height = field.r;
	if (snow_cover) {
		height = field.g * 0.21 + field.b * 0.12;
		tex.rgb *= 1.0 + detail * height;
	} else {
#ifdef TRANSLUCENT
		height = field.g + field.r * 0.25;
		tex.rgb *= 1.0 + detail * (1.21 * height + 0.43 * field.b);
#else
		tex.rgb *= 1.0 + detail * (0.88 * height + vec3(0.69, 0.44, 0.36) * field.b);
#endif
		tex.rgb = leaf_litter(tex.rgb, field, litter * detail);
	}
#ifndef HANDHELD
	vec2 slope = vec2(dFdx(height), dFdy(height));
	NORMAL = normalize(NORMAL - vec3(slope * (0.36 * detail), 0.0));
#endif
#endif
#if defined(RELIEF) && !defined(HANDHELD)
	if (relief > 0.0) {
		float tone = dot(pigment.rgb, vec3(0.3, 0.58, 0.12));
		float depth = relief * (1.0 - smoothstep(9.0, 52.0, -VERTEX.z));
		NORMAL = embossed(VERTEX, NORMAL, tone, depth * 0.61);
	}
#endif
#ifdef CUTOUT
	if (tex.a < 0.38) {
		discard;
	}
#endif
	vec3 dye = tex.rgb;
	if (lit < 1.0) {
		// The paint includes the amber colour of the flame. When unlit,
		// retain the lattice and shade the glass with the surrounding sky.
		float pane = dot(tex.rgb, vec3(0.45, 0.45, 0.10));
		dye = mix(pane * vec3(0.46, 0.49, 0.55), tex.rgb, lit);
	}
#ifdef CARVED
	// A charm extinguishes the cut-outs only. The physical shell keeps
	// its colour even in the dark.
	if (cut_pattern) {
		dye = tex.rgb;
	}
#endif
#ifdef TRANSLUCENT
	ALPHA = tex.a;
#endif
#ifdef ADDITIVE
	ALPHA = tex.a * lit;
	if (UV2.y > 0.5) {
		ALPHA *= 0.34;
	}
	ALBEDO = dye * max(1.0, brilliance);
#else
	float self_lit = step(0.001, brilliance) * lit;
	ALBEDO = dye * (1.0 - self_lit);
	ROUGHNESS = 0.82 - 0.62 * gilding;
	METALLIC = gilding * 0.65;
	SPECULAR = 0.22 + 0.46 * gilding;
#ifdef THREADS
	ROUGHNESS = clamp(0.69 + 0.22 * wool - textile.y * 0.44 - 0.69 * gilding, 0.21, 0.94);
	SPECULAR = 0.22 - 0.13 * wool + textile.y * 0.18 + 0.44 * gilding;
#endif
	vec3 tint = mix(vec3(1.0, 0.77, 0.52), vec3(1.0, 0.95, 0.87), tex.g);
	EMISSION = dye * (0.022 + 0.11 * gilding) + dye * tint * brilliance * lit;
	if (lit < 1.0 && brilliance > 0.0) {
		vec3 reflected_ray = mat3(INV_VIEW_MATRIX) * reflect(-VIEW, NORMAL);
		float sky = smoothstep(-0.2, 0.31, reflected_ray.y);
		EMISSION += (1.0 - lit) * dye * vec3(0.17, 0.21, 0.27) * (0.53 + sky);
	}
#ifdef PHOSPHOR
	if (luminous) {
		vec3 source = coating.rgb * mix(vec3(1.0), pigment.rgb, step(0.5, coating.a));
#ifdef CARVED
		if (cut_pattern) {
			source = coating.rgb * texture(pattern, UV).rgb * 1.6;
		}
#endif
		EMISSION += source * lit;
		float sheen = min(1.0, dot(coating.rgb, vec3(22.0)));
		float finish = (coating.a * 255.0 - 128.0 * step(0.5, coating.a)) / 127.0;
		ROUGHNESS = mix(ROUGHNESS, clamp(finish, 0.22, 0.96), sheen * 0.67);
	}
#endif
#ifdef KNITTED
#ifdef THREADS
	float weave_weight = wool;
#else
	float weave_weight = float(felt);
#endif
	if (weave_weight > 0.0) {
		float fuzz = nap(UV * 0.57, -VERTEX.z);
		float rim_nap = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 2.5);
		ALBEDO *= 1.0 + 0.26 * fuzz * weave_weight;
		EMISSION += weave_weight * rim_nap * (0.092 + fuzz * 0.2) * (0.26 + tex.rgb);
	}
#endif
#if defined(GRANULAR) && (!defined(HANDHELD) || defined(DETAILED_PHONE))
	if (granular) {
		vec2 at = world.xz + world.y * vec2(0.38, 0.73);
		float near_eye = 1.0 - smoothstep(4.0, 28.0, -VERTEX.z);
		vec4 crystals = texture(grit, at * (frozen ? 0.158 : 0.075));
		float grain = crystals.g - 0.5;
		vec2 slope = vec2(dFdx(grain), dFdy(grain));
		NORMAL = normalize(NORMAL - vec3(slope * (0.124 * near_eye), 0.0));
		if (frozen) {
			float match_snow = smoothstep(0.41, 0.77, min(tex.r, min(tex.g, tex.b)));
			ALBEDO *= 1.0 + 0.171 * grain * match_snow;
			EMISSION += sparkle(crystals, VIEW, tex.rgb, near_eye * match_snow);
			ROUGHNESS = mix(ROUGHNESS, 0.86 + grain * 0.2, match_snow);
		} else {
			ALBEDO *= (paving ? vec3(0.73, 0.64, 0.60) : vec3(1.0)) * (1.0 + 0.43 * grain);
		}
	}
#endif
#ifdef NACRE
	vec2 p=world.xz*3.2+vec2(2.3,1.7)*world.y;
	float wave=sin(p.x+sin(p.y))+sin(p.y+0.87*cos(p.x));
	float vein=0.18/(0.18+5.0*wave*wave);
	float rim=1.0-clamp(dot(VIEW,NORMAL),0.0,1.0);
	vec3 pearl=vec3(0.34,0.95,1.0)*vein*0.17+vec3(1.0,0.51,0.91)*rim*rim*0.26;
	ALBEDO*=0.67+0.30*smoothstep(-8.7,-3.4,world.y);
	EMISSION+=ALBEDO*(0.065+pearl);
	ROUGHNESS=mix(0.34,0.52,vein);
#endif
#ifdef REEF
	EMISSION+=ALBEDO*vec3(0.19,0.19,0.22);
#endif
#ifdef MIRROR
	vec2 ripple = vec2(dFdx(tex.g), dFdy(tex.g)) * 0.024;
#ifdef ICE
	vec3 crystals = texture(frost_grain, world.xz * 0.074, 1.4).rgb - 0.5;
	ripple += crystals.rg * 0.0075;
#endif
	vec2 coord = vec2(SCREEN_UV.x, 1.0 - SCREEN_UV.y) + ripple;
	vec2 dx = vec2(0.0025, 0.0015);
	vec3 image = texture(reflected, coord).rgb * 0.32;
	image += 0.17 * texture(reflected, coord + dx).rgb;
	image += 0.17 * texture(reflected, coord - dx).rgb;
	image += 0.17 * texture(reflected, coord + vec2(dx.x,-dx.y)).rgb;
	image += 0.17 * texture(reflected, coord + vec2(-dx.x,dx.y)).rgb;
	float angle = 1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0);
	float power = reflection_level * (0.39 + 0.61 * angle);
#ifdef ICE
	// Leave room for the reflected sky in the energy of the surface.
	// Additive highlights alone would bleach the reflected silhouette.
	float frost = smoothstep(0.56, 1.0, tex.r);
	float glint = pow(max(0.0, 1.0 - abs(crystals.b) * 2.0), 16.0);
	float clear = clamp(power * (0.91 - 0.13 * frost), 0.0, 0.94);
	ROUGHNESS = 0.23 + 0.18 * frost;
	SPECULAR = 0.22;
	ALBEDO *= 0.95 * (1.0 - clear);
	EMISSION *= 1.0 - clear;
	EMISSION += tex.rgb * vec3(0.18, 0.25, 0.34) * (1.0 - 0.65 * clear);
	EMISSION += vec3(0.095, 0.17, 0.19) * frost * etching;
	EMISSION += glint * frost * 0.034;
	EMISSION += image * clear * vec3(1.15, 1.27, 1.47);
	vec3 subsurface = vec3(0.063, 0.127, 0.193) + polar * vec3(0.047, 0.078, 0.076);
	EMISSION += subsurface * (1.0 - darkness * 0.65) * (0.8 + glint * 0.3);
	vec3 sight = normalize(world - CAMERA_POSITION_WORLD);
	vec3 face = normalize(vec3(crystals.x * 0.012, 1.0, crystals.y * 0.012));
	EMISSION += sheen(reflect(sight, face), image, 213.0, reflection_level) * 1.22;
#else
	ROUGHNESS = max(0.16, varnish_roughness - gilding * 0.127);
	SPECULAR = min(1.0, varnish_sheen + gilding * 0.33);
	vec3 gold = mix(vec3(0.46, 0.36, 0.38), vec3(1.0, 0.55, 0.21), gilding);
	EMISSION += image * power * gold * reflectivity;
#endif
#endif
#ifdef BOUNCED
	if (!IN_SHADOW_PASS && world.y < 9.0 && world.y > -1.6) {
		vec3 coverage = ground_weights(world, CAMERA_VISIBLE_LAYERS);
		float elevation = (INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).y;
		vec3 reflected_light = bounce_light(world, coverage, elevation, TIME);
		float near_floor = 1.0 - smoothstep(0.0, 1.35, world.y);
		float shade = 1.0 - 0.42 * near_floor * coverage.b;
		EMISSION += (0.017 + ALBEDO) * reflected_light;
#if defined(BOUGHS) && defined(CUTOUT)
		// Lit edges of dark needles and leaves scatter warm light even
		// when there is very little diffuse colour in the bark texture.
		EMISSION += vec3(0.132, 0.072, 0.019) * coverage.r * float(boughs);
#endif
		ALBEDO *= shade;
		EMISSION *= shade;
	}
#endif
#ifdef ACTOR
	float edge = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.1);
	vec3 rim = mix(vec3(0.35, 0.45, 0.95), vec3(1.0, 0.62, 0.21), 0.5 + NORMAL.x * 0.48);
	EMISSION += edge * rim * (0.13 + 0.53 * dye) + 0.155 * dye;
#endif
#ifdef HANDHELD
#ifdef DETAILED_PHONE
	// A mobile material is unshaded. Recover the highlights on gold leaf,
	// buttons and polished edges using the actual view and sun direction.
	if (gilding > 0.0) {
		vec3 light_dir = (CAMERA_VISIBLE_LAYERS & 786432u) == 524288u
			? phone_key_right.xyz : phone_key_left.xyz;
		vec3 half_dir = normalize(VIEW + mat3(VIEW_MATRIX) * light_dir);
		float shine = clamp(dot(normalize(NORMAL), half_dir), 0.0, 1.0);
		float edge_light = 1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0);
		float gold = 0.045 + 0.38 * pow(shine, 18.0) + 0.16 * edge_light * edge_light;
		EMISSION += gilding * lit * vec3(1.0, 0.69, 0.27) * gold;
	}
#endif
	// MSAA can interpolate outside a tiny triangle at its silhouette.
	// Keep the per-vertex irradiance within the physical lighting range.
	ALBEDO = ALBEDO * clamp(soft_light, vec3(0.0), vec3(1.7)) + EMISSION;
#endif
#endif
}
