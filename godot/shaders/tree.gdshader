shader_type spatial;
render_mode cull_disabled, diffuse_lambert;

uniform sampler2D albedo_tex : source_color, filter_linear_mipmap, repeat_disable;

void fragment() {
	vec4 tx = texture(albedo_tex, UV);
	ALBEDO = tx.rgb;
	ALPHA = tx.a;
	ALPHA_SCISSOR_THRESHOLD = 0.5;
	if (!FRONT_FACING) {
		NORMAL = -NORMAL;
	}
	ROUGHNESS = 1.0;
	METALLIC = 0.0;
}
