class_name MiradorGroundDraw
extends Node
## Renderização GPU em SubViewport das texturas de cada bloco do chão (src/ground/draw.js)
## e da imagem base do minimapa/mapa completo (buildMapImage).

const MAPK: float = 40.0

var map_tex: ImageTexture = null
var map_size: Vector2i = Vector2i.ZERO

var _chunk_vp: SubViewport = null
var _chunk_canvas: _ChunkCanvas = null
var _busy_key: int = -999999
var _busy_lod: int = 0
var _busy_cx: int = 0
var _busy_cy: int = 0
var _wait_frames: int = 0
var _mip_task_id: int = -1
var _mip_img: Image = null
var _next_bake_ms: int = 0
var _tex_cache: Dictionary = {} # key -> {"lod": int, "tex": ImageTexture, "t": int}

var _map_vp: SubViewport = null
var _map_canvas: _MapCanvas = null

var _pat_tex: Dictionary = {}

const TILE_RGB: Dictionary = {
	0: Color8(112, 116, 52),   # TG
	1: Color8(104, 98, 90),    # TR
	2: Color8(150, 144, 134),  # TS
	3: Color8(74, 68, 68),     # TB
	4: Color8(134, 82, 56),    # TSA
	5: Color8(47, 127, 176),   # TW
	6: Color8(92, 128, 52),    # TP
	7: Color8(160, 153, 142),  # TPL
	8: Color8(84, 98, 44),     # TF
}

func _exit_tree() -> void:
	if _mip_task_id >= 0:
		WorkerThreadPool.wait_for_task_completion(_mip_task_id)
		_mip_task_id = -1

func setup() -> void:
	for k in ["grama", "terra", "calcada", "asfalto", "paralelepipedo"]:
		var t: ImageTexture = GData.get_tex(k, true)
		if t != null:
			_pat_tex[k] = t

	_chunk_vp = SubViewport.new()
	_chunk_vp.size = Vector2i(512, 512)
	_chunk_vp.disable_3d = true
	_chunk_vp.transparent_bg = false
	_chunk_vp.render_target_update_mode = SubViewport.UPDATE_DISABLED
	_chunk_vp.canvas_item_default_texture_repeat = Viewport.DEFAULT_CANVAS_ITEM_TEXTURE_REPEAT_ENABLED
	add_child(_chunk_vp)

	_chunk_canvas = _ChunkCanvas.new()
	_chunk_canvas.pat_tex = _pat_tex
	_chunk_vp.add_child(_chunk_canvas)

func make_quick_chunk_tex(cx: int, cy: int) -> ImageTexture:
	var w: Variant = GState.world
	var N: int = GMath.CH
	var img: Image = Image.create_empty(N, N, false, Image.FORMAT_RGBA8)
	var data: PackedByteArray = PackedByteArray()
	data.resize(N * N * 4)
	for j in range(N):
		for i in range(N):
			var t: int = w.tget(cx * N + i, cy * N + j)
			var c: Color = TILE_RGB.get(t, TILE_RGB[0])
			var o: int = (j * N + i) * 4
			data[o] = c.r8
			data[o + 1] = c.g8
			data[o + 2] = c.b8
			data[o + 3] = 255
	img.set_data(N, N, false, Image.FORMAT_RGBA8, data)
	return ImageTexture.create_from_image(img)

func get_cached_tex(key: int, min_lod: int) -> Variant:
	var entry: Variant = _tex_cache.get(key, null)
	if entry != null and int(entry["lod"]) >= min_lod:
		entry["t"] = Time.get_ticks_msec()
		return entry
	return null

func is_chunk_busy() -> bool:
	return _busy_key != -999999 or _mip_task_id >= 0 or Time.get_ticks_msec() < _next_bake_ms

func start_chunk_bake(key: int, cx: int, cy: int, lod: int, res: float, L: Variant) -> void:
	var px_size: int = int(round(GMath.CHP * res))
	if _chunk_vp.size.x != px_size:
		_chunk_vp.size = Vector2i(px_size, px_size)
	_busy_key = key
	_busy_lod = lod
	_busy_cx = cx
	_busy_cy = cy
	_wait_frames = 2
	_chunk_canvas.setup_draw(cx, cy, res, L, GState.renderer.trees_3d_on if GState.renderer != null else true)
	_chunk_vp.render_target_update_mode = SubViewport.UPDATE_ONCE

func _store_cache(key: int, lod: int, tex: ImageTexture) -> void:
	_tex_cache[key] = {"lod": lod, "tex": tex, "t": Time.get_ticks_msec()}
	if _tex_cache.size() > 64:
		var old_k: int = -1
		var old_t: int = 2147483647
		for k in _tex_cache.keys():
			var t: int = int(_tex_cache[k]["t"])
			if t < old_t:
				old_t = t; old_k = int(k)
		if old_k != -1:
			_tex_cache.erase(old_k)

func poll_chunk_bake() -> Variant:
	# 1. Finaliza geração de mipmaps feita em background no WorkerThreadPool (0 ms na thread principal)
	if _mip_task_id >= 0:
		if not WorkerThreadPool.is_task_completed(_mip_task_id):
			return null
		WorkerThreadPool.wait_for_task_completion(_mip_task_id)
		_mip_task_id = -1
		var img_ready: Image = _mip_img
		_mip_img = null
		var tex: ImageTexture = ImageTexture.create_from_image(img_ready)
		_store_cache(_busy_key, _busy_lod, tex)
		var res: Dictionary = {"k": _busy_key, "lod": _busy_lod, "cx": _busy_cx, "cy": _busy_cy, "tex": tex}
		_busy_key = -999999
		_next_bake_ms = Time.get_ticks_msec() + 130
		return res

	if _busy_key == -999999:
		return null
	_wait_frames -= 1
	if _wait_frames > 0:
		return null
	var img: Image = _chunk_vp.get_texture().get_image()
	if img == null or img.is_empty():
		_wait_frames = 1
		return null
	_mip_img = img
	_mip_task_id = WorkerThreadPool.add_task(func(): _mip_img.generate_mipmaps())
	return null

func build_map_image_async() -> void:
	var w: Variant = GState.world
	var mw: int = int(ceil(w.WW / MAPK))
	var mh: int = int(ceil(w.WH / MAPK))
	map_size = Vector2i(mw, mh)
	_map_vp = SubViewport.new()
	_map_vp.size = map_size
	_map_vp.disable_3d = true
	_map_vp.transparent_bg = false
	_map_vp.render_target_update_mode = SubViewport.UPDATE_ONCE
	add_child(_map_vp)
	_map_canvas = _MapCanvas.new()
	_map_canvas.mapk = MAPK
	_map_vp.add_child(_map_canvas)
	_map_canvas.queue_redraw()
	await get_tree().process_frame
	await get_tree().process_frame
	var img: Image = _map_vp.get_texture().get_image()
	if img != null and not img.is_empty():
		map_tex = ImageTexture.create_from_image(img)
	_map_vp.queue_free()
	_map_vp = null

# ---------- Canvas 2D GPU para blocos do chão ----------
class _ChunkCanvas extends Node2D:
	var pat_tex: Dictionary = {}
	var cx: int = 0
	var cy: int = 0
	var res: float = 0.8
	var L: Variant = null
	var has_trees: bool = true

	func setup_draw(p_cx: int, p_cy: int, p_res: float, p_L: Variant, p_trees: bool) -> void:
		cx = p_cx
		cy = p_cy
		res = p_res
		L = p_L
		has_trees = p_trees
		queue_redraw()

	func _draw() -> void:
		var w: Variant = GState.world
		if w == null:
			return
		var T: float = GMath.T
		var CH: int = GMath.CH
		var CHP: float = GMath.CHP
		draw_set_transform(Vector2(-float(cx) * CHP * res, -float(cy) * CHP * res), 0.0, Vector2(res, res))

		var x0: float = float(cx) * CHP
		var y0: float = float(cy) * CHP
		var tx0: int = cx * CH
		var ty0: int = cy * CH

		var tex_g: Texture2D = pat_tex.get("grama", null)
		var tex_t: Texture2D = pat_tex.get("terra", null)
		var tex_c: Texture2D = pat_tex.get("calcada", null)
		var tex_a: Texture2D = pat_tex.get("asfalto", null)
		var tex_p: Texture2D = pat_tex.get("paralelepipedo", null)

		if tex_g != null:
			_draw_tiled_rect(Rect2(x0, y0, CHP, CHP), tex_g, 110.0)
			_draw_ground_tint(cx, cy)
		else:
			draw_rect(Rect2(x0, y0, CHP, CHP), Color("#8a9a4b"))

		for ty in range(ty0, ty0 + CH):
			for tx in range(tx0, tx0 + CH):
				var t: int = w.tget(tx, ty)
				var x: float = float(tx) * T
				var y: float = float(ty) * T
				var h: float = GMath.hash2(tx, ty)
				match t:
					GMath.TP:
						if tex_g != null:
							draw_rect(Rect2(x, y, T, T), Color("#4f9a35" if h < 0.5 else "#5aa040", 0.4))
						else:
							draw_rect(Rect2(x, y, T, T), Color("#5f9a40" if h < 0.5 else "#64a045"))
						if h < 0.06:
							draw_rect(Rect2(x + h * 200.0, y + 8.0, 3.0, 3.0), Color("#fff4a3"))
					GMath.TPL:
						if tex_c != null:
							_draw_tiled_rect(Rect2(x, y, T, T), tex_c, 36.0)
						else:
							draw_rect(Rect2(x, y, T, T), Color("#b3aca0" if h < 0.5 else "#aea79b"))
						draw_rect(Rect2(x, y, T, 1.0), Color(0, 0, 0, 0.05))
					GMath.TB:
						draw_rect(Rect2(x, y, T, T), Color("#4a4444"))
					GMath.TW:
						draw_rect(Rect2(x, y, T, T), Color("#2f7fb0"))
					GMath.TF:
						if tex_g != null:
							draw_rect(Rect2(x, y, T, T), Color("#3f5b22", 0.45))
						else:
							draw_rect(Rect2(x, y, T, T), Color("#4f6b2c"))
					_:
						if tex_g == null:
							var n: float = GMath.hash2(tx >> 2, ty >> 2)
							var col: Color = Color("#a98a52") if n < 0.18 else (Color("#8a9a4b") if n < 0.55 else (Color("#93a052") if n < 0.8 else Color("#7f9346")))
							draw_rect(Rect2(x, y, T, T), col)

		if L == null:
			return

		# rios
		for rv in L["water"]:
			_stroke_pts(rv["P"], 190.0 if rv["k"] == 0 else 70.0, Color("#8a7048"))
		for rv in L["water"]:
			_stroke_pts(rv["P"], 150.0 if rv["k"] == 0 else 52.0, Color("#2f7fb0"))
		for rv in L["water"]:
			_stroke_dashed(rv["P"], 4.0, Color(1, 1, 1, 0.12), 30.0, 60.0)

		# trilhas
		for p in L["paths"]:
			if tex_t != null:
				_stroke_textured(p["P"], 22.0, tex_t, 90.0)
			else:
				_stroke_pts(p["P"], 22.0, Color("#b48552"))

		# acostamento de terra / calçadas
		for e in L["edges"]:
			if e["urban"]:
				if tex_c != null:
					_stroke_textured(e["pts"], e["w"] + 48.0, tex_c, 36.0)
				else:
					_stroke_pts(e["pts"], e["w"] + 48.0, Color("#c2bbae"))
			elif e["s"] != 2:
				if tex_t != null:
					_stroke_textured(e["pts"], e["w"] + 26.0, tex_t, 90.0)
				else:
					_stroke_pts(e["pts"], e["w"] + 26.0, Color("#a88458"))
		for e in L["edges"]:
			if e["urban"]:
				_stroke_pts(e["pts"], e["w"] + 8.0, Color("#8e877c"))

		# pistas
		for e in L["edges"]:
			if e["s"] == 2:
				if tex_t != null: _stroke_textured(e["pts"], e["w"], tex_t, 90.0)
				else: _stroke_pts(e["pts"], e["w"], Color("#b8784b"))
			elif e["s"] == 1:
				if tex_p != null: _stroke_textured(e["pts"], e["w"], tex_p, 34.0)
				else: _stroke_pts(e["pts"], e["w"], Color("#8e8a83"))
			else:
				if tex_a != null: _stroke_textured(e["pts"], e["w"], tex_a, 70.0)
				else: _stroke_pts(e["pts"], e["w"], Color("#3e4147"))

		# marcas na terra
		for e in L["edges"]:
			if e["s"] == 2:
				var off: float = e["hw"] * 0.45
				for sd in [-1.0, 1.0]:
					_stroke_pts(GMath.offset_line(e["pts"], off * sd), 8.0, Color(90.0 / 255.0, 50.0 / 255.0, 25.0 / 255.0, 0.18))

		# faixas centrais e bordas brancas
		for e in L["edges"]:
			if e["s"] != 0:
				continue
			var col_c: Color = Color("#f2c94c") if e["c"] <= 1 else Color("#e8e3d6")
			if e["c"] <= 1:
				_stroke_pts(e["pts"], 4.0, col_c)
			else:
				_stroke_dashed(e["pts"], 4.0, col_c, 46.0, 56.0)
			for sd in [-1.0, 1.0]:
				_stroke_pts(GMath.offset_line(e["pts"], sd * (e["hw"] - 7.0)), 3.0, Color(1, 1, 1, 0.72))

		# esconde pista pintada sob pontes
		for b in L.get("bridges", []):
			var P: Array = b["P"]
			var H: Variant = b.get("H", null)
			var Gn: Variant = b.get("G", null)
			var bw: float = b["w"] + 44.0
			if H == null or Gn == null or H.size() != P.size():
				if tex_g != null: _stroke_textured(P, bw, tex_g, 110.0)
				else: _stroke_pts(P, bw, Color("#8a9a4b"))
			else:
				for i in range(1, P.size()):
					if maxf(H[i] - Gn[i], H[i - 1] - Gn[i - 1]) < 10.0:
						continue
					var seg: Array = [P[i - 1], P[i]]
					if tex_g != null: _stroke_textured(seg, bw, tex_g, 110.0)
					else: _stroke_pts(seg, bw, Color("#8a9a4b"))

		# sombras das árvores
		for o in L["decor"]:
			if o["type"] == "lamp" or o["type"] == "tlight" or not o.has("s"):
				continue
			var s: float = o["s"]
			var a: float = 0.16 if (o["type"] == "tree" and has_trees) else 0.2
			draw_circle(Vector2(o["x"] + s * 0.4, o["y"] + s * 0.35), s * (0.85 if o["type"] == "palm" else 1.1), Color(0, 0, 0, a))

	func _draw_tiled_rect(rect: Rect2, tex: Texture2D, tile_world: float) -> void:
		var x0: float = rect.position.x
		var y0: float = rect.position.y
		var x1: float = x0 + rect.size.x
		var y1: float = y0 + rect.size.y
		var pts := PackedVector2Array([Vector2(x0, y0), Vector2(x1, y0), Vector2(x1, y1), Vector2(x0, y1)])
		var uvs := PackedVector2Array([
			Vector2(x0 / tile_world, y0 / tile_world),
			Vector2(x1 / tile_world, y0 / tile_world),
			Vector2(x1 / tile_world, y1 / tile_world),
			Vector2(x0 / tile_world, y1 / tile_world),
		])
		draw_polygon(pts, PackedColorArray([Color.WHITE, Color.WHITE, Color.WHITE, Color.WHITE]), uvs, tex)

	func _draw_ground_tint(p_cx: int, p_cy: int) -> void:
		var N: int = GMath.CH + 2
		var img: Image = Image.create_empty(N, N, false, Image.FORMAT_RGBA8)
		var data: PackedByteArray = PackedByteArray()
		data.resize(N * N * 4)
		for j in range(N):
			for i in range(N):
				var n: float = GMath.ground_noise(float(p_cx * GMath.CH + i) - 0.5, float(p_cy * GMath.CH + j) - 0.5)
				var o: int = (j * N + i) * 4
				if n < 0.36:
					data[o] = 126; data[o + 1] = 98; data[o + 2] = 64
					data[o + 3] = int(255.0 * (0.1 + minf(1.0, (0.36 - n) / 0.14) * 0.3))
				elif n < 0.6:
					data[o] = 138; data[o + 1] = 154; data[o + 2] = 75
					data[o + 3] = int(255.0 * (0.1 + minf(1.0, (n - 0.36) / 0.14) * 0.2))
				else:
					data[o] = 104; data[o + 1] = 134; data[o + 2] = 58
					data[o + 3] = int(255.0 * (0.1 + minf(1.0, (n - 0.36) / 0.14) * 0.2))
		img.set_data(N, N, false, Image.FORMAT_RGBA8, data)
		var t: ImageTexture = ImageTexture.create_from_image(img)
		var T: float = GMath.T
		draw_texture_rect(t, Rect2(float(p_cx * GMath.CH - 1) * T, float(p_cy * GMath.CH - 1) * T, float(N) * T, float(N) * T), false)

	func _stroke_pts(P: Array, width: float, col: Color) -> void:
		if P.size() < 2:
			return
		var hw: float = width * 0.5
		var vpts := PackedVector2Array()
		for p in P:
			vpts.append(Vector2(p[0], p[1]))
		draw_polyline(vpts, col, width, true)
		for p in vpts:
			draw_circle(p, hw, col)

	func _stroke_textured(P: Array, width: float, tex: Texture2D, tile_world: float) -> void:
		if P.size() < 2:
			return
		var hw: float = width * 0.5
		var cols := PackedColorArray([Color.WHITE, Color.WHITE, Color.WHITE, Color.WHITE])
		for i in range(1, P.size()):
			var ax: float = P[i - 1][0]
			var ay: float = P[i - 1][1]
			var bx: float = P[i][0]
			var by: float = P[i][1]
			var dx: float = bx - ax
			var dy: float = by - ay
			var l: float = sqrt(dx * dx + dy * dy)
			if l < 0.01:
				continue
			var nx: float = -dy / l * hw
			var ny: float = dx / l * hw
			var q0 := Vector2(ax + nx, ay + ny)
			var q1 := Vector2(bx + nx, by + ny)
			var q2 := Vector2(bx - nx, by - ny)
			var q3 := Vector2(ax - nx, ay - ny)
			var uvs := PackedVector2Array([q0 / tile_world, q1 / tile_world, q2 / tile_world, q3 / tile_world])
			draw_polygon(PackedVector2Array([q0, q1, q2, q3]), cols, uvs, tex)
		# rounded joints / caps
		for i in range(P.size()):
			var cx0: float = P[i][0]
			var cy0: float = P[i][1]
			var cpts := PackedVector2Array()
			var cuvs := PackedVector2Array()
			var ccols := PackedColorArray()
			for k in range(10):
				var a: float = float(k) / 10.0 * TAU
				var pt := Vector2(cx0 + cos(a) * hw, cy0 + sin(a) * hw)
				cpts.append(pt)
				cuvs.append(pt / tile_world)
				ccols.append(Color.WHITE)
			draw_polygon(cpts, ccols, cuvs, tex)

	func _stroke_dashed(P: Array, width: float, col: Color, dash: float, gap: float) -> void:
		if P.size() < 2:
			return
		var period: float = dash + gap
		var acc: float = 0.0
		for i in range(1, P.size()):
			var ax: float = P[i - 1][0]
			var ay: float = P[i - 1][1]
			var bx: float = P[i][0]
			var by: float = P[i][1]
			var l: float = GMath.dist(ax, ay, bx, by)
			if l < 0.01:
				continue
			var pos: float = 0.0
			while pos < l:
				var m: float = fmod(acc, period)
				if m < dash:
					var step: float = minf(dash - m, l - pos)
					var t0: float = pos / l
					var t1: float = (pos + step) / l
					draw_line(Vector2(lerpf(ax, bx, t0), lerpf(ay, by, t0)), Vector2(lerpf(ax, bx, t1), lerpf(ay, by, t1)), col, width, true)
					pos += step
					acc += step
				else:
					var step: float = minf(period - m, l - pos)
					pos += step
					acc += step

# ---------- Canvas 2D GPU para minimapa base ----------
class _MapCanvas extends Node2D:
	var mapk: float = 40.0

	func _draw() -> void:
		var w: Variant = GState.world
		if w == null:
			return
		var mw: float = ceil(w.WW / mapk)
		var mh: float = ceil(w.WH / mapk)
		draw_rect(Rect2(0, 0, mw, mh), Color("#7d8a4a"))
		var sc: float = 1.0 / mapk
		draw_set_transform(Vector2.ZERO, 0.0, Vector2(sc, sc))

		var T: float = GMath.T
		var C: Dictionary = {
			GMath.TP: Color("#5f9e46"),
			GMath.TPL: Color("#9a958c"),
			GMath.TW: Color("#3a86c8"),
			GMath.TS: Color("#a9a39a"),
			GMath.TB: Color("#3a3340"),
		}
		var ty: int = 0
		while ty < w.MH:
			var row: int = ty * w.MW
			var tx: int = 0
			while tx < w.MW:
				var t: int = w.tiles[row + tx]
				if C.has(t):
					draw_rect(Rect2(float(tx) * T, float(ty) * T, T * 2.0, T * 2.0), C[t])
				tx += 2
			ty += 2

		for rv in GData.OSMD["water"]:
			var pts := PackedVector2Array()
			var rpts: Array = rv["pts"]
			var k: int = 0
			while k < rpts.size():
				pts.append(Vector2(float(rpts[k]), float(rpts[k + 1])))
				k += 2
			if pts.size() >= 2:
				draw_polyline(pts, Color("#3a86c8"), 150.0 if int(rv["k"]) == 0 else 52.0, true)

		for e in w.RG["edges"]:
			var pts := PackedVector2Array()
			for p in e["pts"]:
				pts.append(Vector2(p[0], p[1]))
			if pts.size() >= 2:
				var col: Color = Color("#b8875c") if e["s"] == 2 else (Color("#e8e2d0") if e["c"] <= 2 else Color("#cfcac0"))
				draw_polyline(pts, col, maxf(e["w"] * 1.3, 60.0), true)

		for B in w.BRIDGES:
			var pts := PackedVector2Array()
			for p in B["pts"]:
				pts.append(Vector2(p[0], p[1]))
			if pts.size() >= 2:
				draw_polyline(pts, Color("#3e4147"), maxf(B["w"], 52.0), true)
				draw_polyline(pts, Color("#7f878f"), maxf(6.0, B["w"] * 0.08), true)
				draw_polyline(pts, Color("#f2c94c"), 5.0, true)

		for b in w.buildings:
			var pts := PackedVector2Array()
			for p in b["poly"]:
				pts.append(Vector2(p[0], p[1]))
			if pts.size() >= 3 and not Geometry2D.triangulate_polygon(pts).is_empty():
				var col: Color = Color("#2a2333") if (b["kind"] == "special" or b.has("label")) else Color("#4a4050")
				draw_colored_polygon(pts, col)
