class_name MiradorSky
extends RefCounted
## Cúpula do céu procedural: ciclo dia/hora dourada/noite, sol, nuvens (cirrus + cumulus),
## estrelas e neblina direcional do horizonte.

const SUNRISE: float = 5.67
const SUNSET: float = 18.85

const SKY_C: Dictionary = {
	"top": [[0.15, 0.43, 0.86], [0.15, 0.20, 0.46], [0.03, 0.05, 0.14]],
	"mid": [[0.38, 0.64, 0.92], [0.70, 0.33, 0.38], [0.06, 0.08, 0.20]],
	"horA": [[0.80, 0.88, 0.95], [0.98, 0.46, 0.14], [0.11, 0.13, 0.27]],
	"horB": [[0.80, 0.88, 0.95], [0.62, 0.42, 0.50], [0.10, 0.13, 0.27]],
	"lit": [[1.0, 1.0, 1.0], [0.97, 0.46, 0.26], [0.17, 0.20, 0.33]],
	"shade": [[0.68, 0.74, 0.83], [0.27, 0.17, 0.31], [0.07, 0.09, 0.18]],
	"sunC": [[1.0, 0.95, 0.82], [1.0, 0.56, 0.22], [0.3, 0.2, 0.2]],
}

var mesh_inst: MeshInstance3D = null
var mat: ShaderMaterial = null
var sun_dir: Vector3 = Vector3(0.5, 0.8, 0.3).normalized()
var light_dir: Vector3 = Vector3(0.5, 0.8, 0.3).normalized()
var fog_a: Color = Color.WHITE
var fog_b: Color = Color.WHITE
var gold: float = 0.0

func _band(x: float, a: float, p: float, q: float, z: float) -> float:
	if x <= a or x >= z: return 0.0
	if x < p: return (x - a) / (p - a)
	if x > q: return (z - x) / (z - q)
	return 1.0

func golden_at(h: float) -> float:
	var t: float = maxf(_band(h, 16.2, 17.8, 19.0, 20.3), _band(h, 4.9, 5.7, 6.2, 7.6) * 0.85)
	return t * t * (3.0 - 2.0 * t)

func _noise_texture() -> ImageTexture:
	# 256x256 seamless multi-octave value + ridged noise (identical spectral profile to sky.js)
	var N: int = 256
	var data: PackedByteArray = PackedByteArray()
	data.resize(N * N * 4)
	var pers_a: Array = [4, 8, 16, 32, 64, 128]
	var pers_b: Array = [8, 16, 32, 64, 128]
	var grids_a: Array = []
	for idx in range(pers_a.size()):
		var per: int = pers_a[idx]
		var seed_v: int = idx + 1
		var g := PackedFloat32Array(); g.resize(per * per)
		for i in range(per * per):
			g[i] = GMath.hash2((i % per) + seed_v * 131, (i / per) + seed_v * 57)
		grids_a.append([per, g])
	var grids_b: Array = []
	for idx in range(pers_b.size()):
		var per: int = pers_b[idx]
		var seed_v: int = idx + 11
		var g := PackedFloat32Array(); g.resize(per * per)
		for i in range(per * per):
			g[i] = GMath.hash2((i % per) + seed_v * 131, (i / per) + seed_v * 57)
		grids_b.append([per, g])

	var inv_n: float = 1.0 / float(N)
	for y in range(N):
		for x in range(N):
			var f: float = 0.0; var w: float = 0.5
			for pg in grids_a:
				var per: int = pg[0]; var g: PackedFloat32Array = pg[1]
				var X: float = float(x * per) * inv_n; var Y: float = float(y * per) * inv_n
				var i: int = int(X); var j: int = int(Y)
				var a: float = X - float(i); var b: float = Y - float(j)
				a = a * a * (3.0 - 2.0 * a); b = b * b * (3.0 - 2.0 * b)
				var i1: int = (i + 1) % per; var j1: int = (j + 1) % per
				var v: float = lerpf(lerpf(g[j * per + i], g[j * per + i1], a), lerpf(g[j1 * per + i], g[j1 * per + i1], a), b)
				f += v * w; w *= 0.52
			var r: float = 0.0; var vw: float = 0.5
			for pg in grids_b:
				var per: int = pg[0]; var g: PackedFloat32Array = pg[1]
				var X: float = float(x * per) * inv_n; var Y: float = float(y * per) * inv_n
				var i: int = int(X); var j: int = int(Y)
				var a: float = X - float(i); var b: float = Y - float(j)
				a = a * a * (3.0 - 2.0 * a); b = b * b * (3.0 - 2.0 * b)
				var i1: int = (i + 1) % per; var j1: int = (j + 1) % per
				var v: float = lerpf(lerpf(g[j * per + i], g[j * per + i1], a), lerpf(g[j1 * per + i], g[j1 * per + i1], a), b)
				r += (1.0 - absf(v * 2.0 - 1.0)) * vw; vw *= 0.5
			var k: int = (y * N + x) * 4
			data[k] = clampi(int(f * 255.0), 0, 255)
			data[k + 1] = clampi(int(r * 255.0), 0, 255)
			data[k + 2] = 0
			data[k + 3] = 255
	var img: Image = Image.create_from_data(N, N, false, Image.FORMAT_RGBA8, data)
	img.generate_mipmaps()
	return ImageTexture.create_from_image(img)

func build_sky(parent: Node3D) -> void:
	mat = ShaderMaterial.new()
	mat.shader = load("res://shaders/sky.gdshader")
	mat.set_shader_parameter("noise_tex", _noise_texture())
	var sph := SphereMesh.new()
	sph.radius = 2200.0; sph.height = 4400.0; sph.radial_segments = 32; sph.rings = 20
	mesh_inst = MeshInstance3D.new()
	mesh_inst.mesh = sph
	mesh_inst.material_override = mat
	mesh_inst.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mesh_inst.gi_mode = GeometryInstance3D.GI_MODE_DISABLED
	mesh_inst.extra_cull_margin = 16384.0
	parent.add_child(mesh_inst)

func _sky_col_linear(k: String, g: float, n: float) -> Color:
	var arr: Array = SKY_C[k]
	var a: Array = arr[0]; var b: Array = arr[1]; var c: Array = arr[2]
	var r: float = lerpf(lerpf(a[0], b[0], g), c[0], n)
	var gr: float = lerpf(lerpf(a[1], b[1], g), c[1], n)
	var bl: float = lerpf(lerpf(a[2], b[2], g), c[2], n)
	return Color(r, gr, bl, 1.0).srgb_to_linear()

func update_sky(h: float, n: float) -> void:
	var g: float = golden_at(h)
	gold = g
	var day: float = h if (h > 3.0 and h < 22.0) else (22.0 if h >= 22.0 else 3.0)
	var a: float = PI * (day - SUNRISE) / (SUNSET - SUNRISE)
	sun_dir = Vector3(cos(a), sin(a) * 0.92, 0.34).normalized()
	light_dir = Vector3(sun_dir.x, maxf(sun_dir.y, 0.3), sun_dir.z).normalized()
	var gn: float = g * (1.0 - n * 0.35)
	var nn: float = n * (1.0 - g * 0.75)

	var c_top: Color = _sky_col_linear("top", gn, nn)
	var c_mid: Color = _sky_col_linear("mid", gn, nn)
	var c_hor_a: Color = _sky_col_linear("horA", gn, nn)
	var c_hor_b: Color = _sky_col_linear("horB", gn, nn)
	var c_lit: Color = _sky_col_linear("lit", gn, nn)
	var c_shade: Color = _sky_col_linear("shade", gn, nn)
	var c_sun: Color = _sky_col_linear("sunC", gn, nn)

	fog_a = c_hor_a
	fog_b = c_hor_b
	mat.set_shader_parameter("u_sun_dir", sun_dir)
	mat.set_shader_parameter("u_gold", g)
	mat.set_shader_parameter("u_night", n)
	mat.set_shader_parameter("u_top", Vector3(c_top.r, c_top.g, c_top.b))
	mat.set_shader_parameter("u_mid", Vector3(c_mid.r, c_mid.g, c_mid.b))
	mat.set_shader_parameter("u_hor_a", Vector3(c_hor_a.r, c_hor_a.g, c_hor_a.b))
	mat.set_shader_parameter("u_hor_b", Vector3(c_hor_b.r, c_hor_b.g, c_hor_b.b))
	mat.set_shader_parameter("u_lit", Vector3(c_lit.r, c_lit.g, c_lit.b))
	mat.set_shader_parameter("u_shade", Vector3(c_shade.r, c_shade.g, c_shade.b))
	mat.set_shader_parameter("u_sun_c", Vector3(c_sun.r, c_sun.g, c_sun.b))

func sky_fog_color(yaw: float) -> Color:
	var l: float = sqrt(sun_dir.x * sun_dir.x + sun_dir.z * sun_dir.z)
	if l == 0.0: l = 1.0
	var c: float = (cos(yaw) * sun_dir.x + sin(yaw) * sun_dir.z) / l
	var t: float = clampf((c + 0.7) / 1.7, 0.0, 1.0)
	var lin: Color = fog_b.lerp(fog_a, t * t * (3.0 - 2.0 * t))
	return lin.linear_to_srgb()
