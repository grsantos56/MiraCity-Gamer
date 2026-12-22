shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, blend_add, fog_disabled;

uniform sampler2D rad_tex : filter_linear_mipmap, repeat_disable;

void vertex() {
	float sz = INSTANCE_CUSTOM.r;
	// Billboard quad facing camera
	MODELVIEW_MATRIX = VIEW_MATRIX * mat4(
		vec4(INV_VIEW_MATRIX[0].xyz * sz, 0.0),
		vec4(INV_VIEW_MATRIX[1].xyz * sz, 0.0),
		vec4(INV_VIEW_MATRIX[2].xyz * sz, 0.0),
		MODEL_MATRIX[3]
	);
}

void fragment() {
	vec4 t = texture(rad_tex, UV);
	float a = COLOR.a * t.a;
	if (a < 0.01) {
		discard;
	}
	ALBEDO = pow(max(COLOR.rgb * t.rgb, vec3(0.0)), vec3(2.2));
	ALPHA = a;
}
