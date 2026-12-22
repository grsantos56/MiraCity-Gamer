shader_type spatial;
render_mode diffuse_lambert;

// Splatmap linear (R = barro/terra, G = mato/grama, B = asfalto; soma < 1 = sombra; combinações = faixas/rio)
uniform sampler2D albedo_tex : filter_linear_mipmap, repeat_disable;
uniform sampler2D tex_grama : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D tex_terra : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D tex_asfalto : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D g_det : source_color, filter_linear_mipmap, repeat_enable;
uniform float g_det_on = 1.0;

varying vec3 v_world;

void vertex() {
	v_world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	vec3 m = texture(albedo_tex, UV).rgb;
	vec2 wuv = v_world.xz;

	// Texturas reais em espaço de mundo (HD contínuo sem emendas entre chunks)
	vec3 c_grama = texture(tex_grama, wuv / 108.0).rgb;
	if (g_det_on > 0.5) {
		vec3 det = texture(g_det, wuv / 52.0).rgb;
		c_grama = mix(c_grama, det, 0.42);
	}
	// Variação orgânica suave do cerrado (nunca estoura para branco)
	float macro_v = 0.88 + 0.14 * sin(wuv.x * 0.0037 + cos(wuv.y * 0.0029)) * cos(wuv.y * 0.0041);
	c_grama *= macro_v;

	vec3 c_terra = texture(tex_terra, wuv / 88.0).rgb * vec3(1.08, 0.96, 0.86);
	vec3 c_asfalto = texture(tex_asfalto, wuv / 66.0).rgb * 0.78;

	vec3 base;
	if (m.r > 0.68 && m.g > 0.58 && m.b < 0.35) {
		// Faixa central amarela
		base = mix(c_asfalto, vec3(0.76, 0.55, 0.08), 0.82);
	} else if (m.r > 0.58 && m.g > 0.58 && m.b > 0.58) {
		// Faixa tracejada cinza-claro no asfalto
		base = mix(c_asfalto, vec3(0.42, 0.40, 0.36), 0.70);
	} else if (m.r < 0.08 && m.g > 0.12 && m.g < 0.34 && m.b > 0.25 && m.b < 0.58) {
		// Leito do Rio Itapecuru (sob a água)
		base = vec3(0.05, 0.16, 0.24);
	} else {
		float sum = max(m.r + m.g + m.b, 0.001);
		vec3 w = m / sum;
		base = c_terra * w.r + c_grama * w.g + c_asfalto * w.b;
		base *= clamp(sum, 0.45, 1.0);
	}

	ALBEDO = base;
	ROUGHNESS = 1.0;
	METALLIC = 0.0;
}
