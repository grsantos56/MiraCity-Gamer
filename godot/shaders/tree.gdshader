shader_type spatial;
render_mode cull_disabled;

uniform sampler2D albedo_tex : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
uniform float u_time = 0.0;

varying float v_height;
varying float v_tint;

void vertex() {
	// UV.y = 1 na base do tronco, 0 no topo da copa
	v_height = clamp(1.0 - UV.y, 0.0, 1.0);
	vec3 o = MODEL_MATRIX[3].xyz;
	v_tint = fract(sin(dot(o.xz, vec2(12.9898, 78.233))) * 43758.5453);
	// Balanço orgânico da copa ao vento (tronco fixo na base)
	float sway = pow(v_height, 1.7) * 0.028;
	VERTEX.x += sway * sin(u_time * 1.35 + o.x * 0.025 + o.z * 0.018);
	VERTEX.z += sway * cos(u_time * 1.05 + o.z * 0.022 - o.x * 0.014);
}

void fragment() {
	vec4 tx = texture(albedo_tex, UV);
	// Compensa afinamento de folhas em mipmaps distantes
	vec2 dx = dFdx(UV) * 1024.0;
	vec2 dy = dFdy(UV) * 512.0;
	tx.a *= 1.0 + 0.35 * max(0.0, 0.5 * log2(max(max(dot(dx, dx), dot(dy, dy)), 1e-6)));

	// Micro-relevo foliar em tempo real para dar volume 3D aos cachos de folhas
	vec2 px = vec2(1.0 / 512.0);
	float l0 = dot(tx.rgb, vec3(0.299, 0.587, 0.114));
	float lx = dot(texture(albedo_tex, UV + vec2(px.x, 0.0)).rgb, vec3(0.299, 0.587, 0.114));
	float ly = dot(texture(albedo_tex, UV + vec2(0.0, px.y)).rgb, vec3(0.299, 0.587, 0.114));
	vec3 leaf_n = normalize(vec3((l0 - lx) * 2.8, (l0 - ly) * 2.8, 1.0));
	NORMAL_MAP = leaf_n * 0.5 + 0.5;
	NORMAL_MAP_DEPTH = 0.65;

	// Variação orgânica entre árvores do cerrado + AO sutil sob a copa
	vec3 var_col = mix(vec3(0.92, 0.96, 0.88), vec3(1.06, 1.02, 0.88), v_tint);
	float crown_ao = mix(0.74, 1.08, smoothstep(0.12, 0.88, v_height));
	vec3 col = tx.rgb * var_col * crown_ao;

	// Translucidez foliar (luz do sol atravessando a copa) + rim suave
	float is_leaf = smoothstep(0.18, 0.45, v_height);
	ALBEDO = col;
	ALPHA = tx.a;
	ALPHA_SCISSOR_THRESHOLD = 0.48;
	if (!FRONT_FACING) {
		NORMAL = -NORMAL;
	}
	ROUGHNESS = mix(0.88, 0.60, is_leaf);
	METALLIC = 0.0;
	SPECULAR = mix(0.25, 0.48, is_leaf);
	RIM = 0.18 * is_leaf;
	RIM_TINT = 0.55;
	BACKLIGHT = col * (0.42 * is_leaf);
}
