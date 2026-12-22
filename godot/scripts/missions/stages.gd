class_name MiradorStages
extends RefCounted
## Etapas reutilizáveis de missões (stGo, stCar, stDrive, stKill, stDestroy, stWreck,
## stLose, stCollect, stHold, stTail, stEscort, stPickup, stBoss, stPlant, stPhoto,
## stChaseFoot, stTalk, stWait, stVisit, stSteal, stRace).

static func st_go(k: Variant, o: Dictionary = {}) -> Dictionary:
	var rad: float = float(o.get("r", 40.0))
	var col: String = str(o.get("color", "#ffd23f"))
	return {
		"text": str(o.get("text", "Vá até <b>" + MiradorCast.place_name(k) + "</b>")),
		"start": func(M: Dictionary):
			M["target"] = MiradorCast.tgt_at(k, rad, col)
			if o.has("say"): GState.ui.say(o["say"][0], o["say"][1])
			if o.has("wanted"): GState.combat.set_min_wanted(int(o["wanted"])),
		"update": func(M: Dictionary, _dt: float):
			if o.get("inCar", false) and GState.G["player"]["car"] == null: return false
			if o.get("noWanted", false) and GState.G["wanted"] > 0: M["target"] = null; return false
			M["target"] = MiradorCast.tgt_at(k, rad, col)
			return MiradorCast.near(M["target"], rad + 8.0),
	}

static func st_car(type_name: String, o: Dictionary = {}) -> Dictionary:
	var v: String = str(o.get("as", "car"))
	return {
		"text": str(o.get("text", "Entre no <b>" + str(o.get("name", "carro")) + "</b>")),
		"start": func(M: Dictionary):
			var at: Dictionary = MiradorCast.place_xy(o["at"]) if o.has("at") else MiradorCast.focus_ent()
			var s: Dictionary = MiradorCast.lane_near(at["x"], at["y"], float(o.get("min", 60.0)))
			var opts: Dictionary = {}
			if o.has("color"): opts["color"] = o["color"]
			if o.has("stripe"): opts["stripe"] = o["stripe"]
			if o.has("hp"): opts["hp"] = o["hp"]
			var c: Dictionary = MiradorCast.m_car(M, type_name, s["x"], s["y"], s["a"], opts)
			c["blipColor"] = "#4aa3ff"; M["vars"][v] = c; M["blips"] = [c]
			if o.has("say"): GState.ui.say(o["say"][0], o["say"][1]),
		"update": func(M: Dictionary, _dt: float):
			var c: Dictionary = M["vars"][v]
			if c["dead"] or c["burn"] > 0.0: return "O veículo foi destruído"
			M["target"] = {"x": c["x"], "y": c["y"], "r": 30.0, "color": "#4aa3ff"}
			if GState.G["player"]["car"] == c:
				M["blips"] = []; return true
			return false,
	}

static func st_drive(k: Variant, o: Dictionary = {}) -> Dictionary:
	var v: Variant = o["car"] if o.has("car") else "car"
	var rad: float = float(o.get("r", 44.0))
	var col: String = str(o.get("color", "#ffd23f"))
	return {
		"text": func(M: Dictionary) -> String:
			var c: Variant = M["vars"].get(v, null) if v != null else null
			if c != null and GState.G["player"]["car"] != c: return "Volte para o <b>" + str(o.get("name", "carro")) + "</b>!"
			if o.get("noWanted", false) and GState.G["wanted"] > 0: return "<b>Despiste a polícia</b> primeiro!"
			return str(o.get("text", "Leve até <b>" + MiradorCast.place_name(k) + "</b>")),
		"start": func(M: Dictionary):
			if o.has("timer"): M["timer"] = float(o["timer"])
			M["blips"] = []
			if o.has("say"): GState.ui.say(o["say"][0], o["say"][1])
			if o.has("wanted"): GState.combat.set_min_wanted(int(o["wanted"])),
		"update": func(M: Dictionary, _dt: float):
			var c: Variant = M["vars"].get(v, null) if v != null else null
			if c != null:
				if c["dead"] or c["burn"] > 0.0: return str(o.get("failDead", "O veículo foi destruído"))
				var min_hp: float = float(o.get("minHp", 0.0))
				if min_hp > 0.0 and c["hp"] < c["maxHp"] * min_hp: return str(o.get("failHp", "A carga foi danificada demais"))
				if GState.G["player"]["car"] != c:
					M["target"] = {"x": c["x"], "y": c["y"], "r": 30.0, "color": "#4aa3ff"}; return false
				if min_hp > 0.0:
					M["counter"] = str(o.get("hpLabel", "Carga")) + ": " + str(maxi(0, int(round((c["hp"] / c["maxHp"] - min_hp) / (1.0 - min_hp) * 100.0)))) + "%"
			elif o.get("inCar", false) and GState.G["player"]["car"] == null:
				M["target"] = null; return false
			if o.get("noWanted", false) and GState.G["wanted"] > 0:
				M["target"] = null; return false
			M["target"] = MiradorCast.tgt_at(k, rad, col)
			return MiradorCast.near(M["target"], rad + 8.0),
	}

static func st_kill(o: Dictionary) -> Dictionary:
	var total: int = int(o["n"])
	var fac: String = str(o.get("fac", "carcara"))
	return {
		"text": func(M: Dictionary) -> String:
			var k: int = mini(int(M["kills"]) - int(M["vars"].get("k0", 0)), total)
			return str(o.get("text", "Elimine os <b>inimigos</b>")) + " (" + str(k) + "/" + str(total) + ")",
		"start": func(M: Dictionary):
			M["vars"]["k0"] = int(M["kills"]); M["vars"]["sp"] = 0; M["vars"]["t"] = 0.0
			if o.has("say"): GState.ui.say(o["say"][0], o["say"][1])
			var first: int = mini(total, int(o.get("first", mini(total, 6))))
			var opts: Dictionary = {"guard": bool(o.get("guard", false))}
			if o.has("weapons"): opts["weapons"] = o["weapons"]
			for _i in range(first):
				var s: Dictionary = MiradorCast.spot(o["at"], float(o.get("r0", 120.0)), float(o.get("r1", 360.0)))
				MiradorCast.fac_guy(M, s["x"], s["y"], fac, opts)
			M["vars"]["sp"] = first
			if o.has("car"):
				var P: Dictionary = MiradorCast.place_xy(o["at"])
				var s: Dictionary = MiradorCast.lane_near(P["x"], P["y"], 700.0)
				var c: Dictionary = MiradorCast.m_driven(M, str(o["car"]), s, {"hostile": true, "weapon": "smg", "crew": 2, "color": "#1a1a1a"})
				c["ai"] = {"mode": "goto", "tx": P["x"], "ty": P["y"], "stop": 110.0, "speed": 300.0, "onArrive": func(car: Dictionary):
					var dr: Variant = GState.vehicles.bail_out(car, false)
					if dr != null: dr["state"] = "attack"; dr["hostile"] = true
					for _j in range(int(car["crew"])):
						MiradorCast.fac_guy(M, car["x"] + GMath.rnd(-14.0, 14.0), car["y"] + GMath.rnd(-14.0, 14.0), fac)
					car["crew"] = 0}
				M["vars"]["sp"] += 3
			M["blips"] = MiradorCast.m_alive(M),
		"update": func(M: Dictionary, dt: float):
			M["vars"]["t"] += dt
			var k: int = int(M["kills"]) - int(M["vars"]["k0"])
			var alive: int = MiradorCast.m_alive(M).size()
			var opts: Dictionary = {}
			if o.has("weapons"): opts["weapons"] = o["weapons"]
			if int(M["vars"]["sp"]) < total and (alive < 3 or M["vars"]["t"] > float(o.get("waveT", 22.0))):
				M["vars"]["t"] = 0.0
				var nw: int = mini(total - int(M["vars"]["sp"]), int(o.get("wave", 4)))
				for _i in range(nw):
					var s: Dictionary = MiradorCast.spot(o["at"], float(o.get("r0", 220.0)), float(o.get("r1", 420.0)))
					MiradorCast.fac_guy(M, s["x"], s["y"], fac, opts)
				M["vars"]["sp"] += nw
			if alive == 0 and int(M["vars"]["sp"]) >= total and k < total:
				for _i in range(total - k):
					var s: Dictionary = MiradorCast.spot(o["at"], float(o.get("r0", 200.0)), float(o.get("r1", 400.0)))
					MiradorCast.fac_guy(M, s["x"], s["y"], fac, opts)
			M["blips"] = MiradorCast.m_alive(M)
			if o.get("noTarget", false): M["target"] = null
			else:
				var P: Dictionary = MiradorCast.place_xy(o["at"])
				M["target"] = {"x": P["x"], "y": P["y"], "r": 60.0, "color": "#ff3b3b", "noRing": true}
			return k >= total,
	}

static func st_destroy(o: Dictionary) -> Dictionary:
	var v: String = str(o.get("as", "tgt"))
	return {
		"text": func(M: Dictionary) -> String:
			var c: Variant = M["vars"].get(v, null)
			if c != null and c.get("fleeing", false):
				return str(o.get("text2", "Destrua o <b>" + str(o.get("name", "carro")) + "</b>!"))
			return str(o.get("text", "Encontre o <b>" + str(o.get("name", "carro")) + "</b>")),
		"start": func(M: Dictionary):
			var C: Dictionary = GState.world.RG["center"]
			var at: Dictionary = MiradorCast.place_xy(o["at"]) if o.has("at") else {"x": C["x"] + GMath.rnd(-2500.0, 2500.0), "y": C["y"] + GMath.rnd(-2500.0, 2500.0)}
			var s: Dictionary = MiradorCast.lane_near(at["x"], at["y"], float(o.get("min", 500.0)))
			var c: Dictionary = MiradorCast.m_driven(M, str(o.get("type", "hilux")), s, {
				"hostile": true, "weapon": str(o.get("weapon", "pistol")),
				"color": str(o.get("color", "#151515")), "stripe": o.get("stripe", null),
				"hp": float(o.get("hp", 420.0)), "crew": int(o.get("crew", 0)),
			})
			GState.traffic.set_traffic(c, s["ei"], s["fw"], s["k"])
			c["ai"]["mode"] = "cruise"; c["ai"]["cruise"] = float(o.get("cruise", 170.0))
			M["vars"][v] = c; M["vars"]["far"] = 0.0; c["blipColor"] = "#ff3b3b"; M["blips"] = [c]
			if o.has("say"): GState.ui.say(o["say"][0], o["say"][1]),
		"update": func(M: Dictionary, dt: float):
			var c: Dictionary = M["vars"][v]
			M["target"] = {"x": c["x"], "y": c["y"], "r": 30.0, "color": "#ff3b3b"}
			if c["dead"] or c["burn"] > 0.0: return true
			var f: Dictionary = MiradorCast.focus_ent()
			var d: float = GMath.dist(f["x"], f["y"], c["x"], c["y"])
			if not c.get("fleeing", false) and d < float(o.get("spotR", 420.0)):
				c["fleeing"] = true; c["ai"]["flee"] = true; c["ai"]["mode"] = "flee"
				if o.has("fleeSay"): GState.ui.say(o["fleeSay"][0], o["fleeSay"][1])
			if c.get("fleeing", false):
				M["counter"] = str(o.get("label", "Alvo")) + ": " + str(maxi(0, int(round(c["hp"] / c["maxHp"] * 100.0)))) + "%"
				if d > float(o.get("escR", 1600.0)):
					M["vars"]["far"] += dt
					if M["vars"]["far"] > 8.0: return str(o.get("failEsc", "O alvo escapou"))
				else:
					M["vars"]["far"] = 0.0
			return false,
	}

static func st_wreck(o: Dictionary) -> Dictionary:
	var n: int = int(o["n"])
	return {
		"text": func(M: Dictionary) -> String:
			var dead_c: int = 0
			for c in M["vars"].get("wk", []):
				if c["dead"] or c["burn"] > 0.0: dead_c += 1
			return str(o.get("text", "Destrua os <b>" + str(o.get("name", "veículos")) + "</b>")) + " (" + str(dead_c) + "/" + str(n) + ")",
		"start": func(M: Dictionary):
			var wk: Array = []; var P: Dictionary = MiradorCast.place_xy(o["at"])
			for _i in range(n):
				var s: Dictionary = MiradorCast.lane_near(P["x"] + GMath.rnd(-200.0, 200.0), P["y"] + GMath.rnd(-200.0, 200.0), 20.0)
				var c: Dictionary = MiradorCast.m_car(M, str(o.get("type", "van")), s["x"], s["y"], s["a"], {"color": str(o.get("color", "#eeeeee")), "hp": float(o.get("hp", 200.0))})
				c["parked"] = true; c["blipColor"] = "#ff3b3b"; wk.append(c)
			M["vars"]["wk"] = wk
			for _i in range(int(o.get("guards", 0))):
				var s: Dictionary = MiradorCast.spot(o["at"], 60.0, 260.0)
				MiradorCast.fac_guy(M, s["x"], s["y"], str(o.get("fac", "carcara")), {"guard": true})
			M["blips"] = wk.duplicate()
			if o.has("say"): GState.ui.say(o["say"][0], o["say"][1]),
		"update": func(M: Dictionary, _dt: float):
			var bl: Array = []; var first_c: Variant = null; var all_dead: bool = true
			for c in M["vars"]["wk"]:
				if not (c["dead"] or c["burn"] > 0.0):
					bl.append(c); all_dead = false
					if first_c == null: first_c = c
			bl.append_array(MiradorCast.m_alive(M))
			M["blips"] = bl
			M["target"] = {"x": first_c["x"], "y": first_c["y"], "r": 30.0, "color": "#ff3b3b"} if first_c != null else null
			return all_dead,
	}

static func st_lose(level: int, o: Dictionary = {}) -> Dictionary:
	return {
		"text": str(o.get("text", "<b>Despiste a polícia</b>")),
		"start": func(M: Dictionary):
			GState.combat.set_min_wanted(level); M["target"] = null; M["blips"] = []
			if o.has("say"): GState.ui.say(o["say"][0], o["say"][1]),
		"update": func(_M: Dictionary, _dt: float): return GState.G["wanted"] == 0,
	}

static func st_collect(o: Dictionary) -> Dictionary:
	var n: int = int(o["n"])
	return {
		"text": func(M: Dictionary) -> String:
			return str(o.get("text", "Recolha as <b>caixas</b>")) + " (" + str(int(M["vars"].get("cn", 0))) + "/" + str(int(M["vars"].get("need", n))) + ")",
		"start": func(M: Dictionary):
			M["vars"]["cn"] = 0; M["vars"]["pk"] = []
			if o.has("timer"): M["timer"] = float(o["timer"])
			var P: Dictionary = MiradorCast.place_xy(o["at"])
			var spots: Array = []
			var gap: float = float(o.get("gap", 350.0))
			for _k in range(500):
				if spots.size() >= n: break
				var sp: Dictionary = MiradorCast.walk_spot(P["x"], P["y"], float(o.get("r0", 200.0)), float(o.get("r1", 1400.0)), [GMath.TS, GMath.TPL, GMath.TSA, GMath.TG, GMath.TP])
				var too_close: bool = false
				for q in spots:
					if GMath.dist(q["x"], q["y"], sp["x"], sp["y"]) < gap: too_close = true; break
				if too_close: continue
				spots.append(sp)
			for s in spots:
				var item_lbl: String = str(o.get("item", "Caixa!"))
				var k: Dictionary = GState.combat.add_pickup("package", s["x"], s["y"], {"static": true, "onTake": func(_pk):
					M["vars"]["cn"] += 1; GState.float_text(s["x"], s["y"], item_lbl, "#ffd23f")})
				k["blipColor"] = "#ffd23f"; M["vars"]["pk"].append(k)
			M["vars"]["need"] = spots.size()
			for _i in range(int(o.get("guards", 0))):
				var s: Dictionary = MiradorCast.spot(o["at"], 100.0, 500.0)
				MiradorCast.fac_guy(M, s["x"], s["y"], str(o.get("fac", "carcara")), {"guard": true})
			if o.has("say"): GState.ui.say(o["say"][0], o["say"][1]),
		"update": func(M: Dictionary, _dt: float):
			var bl: Array = []; var b: Variant = null; var bd: float = 1e9
			var f: Dictionary = MiradorCast.focus_ent()
			for k in M["vars"]["pk"]:
				if GState.G["pickups"].has(k):
					bl.append(k)
					var d: float = GMath.dist(f["x"], f["y"], k["x"], k["y"])
					if d < bd: bd = d; b = k
			for p in MiradorCast.m_alive(M):
				if p["state"] == "attack": bl.append(p)
			M["blips"] = bl
			M["target"] = {"x": b["x"], "y": b["y"], "r": 18.0, "color": "#ffd23f", "noRing": true} if b != null else null
			return int(M["vars"]["cn"]) >= int(M["vars"]["need"]),
	}

static func st_hold(o: Dictionary) -> Dictionary:
	var secs: float = float(o["secs"])
	var rad: float = float(o.get("r", 90.0))
	return {
		"text": func(M: Dictionary) -> String:
			if M["vars"].get("inside", false): return str(o.get("text", "<b>Segure a posição!</b>"))
			return str(o.get("textOut", "Volte para a <b>área marcada</b>!")),
		"start": func(M: Dictionary):
			M["progress"] = 0.0; M["vars"]["t"] = 99.0; M["vars"]["wv"] = 0; M["vars"]["inside"] = false
			if o.has("wanted"): GState.combat.set_min_wanted(int(o["wanted"]))
			if o.has("say"): GState.ui.say(o["say"][0], o["say"][1]),
		"update": func(M: Dictionary, dt: float):
			var P: Dictionary = MiradorCast.place_xy(o["at"])
			var pl: Dictionary = GState.G["player"]
			var f: Dictionary = pl["car"] if pl["car"] != null else pl
			var inside: bool = (not o.get("foot", false) or pl["car"] == null) and GMath.dist(f["x"], f["y"], P["x"], P["y"]) < rad
			M["vars"]["inside"] = inside
			M["target"] = {"x": P["x"], "y": P["y"], "r": rad, "color": "#7dffa1"}
			if inside: M["progress"] += dt / secs
			M["vars"]["t"] += dt
			if M["vars"]["t"] > float(o.get("every", 14.0)) and int(M["vars"]["wv"]) < int(o.get("waves", 3)):
				M["vars"]["t"] = 0.0; M["vars"]["wv"] += 1
				var opts: Dictionary = {}
				if o.has("weapons"): opts["weapons"] = o["weapons"]
				for _i in range(int(o.get("n", 4))):
					var s: Dictionary = MiradorCast.spot(o["at"], 260.0, 420.0)
					MiradorCast.fac_guy(M, s["x"], s["y"], str(o.get("fac", "carcara")), opts)
			M["blips"] = MiradorCast.m_alive(M)
			return M["progress"] >= 1.0,
	}

static func st_tail(o: Dictionary) -> Dictionary:
	var v: String = str(o.get("as", "tail"))
	var min_d: float = float(o.get("minD", 0.0))
	return {
		"text": func(M: Dictionary) -> String:
			var c: Variant = M["vars"].get(v, null)
			if c == null: return ""
			var f: Dictionary = MiradorCast.focus_ent()
			if min_d > 0.0 and GMath.dist(f["x"], f["y"], c["x"], c["y"]) < min_d:
				return "<b>Muito perto!</b> Dê distância"
			return str(o.get("text", "Siga o <b>" + str(o.get("name", "carro")) + "</b> sem ser visto")),
		"start": func(M: Dictionary):
			var Pf: Dictionary = MiradorCast.place_xy(o["from"]); var Pt: Dictionary = MiradorCast.place_xy(o["to"])
			var s: Dictionary = MiradorCast.lane_near(Pf["x"], Pf["y"], float(o.get("min", 80.0)))
			var c: Dictionary = MiradorCast.m_driven(M, str(o.get("type", "hilux")), s, {"color": str(o.get("color", "#263238")), "hp": float(o.get("hp", 600.0)), "invuln": true})
			c["ai"] = {"mode": "goto", "tx": Pt["x"], "ty": Pt["y"], "stop": 70.0, "speed": float(o.get("speed", 170.0)), "onArrive": func(_car): M["vars"]["arrived"] = true}
			M["vars"][v] = c; M["vars"]["far"] = 0.0; M["vars"]["close"] = 0.0; M["vars"]["arrived"] = false
			c["blipColor"] = "#ffd23f"; M["blips"] = [c]
			if o.has("say"): GState.ui.say(o["say"][0], o["say"][1]),
		"update": func(M: Dictionary, dt: float):
			var c: Dictionary = M["vars"][v]
			if M["vars"]["arrived"]: return true
			if c["dead"] or c["burn"] > 0.0: return "O alvo foi destruído"
			M["target"] = {"x": c["x"], "y": c["y"], "r": 28.0, "color": "#ffd23f", "noRing": true}
			var f: Dictionary = MiradorCast.focus_ent()
			var d: float = GMath.dist(f["x"], f["y"], c["x"], c["y"])
			if d > float(o.get("maxD", 900.0)):
				M["vars"]["far"] += dt
				if M["vars"]["far"] > 7.0: return "Você perdeu o alvo de vista"
			else: M["vars"]["far"] = 0.0
			if min_d > 0.0 and d < min_d:
				M["vars"]["close"] += dt
				if M["vars"]["close"] > 3.0: return "Você foi visto!"
			else: M["vars"]["close"] = maxf(0.0, M["vars"]["close"] - dt)
			return M["vars"]["arrived"],
	}

static func st_escort(o: Dictionary) -> Dictionary:
	var v: String = str(o.get("as", "ally"))
	return {
		"text": func(_M: Dictionary) -> String:
			return str(o.get("text", "Proteja o <b>" + str(o.get("name", "comboio")) + "</b> até <b>" + MiradorCast.place_name(o["to"]) + "</b>")),
		"start": func(M: Dictionary):
			var Pf: Dictionary = MiradorCast.place_xy(o["from"]); var Pt: Dictionary = MiradorCast.place_xy(o["to"])
			var s: Dictionary = MiradorCast.lane_near(Pf["x"], Pf["y"], float(o.get("min", 80.0)))
			var c: Dictionary = MiradorCast.m_driven(M, str(o.get("type", "van")), s, {"pk": "npc", "color": str(o.get("color", "#eeeeee")), "hp": float(o.get("hp", 700.0)), "invuln": true})
			c["ai"] = {"mode": "goto", "tx": Pt["x"], "ty": Pt["y"], "stop": 60.0, "speed": float(o.get("speed", 190.0)), "onArrive": func(_car): M["vars"]["arrived"] = true}
			M["vars"][v] = c; M["vars"]["t"] = 0.0; M["vars"]["att"] = 0; M["vars"]["age"] = 0.0; M["vars"]["arrived"] = false
			c["blipColor"] = "#4aa3ff"; M["blips"] = [c]
			if o.has("say"): GState.ui.say(o["say"][0], o["say"][1]),
		"update": func(M: Dictionary, dt: float):
			var c: Dictionary = M["vars"][v]
			if M["vars"]["arrived"]: return true
			if c["dead"] or c["burn"] > 0.0: return "O comboio foi destruído"
			M["target"] = {"x": c["x"], "y": c["y"], "r": 30.0, "color": "#4aa3ff", "noRing": true}
			M["counter"] = str(o.get("name", "Comboio")) + ": " + str(maxi(0, int(round(c["hp"] / c["maxHp"] * 100.0)))) + "%"
			M["vars"]["age"] += dt
			var f: Dictionary = MiradorCast.focus_ent()
			if M["vars"]["age"] > 15.0 and GMath.dist(f["x"], f["y"], c["x"], c["y"]) > 1600.0:
				return "Você abandonou o comboio"
			M["vars"]["t"] += dt
			if M["vars"]["t"] > float(o.get("every", 16.0)) and int(M["vars"]["att"]) < int(o.get("attackers", 3)):
				M["vars"]["t"] = 0.0; M["vars"]["att"] += 1
				var s: Dictionary = MiradorCast.lane_near(c["x"], c["y"], 600.0)
				var a: Dictionary = MiradorCast.m_driven(M, "hilux", s, {"hostile": true, "weapon": "smg", "color": "#3e2723", "crew": 1})
				a["ai"] = {"mode": "chase"}; a["blipColor"] = "#ff3b3b"
			var bl: Array = [c]
			for e in M["ents"]:
				if e["kind"] == "car" and e != c and not e["dead"] and e["driver"] != null: bl.append(e)
			M["blips"] = bl
			return M["vars"]["arrived"],
	}

static func st_pickup(o: Dictionary) -> Dictionary:
	var v: String = str(o.get("as", "pax"))
	return {
		"text": func(_M: Dictionary) -> String:
			if GState.G["player"]["car"] != null: return "Encoste ao lado de <b>" + str(o["name"]) + "</b>"
			return "Pegue um <b>carro</b> e busque <b>" + str(o["name"]) + "</b>",
		"start": func(M: Dictionary):
			var q: Dictionary
			if o.has("ped") and M["vars"].has(o["ped"]):
				q = M["vars"][o["ped"]]
			else:
				var s: Dictionary
				if o.has("from") and M["vars"].has(o["from"]):
					var fc: Dictionary = M["vars"][o["from"]]
					s = GState.world.free_spot(fc["x"] + 34.0, fc["y"])
				else:
					s = MiradorCast.spot(o["at"], 20.0, 90.0)
				q = MiradorCast.m_ped(M, "npc", s["x"], s["y"], {
					"name": o["name"], "state": "idle", "shirt": str(o.get("shirt", "#4fc3f7")),
					"hair": o.get("hair", null), "skin": o.get("skin", null), "invuln": true,
				})
			M["vars"][v] = q; q["blipColor"] = "#7dffa1"; M["blips"] = [q]
			if o.has("say"): GState.ui.say(o["say"][0], o["say"][1]),
		"update": func(M: Dictionary, _dt: float):
			var q: Dictionary = M["vars"][v]; var pl: Dictionary = GState.G["player"]
			M["target"] = {"x": q["x"], "y": q["y"], "r": 40.0, "color": "#7dffa1"}
			if pl["car"] != null and GMath.dist(pl["car"]["x"], pl["car"]["y"], q["x"], q["y"]) < 100.0 and pl["car"]["speed"] < 80.0:
				GState.remove_ent(GState.G["peds"], q)
				M["vars"]["car"] = pl["car"]; pl["car"]["mission"] = M; M["blips"] = []
				if o.has("onBoard"): GState.ui.say(o["onBoard"][0], o["onBoard"][1])
				return true
			return false,
	}

static func st_boss(o: Dictionary) -> Dictionary:
	var fac: String = str(o.get("fac", "carcara"))
	return {
		"text": str(o.get("text", "Derrube <b>" + str(o["name"]) + "</b>")),
		"start": func(M: Dictionary):
			var weaps: Array = o.get("weapons", ["smg", "pistol", "shotgun"])
			for _i in range(int(o.get("guards", 6))):
				var s: Dictionary = MiradorCast.spot(o["at"], 60.0, 300.0)
				MiradorCast.fac_guy(M, s["x"], s["y"], fac, {"guard": true, "alertR": 460.0, "weapons": weaps})
			var s: Dictionary = MiradorCast.spot(o["at"], 10.0, 60.0)
			var b: Dictionary = MiradorCast.fac_guy(M, s["x"], s["y"], fac, {
				"guard": true, "alertR": 520.0, "name": str(o["name"]).to_upper(), "boss": true,
				"hp": float(o.get("hp", 500.0)), "armor": float(o.get("armor", 80.0)),
				"weapon": str(o.get("weapon", "shotgun")), "shirt": str(o.get("shirt", "#f5f5f5")),
			})
			b["accuracy"] = float(o.get("acc", 1.2))
			M["vars"]["boss"] = b; M["boss"] = b; b["blipColor"] = "#ff5252"; M["blips"] = MiradorCast.m_alive(M)
			if o.has("say"): GState.ui.say(o["say"][0], o["say"][1]),
		"update": func(M: Dictionary, _dt: float):
			M["blips"] = MiradorCast.m_alive(M)
			var b: Dictionary = M["vars"]["boss"]
			M["target"] = {"x": b["x"], "y": b["y"], "r": 30.0, "color": "#ff5252", "noRing": true}
			return not b["alive"],
	}

static func st_plant(o: Dictionary) -> Dictionary:
	var boom: bool = bool(o.get("boom", false))
	var verb: String = str(o.get("verb", "plante a bomba"))
	return {
		"text": func(M: Dictionary) -> String:
			if M["vars"].get("planted", false):
				return "<b>Afaste-se!</b> A bomba vai explodir" if boom else "Pronto!"
			if GState.G["player"]["car"] != null: return "Saia do carro e <b>" + verb + "</b>"
			if M["vars"].get("in", false): return str(o.get("doing", "Plantando…"))
			return str(o.get("text", "Vá até o <b>alvo</b> e " + verb)),
		"start": func(M: Dictionary):
			var P: Dictionary = M["vars"][o["car"]] if (o.has("car") and M["vars"].has(o["car"])) else MiradorCast.place_xy(o["at"])
			M["vars"]["spot"] = {"x": P["x"], "y": P["y"]}; M["progress"] = 0.0; M["vars"]["planted"] = false; M["vars"]["in"] = false
			for _i in range(int(o.get("guards", 0))):
				var s: Dictionary = MiradorCast.spot(o["at"], 80.0, 300.0)
				MiradorCast.fac_guy(M, s["x"], s["y"], str(o.get("fac", "carcara")), {"guard": true})
			if o.has("say"): GState.ui.say(o["say"][0], o["say"][1]),
		"update": func(M: Dictionary, dt: float):
			var pl: Dictionary = GState.G["player"]
			var S: Dictionary = M["vars"][o["car"]] if (o.has("car") and M["vars"].has(o["car"])) else M["vars"]["spot"]
			if not M["vars"]["planted"]:
				M["target"] = {"x": S["x"], "y": S["y"], "r": 28.0, "color": "#ff8c42"}
				M["vars"]["in"] = pl["car"] == null and GMath.dist(pl["x"], pl["y"], S["x"], S["y"]) < 34.0
				if M["vars"]["in"]: M["progress"] += dt / float(o.get("secs", 4.0))
				if M["progress"] >= 1.0:
					M["vars"]["planted"] = true; M["progress"] = null; M["vars"]["bt"] = 6.0 if boom else 0.0
					GState.audio.sfx("beep", 0.0, 0.0, 1.0)
					if not boom: return true
				return false
			M["blips"] = MiradorCast.m_alive(M)
			M["vars"]["bt"] -= dt
			M["counter"] = "Explosão em " + str(maxi(0, int(ceil(M["vars"]["bt"])))) + "s"
			if M["vars"]["bt"] <= 0.0:
				GState.vehicles.explode(S["x"], S["y"], pl, true)
				if o.has("car") and M["vars"].has(o["car"]):
					GState.vehicles.car_damage(M["vars"][o["car"]], 99999.0, pl)
				M["counter"] = null; return true
			return false,
	}

static func st_photo(o: Dictionary) -> Dictionary:
	return {
		"text": func(M: Dictionary) -> String:
			if M["vars"].get("close", false): return "<b>Muito perto!</b> Afaste-se"
			if M["vars"].get("ok", false): return str(o.get("doing", "Fotografando…"))
			return str(o.get("text", "Chegue perto (mas não demais) de <b>" + str(o["name"]) + "</b>")),
		"start": func(M: Dictionary):
			var s: Dictionary = MiradorCast.spot(o["at"], 10.0, 80.0)
			var q: Dictionary = MiradorCast.m_ped(M, "npc", s["x"], s["y"], {"name": o["name"], "state": "idle", "shirt": str(o.get("shirt", "#eeeeee")), "invuln": true})
			M["vars"]["tgt"] = q
			for _i in range(int(o.get("guards", 0))):
				var g: Dictionary = MiradorCast.spot(o["at"], 30.0, 140.0)
				var gg: Dictionary = MiradorCast.fac_guy(M, g["x"], g["y"], str(o.get("fac", "milicia")), {"guard": true, "alertR": 120.0})
				gg["hostile"] = true
			M["progress"] = 0.0; M["vars"]["cl"] = 0.0; M["vars"]["close"] = false; M["vars"]["ok"] = false
			q["blipColor"] = "#ffd23f"; M["blips"] = [q]
			if o.has("say"): GState.ui.say(o["say"][0], o["say"][1]),
		"update": func(M: Dictionary, dt: float):
			var q: Dictionary = M["vars"]["tgt"]; var f: Dictionary = MiradorCast.focus_ent()
			var d: float = GMath.dist(f["x"], f["y"], q["x"], q["y"])
			M["target"] = {"x": q["x"], "y": q["y"], "r": 24.0, "color": "#ffd23f", "noRing": true}
			M["vars"]["close"] = d < float(o.get("minD", 70.0))
			M["vars"]["ok"] = not M["vars"]["close"] and d < float(o.get("maxD", 240.0))
			if M["vars"]["close"]:
				M["vars"]["cl"] += dt
				if M["vars"]["cl"] > 2.5: return "Você foi visto!"
			else: M["vars"]["cl"] = maxf(0.0, M["vars"]["cl"] - dt * 0.5)
			if M["vars"]["ok"]: M["progress"] += dt / float(o.get("secs", 7.0))
			return M["progress"] >= 1.0,
	}

static func st_chase_foot(o: Dictionary) -> Dictionary:
	return {
		"text": func(M: Dictionary) -> String:
			if int(M["vars"].get("st", 0)) == 1: return "Alcance <b>" + str(o["name"]) + "</b> e dê uns socos"
			return "Encontre <b>" + str(o["name"]) + "</b>",
		"start": func(M: Dictionary):
			var s: Dictionary
			if o.has("from") and M["vars"].has(o["from"]):
				var fc: Dictionary = M["vars"][o["from"]]
				s = GState.world.free_spot(fc["x"] + 26.0, fc["y"])
			else:
				s = MiradorCast.spot(o["at"], 40.0, 220.0)
			var q: Dictionary = MiradorCast.m_ped(M, "npc", s["x"], s["y"], {"name": o["name"], "state": "idle", "shirt": str(o.get("shirt", "#ce93d8")), "hp": 70.0})
			q["maxDmg"] = 22.0; M["vars"]["q"] = q; M["vars"]["st"] = 0; q["blipColor"] = "#ce93d8"; M["blips"] = [q]
			q["onHurt"] = func(p: Dictionary, _src):
				if p["hp"] <= 32.0: p["state"] = "surrender"; p["invuln"] = true,
		"update": func(M: Dictionary, _dt: float):
			var q: Dictionary = M["vars"]["q"]
			if not q["alive"]: return str(o["name"]) + " precisava estar vivo!"
			M["target"] = {"x": q["x"], "y": q["y"], "r": 22.0, "color": "#ce93d8", "noRing": true}
			var f: Dictionary = MiradorCast.focus_ent(); var d: float = GMath.dist(f["x"], f["y"], q["x"], q["y"])
			if int(M["vars"]["st"]) == 0 and d < 170.0:
				M["vars"]["st"] = 1; q["state"] = "flee"; q["threat"] = GState.G["player"]; q["fleeT"] = 999.0; q["fleeSpd"] = float(o.get("spd", 80.0))
				if o.has("say"): GState.ui.say(o["say"][0], o["say"][1])
				if GState.G["player"]["car"] == null: GState.G["player"]["weapon"] = "fists"
			if q["state"] == "surrender":
				q["invuln"] = true; return true
			if int(M["vars"]["st"]) == 1 and d > 1100.0: return str(o["name"]) + " fugiu"
			return false,
	}

static func st_talk(lines: Array) -> Dictionary:
	return {
		"text": "",
		"start": func(M: Dictionary):
			M["vars"]["tk"] = false
			GState.ui.dialog(lines, func(): M["vars"]["tk"] = true),
		"update": func(M: Dictionary, _dt: float): return M["vars"]["tk"],
	}

static func st_visit(keys: Array, o: Dictionary = {}) -> Dictionary:
	return {
		"text": func(M: Dictionary) -> String:
			return str(o.get("text", "Passe nos lugares marcados")) + " (" + str(M["vars"].get("vs", []).size()) + "/" + str(keys.size()) + ")",
		"start": func(M: Dictionary): M["vars"]["vs"] = [],
		"update": func(M: Dictionary, _dt: float):
			var f: Dictionary = MiradorCast.focus_ent(); var best: Variant = null; var bd: float = 1e9
			var vs: Array = M["vars"]["vs"]
			for k in keys:
				if vs.has(k): continue
				var p: Dictionary = MiradorCast.place_xy(k); var d: float = GMath.dist(f["x"], f["y"], p["x"], p["y"])
				if d < 60.0:
					vs.append(k); GState.float_text(p["x"], p["y"], MiradorCast.place_name(k) + " ✓", "#7dffa1")
					GState.audio.sfx("beep", 0.0, 0.0, 0.7); continue
				if d < bd: bd = d; best = k
			M["target"] = MiradorCast.tgt_at(best, 44.0, str(o.get("color", "#ffd23f"))) if best != null else null
			return vs.size() >= keys.size(),
	}

static func st_steal(o: Dictionary) -> Array:
	var nm: String = str(o.get("name", "carro"))
	var drv_opts: Dictionary = {"name": nm, "hpLabel": "Estado", "noWanted": o.has("wanted"), "text": "Leve o <b>" + nm + "</b> até <b>" + MiradorCast.place_name(o["to"]) + "</b>"}
	if o.has("minHp"): drv_opts["minHp"] = o["minHp"]
	if o.has("timer"): drv_opts["timer"] = o["timer"]
	return [
		{
			"text": "Roube o <b>" + nm + "</b>",
			"start": func(M: Dictionary):
				var P: Dictionary = MiradorCast.place_xy(o["at"])
				var s: Dictionary = MiradorCast.lane_near(P["x"], P["y"], 20.0)
				var opts: Dictionary = {}
				if o.has("color"): opts["color"] = o["color"]
				if o.has("stripe"): opts["stripe"] = o["stripe"]
				if o.has("hp"): opts["hp"] = o["hp"]
				var c: Dictionary = MiradorCast.m_car(M, str(o["type"]), s["x"], s["y"], s["a"], opts)
				c["parked"] = true; M["vars"]["car"] = c; c["blipColor"] = "#4aa3ff"
				for _i in range(int(o.get("guards", 0))):
					var g: Dictionary = MiradorCast.spot(o["at"], 40.0, 220.0)
					MiradorCast.fac_guy(M, g["x"], g["y"], str(o.get("fac", "carcara")), {"guard": true})
				M["blips"] = [c]
				if o.has("say"): GState.ui.say(o["say"][0], o["say"][1]),
			"update": func(M: Dictionary, _dt: float):
				var c: Dictionary = M["vars"]["car"]
				if c["dead"] or c["burn"] > 0.0: return "O veículo foi destruído"
				M["target"] = {"x": c["x"], "y": c["y"], "r": 30.0, "color": "#4aa3ff"}
				var bl: Array = [c]; bl.append_array(MiradorCast.m_alive(M)); M["blips"] = bl
				if GState.G["player"]["car"] == c:
					if o.has("wanted"): GState.combat.set_min_wanted(int(o["wanted"]))
					return true
				return false,
		},
		st_drive(o["to"], drv_opts),
	]

static func st_race(o: Dictionary) -> Array:
	var laps: int = int(o.get("laps", 2))
	var rivals: int = int(o.get("rivals", 3))
	return [
		{
			"text": "Vá até a <b>largada</b> do racha",
			"start": func(M: Dictionary):
				var wrld: Variant = GState.world; var C: Dictionary = wrld.RG["center"]; var nodes: Array = wrld.RG["nodes"]
				var anchors: Array = []
				var n_anc: int = int(o.get("anchors", 6)); var R: float = float(o.get("R", 4200.0))
				var rn: GMath.Rng32 = GMath.make_rng(int(o.get("seed", 1)) * 977)
				for k in range(n_anc):
					var ang: float = float(k) / float(n_anc) * TAU + rn.next() * 0.6
					var rr: float = R * (0.55 + rn.next() * 0.6)
					var x: float = C["x"] + float(o.get("dx", 0.0)) + cos(ang) * rr
					var y: float = C["y"] + float(o.get("dy", 0.0)) + sin(ang) * rr * 0.75
					var best: int = -1; var bd: float = INF
					for i in range(nodes.size()):
						if not nodes[i]["main"]: continue
						var d: float = GMath.dist2(nodes[i]["x"], nodes[i]["y"], x, y)
						if d < bd: bd = d; best = i
					if best >= 0 and (anchors.is_empty() or (anchors[anchors.size() - 1] != best and anchors[0] != best)):
						anchors.append(best)
				var route: Array = []
				for k in range(anchors.size()):
					var a: Dictionary = nodes[anchors[k]]; var b: Dictionary = nodes[anchors[(k + 1) % anchors.size()]]
					var p: Variant = wrld.route_points(a["x"], a["y"], b["x"], b["y"])
					if p == null: p = [[a["x"], a["y"]], [b["x"], b["y"]]]
					if route.is_empty(): route.append_array(p)
					else: route.append_array(p.slice(1))
				var cps: Array = []; var acc: float = 0.0; var gap: float = float(o.get("gap", 520.0))
				for k in range(1, route.size()):
					acc += GMath.dist(route[k - 1][0], route[k - 1][1], route[k][0], route[k][1])
					if acc >= gap or k == route.size() - 1:
						cps.append({"x": route[k][0], "y": route[k][1]}); acc = 0.0
				M["vars"]["cps"] = cps; M["vars"]["laps"] = laps
				var s0: Variant = route[0]; var s1: Variant = route[mini(3, route.size() - 1)]
				M["vars"]["start"] = {"x": s0[0], "y": s0[1], "a": atan2(s1[1] - s0[1], s1[0] - s0[0])}
				M["target"] = {"x": s0[0], "y": s0[1], "r": 60.0, "color": "#ffd23f"},
			"update": func(M: Dictionary, _dt: float): return MiradorCast.near(M["target"], 75.0),
		},
		{
			"text": "Prepare-se…",
			"start": func(M: Dictionary):
				var G: Dictionary = GState.G; var pl: Dictionary = G["player"]; var st: Dictionary = M["vars"]["start"]
				if pl["car"] != null: GState.player_ctrl.exit_car(true)
				var cars: Array = G["cars"]
				for i in range(cars.size() - 1, -1, -1):
					var c: Dictionary = cars[i]
					if c["mission"] == null and GMath.dist(c["x"], c["y"], st["x"], st["y"]) < 420.0 and c != pl.get("lastCar", null):
						if c["driver"] != null: c["driver"]["remove"] = true
						cars.remove_at(i)
				var ca: float = cos(st["a"]); var sa: float = sin(st["a"])
				var mk: Callable = func(back: float, lat: float) -> Dictionary: return {"x": st["x"] - ca * back - sa * lat, "y": st["y"] - sa * back + ca * lat}
				var p0: Dictionary = mk.call(0.0, 14.0)
				var car: Dictionary = MiradorCast.m_car(M, str(o.get("car", "unoz")), p0["x"], p0["y"], st["a"], {"color": str(o.get("color", "#ffd23f")), "stripe": "#111111"})
				GState.player_ctrl.enter_car(car, true); M["vars"]["car"] = car
				var cols: Array = ["#d32f2f", "#7b1fa2", "#1565c0", "#2e7d32", "#f57c00"]
				var pos: Array = [[0.0, -14.0], [70.0, 14.0], [70.0, -14.0], [140.0, 14.0], [140.0, -14.0]]
				var rcars: Array = o.get("rivalCars", ["unoz", "hilux", "compacto"])
				var racers: Array = []
				for k in range(rivals):
					var q: Dictionary = mk.call(pos[k][0], pos[k][1])
					var c: Dictionary = MiradorCast.m_car(M, GMath.pick(rcars), q["x"], q["y"], st["a"], {"color": cols[k % cols.size()], "stripe": "#ffffff"})
					var d: Dictionary = MiradorCast.m_ped(M, "gang", q["x"], q["y"], {})
					d["car"] = c; c["driver"] = d
					c["ai"] = {"mode": "race", "cps": M["vars"]["cps"], "cpi": 0, "skill": float(o.get("skill", 0.9)) - float(k) * 0.025, "path": null, "repath": 0.0, "lead": 0.0}
					c["hold"] = true; c["blipColor"] = "#ff7b7b"; racers.append(c)
				M["vars"]["racers"] = racers; M["blips"] = racers
				M["vars"]["cd"] = 3.99; G["freeze"] = true; M["vars"]["last"] = 4
				GState.renderer.CAM["yaw"] = st["a"]; GState.renderer.CAM["init"] = false,
			"update": func(M: Dictionary, dt: float):
				M["vars"]["cd"] -= dt
				var s: int = int(ceil(M["vars"]["cd"]))
				if s != int(M["vars"]["last"]) and s > 0:
					M["vars"]["last"] = s; GState.ui.big_msg(str(s), "", "good", 0.8); GState.audio.sfx("beep", 0.0, 0.0, 1.0)
				if M["vars"]["cd"] <= 0.0:
					GState.G["freeze"] = false; GState.ui.big_msg("VAI!", "", "good", 1.0); GState.audio.sfx("go", 0.0, 0.0, 1.0)
					for c in M["vars"]["racers"]: c["hold"] = false
					return true
				return false,
		},
		{
			"text": func(M: Dictionary) -> String:
				var cps_n: int = maxi(1, M["vars"]["cps"].size())
				var lap: int = mini(laps, int(M["vars"].get("cpi", 0)) / cps_n + 1)
				return "Racha: Volta <b>" + str(lap) + "/" + str(laps) + "</b> · Posição <b>" + str(int(M["vars"].get("pos", rivals + 1))) + "º</b>",
			"start": func(M: Dictionary): M["vars"]["cpi"] = 0; M["vars"]["pos"] = rivals + 1,
			"update": func(M: Dictionary, _dt: float):
				var pl: Dictionary = GState.G["player"]; var car: Dictionary = M["vars"]["car"]
				var cps: Array = M["vars"]["cps"]; var n: int = cps.size(); var total: int = n * laps
				if int(M["vars"]["cpi"]) >= total: return true
				if car["dead"] or car["burn"] > 0.0: return "Seu carro foi destruído"
				if pl["car"] != car: return "Você abandonou o racha"
				var cp: Dictionary = cps[int(M["vars"]["cpi"]) % n]
				M["target"] = {"x": cp["x"], "y": cp["y"], "r": 70.0, "color": "#7dffa1" if int(M["vars"]["cpi"]) == total - 1 else "#ffd23f"}
				if GMath.dist(car["x"], car["y"], cp["x"], cp["y"]) < 90.0:
					M["vars"]["cpi"] += 1; GState.audio.sfx("beep", 0.0, 0.0, 0.8)
					if int(M["vars"]["cpi"]) >= total: return true
				var pd: float = GMath.dist(car["x"], car["y"], cp["x"], cp["y"]); var pos_i: int = 1
				for r in M["vars"]["racers"]:
					if r["ai"].get("mode", "") != "race" or r["dead"]: continue
					var rcp: Dictionary = cps[int(r["ai"]["cpi"]) % n]
					var rd: float = GMath.dist(r["x"], r["y"], rcp["x"], rcp["y"])
					r["ai"]["lead"] = float(int(r["ai"]["cpi"]) - int(M["vars"]["cpi"])) * 600.0 + (pd - rd)
					if r["ai"]["lead"] > 0.0: pos_i += 1
					if int(r["ai"]["cpi"]) >= total: return "Você perdeu o racha"
				M["vars"]["pos"] = pos_i
				return false,
		},
	]
