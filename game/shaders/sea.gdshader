shader_type spatial;
render_mode cull_disabled, unshaded, fog_disabled;

uniform sampler2D pattern : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D slopes : filter_linear_mipmap, repeat_enable;
uniform sampler2D reflected : source_color, filter_linear, repeat_disable, hint_default_black;
uniform vec3 horizon : source_color = vec3(0.68,0.47,0.59);
uniform float seconds = 0.0;
uniform float reflection_level = 0.0;
uniform float darkness = 0.0;
varying vec3 world;

void vertex() {
	world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	vec2 current = vec2(0.036 * sin(seconds * 0.56), seconds * 0.035);
	vec2 at = world.xz * vec2(0.037, 0.106);
	vec3 swell = texture(slopes, at + current).rgb - 0.5;
	vec3 chop = texture(slopes, at.yx * 1.69 - current * 0.79).gbr - 0.5;
	vec3 riffle = texture(slopes, world.xz * 0.25 + vec2(0.045, -0.02) * seconds).rgb - 0.5;
	float range_to_eye = length(CAMERA_POSITION_WORLD - world);
	float near = 1.0 - smoothstep(18.0,95.0,range_to_eye);
	vec2 slope = swell.rg + chop.rg * 0.49 + riffle.rg * 0.28 * near;
	vec3 normal = normalize(vec3(slope.x * 0.25, 1.0, slope.y * 0.25));
	vec3 view = normalize(CAMERA_POSITION_WORLD - world);
	vec3 ray = reflect(-view,normal);
	float grazing = 1.0 - clamp(dot(view,normal),0.0,1.0);
	vec3 foam = texture(pattern,UV + current + 0.032 * slope).rgb;
	vec3 body = mix(vec3(0.018,0.44,0.51), vec3(0.024,0.20,0.365), grazing);
	body *= 0.91 + 0.31 * swell.b + 0.18 * chop.b;
	body += max(foam - vec3(0.026,0.26,0.34), vec3(0.0)) * 0.39;
	body *= mix(vec3(1.0), vec3(0.12,0.23,0.49), darkness);

	vec2 warp = (mat3(VIEW_MATRIX) * vec3(slope.x,0.0,slope.y)).xy;
	vec2 coord = vec2(SCREEN_UV.x,1.0-SCREEN_UV.y);
	coord += vec2(warp.x, slope.y + 0.3*warp.y) * vec2(0.032,0.056);
	vec3 mirror = texture(reflected, coord).rgb * 0.70;
	mirror += (texture(reflected,coord+vec2(0.004,0.0)).rgb + texture(reflected,coord-vec2(0.004,0.0)).rgb) * 0.15;
	vec3 haze = horizon;
	vec3 sky = mix(haze,min(mirror,vec3(1.65)),reflection_level);
	vec3 sea = mix(body,sky,0.11+0.58*pow(grazing,3.8));
	float sparkle = pow(max(dot(ray, normalize(vec3(0.45,0.29,-0.83))),0.0),92.0);
	float silver = smoothstep(0.49,0.69,slope.x+0.27*riffle.b);
	sea += (sparkle * vec3(1.45,1.15,0.74) + silver * vec3(0.67,0.93,1.17)) * (1.0-0.8*darkness);
	ALBEDO = mix(sea,haze,smoothstep(23.0,113.0,range_to_eye)*0.94);
}
