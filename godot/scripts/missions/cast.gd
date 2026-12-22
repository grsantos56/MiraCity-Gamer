class_name MiradorCast
extends RefCounted
## Personagens, nomes de lugares, facções e ajudantes de missões.

const CAIO: Dictionary = {"n": "Isaléo", "c": "#14b8c4", "l": "I"}
const BENE: Dictionary = {"n": "Tio Bené", "c": "#ffd23f", "l": "B"}
const BENET: Dictionary = {"n": "Tio Bené (celular)", "c": "#ffd23f", "l": "B"}
const IRA: Dictionary = {"n": "Dona Iracema", "c": "#ff8c42", "l": "I"}
const ZECA: Dictionary = {"n": "Zeca", "c": "#9ccc65", "l": "Z"}
const JUN: Dictionary = {"n": "Juninho", "c": "#ce93d8", "l": "J"}
const VAR: Dictionary = {"n": "Vargas", "c": "#ff5252", "l": "V"}
const DICA: Dictionary = {"n": "Dica", "c": "#ffffff", "l": "?"}

const LUCIA: Dictionary = {"n": "Lúcia (Rádio Sertão)", "c": "#4fc3f7", "l": "L"}
const SONIA: Dictionary = {"n": "Delegada Sônia", "c": "#b0bec5", "l": "S"}
const TONHO: Dictionary = {"n": "Tonho Carcará", "c": "#a1887f", "l": "T"}
const DOUTOR: Dictionary = {"n": "Dr. Abelardo Moura", "c": "#eeeeee", "l": "M"}
const DUDU: Dictionary = {"n": "Dudu Mototáxi", "c": "#ffb74d", "l": "D"}
const PIMENTA: Dictionary = {"n": "Pimenta", "c": "#ef5350", "l": "P"}
const PADRE: Dictionary = {"n": "Padre Zé", "c": "#ce93d8", "l": "Z"}
const RUCO: Dictionary = {"n": "Ruço", "c": "#ffab91", "l": "R"}
const RAIM: Dictionary = {"n": "Seu Raimundo (fita)", "c": "#fff59d", "l": "R"}
const ZECAF: Dictionary = {"n": "Zeca", "c": "#9ccc65", "l": "Z"}
const BENE2: Dictionary = {"n": "Tio Bené", "c": "#ffd23f", "l": "B"}
const IRA2: Dictionary = {"n": "Dona Iracema", "c": "#ff8c42", "l": "I"}
const JUN2: Dictionary = {"n": "Juninho", "c": "#ce93d8", "l": "J"}

const PLACE_NAMES: Dictionary = {
	"hosp": "Hospital", "pol": "Delegacia", "park": "Praça Getúlio Vargas", "market": "Mercado",
	"bank": "Banco do Sertão", "bene": "Oficina do Bené", "safe": "sua casa",
	"arsenal": "Arsenal do Pimenta", "paint": "Pintura Relâmpago", "zeca": "Oficina do Zeca",
	"iracema": "Galpão da Iracema", "vargas": "Chácara Vargas", "patio": "pátio de cargas",
	"radio": "Rádio Sertão FM", "prefeitura": "Prefeitura", "posto": "Posto Sertanejo",
	"rodoviaria": "Rodoviária", "fazenda": "Fazenda Moura", "carcara": "Casarão dos Carcarás",
	"ceramica": "Cerâmica São José", "matadouro": "Matadouro", "dudu": "Ponto do Mototáxi",
	"cemiterio": "Cemitério", "escola": "Escola Estadual", "deposito": "Depósito Moura",
	"pista": "pista de pouso",
}

const FAC: Dictionary = {
	"tubarao": {"shirt": ["#111111", "#1d1d1d", "#2b0d0d"], "cap": "#b71c1c"},
	"carcara": {"shirt": ["#6d4c41", "#8d6e63", "#5d4037", "#795548"], "cap": "#3e2723"},
	"milicia": {"shirt": ["#263238", "#37474f", "#212121"], "cap": "#111111"},
}

static func place_name(k: Variant) -> String:
	if k is Dictionary:
		return str(k.get("name", "destino"))
	return str(PLACE_NAMES.get(str(k), str(k)))

static func focus_ent() -> Dictionary:
	var pl: Dictionary = GState.G["player"]
	return pl["car"] if pl["car"] != null else pl

static func place_xy(k: Variant) -> Dictionary:
	if k is Dictionary:
		return {"x": float(k["x"]), "y": float(k["y"])}
	var p: Variant = GState.world.PLACES.get(str(k), GState.world.RG["center"])
	return {"x": float(p["x"]), "y": float(p["y"])}

static func tgt_place(k: String, r: float = 38.0, color: String = "#ffd23f") -> Dictionary:
	var p: Dictionary = GState.world.PLACES[k]
	return {"x": float(p["x"]), "y": float(p["y"]), "r": r, "color": color}

static func tgt_at(k: Variant, r: float = 38.0, color: String = "#ffd23f") -> Dictionary:
	var p: Dictionary = place_xy(k)
	return {"x": p["x"], "y": p["y"], "r": r, "color": color}

static func near(t: Dictionary, r: float = 0.0) -> bool:
	var f: Dictionary = focus_ent()
	var rad: float = r if r > 0.0 else float(t.get("r", 38.0))
	return GMath.dist(f["x"], f["y"], t["x"], t["y"]) < rad

static func lane_near(x: float, y: float, min_d: float = 0.0) -> Dictionary:
	var wrld: Variant = GState.world
	var edges: Array = wrld.RG["edges"]
	var cand: Array = []
	var r: float = 1200.0
	while r <= 20000.0 and cand.size() < 6:
		for ei in wrld.edges_near(x, y, r):
			var e: Dictionary = edges[ei]
			if not e["main"] or e["c"] > 5: continue
			var s: float = 30.0
			while s < e["len"] - 30.0:
				for fw in [true, false]:
					var L: Dictionary = GState.combat.lane_spot(e, s, fw)
					var d: float = GMath.dist(L["x"], L["y"], x, y)
					if d < min_d or d > r: continue
					cand.append([d, L])
				s += 60.0
		r *= 2.0
	cand.sort_custom(func(a, b): return a[0] < b[0])
	for item in cand:
		var L: Dictionary = item[1]
		var busy: bool = false
		for c in GState.G["cars"]:
			if GMath.dist2(c["x"], c["y"], L["x"], L["y"]) < 75.0 * 75.0:
				busy = true; break
		if not busy: return L
	return cand[0][1] if not cand.is_empty() else {"x": x, "y": y, "a": 0.0, "ei": 0, "fw": true, "k": 1}

static func walk_spot(x: float, y: float, r0: float, r1: float, tiles_ok: Variant = null) -> Dictionary:
	var wrld: Variant = GState.world
	for _k in range(60):
		var a: float = GMath.rnd(0.0, TAU); var r: float = GMath.rnd(r0, r1)
		var px: float = x + cos(a) * r; var py: float = y + sin(a) * r
		var t: int = wrld.tile_at(px, py)
		var ok: bool = tiles_ok.has(t) if tiles_ok != null else (wrld.is_walk(t) or t == GMath.TG)
		if ok:
			return {"x": (floor(px / GMath.T) + 0.5) * GMath.T, "y": (floor(py / GMath.T) + 0.5) * GMath.T}
	return {"x": x, "y": y}

static func spot(k: Variant, r0: float, r1: float, tiles_ok: Variant = null) -> Dictionary:
	var p: Dictionary = place_xy(k)
	var ok: Variant = tiles_ok if tiles_ok != null else [GMath.TS, GMath.TPL, GMath.TP, GMath.TSA, GMath.TG]
	return walk_spot(p["x"], p["y"], r0, r1, ok)

static func m_car(M: Dictionary, type_name: String, x: float, y: float, a: float, o: Dictionary = {}) -> Dictionary:
	var opts: Dictionary = o.duplicate()
	opts["mission"] = M
	var c: Dictionary = GState.make_car(type_name, x, y, a, opts)
	M["ents"].append(c)
	return c

static func m_ped(M: Dictionary, kind: String, x: float, y: float, o: Dictionary = {}) -> Dictionary:
	var opts: Dictionary = o.duplicate()
	opts["mission"] = M
	var p: Dictionary = GState.make_ped(kind, x, y, opts)
	M["ents"].append(p)
	return p

static func gang_guy(M: Dictionary, x: float, y: float, o: Dictionary = {}) -> Dictionary:
	var opts: Dictionary = {
		"hostile": true, "weapon": GMath.pick(["pistol", "pistol", "smg"]),
		"state": "attack", "shirt": GMath.pick(["#111111", "#1d1d1d", "#2b0d0d"]), "cap": "#b71c1c",
	}
	for k in o.keys(): opts[k] = o[k]
	return m_ped(M, "gang", x, y, opts)

static func fac_guy(M: Dictionary, x: float, y: float, fac: String, o: Dictionary = {}) -> Dictionary:
	var F: Dictionary = FAC.get(fac if not fac.is_empty() else "carcara", FAC["carcara"])
	var weaps: Array = o.get("weapons", ["pistol", "pistol", "smg"])
	var opts: Dictionary = {
		"hostile": true, "weapon": GMath.pick(weaps),
		"state": "guard" if o.get("guard", false) else "attack",
		"shirt": GMath.pick(F["shirt"]), "cap": F["cap"],
	}
	for k in o.keys():
		if k != "weapons" and k != "guard": opts[k] = o[k]
	var p: Dictionary = m_ped(M, "gang", x, y, opts)
	if o.get("guard", false):
		p["home"] = {"x": x, "y": y}
		p["alertR"] = float(o.get("alertR", 420.0))
	p["blipColor"] = "#ff3b3b"
	return p

static func m_alive(M: Dictionary) -> Array:
	var out: Array = []
	for p in GState.G["peds"]:
		if p["mission"] == M and p["alive"] and p["hostile"]:
			out.append(p)
	return out

static func m_driven(M: Dictionary, type_name: String, s: Dictionary, o: Dictionary = {}) -> Dictionary:
	var c: Dictionary = m_car(M, type_name, s["x"], s["y"], s["a"], {"color": o.get("color", null), "stripe": o.get("stripe", null), "hp": o.get("hp", GState.CARS[type_name]["hp"])})
	var d: Dictionary = m_ped(M, str(o.get("pk", "gang")), s["x"], s["y"], {
		"hostile": bool(o.get("hostile", false)), "weapon": o.get("weapon", null),
		"shirt": o.get("shirt", null), "name": o.get("name", null), "invuln": bool(o.get("invuln", false)),
	})
	d["car"] = c; c["driver"] = d; c["crew"] = int(o.get("crew", 0))
	return c

static func qd(id: String, o: Dictionary) -> Dictionary:
	var d: Dictionary = {"id": id, "line": "main", "req": [], "reward": 800, "intro": [], "outro": [], "stages": []}
	for k in o.keys(): d[k] = o[k]
	return d

static func flat(arr: Array) -> Array:
	var out: Array = []
	for x in arr:
		if x is Array: out.append_array(x)
		else: out.append(x)
	return out
