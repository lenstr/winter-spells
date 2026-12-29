shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, shadows_disabled, fog_disabled, blend_mix;

#define PETALS
#include "res://game/shaders/weather.gdshaderinc"
