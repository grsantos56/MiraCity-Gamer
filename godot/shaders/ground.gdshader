shader_type spatial;
render_mode diffuse_lambert;

uniform sampler2D albedo_tex : source_color, filter_linear_mipmap, repeat_disable;
uniform sampler2D g_det : source_color, filter_linear_mipmap, repeat_enable;
uniform float g_det_on = 1.0;

void fragment() {
	vec3 base = texture(albedo_tex, UV).rgb;
	float gz = -VERTEX.z;
	float gf = g_det_on * (1.0 - smoothstep(350.0, 900.0, gz));
	if (gf > 0.0) {
		float mx = max(base.r, max(base.g, base.b));
		float mn = min(base.r, min(base.g, base.b));
		float w = smoothstep(0.45, 0.7, (mx - mn) / max(mx, 0.001)) * step(base.b, base.g);
		vec3 d = texture(g_det, UV * 14.0).rgb / vec3(0.0802, 0.0458, 0.0458);
		d.b = d.g;
		float m = dot(texture(g_det, UV.yx * 5.0).rgb, vec3(5.4, 11.0, 0.0)) * 1.07;
		d = mix(vec3(dot(d, vec3(0.4, 0.6, 0.0))), d, 0.4) * mix(1.0, m, 0.3);
		base *= mix(vec3(1.0), clamp(d, 0.55, 1.08), w * gf);
	}
	ALBEDO = base;
	ROUGHNESS = 1.0;
	METALLIC = 0.0;
}
