shader_type spatial;

uniform sampler2D albedo_tex : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
uniform sampler2D g_det : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D rock_tex : source_color, filter_linear_mipmap_anisotropic, repeat_enable;
uniform sampler2D rock_nrm : hint_normal, filter_linear_mipmap_anisotropic, repeat_enable;
uniform float g_det_on = 1.0;
uniform float rock_on = 0.0;

varying vec3 v_world_pos;
varying vec3 v_world_nrm;

void vertex() {
	v_world_pos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	v_world_nrm = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz);
}

void fragment() {
	vec3 base = texture(albedo_tex, UV).rgb;
	float gz = -VERTEX.z;
	float near_k = 1.0 - smoothstep(260.0, 860.0, gz);
	float gf = g_det_on * (1.0 - smoothstep(350.0, 900.0, gz));

	// Classificação física por croma/luminância do pixel do chão
	float mx = max(base.r, max(base.g, base.b));
	float mn = min(base.r, min(base.g, base.b));
	float sat = (mx - mn) / max(mx, 0.001);
	float lum = dot(base, vec3(0.2126, 0.7152, 0.0722));
	float is_organic = smoothstep(0.45, 0.7, sat) * step(base.b, base.g);
	float is_water = step(base.g + 0.03, base.b) * smoothstep(0.25, 0.55, sat);
	float is_paved = (1.0 - is_organic) * (1.0 - is_water);
	float is_asphalt = is_paved * (1.0 - smoothstep(0.06, 0.14, lum));

	// Micro-detalhe HD em grama e terra (Poly Haven Sparse Grass em 2 escalas)
	float h_det = 0.5;
	if (gf > 0.0) {
		vec3 det_s = texture(g_det, UV * 14.0).rgb;
		vec3 d = det_s / vec3(0.0802, 0.0458, 0.0458);
		d.b = d.g;
		float m = dot(texture(g_det, UV.yx * 5.0).rgb, vec3(5.4, 11.0, 0.0)) * 1.07;
		d = mix(vec3(dot(d, vec3(0.4, 0.6, 0.0))), d, 0.4) * mix(1.0, m, 0.3);
		base *= mix(vec3(1.0), clamp(d, 0.35, 2.0), is_organic * gf);
		h_det = dot(det_s, vec3(0.3, 0.6, 0.1));
	}

	// Auto-Shader por inclinação (Slope-based Rock/Cliff): encostas íngremes ganham rocha/barranco natural
	float slope = 1.0 - clamp(normalize(v_world_nrm).y, 0.0, 1.0);
	float rock_mask = rock_on * is_organic * smoothstep(0.065, 0.24, slope);
	vec2 rock_uv = v_world_pos.xz * 0.011 + vec2(v_world_pos.y * 0.015, -v_world_pos.y * 0.011);
	vec3 rock_col = vec3(0.18, 0.14, 0.10);
	vec3 rock_bn = vec3(0.5, 0.5, 1.0);
	if (rock_mask > 0.01) {
		rock_col = texture(rock_tex, rock_uv).rgb * vec3(0.92, 0.78, 0.64);
		rock_bn = texture(rock_nrm, rock_uv).rgb;
		base = mix(base, rock_col, rock_mask * 0.85);
	}

	// Relevo PBR + Cavity AO (fendas de paralelepípedo, rejuntes de calçada, grão de asfalto e barranco)
	float cavity_ao = 1.0;
	if (near_k > 0.01) {
		vec2 px = vec2(1.0 / 1024.0);
		float h_c = dot(texture(albedo_tex, UV).rgb, vec3(0.299, 0.587, 0.114));
		float h_x = dot(texture(albedo_tex, UV + vec2(px.x, 0.0)).rgb, vec3(0.299, 0.587, 0.114));
		float h_y = dot(texture(albedo_tex, UV + vec2(0.0, px.y)).rgb, vec3(0.299, 0.587, 0.114));
		float h_xm = dot(texture(albedo_tex, UV - vec2(px.x, 0.0)).rgb, vec3(0.299, 0.587, 0.114));
		float h_ym = dot(texture(albedo_tex, UV - vec2(0.0, px.y)).rgb, vec3(0.299, 0.587, 0.114));
		vec2 grad = vec2(h_x - h_xm, h_y - h_ym) * mix(2.2, 3.8, is_paved);

		// Oclusão de cavidade natural onde um pixel é mais baixo que seus vizinhos (rejuntes e fendas)
		float avg_n = (h_x + h_xm + h_y + h_ym) * 0.25;
		cavity_ao = clamp(1.0 - max(0.0, avg_n - h_c) * mix(2.2, 3.8, is_paved) * near_k, 0.55, 1.0);

		if (is_organic > 0.05 && g_det_on > 0.5) {
			vec2 dpx = vec2(1.0 / 512.0);
			float dx = dot(texture(g_det, UV * 14.0 + vec2(dpx.x, 0.0)).rgb, vec3(0.3, 0.6, 0.1)) - h_det;
			float dy = dot(texture(g_det, UV * 14.0 + vec2(0.0, dpx.y)).rgb, vec3(0.3, 0.6, 0.1)) - h_det;
			grad += vec2(dx, dy) * 7.5 * is_organic * (1.0 - rock_mask);
		}
		grad *= near_k * (1.0 - is_water);
		vec3 bump_n = normalize(vec3(-grad.x, -grad.y, 1.0)) * 0.5 + 0.5;
		NORMAL_MAP = mix(bump_n, rock_bn, rock_mask * 0.85);
		NORMAL_MAP_DEPTH = mix(0.95, 1.25, rock_mask);
	} else if (rock_mask > 0.05) {
		NORMAL_MAP = rock_bn;
		NORMAL_MAP_DEPTH = 1.1;
	}

	// Rugosidade PBR física (asfalto com grão brilhante, topo gasto de pedra vs rejunte fosco, rocha, mato)
	float rough_paved = mix(0.84, 0.62, is_asphalt) - clamp(lum - 0.08, -0.06, 0.16) * 0.75;
	float rough_org = mix(0.93 - h_det * 0.22, 0.78, rock_mask);
	float rough = mix(rough_paved, rough_org, is_organic);
	rough = mix(rough, 0.20, is_water);

	ALBEDO = base;
	ROUGHNESS = clamp(rough, 0.16, 0.98);
	METALLIC = 0.0;
	SPECULAR = mix(0.55, 0.36, is_organic * (1.0 - rock_mask));
	AO = cavity_ao;
	AO_LIGHT_AFFECT = 0.62;
}
