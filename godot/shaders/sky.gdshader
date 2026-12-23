shader_type spatial;
render_mode unshaded, cull_front, depth_draw_never, fog_disabled;

uniform sampler2D noise_tex : filter_linear_mipmap_anisotropic, repeat_enable;
uniform float u_time = 0.0;
uniform float u_gold = 0.0;
uniform float u_night = 0.0;
uniform vec3 u_sun_dir = vec3(0.5, 0.8, 0.3);
uniform vec3 u_top = vec3(0.02, 0.15, 0.71);
uniform vec3 u_mid = vec3(0.12, 0.37, 0.83);
uniform vec3 u_hor_a = vec3(0.60, 0.75, 0.89);
uniform vec3 u_hor_b = vec3(0.60, 0.75, 0.89);
uniform vec3 u_lit = vec3(1.0, 1.0, 1.0);
uniform vec3 u_shade = vec3(0.42, 0.51, 0.66);
uniform vec3 u_sun_c = vec3(1.0, 0.89, 0.64);

varying vec3 v_dir;

float dens(vec2 p) {
	float n = texture(noise_tex, p).r * 0.72 + texture(noise_tex, p * 3.1 + vec2(0.37, u_time * 0.0006)).r * 0.28;
	return smoothstep(0.52, 0.67, n);
}

float hash3(vec3 p) {
	p = fract(p * 0.3183 + 0.1);
	p *= 17.0;
	return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

void vertex() {
	v_dir = VERTEX;
}

void fragment() {
	vec3 d = normalize(v_dir);
	vec3 sun_d = normalize(u_sun_dir);
	float y = max(d.y, 0.0);
	float s = max(dot(d, sun_d), 0.0);

	vec2 dh = normalize(d.xz + vec2(1e-5));
	vec2 sh = normalize(sun_d.xz + vec2(1e-5));
	float side = smoothstep(-0.7, 1.0, dot(dh, sh));
	vec3 hor = mix(u_hor_b, u_hor_a, side);
	vec3 c = mix(hor, u_mid, smoothstep(0.0, 0.17, y));
	c = mix(c, u_top, smoothstep(0.08, 0.5, y));

	float up = smoothstep(-0.06, 0.02, sun_d.y);
	c += u_sun_c * (pow(s, 5.0) * 0.07 * u_gold + pow(s, 48.0) * mix(0.35, 0.22, u_gold) + pow(s, 420.0) * 0.9) * up * (1.0 - u_night * 0.6);
	float disk = smoothstep(0.99925, 0.99955, s);

	if (u_night > 0.3 && d.y > 0.02) {
		vec3 q = d * 170.0;
		vec3 f = floor(q);
		float h = hash3(f);
		if (h > 0.994) {
			float r = length(fract(q) - 0.5);
			c += vec3(0.75, 0.82, 1.0) * smoothstep(0.32, 0.0, r) * (h - 0.994) * 170.0 * smoothstep(0.3, 1.0, u_night) * smoothstep(0.02, 0.25, d.y);
		}
	}

	float cov = 0.0;
	if (d.y > 0.004) {
		vec2 p = d.xz / (d.y + 0.16);
		vec2 q = vec2(dot(p, vec2(0.8, 0.6)), dot(p, vec2(-0.6, 0.8)));
		float ci = texture(noise_tex, q * vec2(0.035, 0.13) + vec2(u_time * 0.0005, 0.2)).g
			* texture(noise_tex, q * vec2(0.09, 0.3) + vec2(0.0, u_time * 0.0004)).r;
		ci = smoothstep(0.3, 0.62, ci) * smoothstep(0.02, 0.16, d.y) * 0.6;
		c = mix(c, mix(u_lit, c, 0.25) * (1.0 + 0.5 * pow(s, 6.0) * u_gold), ci);

		vec2 w = p * 0.085 + vec2(u_time * 0.0011, u_time * 0.0004);
		float a = dens(w);
		vec2 to_s = sh * (0.018 + 0.022 * u_gold);
		float b = dens(w + to_s) * 0.6 + dens(w + to_s * 2.2) * 0.4;
		float li = clamp(0.66 + (a - b) * 1.1 - a * mix(0.25, 0.42, u_gold), 0.0, 1.0);
		vec3 cc = mix(u_shade, u_lit, li);
		cc += u_sun_c * pow(s, 10.0) * (1.0 - a) * (0.25 + 0.55 * u_gold) * up;
		cov = a * smoothstep(0.01, 0.1, d.y);
		cc = mix(hor, cc, smoothstep(0.0, 0.2, d.y) * 0.75 + 0.25);
		c = mix(c, cc, cov * 0.94);
		cov = max(cov, ci * 0.5);
	}

	c += u_sun_c * disk * mix(6.0, 4.0, u_gold) * up * (1.0 - cov * 0.85);
	c = mix(hor, c, smoothstep(-0.005, 0.03, d.y));
	ALBEDO = max(c, vec3(0.0));
}
