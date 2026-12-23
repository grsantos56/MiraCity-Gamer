shader_type canvas_item;

uniform sampler2D pat_tex : filter_linear_mipmap, repeat_enable;
uniform vec2 u_uv_offset = vec2(0.0);
uniform vec2 u_uv_span = vec2(1.0);

void fragment() {
	vec3 pat = texture(pat_tex, u_uv_offset + SCREEN_UV * u_uv_span).rgb;
	COLOR = vec4(pat * COLOR.rgb, COLOR.a);
}
