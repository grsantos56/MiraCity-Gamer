extends Node3D
## Objetos de rua que quebram na batida: postes, semáforos, lixeiras, hidrantes, bancos, placas...
## Eles fazem parte da malha do quarteirão; city/city_objs.pack diz quais vértices são de cada um.
## Na batida o pedaço some da malha e vira um corpo solto com física própria.

# id: [velocidade que quebra (10 = 1 m/s), quanto freia um sedã, som]
const POSTE := [105.0, 0.20, "metal"]
const KIND := {
	"lamp_cobra_2": POSTE, "signal_post": POSTE,
	"hydrant_a": [80.0, 0.12, "metal"], "hydrant_b": [80.0, 0.12, "metal"], "bollard_iron": [90.0, 0.12, "metal"],
	"postbox_us": [70.0, 0.10, "metal"], "cabinet_util": [70.0, 0.10, "metal"], "phone_hood": [65.0, 0.08, "metal"], "dumpster": [70.0, 0.22, "metal"],
	"bench_slat": [60.0, 0.08, "madeira"], "planter_timber": [65.0, 0.10, "madeira"], "cable_reel": [60.0, 0.08, "madeira"],
	"newsbox_a": [45.0, 0.05, "metal"], "newsbox_c": [45.0, 0.05, "metal"], "meter_twin": [45.0, 0.04, "metal"], "sign_reg": [45.0, 0.03, "metal"], "sign_warn": [45.0, 0.03, "metal"], "sign_stop": [45.0, 0.03, "metal"],
	"bin_mesh": [35.0, 0.03, "metal"], "bin_drum": [40.0, 0.04, "metal"], "bin_wheelie": [35.0, 0.04, "plastico"], "drum_oil": [45.0, 0.06, "metal"], "gas_cylinder": [45.0, 0.04, "metal"], "bike_chained": [35.0, 0.03, "metal"],
	"tyre_stack": [35.0, 0.05, "plastico"], "ladder": [30.0, 0.02, "metal"], "pallet": [30.0, 0.03, "madeira"], "crate_wood": [30.0, 0.02, "madeira"], "crate_milk": [15.0, 0.01, "plastico"],
	"box_card": [12.0, 0.005, "plastico"], "binbag_0": [12.0, 0.01, "plastico"], "binbag_1": [12.0, 0.01, "plastico"], "a_board": [15.0, 0.01, "madeira"], "cone": [12.0, 0.005, "plastico"],
}
const LIXO := ["bin_mesh", "bin_drum", "bin_wheelie", "binbag_0", "binbag_1", "dumpster"]
const GRAV: float = 150.0
const MAX: int = 48

var objs: Dictionary = {}    # Vector3(bloco, x, z) -> objeto
var broken: Array = []
var bodies: Array = []
var jets: Array = []
var _t: float = 0.0
var _jet_mesh: QuadMesh = null

# ---------- ligação com os blocos (city.gd) ----------
## bloco carregado: registra os objetos, devolve o dono de cada sólido e esconde o que já está quebrado
func attach(k: int, ch: Dictionary, near: bool, data: Dictionary, parts: Dictionary, meshes: Dictionary) -> Array:
	var ox: float = float(ch["cx"]) * GMath.CHP; var oy: float = float(ch["cy"]) * GMath.CHP
	var L: Array = []; var kp: String = "pn" if near else "pf"
	for i in range(data["o"].size()):
		var q: Array = data["o"][i]; var key := Vector3(k, q[1], q[3]); var o: Variant = objs.get(key, null)
		if o == null:
			o = {"id": str(q[0]), "x": ox + q[1] * 10.0, "y": oy + q[3] * 10.0, "h": q[2] * 10.0, "r": float(q[4]), "ox": ox, "oy": oy, "broken": false, "sol": [], "t": 0.0, "pn": -1, "pf": -1,
				"lo": Vector3(q[5], q[6], q[7]), "hi": Vector3(q[8], q[9], q[10])}
			objs[key] = o
			if o["id"] == "lamp_cobra_2" or o["id"] == "signal_post": GState.collision.own_circle(o)
		o[kp] = i; o["ch"] = ch; L.append(o)
	ch[kp] = {"r": parts, "m": meshes, "w": data.get("w", {})}
	for o in L:
		if o["broken"]: _paint(o, kp, false)
	var R: Array = []
	for i in data["k"]: R.append(L[int(i)])
	return R

func detach(ch: Dictionary, near: bool) -> void:
	ch.erase("pn" if near else "pf")

## tira (ou devolve) os vértices do objeto na malha do quarteirão
func _paint(o: Dictionary, kp: String, on: bool) -> void:
	var c: Variant = o["ch"].get(kp, null)
	if c == null or o[kp] < 0: return
	for p in c["r"].get(o[kp], []):
		var V: PackedVector3Array = p["v"]
		if not on: V = PackedVector3Array(); V.resize(p["v"].size())
		c["m"][p["g"]].surface_update_vertex_region(0, int(p["at"]) * 12, V.to_byte_array())

# ---------- batida ----------
func hit_car(c: Dictionary, P: Dictionary) -> void:
	var v := Vector2(c["vx"], c["vy"]); var sp: float = v.length()
	if sp < 12.0: return
	var r: float = c["spec"]["wid"] * 0.5
	for cc in GState.vehicles.car_circles(c):
		for o in GState.collision.owners_near(cc[0], cc[1], r + 1.5):
			if o["broken"] or not KIND.has(o["id"]): continue
			var K: Array = KIND[o["id"]]; var to := Vector2(o["x"] - cc[0], o["y"] - cc[1]).normalized()
			var imp: float = v.dot(to)
			if imp < K[0] / sqrt(clampf(float(c["spec"]["mass"]), 0.4, 2.0)) or (P["moto"] and K[0] >= 60.0): continue
			break_obj(o, v, imp)
			var f: float = clampf(K[1] * 1.2 / float(c["spec"]["mass"]), 0.0, 0.45)
			c["vx"] *= 1.0 - f; c["vy"] *= 1.0 - f
			var lado: float = -(to.x * v.y - to.y * v.x) / sp # bateu de lado: o carro gira um pouco
			c["av"] += lado * f * 1.6
			if imp > 55.0: GState.vehicles.car_damage(c, (imp - 55.0) * 0.5 * f, null)
			if c["driver"] != null and c["driver"]["pk"] == "player": GState.G["cam"]["shake"] = maxf(GState.G["cam"]["shake"], minf(6.0, 1.0 + 24.0 * f))
			v = Vector2(c["vx"], c["vy"])

func break_obj(o: Dictionary, v: Vector2, imp: float) -> void:
	var K: Array = KIND[o["id"]]; var id: String = o["id"]
	o["broken"] = true; o["t"] = 0.0; broken.append(o)
	GState.collision.free_owner(o)
	var kp: String = "pn" if o["ch"].has("pn") and o["pn"] >= 0 else "pf"
	_spawn(o, kp, v)
	_paint(o, "pn", false); _paint(o, "pf", false)
	GState.audio.sfx(K[2], o["x"], o["y"], clampf(imp / 160.0, 0.35, 1.0))
	if K[2] == "metal": GState.sparks(o["x"], o["y"], mini(12, 3 + int(imp / 25.0)))
	var cols: Array = ["#6b4a2b", "#8a6238", "#4d3520"] if K[2] == "madeira" else ["#8d9298", "#5c6066", "#b3b6ba"]
	if id in LIXO: cols = ["#e8e4d8", "#c9453a", "#3f7fc4", "#d8b23a", "#5a4a38"]
	for _i in range(14 if id in LIXO else 7):
		var p: Dictionary = GState.part(o["x"], o["y"], v.x * GMath.rnd(0.1, 0.6) + GMath.rnd(-50.0, 50.0), v.y * GMath.rnd(0.1, 0.6) + GMath.rnd(-50.0, 50.0), GMath.rnd(0.6, 1.4), GMath.rnd(0.8, 2.0), GMath.pick(cols), "debris")
		p["h"] = GMath.rnd(2.0, 9.0); p["vh"] = GMath.rnd(20.0, 90.0); p["grav"] = true
	if id.begins_with("hydrant"): _jet(o)
	elif id == "signal_post": _light(o, true)
	elif id == "lamp_cobra_2": _lamp(o, true)

func _light(o: Dictionary, off: bool) -> void:
	for t in GState.world.RG["tlights"]:
		if absf(t["x"] - o["x"]) < 1.0 and absf(t["y"] - o["y"]) < 1.0: t["off"] = off

func _lamp(o: Dictionary, off: bool) -> void:
	for l in GState.renderer.lamps:
		if absf(l["px"] - o["x"]) < 1.0 and absf(l["py"] - o["y"]) < 1.0: l["off"] = off

func _restore(o: Dictionary) -> void:
	o["broken"] = false; _paint(o, "pn", true); _paint(o, "pf", true)
	if o["id"] == "signal_post": _light(o, false)
	elif o["id"] == "lamp_cobra_2": _lamp(o, false)
	GState.collision.give_owner(o)

func clear() -> void:
	for o in broken: _restore(o)
	broken.clear()
	for b in bodies: b["node"].queue_free()
	bodies.clear()
	for j in jets: j["node"].queue_free()
	jets.clear()

# ---------- pedaços soltos ----------
func _spawn(o: Dictionary, kp: String, v: Vector2) -> void:
	var c: Variant = o["ch"].get(kp, null)
	if c == null: return
	var parts: Array = c["r"].get(o[kp], []).filter(func(p): return p["g"] != "ad" and p["g"] != "gl")
	if parts.is_empty(): return
	# objetos de madeira e empilhados se desmontam: cada pedaço é [medida, [[trecho, índice, quantos]...]]
	var groups: Array = [[[o["lo"], o["hi"]], parts]]; var W: Variant = c["w"].get(str(o[kp]), null)
	if W != null:
		groups.clear(); var by := {}
		for p in parts: by["%s/%d" % [p["g"], p["at"]]] = p
		for w in W:
			var L := {}
			for q in w[1]:
				if not L.has(q[0]): L[q[0]] = by[q[0]].duplicate(); L[q[0]]["i"] = PackedInt32Array()
				var I: PackedInt32Array = L[q[0]]["i"]; I.append_array(by[q[0]]["i"].slice(int(q[1]), int(q[1]) + int(q[2]))); L[q[0]]["i"] = I
			groups.append([[Vector3(w[0][0], w[0][1], w[0][2]), Vector3(w[0][3], w[0][4], w[0][5])], L.values()])
	var ry := Basis(Vector3.UP, o["r"]); var dir := Vector3(v.x, 0.0, v.y); var sp: float = dir.length(); dir /= maxf(sp, 1.0)
	for gr in groups:
		var lo: Vector3 = gr[0][0]; var hi: Vector3 = gr[0][1]; var g: Array = gr[1]
		var mid: Vector3 = ry * ((lo + hi) * 0.5); var com := Vector3(o["x"], o["h"], o["y"]) + mid * 10.0
		var he: Vector3 = ((hi - lo) * 5.0).max(Vector3.ONE * 0.3)
		var node := Node3D.new(); add_child(node); node.scale = Vector3.ONE * 10.0; node.position = com
		var off := Vector3(o["ox"], 0.0, o["oy"]) * 0.1 - com * 0.1
		for p in g:
			var A: Array = []; A.resize(Mesh.ARRAY_MAX)
			A[Mesh.ARRAY_VERTEX] = p["v"]; A[Mesh.ARRAY_INDEX] = p["i"]; A[Mesh.ARRAY_CUSTOM0] = p["a"]; A[Mesh.ARRAY_CUSTOM1] = p["c"]
			if p.has("u"): A[Mesh.ARRAY_TEX_UV] = p["u"]
			var am := ArrayMesh.new(); am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, A, [], {}, (Mesh.ARRAY_CUSTOM_RGBA8_UNORM << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT) | (Mesh.ARRAY_CUSTOM_RGBA8_UNORM << Mesh.ARRAY_FORMAT_CUSTOM1_SHIFT))
			var mi := MeshInstance3D.new(); mi.mesh = am; mi.position = off; mi.gi_mode = GeometryInstance3D.GI_MODE_DISABLED
			mi.material_override = GState.renderer.city.mats["folha_solta" if p["g"] == "lf" else "solto"]; node.add_child(mi)
		var alto: bool = he.y > 20.0
		var I := Vector3(he.y * he.y + he.z * he.z, he.x * he.x + he.z * he.z, he.x * he.x + he.y * he.y) / 3.0
		var k: float = GMath.rnd(0.42, 0.55) if alto else GMath.rnd(0.6, 0.85)
		var b := {"node": node, "p": com, "b": Basis.IDENTITY, "ry": ry, "he": he, "I": I.max(Vector3.ONE * 0.2), "o": o, "t": 0.0, "still": 0.0, "on": true,
			"v": dir * sp * k + Vector3(0.0, sp * (0.06 if alto else GMath.rnd(0.15, 0.32)), 0.0) + Vector3(GMath.rnd(-1.0, 1.0), 0.0, GMath.rnd(-1.0, 1.0)) * sp * (0.02 if alto else 0.12),
			# tomba para a frente, na direção da batida
			"w": Vector3.UP.cross(dir) * (GMath.rnd(1.0, 1.5) if alto else sp * GMath.rnd(0.02, 0.05)) + Vector3(0.0, GMath.rnd(-1.0, 1.0) * (0.3 if alto else 3.0), 0.0)}
		bodies.append(b)
	while bodies.size() > MAX: bodies.pop_front()["node"].queue_free()

func update(dt: float) -> void:
	_t -= dt
	if _t <= 0.0:
		_t = 1.0; var cx: float = GState.renderer.CAM["px"]; var cy: float = GState.renderer.CAM["pz"]
		for i in range(bodies.size() - 1, -1, -1):
			var b: Dictionary = bodies[i]
			if GMath.dist(b["p"].x, b["p"].z, cx, cy) > 900.0 and not GState.renderer.in_view(b["p"].x, b["p"].z, 60.0): b["node"].queue_free(); bodies.remove_at(i)
		for i in range(broken.size() - 1, -1, -1): # longe e fora da vista: a prefeitura conserta
			var o: Dictionary = broken[i]; o["t"] += 1.0
			if o["t"] > 30.0 and GMath.dist(o["x"], o["y"], cx, cy) > 1300.0 and not GState.renderer.in_view(o["x"], o["y"], 60.0): _restore(o); broken.remove_at(i)
	var h: float = minf(dt, 0.05); var n: int = maxi(1, int(ceil(h * 60.0)))
	for b in bodies:
		if not b["on"]: _kick(b)
		if not b["on"]: continue
		for _i in n: _step(b, h / n)
		b["node"].transform = Transform3D(b["b"].scaled(Vector3.ONE * 10.0), b["p"])
	for i in range(jets.size() - 1, -1, -1):
		var j: Dictionary = jets[i]; j["t"] -= dt; j["s"] -= dt
		if j["t"] > 0.0 and j["s"] <= 0.0: j["s"] = 0.9; GState.audio.sfx("agua", j["x"], j["y"], 0.5)
		if j["t"] <= 0.0: j["node"].emitting = false
		if j["t"] < -3.0: j["node"].queue_free(); jets.remove_at(i)

## carro passando por cima do que já caiu: chuta as peças pequenas
func _kick(b: Dictionary) -> void:
	if b["he"].length() > 16.0: return
	for c in GState.G["cars"]:
		if c["speed"] < 25.0 or GMath.dist2(c["x"], c["y"], b["p"].x, b["p"].z) > 1600.0: continue
		for cc in GState.vehicles.car_circles(c):
			if GMath.dist(cc[0], cc[1], b["p"].x, b["p"].z) < c["spec"]["wid"] * 0.5 + 2.0:
				b["v"] = Vector3(c["vx"], c["speed"] * 0.15, c["vy"]) * GMath.rnd(0.7, 1.0); b["w"] = Vector3(GMath.rnd(-5.0, 5.0), GMath.rnd(-4.0, 4.0), GMath.rnd(-5.0, 5.0)); b["on"] = true; b["still"] = 0.0; b["t"] = 0.0; return

func _step(b: Dictionary, h: float) -> void:
	b["t"] += h; b["v"].y -= GRAV * h
	b["p"] += b["v"] * h
	var w: Vector3 = b["w"]; var a: float = w.length()
	if a > 12.0: w *= 12.0 / a; a = 12.0; b["w"] = w
	if a > 1e-4: b["b"] = (Basis(w / a, a * h) * b["b"]).orthonormalized()
	var E: Basis = b["b"] * b["ry"]; var he: Vector3 = b["he"]; var W: Variant = GState.world; var p: Vector3 = b["p"]
	var g0: float = W.surf_h(p.x, p.z); var big: bool = he.length() > 15.0; var pen: float = 0.0; var nc: int = 0
	for i in 8:
		var r: Vector3 = E * Vector3(he.x if i & 1 else -he.x, he.y if i & 2 else -he.y, he.z if i & 4 else -he.z)
		var y: float = p.y + r.y; var g: float = W.surf_h(p.x + r.x, p.z + r.z) if big and y < g0 + 12.0 else g0
		if y > g + 0.05: continue
		nc += 1; pen = maxf(pen, g - y)
		var u: Vector3 = b["v"] + b["w"].cross(r); var N := Vector3.UP
		if u.y < 0.0:
			var j: float = -(1.0 + (0.25 if u.y < -25.0 else 0.0)) * u.y / _k(b, E, r, N)
			b["v"] += N * j; b["w"] += _inv(b, E, r.cross(N * j))
			u = b["v"] + b["w"].cross(r); var T := Vector3(u.x, 0.0, u.z); var s: float = T.length()
			if s > 0.05:
				T /= s; var f: float = minf(s / _k(b, E, r, T), 0.55 * j + 0.4)
				b["v"] -= T * f; b["w"] -= _inv(b, E, r.cross(T * f))
	b["p"].y += pen * 0.6
	var q: Vector2 = GState.collision.circle_push(p.x, p.z, clampf(minf(he.x, he.z), 1.5, 5.0), true, 2)
	if q != Vector2.ZERO:
		b["p"].x += q.x; b["p"].z += q.y; var N := Vector3(q.x, 0.0, q.y).normalized(); var vn: float = b["v"].dot(N)
		if vn < 0.0: b["v"] -= N * vn * 1.3
	if nc > 0: b["w"] *= exp(-1.6 * h); b["v"] *= exp(-1.6 * h)
	b["still"] = b["still"] + h if nc >= 2 and b["v"].length() < 6.0 and b["w"].length() < 1.6 else 0.0
	if b["still"] > 0.35 or b["t"] > 9.0: b["on"] = false; b["v"] = Vector3.ZERO; b["w"] = Vector3.ZERO

func _inv(b: Dictionary, E: Basis, t: Vector3) -> Vector3:
	return E * ((t * E) / b["I"]) # t * E = E transposta vezes t

func _k(b: Dictionary, E: Basis, r: Vector3, n: Vector3) -> float:
	return 1.0 + _inv(b, E, r.cross(n)).cross(r).dot(n)

# ---------- hidrante ----------
func _jet(o: Dictionary) -> void:
	if _jet_mesh == null:
		_jet_mesh = QuadMesh.new(); _jet_mesh.size = Vector2(1.9, 2.4)
		var m := StandardMaterial3D.new(); m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; m.billboard_mode = BaseMaterial3D.BILLBOARD_PARTICLES; m.vertex_color_use_as_albedo = true; m.roughness = 0.2
		var gr := Gradient.new(); gr.set_color(0, Color.WHITE); gr.set_color(1, Color(1.0, 1.0, 1.0, 0.0))
		var gt := GradientTexture2D.new(); gt.gradient = gr; gt.fill = GradientTexture2D.FILL_RADIAL; gt.fill_from = Vector2(0.5, 0.5); gt.fill_to = Vector2(0.5, 0.0); gt.width = 32; gt.height = 32
		m.albedo_texture = gt; _jet_mesh.material = m
	var c := CPUParticles3D.new(); c.mesh = _jet_mesh; c.amount = 360; c.lifetime = 1.4; c.preprocess = 1.4; c.direction = Vector3.UP; c.spread = 6.0; c.gravity = Vector3(0.0, -GRAV, 0.0)
	c.initial_velocity_min = 85.0; c.initial_velocity_max = 112.0; c.scale_amount_min = 0.6; c.scale_amount_max = 1.7; c.color = Color(0.8, 0.9, 1.0, 0.42); c.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	c.position = Vector3(o["x"], o["h"] + 1.0, o["y"]); add_child(c); jets.append({"node": c, "t": 18.0, "s": 0.0, "x": o["x"], "y": o["y"]})
