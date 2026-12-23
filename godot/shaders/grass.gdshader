shader_type spatial;
render_mode cull_disabled;

uniform sampler2D atlas_tex : source_color, filter_linear_mipmap_anisotropic, repeat_disable;
uniform float g_time = 0.0;
uniform vec3 g_focus = vec3(0.0);
uniform float g_radius = 380.0;

varying vec2 v_guv;
varying float v_dry;
varying float v_h;

void vertex() {
	float side = abs(VERTEX.z) > 0.001 ? 1.0 : 0.0;
	float gv = INSTANCE_CUSTOM.r;
	float ux = clamp(UV.x, 0.004, 0.996);
	float uy = clamp(UV.y, 0.004, 0.996);
	v_h = uy;
	// Godot UV.y = 0 at top of atlas image, matching Three.js flipY=true layout
	v_guv = vec2((gv + ux) * 0.25, (side + (1.0 - uy)) * 0.5);
	vec3 o = MODEL_MATRIX[3].xyz;
	VERTEX *= 1.0 - smoothstep(g_radius * 0.7, g_radius, distance(o.xz, g_focus.xz));
	v_dry = pow(fract(o.x * 0.137 + o.z * 0.071), 3.0) * 0.8;
	float b = uy * uy * 0.10;
	float gust = sin(g_time * 0.9 + o.x * 0.008 + o.z * 0.006) * 0.35 + 0.65;
	VERTEX.x += b * gust * sin(g_time * 1.8 + o.x * 0.03 + o.z * 0.02);
	VERTEX.z += b * gust * cos(g_time * 1.35 + o.z * 0.035);
	NORMAL = vec3(0.0, 1.0, 0.0);
}

void fragment() {
	vec4 tx = texture(atlas_tex, v_guv);
	vec2 dx = dFdx(v_guv) * 2048.0;
	vec2 dy = dFdy(v_guv) * 1024.0;
	tx.a *= 1.0 + 0.75 * max(0.0, 0.5 * log2(max(max(dot(dx, dx), dot(dy, dy)), 1e-6)));
	float root_ao = mix(0.58, 1.08, smoothstep(0.0, 0.85, v_h));
	vec3 col = tx.rgb * mix(vec3(0.60, 0.80, 0.33), vec3(0.95, 0.86, 0.50), v_dry) * root_ao;
	ALBEDO = col;
	ALPHA = tx.a;
	ALPHA_SCISSOR_THRESHOLD = 0.4;
	if (!FRONT_FACING) {
		NORMAL = -NORMAL;
	}
	ROUGHNESS = mix(0.86, 0.54, v_h);
	METALLIC = 0.0;
	SPECULAR = 0.45;
	BACKLIGHT = col * (0.45 * v_h);
}
