class_name MiradorTitleArt
extends Control
## Arte procedural da tela de título (porta drawTitleArt() de src/game/boot.js).

func _ready() -> void:
	resized.connect(queue_redraw)

func _draw() -> void:
	var w: float = size.x
	var h: float = size.y
	if w < 2.0 or h < 2.0: return
	var hz: float = h * 0.74

	# Céu degradê (4 paradas: #1b0b3a -> #6a1b6e -> #e2486b -> #ffb02e)
	var sky_stops: Array = [
		[0.0, Color("#1b0b3a")], [0.45, Color("#6a1b6e")],
		[0.78, Color("#e2486b")], [1.0, Color("#ffb02e")],
	]
	for i in range(sky_stops.size() - 1):
		var y0: float = hz * sky_stops[i][0]; var y1: float = hz * sky_stops[i + 1][0]
		var c0: Color = sky_stops[i][1]; var c1: Color = sky_stops[i + 1][1]
		draw_polygon(
			PackedVector2Array([Vector2(0, y0), Vector2(w, y0), Vector2(w, y1), Vector2(0, y1)]),
			PackedColorArray([c0, c0, c1, c1])
		)

	# Sol fatiado (#fff3a0 -> #ff6a3d)
	var sr: float = minf(w, h) * 0.2
	var sx: float = w * 0.62; var sy: float = hz - sr * 0.35
	var sun_pts := PackedVector2Array()
	var sun_cols := PackedColorArray()
	var segs: int = 48
	for i in range(segs):
		var a: float = float(i) / float(segs) * TAU
		var px: float = sx + cos(a) * sr; var py: float = sy + sin(a) * sr
		sun_pts.append(Vector2(px, py))
		var t: float = clampf((py - (sy - sr)) / (2.0 * sr), 0.0, 1.0)
		sun_cols.append(Color("#fff3a0").lerp(Color("#ff6a3d"), t))
	draw_polygon(sun_pts, sun_cols)
	var slice_col := Color("#e2486b")
	for k in range(6):
		var y: float = sy + sr * 0.1 + float(k) * sr * 0.15
		draw_rect(Rect2(sx - sr, y, sr * 2.0, 2.0 + float(k) * 1.2), slice_col)

	# Silhueta de prédios + janelas acesas (mulberry32(7))
	var r: GMath.Rng32 = GMath.make_rng(7)
	var bld_col := Color("#2a0f45")
	var win_col := Color(1.0, 200.0 / 255.0, 120.0 / 255.0, 0.55)
	var x: float = -10.0
	while x < w:
		var bw: float = 20.0 + r.next() * 50.0
		var bh: float = h * (0.08 + r.next() * 0.22) * (1.5 if absf(x - w * 0.45) < w * 0.25 else 1.0)
		draw_rect(Rect2(x, hz - bh, bw, bh), bld_col)
		var wy: float = hz - bh + 8.0
		while wy < hz - 6.0:
			var wx: float = x + 5.0
			while wx < x + bw - 5.0:
				if r.next() < 0.3:
					draw_rect(Rect2(wx, wy, 3.0, 4.0), win_col)
				wx += 9.0
			wy += 10.0
		x += bw + 2.0 + r.next() * 6.0

	# Terra/estrada escura abaixo do horizonte + reflexo dourado
	draw_polygon(
		PackedVector2Array([Vector2(0, hz), Vector2(w, hz), Vector2(w, h), Vector2(0, h)]),
		PackedColorArray([Color("#7a4a2a"), Color("#7a4a2a"), Color("#2a160c"), Color("#2a160c")])
	)
	draw_colored_polygon(
		PackedVector2Array([Vector2(w * 0.42, h), Vector2(w * 0.58, hz), Vector2(w * 0.6, hz), Vector2(w * 0.62, h)]),
		Color(1.0, 170.0 / 255.0, 80.0 / 255.0, 0.35)
	)

	# 3 palmeiras em silhueta
	_draw_palm(w * 0.08, h, h * 0.55, false)
	_draw_palm(w * 0.93, h, h * 0.45, true)
	_draw_palm(w * 0.2, h, h * 0.32, false)

func _draw_palm(x: float, h: float, s: float, flip: bool) -> void:
	var col := Color("#14051f")
	var dir: float = -1.0 if flip else 1.0
	var p0 := Vector2(x, h)
	var p1 := Vector2(x + dir * s * 0.3, h - s * 0.6)
	var p2 := Vector2(x + dir * s * 0.15, h - s)
	var trunk := PackedVector2Array()
	for i in range(13):
		var t: float = float(i) / 12.0; var u: float = 1.0 - t
		trunk.append(p0 * (u * u) + p1 * (2.0 * u * t) + p2 * (t * t))
	draw_polyline(trunk, col, maxf(2.0, s * 0.09), true)
	for k in range(7):
		var a: float = -PI * 0.95 + float(k) * PI * 0.32
		var frond := PackedVector2Array()
		var ca: float = cos(a); var sa: float = sin(a)
		var ce: float = cos(0.25); var se: float = sin(0.25)
		var rx: float = s * 0.3; var ry: float = s * 0.06; var ox: float = s * 0.28
		for i in range(14):
			var th: float = float(i) / 14.0 * TAU
			var ex: float = cos(th) * rx; var ey: float = sin(th) * ry
			var lx: float = ox + ex * ce - ey * se
			var ly: float = ex * se + ey * ce
			frond.append(Vector2(p2.x + lx * ca - ly * sa, p2.y + lx * sa + ly * ca))
		draw_colored_polygon(frond, col)
