// An open path past the trunk can still place the lens inside a billow
// of snow. Fade only the foreground along this camera's line of sight.
// Never thin the silhouette of the canopy in a directional shadow map.
global uniform vec4 wizard_left;
global uniform vec4 wizard_right;

float bough_coverage(vec3 branch, vec3 eye, vec3 look, vec4 wizard) {
	vec3 sight = wizard.xyz - eye;
	float span = max(0.001, length(sight));
	vec3 forward = sight / span;
	// A photo, dialogue or backward view can frame a tree with the hero
	// behind the camera. Negative depth along that ray is not occlusion.
	float facing = smoothstep(-0.02, 0.39, dot(look, forward));
	vec3 offset = branch - eye;
	float depth = dot(offset, forward);
	float radius = length(offset - forward * depth);
	// Clear the card as a whole at point-blank range. A long cross-fade
	// here would display the rectangular silhouette of the leaf texture.
	float close = 1.0 - smoothstep(2.26, 4.12, span);
#ifdef CUTOUT
	float trim = mix(0.54, 1.93, close);
#else
	float trim = 0.62;
#endif
	float at_eye = 1.0 - smoothstep(trim, trim + 0.165, depth);
	float in_front = 1.0 - smoothstep(span - 0.22, span + 0.17, depth);
	float corridor = 1.0 - smoothstep(0.68, 0.91, radius);
	float fade = max(at_eye, in_front * corridor);
	return wizard.w * facing * fade * (1.0 - smoothstep(9.0, 15.0, span));
}
