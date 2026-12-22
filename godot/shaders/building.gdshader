shader_type spatial;
render_mode diffuse_lambert;

uniform sampler2D albedo_tex : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D emissive_tex : source_color, filter_linear_mipmap, repeat_enable;
uniform float emissive_strength = 0.0;

void fragment() {
	vec4 tex = texture(albedo_tex, UV);
	float tk = smoothstep(0.62, 0.92, tex.a);
	ALBEDO = tex.rgb * mix(vec3(1.0), COLOR.rgb, tk);
	EMISSION = texture(emissive_tex, UV).rgb * emissive_strength;
	ROUGHNESS = 1.0;
	METALLIC = 0.0;
}
