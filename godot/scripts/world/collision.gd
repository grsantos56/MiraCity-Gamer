class_name MiradorCollision
extends RefCounted
## Colisão com o mundo (grade de tiles, postes, semáforos, máquinas de comida, linha de visão e segmento).

const POLE_CELL: float = 120.0
var _pole_grid: Dictionary = {} # cell_key -> Array of [x, y, radius]
var _poles_built: bool = false

func rebuild_poles() -> void:
	_pole_grid.clear()
	_poles_built = true
	var w: Variant = GState.world
	if w == null: return
	var add_obs: Callable = func(ox: float, oy: float, rad: float) -> void:
		var k: int = int(floor(ox / POLE_CELL)) * 100000 + int(floor(oy / POLE_CELL))
		var cell: Variant = _pole_grid.get(k, null)
		if cell == null:
			cell = []
			_pole_grid[k] = cell
		cell.append([ox, oy, rad])
	# Postes de iluminação e semáforos
	for o in w.decor:
		var tp: String = str(o.get("type", ""))
		if tp == "lamp":
			add_obs.call(float(o["x"]), float(o["y"]), 1.6)
		elif tp == "tlight":
			add_obs.call(float(o["x"]), float(o["y"]), 1.8)
	# Semáforos adicionais do grafo viário (caso não estejam em decor)
	for tl in w.RG.get("tlights", []):
		add_obs.call(float(tl["x"]), float(tl["y"]), 1.8)
	# Máquinas de lanches
	for vm in GState.G.get("vending", []):
		add_obs.call(float(vm["x"]), float(vm["y"]), 6.2)

func circle_push(x: float, y: float, r: float, water_ok: bool = false) -> Vector2:
	var w: Variant = GState.world
	var T: float = GMath.T
	var px: float = 0.0
	var py: float = 0.0
	var tx0: int = int(floor((x - r) / T))
	var tx1: int = int(floor((x + r) / T))
	var ty0: int = int(floor((y - r) / T))
	var ty1: int = int(floor((y + r) / T))
	var r2: float = r * r
	for ty in range(ty0, ty1 + 1):
		for tx in range(tx0, tx1 + 1):
			var t: int = w.tget(tx, ty)
			if not w.is_solid(t):
				continue
			if water_ok and t == GMath.TW:
				continue
			var X: float = x + px
			var Y: float = y + py
			var bx0: float = float(tx) * T
			var by0: float = float(ty) * T
			var cx: float = clampf(X, bx0, bx0 + T)
			var cy: float = clampf(Y, by0, by0 + T)
			var dx: float = X - cx
			var dy: float = Y - cy
			var d2: float = dx * dx + dy * dy
			if d2 < r2:
				if d2 < 1e-6:
					var lx: float = X - bx0
					var rx: float = bx0 + T - X
					var ly: float = Y - by0
					var ry: float = by0 + T - Y
					var m: float = minf(minf(lx, rx), minf(ly, ry))
					if m == lx:
						px -= lx + r
					elif m == rx:
						px += rx + r
					elif m == ly:
						py -= ly + r
					else:
						py += ry + r
				else:
					var d: float = sqrt(d2)
					var k: float = (r - d) / d
					px += dx * k
					py += dy * k

	# Colisão sólida com postes, semáforos e máquinas de comida (a pé e de carro)
	if not _poles_built:
		rebuild_poles()
	if not _pole_grid.is_empty():
		var X2: float = x + px
		var Y2: float = y + py
		var pad: float = r + 8.0
		var gx0: int = int(floor((X2 - pad) / POLE_CELL))
		var gx1: int = int(floor((X2 + pad) / POLE_CELL))
		var gy0: int = int(floor((Y2 - pad) / POLE_CELL))
		var gy1: int = int(floor((Y2 + pad) / POLE_CELL))
		for gy in range(gy0, gy1 + 1):
			for gx in range(gx0, gx1 + 1):
				var cell: Variant = _pole_grid.get(gx * 100000 + gy, null)
				if cell == null: continue
				for ob in cell:
					var rr: float = r + float(ob[2])
					var dx: float = (x + px) - float(ob[0])
					var dy: float = (y + py) - float(ob[1])
					var d2: float = dx * dx + dy * dy
					if d2 < rr * rr:
						if d2 < 1e-6:
							px += rr
						else:
							var d: float = sqrt(d2)
							var k: float = (rr - d) / d
							px += dx * k
							py += dy * k
	return Vector2(px, py)

func los(x0: float, y0: float, x1: float, y1: float) -> bool:
	var w: Variant = GState.world
	var d: float = GMath.dist(x0, y0, x1, y1)
	var n: int = int(ceil(d / 16.0))
	for i in range(1, n):
		var frac: float = float(i) / float(n)
		var t: int = w.tile_at(lerpf(x0, x1, frac), lerpf(y0, y1, frac))
		if t == GMath.TB or t == GMath.TF:
			return false
	return true

func seg_point_dist2(ax: float, ay: float, bx: float, by: float, px: float, py: float) -> float:
	var dx: float = bx - ax
	var dy: float = by - ay
	var l2: float = dx * dx + dy * dy
	var t: float = clampf(((px - ax) * dx + (py - ay) * dy) / l2 if l2 > 0.0 else 0.0, 0.0, 1.0)
	return GMath.dist2(ax + dx * t, ay + dy * t, px, py)
