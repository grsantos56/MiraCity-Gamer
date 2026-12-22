class_name MiradorGroundDraw
extends Node
## Renderização GPU em SubViewport do splatmap de cada bloco do chão (R=barro, G=mato, B=asfalto)
## e da imagem base HD do minimapa/mapa completo (MAPK=22).

const MAPK: float = 22.0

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

# Splatmap inicial rápido: R=barro, G=mato, B=asfalto (mesma convenção do ground.gdshader!)
const TILE_SPLAT: Dictionary = {
	0: Color8(0, 255, 0),      # TG (mato)
	1: Color8(0, 0, 255),      # TR (asfalto)
	2: Color8(255, 0, 0),      # TS (barro/acostamento)
	3: Color8(180, 0, 0),      # TB (base de prédio em barro sombreado)
	4: Color8(255, 0, 0),      # TSA (estrada de barro)
	5: Color8(0, 56, 108),     # TW (leito do rio)
	6: Color8(0, 255, 0),      # TP (mato/parque)
	7: Color8(255, 0, 0),      # TPL (pátio de barro)
	8: Color8(0, 225, 0),      # TF (mata)
}

func _exit_tree() -> void:
	if _mip_task_id >= 0:
		WorkerThreadPool.wait_for_task_completion(_mip_task_id)
		_mip_task_id = -1

func setup() -> void:
	_chunk_vp = SubViewport.new()
	_chunk_vp.size = Vector2i(512, 512)
	_chunk_vp.disable_3d = true
	_chunk_vp.transparent_bg = false
	_chunk_vp.render_target_update_mode = SubViewport.UPDATE_DISABLED
	add_child(_chunk_vp)

	_chunk_canvas = _ChunkCanvas.new()
	_chunk_vp.add_child(_chunk_canvas)

func make_quick_chunk_tex(cx: int, cy: int) -> ImageTexture:
	var w: Variant = GState.world
	var N: int = GMath.CH
	var img: Image = Image.create_empty(N, N, false, Image.FORMAT_RGBA8)
	var data: PackedByteArray = PackedByteArray()
	data.resize(N * N * 4)
	for j in range(N):
		for i in range(N):
			var gx: int = cx * N + i
			var gy: int = cy * N + j
			var t: int = w.tget(gx, gy)
			var c: Color = TILE_SPLAT.get(t, TILE_SPLAT[0])
			if t == GMath.TG and GMath.ground_noise(float(gx), float(gy)) < 0.36:
				c = Color8(255, 0, 0) # manchas de barro naturais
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
	_map_vp.msaa_2d = Viewport.MSAA_4X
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
		img.generate_mipmaps()
		map_tex = ImageTexture.create_from_image(img)
	_map_vp.queue_free()
	_map_vp = null

# ---------- Canvas 2D GPU para Splatmap de cada chunk (ZERO draw_polygon texturizado!) ----------
class _ChunkCanvas extends Node2D:
	const COL_GRASS := Color(0.0, 1.0, 0.0, 1.0)     # G = mato/grama
	const COL_DIRT := Color(1.0, 0.0, 0.0, 1.0)      # R = barro/terra
	const COL_ASPHALT := Color(0.0, 0.0, 1.0, 1.0)   # B = asfalto
	const COL_RIVER := Color(0.0, 0.22, 0.42, 1.0)   # leito do rio
	const COL_YELLOW := Color(0.95, 0.80, 0.12, 1.0) # faixa amarela
	const COL_DASH := Color(0.76, 0.76, 0.76, 1.0)   # faixa tracejada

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

		# Base 100% mato verde (canal G)
		draw_rect(Rect2(x0, y0, CHP, CHP), COL_GRASS)

		# Tiles de barro (TPL, TS, manchas naturais de terra batida) e mata mais densa (TF)
		for ty in range(ty0, ty0 + CH):
			for tx in range(tx0, tx0 + CH):
				var t: int = w.tget(tx, ty)
				var x: float = float(tx) * T
				var y: float = float(ty) * T
				match t:
					GMath.TPL, GMath.TS:
						draw_rect(Rect2(x, y, T, T), COL_DIRT)
					GMath.TB:
						draw_rect(Rect2(x, y, T, T), Color(0.75, 0.0, 0.0, 1.0))
					GMath.TW:
						draw_rect(Rect2(x, y, T, T), COL_RIVER)
					GMath.TF:
						draw_rect(Rect2(x, y, T, T), Color(0.0, 0.86, 0.0, 1.0))
					GMath.TG:
						var gn: float = GMath.ground_noise(float(tx), float(ty))
						if gn < 0.36:
							var k_d: float = clampf((0.36 - gn) / 0.14, 0.25, 1.0)
							draw_rect(Rect2(x, y, T, T), Color(k_d, 1.0 - k_d, 0.0, 1.0))

		if L == null:
			return

		# Rio Itapecuru (margem de barro + leito)
		for rv in L["water"]:
			_stroke_pts(rv["P"], 190.0, COL_DIRT)
		for rv in L["water"]:
			_stroke_pts(rv["P"], 150.0, COL_RIVER)

		# Trilhas em barro
		for p in L["paths"]:
			_stroke_pts(p["P"], 22.0, COL_DIRT)

		# Acostamento de barro ao lado de todas as ruas
		for e in L["edges"]:
			if e["s"] != 2:
				_stroke_pts(e["pts"], float(e["w"]) + (24.0 if e["urban"] else 18.0), COL_DIRT)

		# Pistas: urbanas 100% asfalto (B); estradas de terra em barro (R)
		for e in L["edges"]:
			if e["s"] == 2:
				_stroke_pts(e["pts"], float(e["w"]), COL_DIRT)
			else:
				_stroke_pts(e["pts"], float(e["w"]), COL_ASPHALT)

		# Marcas de roda nas estradas de barro
		for e in L["edges"]:
			if e["s"] == 2:
				var off: float = float(e["hw"]) * 0.45
				for sd in [-1.0, 1.0]:
					_stroke_pts(GMath.offset_line(e["pts"], off * sd), 7.0, Color(0.0, 0.0, 0.0, 0.16))

		# Faixas centrais nas ruas asfaltadas
		for e in L["edges"]:
			if e["s"] == 2:
				continue
			if int(e["c"]) <= 1:
				_stroke_pts(e["pts"], 3.5, COL_YELLOW)
			elif int(e["c"]) <= 3:
				_stroke_dashed(e["pts"], 3.0, COL_DASH, 42.0, 58.0)

		# Esconde pista pintada sob pontes
		for b in L.get("bridges", []):
			var P: Array = b["P"]
			var H: Variant = b.get("H", null)
			var Gn: Variant = b.get("G", null)
			var bw: float = float(b["w"]) + 44.0
			if H == null or Gn == null or H.size() != P.size():
				_stroke_pts(P, bw, COL_GRASS)
			else:
				for i in range(1, P.size()):
					if maxf(H[i] - Gn[i], H[i - 1] - Gn[i - 1]) < 10.0:
						continue
					_stroke_pts([P[i - 1], P[i]], bw, COL_GRASS)

		# Sombras das árvores (escurece suavemente o canal ativo)
		for o in L["decor"]:
			if o["type"] == "lamp" or o["type"] == "tlight" or not o.has("s"):
				continue
			var s: float = float(o["s"])
			var a: float = 0.22 if (o["type"] == "tree" and has_trees) else 0.26
			draw_circle(Vector2(float(o["x"]) + s * 0.4, float(o["y"]) + s * 0.35), s * (0.85 if o["type"] == "palm" else 1.1), Color(0, 0, 0, a))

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

	func _stroke_dashed(P: Array, width: float, col: Color, dash: float, gap: float) -> void:
		if P.size() < 2:
			return
		var period: float = dash + gap
		var acc: float = 0.0
		for i in range(1, P.size()):
			var ax: float = P[i - 1][0]; var ay: float = P[i - 1][1]
			var bx: float = P[i][0]; var by: float = P[i][1]
			var l: float = GMath.dist(ax, ay, bx, by)
			if l < 0.01: continue
			var pos: float = 0.0
			while pos < l:
				var m: float = fmod(acc, period)
				if m < dash:
					var step: float = minf(dash - m, l - pos)
					var t0: float = pos / l; var t1: float = (pos + step) / l
					draw_line(Vector2(lerpf(ax, bx, t0), lerpf(ay, by, t0)), Vector2(lerpf(ax, bx, t1), lerpf(ay, by, t1)), col, width, true)
					pos += step; acc += step
				else:
					var step: float = minf(period - m, l - pos)
					pos += step; acc += step

# ---------- Canvas 2D GPU HD para minimapa e base nítida do mapa completo ----------
class _MapCanvas extends Node2D:
	var mapk: float = 22.0

	func _draw() -> void:
		var w: Variant = GState.world
		if w == null:
			return
		var mw: float = ceil(w.WW / mapk)
		var mh: float = ceil(w.WH / mapk)
		# Fundo cerrado verde suave (sem blocos pixelados)
		draw_rect(Rect2(0, 0, mw, mh), Color("#6f8446"))
		var sc: float = 1.0 / mapk
		draw_set_transform(Vector2.ZERO, 0.0, Vector2(sc, sc))

		# Polígonos vetoriais de praças, parques, escolas e pátios (nítidos!)
		var kinds: Array = ["park", "cemetery", "stadium", "pitch", "marketplace", "school", "kindergarten", "police", "townhall", "hospital", "building"]
		for a in GData.OSMD["areas"]:
			if bool(a["b"]): continue
			var kind: String = kinds[int(a["k"])]
			var pts := PackedVector2Array()
			var apts: Array = a["pts"]
			var k: int = 0
			while k < apts.size():
				pts.append(Vector2(float(apts[k]), float(apts[k + 1])))
				k += 2
			if pts.size() < 3 or Geometry2D.triangulate_polygon(pts).is_empty(): continue
			var is_green: bool = kind == "park" or kind == "stadium" or kind == "pitch"
			var fill: Color = Color("#48a64c") if is_green else Color("#8f785a")
			draw_colored_polygon(pts, fill)
			var outline_pts: PackedVector2Array = pts.duplicate()
			outline_pts.append(pts[0])
			draw_polyline(outline_pts, Color("#2f7333") if is_green else Color("#6e5b44"), 14.0, true)

		# Rio Itapecuru (margem terrosa + água azul vibrante)
		for rv in GData.OSMD["water"]:
			var pts := PackedVector2Array()
			var rpts: Array = rv["pts"]
			var k: int = 0
			while k < rpts.size():
				pts.append(Vector2(float(rpts[k]), float(rpts[k + 1])))
				k += 2
			if pts.size() >= 2:
				draw_polyline(pts, Color("#8c7355"), 200.0, true)
				draw_polyline(pts, Color("#2b88d8"), 155.0, true)

		# Estradas de barro primeiro
		for e in w.RG["edges"]:
			if e["s"] != 2: continue
			var pts := PackedVector2Array()
			for p in e["pts"]: pts.append(Vector2(p[0], p[1]))
			if pts.size() >= 2:
				draw_polyline(pts, Color("#855a34"), maxf(float(e["w"]) * 1.15, 58.0), true)
				draw_polyline(pts, Color("#b88454"), maxf(float(e["w"]) * 0.85, 42.0), true)

		# Ruas asfaltadas (borda escura + pista asfalto)
		for e in w.RG["edges"]:
			if e["s"] == 2: continue
			var pts := PackedVector2Array()
			for p in e["pts"]: pts.append(Vector2(p[0], p[1]))
			if pts.size() >= 2:
				var bw: float = maxf(float(e["w"]) * 1.25, 68.0)
				draw_polyline(pts, Color("#21242b"), bw, true)
				draw_polyline(pts, Color("#3f444e") if int(e["c"]) <= 2 else Color("#505662"), bw - 18.0, true)

		# Pontes
		for B in w.BRIDGES:
			var pts := PackedVector2Array()
			for p in B["pts"]: pts.append(Vector2(p[0], p[1]))
			if pts.size() >= 2:
				draw_polyline(pts, Color("#252830"), maxf(float(B["w"]) * 1.2, 64.0), true)
				draw_polyline(pts, Color("#606772"), maxf(float(B["w"]) * 0.85, 44.0), true)
				draw_polyline(pts, Color("#f2c94c"), 8.0, true)

		# Prédios nítidos (destaque para locais importantes)
		for b in w.buildings:
			var pts := PackedVector2Array()
			for p in b["poly"]: pts.append(Vector2(p[0], p[1]))
			if pts.size() >= 3 and not Geometry2D.triangulate_polygon(pts).is_empty():
				var is_spec: bool = b["kind"] == "special" or b.has("label")
				draw_colored_polygon(pts, Color("#2b2338") if is_spec else Color("#4a4354"))
