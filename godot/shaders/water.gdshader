shader_type spatial;
render_mode unshaded, cull_disabled, depth_draw_never, blend_mix, fog_disabled;

uniform float u_time = 0.0;
uniform vec3 u_deep = vec3(0.08, 0.32, 0.38);
uniform vec3 u_shallow = vec3(0.2, 0.55, 0.55);
uniform vec3 u_sky = vec3(0.75, 0.86, 0.95);
uniform vec3 u_cam_pos = vec3(0.0);
uniform vec3 u_fog_c = vec3(0.75, 0.86, 0.95);
uniform float u_fog_n = 650.0;
uniform float u_fog_f = 1600.0;
uniform float u_night = 0.0;
uniform vec3 u_sun_d = vec3(0.0, 1.0, 0.0);
uniform vec3 u_sun_c = vec3(1.0, 0.93, 0.78);

varying vec3 v_world;

void vertex() {
	v_world = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	float r = sin(v_world.x * 0.045 + u_time * 1.3) * 0.5
		+ sin(v_world.z * 0.06 - u_time * 1.05) * 0.5
		+ sin((v_world.x - v_world.z) * 0.11 + u_time * 2.1) * 0.35;
	vec3 V = normalize(u_cam_pos - v_world);
	float fr = pow(1.0 - clamp(V.y, 0.0, 1.0), 3.0);
	vec3 c = mix(u_deep, u_shallow, 0.5 + 0.18 * r);
	c = mix(c, u_sky * (1.0 - u_night * 0.8), 0.25 + 0.55 * fr);
	c += vec3(0.9, 0.85, 0.7) * smoothstep(0.85, 1.15, r) * 0.18 * (1.0 - u_night);
	vec3 N = normalize(vec3(
		cos(v_world.x * 0.045 + u_time * 1.3) * 0.10 + cos((v_world.x - v_world.z) * 0.31 + u_time * 2.1) * 0.07,
		1.0,
		cos(v_world.z * 0.06 - u_time * 1.05) * 0.10 - cos((v_world.x - v_world.z) * 0.27 + u_time * 1.7) * 0.07
	));
	c += u_sun_c * pow(max(dot(reflect(-V, N), normalize(u_sun_d)), 0.0), 90.0) * 0.8;
	float d = length(u_cam_pos - v_world);
	c = mix(c, u_fog_c, smoothstep(1400.0, 2600.0, d) * 0.35);
	ALBEDO = pow(max(c, vec3(0.0)), vec3(2.2));
	ALPHA = 0.9;
}
