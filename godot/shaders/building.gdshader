shader_type spatial;

uniform sampler2D albedo_tex : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D emissive_tex : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D pbr_tex : filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D normal_tex : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform float emissive_strength = 0.0;

void fragment() {
	vec4 tex = texture(albedo_tex, UV);
	vec3 pbr = texture(pbr_tex, UV).rgb;
	float tk = smoothstep(0.62, 0.92, tex.a);
	ALBEDO = tex.rgb * mix(vec3(1.0), COLOR.rgb, tk);
	EMISSION = texture(emissive_tex, UV).rgb * (emissive_strength * 1.45);
	ROUGHNESS = clamp(pbr.r, 0.06, 0.98);
	METALLIC = clamp(pbr.g, 0.0, 0.95);
	SPECULAR = mix(0.42, 0.92, 1.0 - pbr.r);
	AO = clamp(pbr.b, 0.25, 1.0);
	AO_LIGHT_AFFECT = 0.55;
	NORMAL_MAP = texture(normal_tex, UV).rgb;
	NORMAL_MAP_DEPTH = 0.95;
}
