extends Node
## Utilidades matemáticas, PRNG determinístico 32-bit (compatível com JS) e geometria 2D.

const T: float = 20.0
const TG: int = 0
const TR: int = 1
const TS: int = 2
const TB: int = 3
const TSA: int = 4
const TW: int = 5
const TP: int = 6
const TPL: int = 7
const TF: int = 8

const CH: int = 32
const CHP: float = 640.0 # CH * T
const CRES: float = 0.8

class Rng32:
	var state: int
	func _init(seed_val: int):
		state = seed_val & 0xFFFFFFFF
	func next() -> float:
		state = (state + 0x6D2B79F5) & 0xFFFFFFFF
		var t: int = ((state ^ (state >> 15)) * (1 | state)) & 0xFFFFFFFF
		var m: int = ((t ^ (t >> 7)) * (61 | t)) & 0xFFFFFFFF
		t = ((t + m) & 0xFFFFFFFF) ^ t
		return float((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296.0

func make_rng(seed_val: int) -> Rng32:
	return Rng32.new(seed_val)

func hash2(x: int, y: int) -> float:
	var hx: int = ((x & 0xFFFFFFFF) * 374761393) & 0xFFFFFFFF
	var hy: int = ((y & 0xFFFFFFFF) * 668265263) & 0xFFFFFFFF
	var h: int = (hx + hy) & 0xFFFFFFFF
	h = ((h ^ (h >> 13)) * 1274126177) & 0xFFFFFFFF
	return float((h ^ (h >> 16)) & 0xFFFFFFFF) / 4294967296.0

func rnd(a: float, b: float) -> float:
	return a + randf() * (b - a)

func rndi(a: int, b: int) -> int:
	return a + int(floor(randf() * float(b - a + 1)))

func pick(arr: Array) -> Variant:
	if arr.is_empty():
		return null
	return arr[int(floor(randf() * arr.size())) % arr.size()]

func dist(ax: float, ay: float, bx: float, by: float) -> float:
	return sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay))

func dist2(ax: float, ay: float, bx: float, by: float) -> float:
	var dx: float = bx - ax
	var dy: float = by - ay
	return dx * dx + dy * dy

func ang_diff(a: float, b: float) -> float:
	var d: float = fmod(a - b, TAU)
	if d > PI:
		d -= TAU
	elif d < -PI:
		d += TAU
	return d

func fmt_money(n: float) -> String:
	var s: String = str(int(floor(n)))
	var neg: bool = s.begins_with("-")
	if neg:
		s = s.substr(1)
	var out: String = ""
	var cnt: int = 0
	for i in range(s.length() - 1, -1, -1):
		if cnt > 0 and cnt % 3 == 0:
			out = "." + out
		out = s[i] + out
		cnt += 1
	return ("-$" if neg else "$") + out

func seg_d2(ax: float, ay: float, bx: float, by: float, px: float, py: float) -> float:
	var dx: float = bx - ax
	var dy: float = by - ay
	var l2: float = dx * dx + dy * dy
	var t: float = ((px - ax) * dx + (py - ay) * dy) / l2 if l2 > 0.0 else 0.0
	if t < 0.0:
		t = 0.0
	elif t > 1.0:
		t = 1.0
	var qx: float = ax + dx * t - px
	var qy: float = ay + dy * t - py
	return qx * qx + qy * qy

func in_poly(x: float, y: float, poly: Array) -> bool:
	var c: bool = false
	var n: int = poly.size()
	var j: int = n - 1
	for i in range(n):
		var a: Variant = poly[i]
		var b: Variant = poly[j]
		if ((a[1] > y) != (b[1] > y)) and (x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]):
			c = not c
		j = i
	return c

func poly_area(poly: Array) -> float:
	var s: float = 0.0
	var n: int = poly.size()
	for i in range(n):
		var a: Variant = poly[i]
		var b: Variant = poly[(i + 1) % n]
		s += a[0] * b[1] - b[0] * a[1]
	return s * 0.5

func offset_line(pts: Array, off: float) -> Array:
	var out: Array = []
	var n: int = pts.size()
	for i in range(n):
		var nx: float = 0.0
		var ny: float = 0.0
		if i > 0:
			var dx: float = pts[i][0] - pts[i - 1][0]
			var dy: float = pts[i][1] - pts[i - 1][1]
			var l: float = sqrt(dx * dx + dy * dy)
			if l == 0.0:
				l = 1.0
			nx += -dy / l
			ny += dx / l
		if i < n - 1:
			var dx2: float = pts[i + 1][0] - pts[i][0]
			var dy2: float = pts[i + 1][1] - pts[i][1]
			var l2: float = sqrt(dx2 * dx2 + dy2 * dy2)
			if l2 == 0.0:
				l2 = 1.0
			nx += -dy2 / l2
			ny += dx2 / l2
		var ln: float = sqrt(nx * nx + ny * ny)
		if ln == 0.0:
			ln = 1.0
		var k: float = off / ln
		if i > 0 and i < n - 1:
			k *= 2.0 / maxf(0.6, ln)
		out.append([pts[i][0] + nx * k, pts[i][1] + ny * k])
	return out

func ground_noise(x: float, y: float) -> float:
	return _vnoise(x / 7.0, y / 7.0) * 0.65 + _vnoise(x / 2.6 + 50.0, y / 2.6) * 0.35

func _vnoise(x: float, y: float) -> float:
	var i: int = int(floor(x))
	var j: int = int(floor(y))
	var a: float = x - float(i)
	var b: float = y - float(j)
	a = a * a * (3.0 - 2.0 * a)
	b = b * b * (3.0 - 2.0 * b)
	return lerpf(
		lerpf(hash2(i, j), hash2(i + 1, j), a),
		lerpf(hash2(i, j + 1), hash2(i + 1, j + 1), a),
		b
	)

func hex_to_linear(hex: String) -> Color:
	var c: Color = Color(hex)
	return Color(pow(c.r, 2.2), pow(c.g, 2.2), pow(c.b, 2.2), c.a)

func cmul(c: Color, k: float) -> Color:
	return Color(minf(1.0, c.r * k), minf(1.0, c.g * k), minf(1.0, c.b * k), c.a)
