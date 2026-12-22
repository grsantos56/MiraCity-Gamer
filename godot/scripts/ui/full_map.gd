class_name MiradorFullMap
extends Control
## Mapa completo interativo de Mirador (porta drawFullMap, pan/zoom, waypoint e atalhos de src/game/hud.js).

var MV: Dictionary = {"cx": 0.0, "cy": 0.0, "s": 0.0, "hover": null}
var _dragging: bool = false
var _down_pos := Vector2.ZERO
var _last_pos := Vector2.ZERO
var _moved: float = 0.0
var _touches: Dictionary = {}
var _pinch_d: float = 0.0
var _pinch_mid := Vector2.ZERO
var _font: Font = null

signal info_changed(text: String, has_waypoint: bool)

func _ready() -> void:
	clip_contents = true
	mouse_filter = Control.MOUSE_FILTER_STOP
	_font = ThemeDB.fallback_font
	resized.connect(func():
		if is_visible_in_tree():
			map_clamp(); queue_redraw())

func fmt_dist(u: float) -> String:
	var m: float = u / 10.0
	if m >= 1000.0: return ("%.1f" % (m / 1000.0)).replace(".", ",") + " km"
	return str(int(round(m))) + " m"

func fmt_coord(x: float, y: float) -> String:
	return str(int(round(x / 10.0))) + " m, " + str(int(round(y / 10.0))) + " m"

func map_s_min() -> float:
	var wrld: Variant = GState.world
	var w: float = maxf(140.0, size.x); var h: float = maxf(140.0, size.y)
	return minf(w / wrld.WW, h / wrld.WH) * 0.96

func map_clamp() -> void:
	var wrld: Variant = GState.world
	var w: float = maxf(140.0, size.x); var h: float = maxf(140.0, size.y)
	MV["s"] = clampf(float(MV["s"]), map_s_min(), 0.55)
	var mx: float = w / (2.0 * float(MV["s"])); var my: float = h / (2.0 * float(MV["s"]))
	MV["cx"] = wrld.WW * 0.5 if mx >= wrld.WW * 0.5 else clampf(float(MV["cx"]), mx, wrld.WW - mx)
	MV["cy"] = wrld.WH * 0.5 if my >= wrld.WH * 0.5 else clampf(float(MV["cy"]), my, wrld.WH - my)

func map_p(x: float, y: float) -> Vector2:
	var w: float = maxf(140.0, size.x); var h: float = maxf(140.0, size.y)
	return Vector2((x - float(MV["cx"])) * float(MV["s"]) + w * 0.5, (y - float(MV["cy"])) * float(MV["s"]) + h * 0.5)

func map_w(sx: float, sy: float) -> Dictionary:
	var w: float = maxf(140.0, size.x); var h: float = maxf(140.0, size.y)
	return {"x": float(MV["cx"]) + (sx - w * 0.5) / float(MV["s"]), "y": float(MV["cy"]) + (sy - h * 0.5) / float(MV["s"])}

func zoom_at(sx: float, sy: float, fac: float) -> void:
	var w: float = maxf(140.0, size.x); var h: float = maxf(140.0, size.y)
	var wx: float = float(MV["cx"]) + (sx - w * 0.5) / float(MV["s"])
	var wy: float = float(MV["cy"]) + (sy - h * 0.5) / float(MV["s"])
	MV["s"] = float(MV["s"]) * fac
	map_clamp()
	MV["cx"] = wx - (sx - w * 0.5) / float(MV["s"])
	MV["cy"] = wy - (sy - h * 0.5) / float(MV["s"])
	map_clamp()
	queue_redraw()
	update_chrome()

func focus_player() -> void:
	var pl: Dictionary = GState.G["player"]
	var f: Dictionary = pl["car"] if pl["car"] != null else pl
	MV["cx"] = f["x"]; MV["cy"] = f["y"]
	MV["s"] = minf(maxf(140.0, size.x), maxf(140.0, size.y)) / 7200.0
	map_clamp(); queue_redraw(); update_chrome()

func focus_city() -> void:
	var wrld: Variant = GState.world
	MV["cx"] = wrld.WW * 0.5; MV["cy"] = wrld.WH * 0.5
	MV["s"] = map_s_min()
	map_clamp(); queue_redraw(); update_chrome()

func _path_len(p: Array) -> float:
	var L: float = 0.0
	for i in range(1, p.size()):
		L += GMath.dist(p[i - 1]["x"], p[i - 1]["y"], p[i]["x"], p[i]["y"])
	return L

func _map_snap(x: float, y: float) -> Dictionary:
	var wrld: Variant = GState.world
	var rd: Variant = wrld.nearest_road(x, y, 320.0)
	if rd != null and rd["d"] < 220.0: return {"x": rd["x"], "y": rd["y"]}
	var bx: float = x; var by: float = y
	for rr in range(0, 400, 20):
		var ok: bool = false
		var a: float = 0.0
		while a < TAU:
			var px: float = x + cos(a) * float(rr); var py: float = y + sin(a) * float(rr)
			var t: int = wrld.tile_at(px, py)
			if t == GMath.TR or wrld.is_walk(t):
				bx = px; by = py; ok = true; break
			a += 0.5
		if ok: break
	return {"x": bx, "y": by}

func _hit_screen(sx: float, sy: float, x: float, y: float, r: float) -> bool:
	var pt: Vector2 = map_p(x, y)
	return pt.distance_to(Vector2(sx, sy)) < r

func update_chrome() -> void:
	var G: Dictionary = GState.G; var pl: Variant = G["player"]
	if pl == null: return
	var f: Dictionary = pl["car"] if pl["car"] != null else pl
	var hud: Variant = GState.hud
	var txt: String = "Arraste para mover · toque para marcar destino"
	if G["waypoint"] != null:
		var wp: Dictionary = G["waypoint"]
		var st: Variant = GState.world.street_at(wp["x"], wp["y"])
		var st_s: String = str(st) if st != null else "Destino"
		var rt: Variant = hud.wp_path if hud.wp_path != null else hud.gps_path
		var L: float = _path_len(rt) if rt != null else GMath.dist(f["x"], f["y"], wp["x"], wp["y"])
		txt = st_s + " · " + fmt_dist(L) + " · " + fmt_coord(wp["x"], wp["y"])
	elif MV["hover"] != null:
		var hv: Dictionary = MV["hover"]
		var st: Variant = GState.world.street_at(hv["x"], hv["y"])
		var st_s: String = str(st) if st != null else "Mirador"
		txt = st_s + " · " + fmt_dist(GMath.dist(f["x"], f["y"], hv["x"], hv["y"])) + " · " + fmt_coord(hv["x"], hv["y"])
	info_changed.emit(txt, G["waypoint"] != null)

func clear_route() -> void:
	GState.G["waypoint"] = null
	GState.hud.wp_path = null
	GState.hud.refresh_routes()
	GState.ui.toast("Rota removida", 1.4)
	update_chrome(); queue_redraw()

func place_pin(sx: float, sy: float) -> void:
	var G: Dictionary = GState.G
	var names: Dictionary = {"safe": "Casa (salvar)", "arsenal": "Arsenal", "paint": "Pintura", "hosp": "Hospital", "pol": "Delegacia"}
	if G["waypoint"] != null and _hit_screen(sx, sy, G["waypoint"]["x"], G["waypoint"]["y"], 28.0):
		clear_route(); GState.audio.sfx("click", 0.0, 0.0, 1.0); return
	var found: bool = false; var wx: float = 0.0; var wy: float = 0.0; var label: String = ""
	for ic in GState.hud.place_icons():
		if _hit_screen(sx, sy, ic["x"], ic["y"], 20.0):
			wx = ic["x"]; wy = ic["y"]; label = str(ic.get("name", names.get(ic["key"], ""))); found = true; break
	if not found:
		for m in GState.missions.active_markers():
			if m == G["waypoint"]: continue
			if _hit_screen(sx, sy, m["x"], m["y"], 20.0):
				wx = m["x"]; wy = m["y"]; label = ("Marcador " + str(m["letter"])) if m.has("letter") else ""; found = true; break
	if not found:
		var w: Dictionary = map_w(sx, sy)
		var sn: Dictionary = _map_snap(w["x"], w["y"])
		wx = sn["x"]; wy = sn["y"]
	G["waypoint"] = {"x": wx, "y": wy, "r": 34.0, "color": "#c77dff"}
	GState.hud.refresh_routes()
	var st: Variant = label if not label.is_empty() else GState.world.street_at(wx, wy)
	var st_s: String = str(st) if st != null else "Destino"
	var pl: Dictionary = G["player"]; var f: Dictionary = pl["car"] if pl["car"] != null else pl
	var rt: Variant = GState.hud.wp_path if GState.hud.wp_path != null else GState.hud.gps_path
	var L: float = _path_len(rt) if rt != null else GMath.dist(f["x"], f["y"], wx, wy)
	GState.ui.toast(st_s + " · " + fmt_dist(L), 1.8)
	update_chrome(); queue_redraw(); GState.audio.sfx("click", 0.0, 0.0, 1.0)

func handle_key(event: InputEventKey) -> bool:
	var w: float = maxf(140.0, size.x); var h: float = maxf(140.0, size.y)
	var k: Key = event.keycode
	if k == KEY_M or k == KEY_ESCAPE:
		GState.ui.toggle_map(); return true
	if k == KEY_PLUS or k == KEY_EQUAL or k == KEY_KP_ADD:
		zoom_at(w * 0.5, h * 0.5, 1.22); return true
	if k == KEY_MINUS or k == KEY_KP_SUBTRACT:
		zoom_at(w * 0.5, h * 0.5, 1.0 / 1.22); return true
	if k == KEY_C or k == KEY_HOME:
		focus_player(); return true
	if k == KEY_BACKSPACE or k == KEY_DELETE:
		if GState.G["waypoint"] != null: clear_route()
		return true
	var step: float = 0.28 if event.shift_pressed else 0.16
	var vw: float = w / float(MV["s"]); var vh: float = h / float(MV["s"])
	if k == KEY_LEFT or k == KEY_A: MV["cx"] = float(MV["cx"]) - vw * step; map_clamp(); queue_redraw(); return true
	if k == KEY_RIGHT or k == KEY_D: MV["cx"] = float(MV["cx"]) + vw * step; map_clamp(); queue_redraw(); return true
	if k == KEY_UP or k == KEY_W: MV["cy"] = float(MV["cy"]) - vh * step; map_clamp(); queue_redraw(); return true
	if k == KEY_DOWN or k == KEY_S: MV["cy"] = float(MV["cy"]) + vh * step; map_clamp(); queue_redraw(); return true
	return true

func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouseButton:
		var mb := event as InputEventMouseButton
		if mb.button_index == MOUSE_BUTTON_WHEEL_UP and mb.pressed:
			zoom_at(mb.position.x, mb.position.y, 1.18); accept_event()
		elif mb.button_index == MOUSE_BUTTON_WHEEL_DOWN and mb.pressed:
			zoom_at(mb.position.x, mb.position.y, 1.0 / 1.18); accept_event()
		elif mb.button_index == MOUSE_BUTTON_LEFT:
			if mb.pressed:
				_dragging = true; _down_pos = mb.position; _last_pos = mb.position; _moved = 0.0
			else:
				if _dragging and _moved < 16.0:
					place_pin(_down_pos.x, _down_pos.y)
				_dragging = false
			accept_event()
	elif event is InputEventMouseMotion:
		var mm := event as InputEventMouseMotion
		if _dragging:
			var d: Vector2 = mm.position - _last_pos
			_last_pos = mm.position; _moved += d.length()
			MV["cx"] = float(MV["cx"]) - d.x / float(MV["s"])
			MV["cy"] = float(MV["cy"]) - d.y / float(MV["s"])
			map_clamp(); queue_redraw()
		MV["hover"] = map_w(mm.position.x, mm.position.y)
		update_chrome()
	elif event is InputEventScreenTouch:
		var st := event as InputEventScreenTouch
		if st.pressed:
			_touches[st.index] = st.position
			if _touches.size() == 1:
				_down_pos = st.position; _moved = 0.0; _pinch_d = 0.0
			elif _touches.size() >= 2:
				var vals: Array = _touches.values()
				_pinch_d = vals[0].distance_to(vals[1]); _pinch_mid = (vals[0] + vals[1]) * 0.5; _moved = 20.0
		else:
			_touches.erase(st.index)
			if _touches.size() < 2: _pinch_d = 0.0
			if _touches.is_empty() and _moved < 16.0:
				place_pin(_down_pos.x, _down_pos.y)
		accept_event()
	elif event is InputEventScreenDrag:
		var sd := event as InputEventScreenDrag
		if not _touches.has(sd.index): return
		var prev: Vector2 = _touches[sd.index]
		_touches[sd.index] = sd.position
		if _touches.size() >= 2 and _pinch_d > 10.0:
			var vals: Array = _touches.values()
			var nd: float = vals[0].distance_to(vals[1]); var mid: Vector2 = (vals[0] + vals[1]) * 0.5
			zoom_at(mid.x, mid.y, nd / _pinch_d)
			MV["cx"] = float(MV["cx"]) - (mid.x - _pinch_mid.x) / float(MV["s"])
			MV["cy"] = float(MV["cy"]) - (mid.y - _pinch_mid.y) / float(MV["s"])
			_pinch_d = nd; _pinch_mid = mid; map_clamp(); queue_redraw(); update_chrome()
		else:
			var d: Vector2 = sd.position - prev; _moved += d.length()
			MV["cx"] = float(MV["cx"]) - d.x / float(MV["s"])
			MV["cy"] = float(MV["cy"]) - d.y / float(MV["s"])
			map_clamp(); queue_redraw()
			MV["hover"] = map_w(sd.position.x, sd.position.y); update_chrome()
		accept_event()

func _txt(t: String, x: float, y: float, fsize: int, col: Color, align: int = HORIZONTAL_ALIGNMENT_CENTER, outline: bool = false) -> void:
	if _font == null or t.is_empty(): return
	var sz: Vector2 = _font.get_string_size(t, HORIZONTAL_ALIGNMENT_LEFT, -1, fsize)
	var px: float = x
	if align == HORIZONTAL_ALIGNMENT_CENTER: px = x - sz.x * 0.5
	elif align == HORIZONTAL_ALIGNMENT_RIGHT: px = x - sz.x
	var py: float = y + sz.y * 0.32
	if outline:
		draw_string_outline(_font, Vector2(px, py), t, HORIZONTAL_ALIGNMENT_LEFT, -1, fsize, maxi(3, fsize / 4), Color(0, 0, 0, 0.85))
	draw_string(_font, Vector2(px, py), t, HORIZONTAL_ALIGNMENT_LEFT, -1, fsize, col)

func _draw() -> void:
	var w: float = size.x; var h: float = size.y
	if w < 10.0 or h < 10.0 or GState.G["player"] == null: return
	var wrld: Variant = GState.world; var G: Dictionary = GState.G
	if float(MV["s"]) <= 0.0:
		var pl: Dictionary = G["player"]; var f0: Dictionary = pl["car"] if pl["car"] != null else pl
		MV["cx"] = f0["x"]; MV["cy"] = f0["y"]; MV["s"] = minf(w, h) / 7200.0; map_clamp()

	draw_rect(Rect2(0, 0, w, h), Color("#6a7d42"))
	var s: float = float(MV["s"])
	var vw: float = w / s; var vh: float = h / s
	var x0: float = float(MV["cx"]) - vw * 0.5; var y0: float = float(MV["cy"]) - vh * 0.5

	# Textura base do mapa
	var map_tex: Texture2D = GState.ground_draw.map_tex
	if map_tex != null:
		var mapk: float = float(MiradorGroundDraw.MAPK)
		var src := Rect2(x0 / mapk, y0 / mapk, vw / mapk, vh / mapk)
		draw_texture_rect_region(map_tex, Rect2(0, 0, w, h), src)

	# Rótulo da cidade e Rio Itapecuru quando afastado
	if s < map_s_min() * 1.8:
		var C: Dictionary = wrld.RG["center"]
		var cp: Vector2 = map_p(C["x"], C["y"])
		var fs: int = maxi(14, int(w / 28.0))
		_txt("MIRADOR", cp.x + 1.0, cp.y - 29.0, fs, Color(0, 0, 0, 0.55))
		_txt("MIRADOR", cp.x, cp.y - 30.0, fs, Color.WHITE)
		for riv in GData.OSMD["water"]:
			if riv["k"] == 0:
				var m_idx: int = (riv["pts"].size() / 4) * 2
				var rp: Vector2 = map_p(float(riv["pts"][m_idx]), float(riv["pts"][m_idx + 1]))
				_txt("Rio Itapecuru", rp.x, rp.y - 10.0, 12, Color("#d7f0ff"))
				break

	# Zonas de território (liberadas após a3_01)
	if G["done"].has("a3_01") and not G["turf"].is_empty():
		var fc: Dictionary = {
			"carcara": Color(141.0 / 255.0, 110.0 / 255.0, 99.0 / 255.0, 0.22),
			"milicia": Color(55.0 / 255.0, 71.0 / 255.0, 79.0 / 255.0, 0.25),
			"tubarao": Color(183.0 / 255.0, 28.0 / 255.0, 28.0 / 255.0, 0.18),
			"player": Color(76.0 / 255.0, 175.0 / 255.0, 80.0 / 255.0, 0.28),
		}
		var zones: Array = GState.jobs.ZONES
		for i in range(mini(zones.size(), G["turf"].size())):
			var z: Dictionary = zones[i]
			var z0: Vector2 = map_p(z["cx"] - z["S"] * 0.5, z["cy"] - z["S"] * 0.5)
			var r_rect := Rect2(z0.x, z0.y, z["S"] * s, z["S"] * s)
			var col: Color = fc.get(G["turf"][i], Color(0, 0, 0, 0))
			draw_rect(r_rect, col)
			draw_rect(r_rect, Color(0, 0, 0, 0.18), false, 1.0)

	# Ruas vetoriais e pontes quando aproximado
	if vw < 9000.0:
		var r: float = sqrt(vw * vw + vh * vh) * 0.6
		var edges: Array = wrld.RG["edges"]
		for ei in wrld.edges_near(float(MV["cx"]), float(MV["cy"]), r):
			var e: Dictionary = edges[ei]
			var col: Color = Color("#b88454") if e["s"] == 2 else (Color("#3b3f47") if e["c"] <= 2 else Color("#4e535d"))
			var lw: float = maxf(1.6, float(e["w"]) * s * 0.55)
			var poly := PackedVector2Array()
			for p in e["pts"]: poly.append(map_p(p[0], p[1]))
			if poly.size() >= 2: draw_polyline(poly, col, lw, true)
		for B in wrld.BRIDGES:
			var poly := PackedVector2Array()
			for p in B["pts"]: poly.append(map_p(p[0], p[1]))
			if poly.size() >= 2:
				draw_polyline(poly, Color("#3a3d44"), maxf(2.4, float(B["w"]) * s * 0.72), true)
				draw_polyline(poly, Color("#7f878f"), maxf(1.2, float(B["w"]) * s * 0.12), true)
				draw_polyline(poly, Color("#f2c94c"), maxf(1.0, 1.8 * s * 40.0), true)

	# Rota GPS roxa
	var pl: Dictionary = G["player"]; var f: Dictionary = pl["car"] if pl["car"] != null else pl
	var hud: Variant = GState.hud
	var route: Variant = hud.wp_path if (hud.wp_path != null and hud.wp_path.size() > 1) else ([{"x": f["x"], "y": f["y"]}, {"x": G["waypoint"]["x"], "y": G["waypoint"]["y"]}] if G["waypoint"] != null else hud.gps_path)
	if route != null and route.size() > 1:
		var rpoly := PackedVector2Array()
		for p in route: rpoly.append(map_p(p["x"], p["y"]))
		draw_polyline(rpoly, Color(40.0 / 255.0, 0.0, 60.0 / 255.0, 0.55), maxf(6.0, 7.0 * s * 40.0), true)
		draw_polyline(rpoly, Color("#e0a6ff"), maxf(3.5, 4.5 * s * 40.0), true)

	# Ícones de lugares
	var names: Dictionary = {"safe": "Casa (salvar)", "arsenal": "Arsenal", "paint": "Pintura", "hosp": "Hospital", "pol": "Delegacia"}
	var show_nm: bool = s > 0.028
	for ic in hud.place_icons():
		var pt: Vector2 = map_p(ic["x"], ic["y"])
		if pt.x < -40.0 or pt.y < -40.0 or pt.x > w + 40.0 or pt.y > h + 40.0: continue
		draw_rect(Rect2(pt.x - 8.0, pt.y - 8.0, 16.0, 16.0), Color("#111111"))
		_txt(str(ic["letter"]), pt.x, pt.y + 0.5, 11, Color(str(ic["color"])))
		if show_nm or not ic["small"]:
			var nm: String = "" if ic["small"] else str(ic.get("name", names.get(ic["key"], "")))
			if not nm.is_empty():
				_txt(nm, pt.x + 1.0, pt.y + 16.0, 10, Color.BLACK)
				_txt(nm, pt.x, pt.y + 15.0, 10, Color.WHITE)

	# Marcadores ativos
	for m in GState.missions.active_markers():
		if m == G["waypoint"]: continue
		var pt: Vector2 = map_p(m["x"], m["y"])
		if pt.x < -30.0 or pt.y < -30.0 or pt.x > w + 30.0 or pt.y > h + 30.0: continue
		draw_circle(pt, 7.0, Color(str(m["color"])))
		draw_arc(pt, 7.0, 0.0, TAU, 16, Color.BLACK, 2.0, true)
		if m.has("letter"): _txt(str(m["letter"]), pt.x, pt.y + 0.5, 9, Color("#111111"))

	# Pino do waypoint
	if G["waypoint"] != null:
		var pt: Vector2 = map_p(G["waypoint"]["x"], G["waypoint"]["y"])
		var wpad: float = 22.0
		if pt.x < wpad or pt.y < wpad or pt.x > w - wpad or pt.y > h - wpad:
			var dx: float = pt.x - w * 0.5; var dy: float = pt.y - h * 0.5
			var sc: float = maxf(absf(dx) / maxf(1.0, w * 0.5 - wpad), absf(dy) / maxf(1.0, h * 0.5 - wpad))
			pt = Vector2(w * 0.5 + dx / sc, h * 0.5 + dy / sc)
		var pin := PackedVector2Array([
			Vector2(pt.x, pt.y + 8.0), Vector2(pt.x + 9.0, pt.y - 12.0),
			Vector2(pt.x + 9.0, pt.y - 24.0), Vector2(pt.x, pt.y - 31.0),
			Vector2(pt.x - 9.0, pt.y - 24.0), Vector2(pt.x - 9.0, pt.y - 12.0),
		])
		draw_colored_polygon(pin, Color("#c77dff"))
		pin.append(pin[0]); draw_polyline(pin, Color.BLACK, 2.0, true)
		draw_circle(Vector2(pt.x, pt.y - 20.0), 5.0, Color.WHITE)
		_txt(fmt_coord(G["waypoint"]["x"], G["waypoint"]["y"]), pt.x, pt.y + 22.0, 11, Color("#f4d6ff"), HORIZONTAL_ALIGNMENT_CENTER, true)

	# Seta do jogador
	var pp: Vector2 = map_p(f["x"], f["y"])
	var pad: float = 16.0
	if pp.x < pad or pp.y < pad or pp.x > w - pad or pp.y > h - pad:
		var dx: float = pp.x - w * 0.5; var dy: float = pp.y - h * 0.5
		var sc: float = maxf(absf(dx) / maxf(1.0, w * 0.5 - pad), absf(dy) / maxf(1.0, h * 0.5 - pad))
		pp = Vector2(w * 0.5 + dx / sc, h * 0.5 + dy / sc)
	var ca: float = cos(float(f["a"])); var sa: float = sin(float(f["a"]))
	var p_base: Array = [Vector2(12, 0), Vector2(-7, -8), Vector2(-2, 0), Vector2(-7, 8)]
	var p_poly := PackedVector2Array()
	for bp in p_base: p_poly.append(Vector2(pp.x + bp.x * ca - bp.y * sa, pp.y + bp.x * sa + bp.y * ca))
	draw_colored_polygon(p_poly, Color.WHITE)
	p_poly.append(p_poly[0]); draw_polyline(p_poly, Color.BLACK, 2.0, true)

	# Escala dinâmica + Norte + créditos
	var meters: Array = [20, 50, 100, 200, 500, 1000, 2000]
	var best_m: int = 200; var bd: float = 1e9
	for m in meters:
		var d: float = absf(float(m) * 10.0 * s - 90.0)
		if d < bd: bd = d; best_m = m
	var bar: float = float(best_m) * 10.0 * s
	var bx: float = 14.0; var by: float = h - 28.0
	draw_rect(Rect2(bx - 6.0, by - 14.0, bar + 12.0, 22.0), Color(0, 0, 0, 0.55))
	draw_line(Vector2(bx, by), Vector2(bx + bar, by), Color.WHITE, 2.0)
	draw_line(Vector2(bx, by - 5.0), Vector2(bx, by + 5.0), Color.WHITE, 2.0)
	draw_line(Vector2(bx + bar, by - 5.0), Vector2(bx + bar, by + 5.0), Color.WHITE, 2.0)
	_txt((str(best_m / 1000) + " km") if best_m >= 1000 else (str(best_m) + " m"), bx + bar * 0.5, by - 6.0, 11, Color.WHITE)

	draw_circle(Vector2(w - 28.0, 28.0), 16.0, Color(0, 0, 0, 0.55))
	_txt("N", w - 28.0, 28.0, 13, Color.WHITE)
	draw_rect(Rect2(0, h - 16.0, w, 16.0), Color(0, 0, 0, 0.5))
	_txt("Ruas: © OSM · Prédios: Google Open Buildings (CC BY 4.0)", w - 6.0, h - 8.0, 9, Color(1, 1, 1, 0.75), HORIZONTAL_ALIGNMENT_RIGHT)
