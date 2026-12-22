class_name MiradorGrass
extends RefCounted
## Capim instanciado (MultiMeshInstance3D) com 4 variações em planos cruzados e vento.

var on: bool = false
var mm_inst: MultiMeshInstance3D = null
var mm: MultiMesh = null
var mat: ShaderMaterial = null
var blocks: Dictionary = {}
var B: float = 160.0
var R: float = 380.0
var CELL: float = 7.6
var MAX_COUNT: int = 8000
var fx: float = 1e9
var fz: float = 1e9
var dirty: bool = true
var g_time: float = 0.0

func init_grass(parent: Node3D) -> void:
	if OS.has_feature("mobile"):
		R = 240.0; CELL = 12.0; MAX_COUNT = 1800
	var tex: ImageTexture = GData.get_tex("tufos", true)
	if tex == null or not GData.TEXD.has("tufosMeta"):
		return
	var P := PackedVector3Array()
	var N := PackedVector3Array()
	var U := PackedVector2Array()
	var I := PackedInt32Array()
	for k in range(2):
		var b: int = k * 4
		for xy in [[-0.5, 0.0], [0.5, 0.0], [0.5, 1.0], [-0.5, 1.0]]:
			var x: float = xy[0]; var y: float = xy[1]
			P.append(Vector3(0.0 if k == 1 else x, y, x if k == 1 else 0.0))
			N.append(Vector3.UP)
			U.append(Vector2(x + 0.5, y))
		I.append(b); I.append(b + 2); I.append(b + 1)
		I.append(b); I.append(b + 3); I.append(b + 2)
	var mesh := ArrayMesh.new()
	var arrays: Array = []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = P
	arrays[Mesh.ARRAY_NORMAL] = N
	arrays[Mesh.ARRAY_TEX_UV] = U
	arrays[Mesh.ARRAY_INDEX] = I
	mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)

	mat = ShaderMaterial.new()
	mat.shader = load("res://shaders/grass.gdshader")
	mat.set_shader_parameter("atlas_tex", tex)
	mat.set_shader_parameter("g_radius", R)

	mm = MultiMesh.new()
	mm.transform_format = MultiMesh.TRANSFORM_3D
	mm.use_custom_data = true
	mm.mesh = mesh
	mm.instance_count = MAX_COUNT
	mm.visible_instance_count = 0

	mm_inst = MultiMeshInstance3D.new()
	mm_inst.multimesh = mm
	mm_inst.material_override = mat
	mm_inst.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	mm_inst.extra_cull_margin = 16384.0
	parent.add_child(mm_inst)
	on = true

func _grass_block(bx: int, by: int) -> PackedFloat32Array:
	var wrld: Variant = GState.world
	var x0: float = float(bx) * B; var y0: float = float(by) * B
	var out := PackedFloat32Array()
	var n: int = int(floor(B / CELL))
	var c: float = x0 + B * 0.5; var d: float = y0 + B * 0.5
	var E: Array = []
	for ei in wrld.edges_near(c, d, B):
		E.append(wrld.RG["edges"][ei])
	var ch_idx: Variant = GState.renderer.chunk_idx
	var ch_key: int = int(floor(c / GMath.CHP)) * 1000 + int(floor(d / GMath.CHP))
	var L: Variant = ch_idx.get(ch_key, null) if ch_idx != null else null
	var W: Array = L["paths"] if L != null else []

	for j in range(n):
		for i in range(n):
			var a: int = bx * n + i; var b: int = by * n + j
			var h: float = GMath.hash2(a, b)
			var h2: float = GMath.hash2(b + 7919, a)
			var x: float = x0 + (float(i) + h2) * CELL
			var y: float = y0 + (float(j) + GMath.hash2(a + 104729, b)) * CELL
			var t: int = wrld.tile_at(x, y)
			if t != GMath.TG and t != GMath.TF: continue
			var v: float = GMath.ground_noise(x / GMath.T, y / GMath.T)
			if h > clampf((v - 0.26) * 3.0, 0.04, 0.95): continue
			var blocked: bool = false
			for e in E:
				var rr: float = e["hw"] + (26.0 if e["urban"] else (15.0 if e["s"] != 2 else 4.0))
				var rr2: float = rr * rr
				var pts: Array = e["pts"]
				for k in range(1, pts.size()):
					if GMath.seg_d2(pts[k - 1][0], pts[k - 1][1], pts[k][0], pts[k][1], x, y) < rr2:
						blocked = true; break
				if blocked: break
			if blocked: continue
			for p in W:
				var pts: Array = p["P"]
				for k in range(1, pts.size()):
					if GMath.seg_d2(pts[k - 1][0], pts[k - 1][1], pts[k][0], pts[k][1], x, y) < 196.0:
						blocked = true; break
				if blocked: break
			if blocked: continue
			out.append(x)
			out.append(wrld.ground_h(x, y) - 0.15)
			out.append(y)
			out.append(h2 * TAU)
			out.append(0.75 + GMath.hash2(a, b + 15485863) * 0.7)
			out.append(float(int(floor(GMath.hash2(a + 31, b + 57) * 4.0)) % 4))
	return out

func update_grass(dt: float, gfx_lv: int) -> void:
	if not on: return
	mm_inst.visible = gfx_lv > 0
	if gfx_lv <= 0: return
	var CAM: Dictionary = GState.renderer.CAM
	g_time += dt
	mat.set_shader_parameter("g_time", g_time)
	mat.set_shader_parameter("g_focus", Vector3(CAM["fx"], 0.0, CAM["fz"]))
	var x: float = CAM["fx"]; var z: float = CAM["fz"]
	if not dirty and sqrt((x - fx) * (x - fx) + (z - fz) * (z - fz)) < 25.0:
		return
	var made: int = 0; var miss: bool = false
	var list: Array = []
	for by in range(int(floor((z - R) / B)), int(floor((z + R) / B)) + 1):
		for bx in range(int(floor((x - R) / B)), int(floor((x + R) / B)) + 1):
			var k: int = bx * 100000 + by
			var o: Variant = blocks.get(k, null)
			if o == null:
				if made >= 2: miss = true; continue
				o = _grass_block(bx, by)
				blocks[k] = o; made += 1
			list.append(o)
	dirty = miss; fx = x; fz = z
	if blocks.size() > 200: blocks.clear()

	var M: Array = GData.TEXD["tufosMeta"]
	var R2: float = (R + 25.0) * (R + 25.0)
	var n: int = 0
	for o in list:
		var sz_o: int = o.size()
		var i: int = 0
		while i < sz_o and n < MAX_COUNT:
			var dx: float = o[i] - x; var dz: float = o[i + 2] - z
			if dx * dx + dz * dz <= R2:
				var v: int = int(o[i + 5])
				var s: float = o[i + 4] * 14.5
				var b := Basis(Vector3.UP, o[i + 3]).scaled(Vector3(M[v * 2][0] * s, M[v * 2][1] * s, M[v * 2 + 1][0] * s))
				mm.set_instance_transform(n, Transform3D(b, Vector3(o[i], o[i + 1], o[i + 2])))
				mm.set_instance_custom_data(n, Color(float(v), 0.0, 0.0, 0.0))
				n += 1
			i += 6
	mm.visible_instance_count = n
