shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, blend_mix, fog_disabled;

uniform float u_time = 0.0;
uniform vec3 u_deep = vec3(0.06, 0.28, 0.34);
uniform vec3 u_shallow = vec3(0.18, 0.50, 0.48);
uniform vec3 u_sky = vec3(0.75, 0.86, 0.95);
uniform vec3 u_cam_pos = vec3(0.0);
uniform vec3 u_fog_c = vec3(0.75, 0.86, 0.95);
uniform float u_fog_n = 700.0;
uniform float u_fog_f = 1750.0;
uniform float u_night = 0.0;
uniform vec3 u_sun_d = vec3(0.0, 1.0, 0.0);
uniform vec3 u_sun_c = vec3(1.0, 0.93, 0.78);

varying vec3 v_world;

void vertex() {
	v_world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	vec2 p = v_world.xz;
	float w1 = sin(p.x * 0.045 + u_time * 1.35) * 0.5 + sin(p.y * 0.062 - u_time * 1.1) * 0.5;
	float w2 = sin((p.x - p.y) * 0.12 + u_time * 2.15) * 0.35 + cos((p.x + p.y * 1.3) * 0.19 - u_time * 1.8) * 0.25;
	float w3 = sin((p.x * 1.7 + p.y * 0.9) * 0.34 + u_time * 2.8) * 0.15;
	float r = w1 + w2 + w3;

	vec3 V = normalize(u_cam_pos - v_world);
	vec3 N = normalize(vec3(
		cos(p.x * 0.045 + u_time * 1.35) * 0.09 + cos((p.x - p.y) * 0.28 + u_time * 2.15) * 0.075 + cos((p.x * 1.7 + p.y * 0.9) * 0.34 + u_time * 2.8) * 0.04,
		1.0,
		cos(p.y * 0.062 - u_time * 1.1) * 0.09 - cos((p.x - p.y) * 0.25 + u_time * 1.75) * 0.075 - sin((p.x + p.y * 1.3) * 0.19 - u_time * 1.8) * 0.04
	));

	float ndv = clamp(dot(N, V), 0.0, 1.0);
	float fr = 0.04 + 0.96 * pow(1.0 - ndv, 4.0);
	vec3 c = mix(u_deep, u_shallow, clamp(0.48 + 0.20 * r, 0.0, 1.0));
	vec3 refl_sky = mix(u_sky, u_sky * 1.15, smoothstep(0.1, 0.6, fr)) * (1.0 - u_night * 0.82);
	c = mix(c, refl_sky, clamp(0.22 + 0.68 * fr, 0.0, 0.92));

	// Brilho de crista / espuma suave + cintilação especular do sol na água
	c += vec3(0.92, 0.88, 0.78) * smoothstep(0.88, 1.25, r) * 0.18 * (1.0 - u_night);
	vec3 L = normalize(u_sun_d);
	vec3 H = normalize(L + V);
	float spec_tight = pow(max(dot(N, H), 0.0), 220.0) * 1.35;
	float spec_broad = pow(max(dot(N, H), 0.0), 32.0) * 0.22;
	c += u_sun_c * (spec_tight + spec_broad);

	float d = length(u_cam_pos - v_world);
	c = mix(c, u_fog_c, smoothstep(u_fog_n, u_fog_f, d));
	ALBEDO = pow(max(c, vec3(0.0)), vec3(2.2));
	ALPHA = 0.92;
}
