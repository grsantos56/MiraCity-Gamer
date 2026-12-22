shader_type canvas_item;

uniform float offset = 0.4;
uniform float darkness = 0.3;

void fragment() {
	vec2 uv = (UV - 0.5) * 2.0;
	float d = dot(uv, uv);
	float vig = smoothstep(offset, offset + 1.2, d) * darkness;
	COLOR = vec4(0.0, 0.0, 0.0, clamp(vig, 0.0, 0.85));
}
