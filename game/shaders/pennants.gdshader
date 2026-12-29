shader_type spatial;
render_mode cull_disabled, diffuse_burley;

void vertex() {
	float gust = TIME*2.7 + VERTEX.x*0.49 + VERTEX.z*0.7;
	VERTEX.z += UV.y*(0.19*sin(gust) + 0.06*cos(gust*2.12));
	VERTEX.y += UV.y*0.05*cos(gust);
}

void fragment() {
	ALBEDO = COLOR.rgb;
	ROUGHNESS = 0.83;
	EMISSION = COLOR.rgb*0.076;
}
