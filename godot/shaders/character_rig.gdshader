shader_type spatial;
// Pessoas realistas: a máscara separa camisa (R), calça (G), cabelo (B), pele (A) e sapato (R+G),
// para trocar as cores de cada pedestre e dar a cada material o brilho certo.
uniform sampler2D tex : source_color, filter_linear_mipmap_anisotropic;
uniform sampler2D mask : filter_linear_mipmap;
uniform sampler2D ntex : hint_normal, filter_linear_mipmap_anisotropic;
uniform sampler2D rtex : hint_default_white, filter_linear_mipmap;
uniform vec3 c_shirt : source_color = vec3(1.0);
uniform vec3 c_pants : source_color = vec3(1.0);
uniform vec3 c_hair : source_color = vec3(1.0);
uniform vec3 c_skin : source_color = vec3(1.0);
uniform vec3 c_shoe : source_color = vec3(1.0);
uniform vec4 troca = vec4(0.0); // camisa, calça, cabelo, pele
uniform float troca_sapato = 0.0;
uniform vec3 ref_l = vec3(0.1); // brilho médio original de camisa, calça e cabelo
uniform vec3 ref_pele = vec3(0.6, 0.35, 0.25);
uniform float estampa = 0.0; // 0 lisa, 1 listrada, 2 duas cores
uniform vec3 c_estampa : source_color = vec3(1.0);

varying vec3 loc; // posição no corpo em pé, em cm

void vertex() { loc = CUSTOM0.xyz; }

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ruido(vec2 p) {
	vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

void fragment() {
	vec3 c = texture(tex, UV).rgb;
	vec4 m = texture(mask, UV);
	float shoe = min(m.r, m.g);
	float sh = m.r - shoe; float pa = m.g - shoe; float ha = m.b; float sk = m.a;
	float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
	float perto = 1.0 - smoothstep(60.0, 180.0, length(VERTEX)); // detalhe miúdo só de perto

	vec3 alvo = c_shirt;
	if (estampa > 1.5) alvo = mix(c_shirt, c_estampa, step(128.0, loc.y));
	else if (estampa > 0.5) alvo = mix(c_shirt, c_estampa, step(0.62, fract(loc.y * 0.16)));
	vec3 r_sh = alvo * clamp(pow(l / ref_l.x, 0.3), 0.65, 1.25);
	vec3 r_pa = c_pants * clamp(pow(l / ref_l.y, 0.45), 0.5, 1.6);
	vec3 r_ha = c_hair * clamp(pow(l / ref_l.z, 0.55), 0.45, 2.0);
	vec3 r_sk = c * c_skin / ref_pele;
	vec3 r_so = c_shoe * clamp(0.55 + l, 0.6, 1.2);
	c = mix(c, r_sh, sh * troca.x);
	c = mix(c, r_pa, pa * troca.y);
	c = mix(c, r_ha, ha * troca.z);
	c = mix(c, r_sk, sk * troca.w);
	c = mix(c, r_so, shoe * troca_sapato);

	// fios: riscos finos que descem pela cabeça
	float ang = atan(loc.x, loc.z + 2.0);
	float fio = ruido(vec2(ang * 42.0, loc.y * 0.55)) * 0.6 + ruido(vec2(ang * 95.0, loc.y * 0.9)) * 0.4;
	c *= 1.0 + ha * (fio - 0.5) * 0.7 * perto;
	// trama do tecido
	float trama = ruido(vec2(loc.x + loc.z, loc.y) * 7.0) - 0.5;
	c *= 1.0 + (sh + pa) * trama * 0.10 * perto;

	float rg = texture(rtex, UV).r;
	float rough = rg;
	rough = mix(rough, 0.90 - trama * 0.08, sh + pa);
	rough = mix(rough, 0.50 + rg * 0.12, sk);
	rough = mix(rough, 0.46 + fio * 0.22, ha);
	rough = mix(rough, 0.55, shoe);
	ALBEDO = c;
	ROUGHNESS = clamp(rough, 0.2, 1.0);
	SPECULAR = 0.5 * (1.0 - (sh + pa) * 0.55) * (1.0 - ha * 0.25);
	NORMAL_MAP = texture(ntex, UV).rgb;
	NORMAL_MAP_DEPTH = 0.58;
	BACKLIGHT = c * vec3(0.09, 0.035, 0.02) * sk;
	RIM = 0.05 + ha * 0.07;
	RIM_TINT = 0.6;
}
