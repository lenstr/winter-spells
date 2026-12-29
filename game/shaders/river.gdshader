shader_type spatial;
render_mode cull_disabled, unshaded, fog_disabled;

uniform sampler2D pattern : source_color, filter_linear_mipmap,repeat_enable;
uniform sampler2D slopes : filter_linear_mipmap, repeat_enable;
uniform float seconds = 0.0;
uniform float night = 0.0;
uniform bool winter = false;
uniform vec3 mist : source_color = vec3(0.67,0.47,0.59);
uniform float coast = 0.0;
varying vec3 world;

void vertex() {
	world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	vec2 current = vec2(0.026,-0.005)*seconds;
	vec3 swell = texture(slopes,UV - current).rgb - 0.5;
	vec3 chop = texture(slopes,UV.yx * 1.71 + current.yx * 0.71).rgb - 0.5;
	vec3 foam = texture(pattern,UV - current + 0.036*swell.xy).rgb;
	vec3 view = normalize(CAMERA_POSITION_WORLD-world);
	vec3 normal = normalize(vec3(0.21*(swell.r+chop.r),1.0,0.19*(swell.g+chop.g)));
	float angle = 1.0 - clamp(dot(view,normal),0.0,1.0);
	vec3 bed = COLOR.rgb * (0.32 + foam*0.68);
	bed *= winter ? vec3(0.73,0.91,1.0) : vec3(1.0);
	bed *= mix(vec3(1.0),vec3(0.12,0.2,0.41),night);
	vec3 ray = reflect(-view,normal);
	float sparkle = pow(max(dot(ray,normalize(vec3(0.47,0.38,-0.85))),0.0),119.0);
	bed += vec3(1.37,1.13,0.82) * sparkle * (1.0-night);
	float haze = smoothstep(25.0,188.0,length(CAMERA_POSITION_WORLD-world));
	vec3 flow = mix(bed,mist,0.34*pow(angle,2.4));
	ALBEDO = mix(flow,mist,haze*0.93);
	// The harbour owns its own planar reflection. Leave the channel in
	// the same world, dropping its estuary below the bay while docked.
	if (coast > 0.5 && world.x > coast - 160.0 && world.x < coast + 156.0 && world.z > -176.0) {
		discard;
	}
}
