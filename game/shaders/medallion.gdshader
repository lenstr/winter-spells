shader_type canvas_item;
render_mode unshaded;

uniform sampler2D crest : source_color, filter_linear_mipmap, hint_default_transparent;
uniform bool banner;
uniform vec3 velvet : source_color = vec3(0.223,0.154,0.294);

void fragment() {
	vec2 p=(UV-vec2(0.5))*2.0;
	float distance_now=length(p);
	float edge=smoothstep(0.925,0.95,distance_now);
	vec4 face=texture(TEXTURE,UV);
	vec3 backdrop=mix(velvet,vec3(0.293,0.387,0.648),0.17+0.38*smoothstep(-1.0,0.96,1.0-distance_now));
	vec3 portrait=mix(backdrop,face.rgb,face.a);
	vec3 gold=mix(vec3(0.82,0.49,0.23),vec3(1.0,0.88,0.51),0.5+0.43*cos(4.0*p.y+p.x));
	vec4 base=vec4(mix(portrait,gold,edge),1.0-smoothstep(0.976,1.0,distance_now));
	vec2 badge=(UV-vec2(0.012,0.58))/vec2(0.342,0.409);
	if(banner&&min(badge.x,badge.y)>=0.0&&max(badge.x,badge.y)<=1.0) {
		vec4 shield=texture(crest,badge);
		base=mix(base,vec4(shield.rgb,1.0),shield.a);
	}
	COLOR=base;
}
