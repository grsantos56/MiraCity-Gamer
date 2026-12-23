shader_type spatial;

uniform sampler2D pal_tex : source_color, filter_nearest, repeat_disable;
uniform float u_sleeve = 0.0;
uniform float u_shorts = 0.0;

varying vec3 v_loc;

void vertex() {
	v_loc = VERTEX;
}

void fragment() {
	vec3 col = texture(pal_tex, UV).rgb;
	int reg = int(floor(UV.x * 16.0));

	// Micro-trama de algodão/jeans e dobras sutis em coordenadas do modelo
	float weave = sin(v_loc.x * 4.2 + v_loc.y * 2.3) * cos(v_loc.z * 4.2 - v_loc.y * 2.6);
	float fold = sin(v_loc.y * 0.45 + v_loc.x * 0.35) * 0.5 + 0.5;

	float rough = 0.82;
	float metal = 0.0;
	float spec = 0.45;
	float rim_v = 0.16;
	float ao_v = 1.0;
	vec3 sss = vec3(0.0);

	bool is_skin = (reg == 0 || reg == 5 || (reg == 4 && u_sleeve < 0.5) || (reg == 7 && u_shorts > 0.5));
	bool is_cloth = (reg == 2 || reg == 3 || reg == 6 || reg == 9 || (reg == 4 && u_sleeve >= 0.5) || (reg == 7 && u_shorts <= 0.5));

	if (is_skin) {
		rough = 0.54;
		spec = 0.44;
		rim_v = 0.24;
		sss = col * 0.18;
	} else if (reg == 1 || reg == 10 || reg == 14) {
		// Cabelo com brilho acetinado e fios sutis
		float strand = sin(v_loc.x * 8.5 + v_loc.z * 8.5) * 0.04;
		col *= 1.0 + strand;
		rough = 0.44;
		spec = 0.65;
		rim_v = 0.28;
	} else if (is_cloth) {
		// Roupas com trama de tecido e leve sombreamento de dobra
		col *= 1.0 + weave * 0.04;
		rough = 0.86 - weave * 0.03;
		spec = 0.30;
		rim_v = 0.18;
		ao_v = mix(0.86, 1.0, fold);
	} else if (reg == 8 || reg == 13) {
		// Sapato e cinto (couro semi-fosco)
		rough = 0.34;
		spec = 0.68;
	} else if (reg == 11) {
		// Olhos brilhantes
		rough = 0.06;
		spec = 0.92;
	} else if (reg == 12) {
		// Distintivo metálico dourado
		rough = 0.18;
		metal = 0.94;
		spec = 0.88;
	}

	ALBEDO = col;
	ROUGHNESS = rough;
	METALLIC = metal;
	SPECULAR = spec;
	AO = ao_v;
	AO_LIGHT_AFFECT = 0.5;
	RIM = rim_v;
	RIM_TINT = 0.42;
	BACKLIGHT = sss;
}
