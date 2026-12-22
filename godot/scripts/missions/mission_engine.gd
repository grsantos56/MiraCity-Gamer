class_name MiradorMissionEngine
extends RefCounted
## Motor de missões (81 missões: 5 atos + secundárias), gatilhos, marcadores,
## serviços (Casa, Arsenal, Pintura Relâmpago) e inventário da loja.

const ACTS: Dictionary = {1: "Ato I · Maré Alta", 2: "Ato II · O Vazio", 3: "Ato III · Terra de Ninguém", 4: "Ato IV · O Doutor", 5: "Ato V · Eleição"}
const LINES: Dictionary = {"main": "História", "dudu": "Dudu Mototáxi", "pimenta": "Arsenal do Pimenta", "zeca": "Oficina do Zeca", "bene": "Tio Bené", "padre": "Padre Zé", "fitas": "As Fitas do Seu Raimundo"}
const SERVICE: Array = [["arsenal", "A", "#7dffa1"], ["paint", "P", "#ff4fa3"], ["safe", "C", "#4aa3ff"]]

var M: Variant = null
var last_obj: String = ""
var MISSIONS: Array = []
var QUESTS: Array = []
var SHOP: Array = []

func init_missions() -> void:
	MISSIONS = MiradorAct1.build()
	QUESTS = []
	QUESTS.append_array(MISSIONS)
	QUESTS.append_array(MiradorAct2.build())
	QUESTS.append_array(MiradorAct3.build())
	QUESTS.append_array(MiradorAct4.build())
	QUESTS.append_array(MiradorAct5.build())
	QUESTS.append_array(MiradorSide.build())
	_init_shop()

func _init_shop() -> void:
	SHOP = [
		{"label": "Pistola + 48 balas", "price": 300, "act": func(): GState.combat.give_weapon("pistol", 48)},
		{"label": "Munição de pistola (36)", "price": 60, "need": "pistol", "act": func(): GState.combat.give_weapon("pistol", 36)},
		{"label": "Submetralhadora + 120", "price": 1200, "unlock": 4, "act": func(): GState.combat.give_weapon("smg", 120)},
		{"label": "Munição de SMG (90)", "price": 150, "need": "smg", "act": func(): GState.combat.give_weapon("smg", 90)},
		{"label": "Escopeta + 20", "price": 1800, "unlock": 5, "act": func(): GState.combat.give_weapon("shotgun", 20)},
		{"label": "Cartuchos (14)", "price": 160, "need": "shotgun", "act": func(): GState.combat.give_weapon("shotgun", 14)},
		{"label": "Fuzil de assalto + 90", "price": 3500, "unlock": 6, "act": func(): GState.combat.give_weapon("rifle", 90)},
		{"label": "Munição de fuzil (60)", "price": 260, "need": "rifle", "act": func(): GState.combat.give_weapon("rifle", 60)},
		{"label": "Fuzil de precisão + 10", "price": 4500, "unlock": 7, "act": func(): GState.combat.give_weapon("sniper", 10)},
		{"label": "Balas de precisão (8)", "price": 320, "need": "sniper", "act": func(): GState.combat.give_weapon("sniper", 8)},
		{"label": "Lança-foguetes + 5", "price": 6000, "unlock": 8, "act": func(): GState.combat.give_weapon("rpg", 5)},
		{"label": "Foguetes (3)", "price": 900, "need": "rpg", "act": func(): GState.combat.give_weapon("rpg", 3)},
		{"label": "Colete à prova de balas", "price": 400, "act": func(): GState.G["player"]["armor"] = 100.0},
		{"label": "Kit médico (vida cheia)", "price": 150, "act": func(): GState.G["player"]["hp"] = 100.0},
	]

func quest_avail(d: Dictionary) -> bool:
	var done: Dictionary = GState.G["done"]
	if done.has(d["id"]): return false
	for r in d.get("req", []):
		if not done.has(r): return false
	if d.has("cond") and d["cond"] is Callable and not d["cond"].call():
		return false
	return true

func quest_sub(def: Dictionary) -> String:
	var same: Array = []
	for q in QUESTS:
		if def["line"] == "main":
			if q["line"] == "main" and q.get("act", 0) == def.get("act", 0): same.append(q)
		else:
			if q["line"] == def["line"]: same.append(q)
	var k: int = same.find(def) + 1
	var head: String = str(ACTS.get(def.get("act", 1), "História")) if def["line"] == "main" else str(LINES.get(def["line"], "Missão secundária"))
	return head + " · " + str(k) + "/" + str(same.size())

func start_mission(def_or_idx: Variant) -> void:
	var def: Dictionary = QUESTS[def_or_idx] if def_or_idx is int else def_or_idx
	M = {"i": QUESTS.find(def), "def": def, "stage": -1, "st": null, "vars": {}, "ents": [], "timer": null, "counter": null, "boss": null, "progress": null, "blips": [], "target": null, "kills": 0}
	GState.G["armed"]["q_" + str(def["id"])] = false
	if def.has("setup") and def["setup"] is Callable:
		def["setup"].call(M)
	GState.ui.big_msg(str(def["title"]), quest_sub(def), "good", 2.6)
	GState.audio.sfx("start", 0.0, 0.0, 1.0)
	GState.ui.dialog(def.get("intro", []), func(): next_stage())

func next_stage() -> void:
	if M == null: return
	M["stage"] += 1
	var stages: Array = M["def"]["stages"]
	M["target"] = null; M["progress"] = null; M["counter"] = null; M["timer"] = null
	if M["stage"] >= stages.size():
		M["st"] = null; complete_mission(); return
	M["st"] = stages[M["stage"]]
	if M["st"].has("start") and M["st"]["start"] is Callable:
		M["st"]["start"].call(M)
	refresh_objective(true)

func refresh_objective(force: bool) -> void:
	if M == null or M["st"] == null: return
	var tv: Variant = M["st"].get("text", "")
	var t: String = tv.call(M) if tv is Callable else str(tv)
	if force or t != last_obj:
		last_obj = t
		GState.ui.set_objective(t)

func update_mission(dt: float) -> void:
	if M == null or M["st"] == null: return
	if M["timer"] != null:
		M["timer"] -= dt
		if M["timer"] <= 0.0:
			fail_mission("O tempo acabou"); return
	var r: Variant = M["st"]["update"].call(M, dt)
	if M == null: return
	if r is bool and r:
		next_stage()
	elif r is String:
		fail_mission(r)
	else:
		refresh_objective(false)

func complete_mission() -> void:
	var m: Dictionary = M; var def: Dictionary = m["def"]
	if def.has("job"):
		GState.jobs.job_done(m); return
	var finish: Callable = func():
		var G: Dictionary = GState.G
		G["money"] += float(def["reward"])
		G["done"][def["id"]] = 1
		var mi_cnt: int = 0
		for d in MISSIONS:
			if G["done"].has(d["id"]): mi_cnt += 1
		G["missionIdx"] = mi_cnt
		GState.ui.big_msg("MISSÃO CONCLUÍDA", "+" + GMath.fmt_money(def["reward"]) + " · " + str(def["title"]), "good", 3.8)
		GState.audio.sfx("mission", 0.0, 0.0, 1.0)
		if def.has("after") and def["after"] is Callable: def["after"].call(m)
		if def.has("actEnd"):
			GState.main.schedule_delay(4.3, func():
				GState.ui.big_msg(str(def["actEnd"]), "Novos marcadores no mapa", "good", 5.0)
				GState.audio.sfx("mission", 0.0, 0.0, 0.7))
		if def.has("unlockMsg"):
			GState.main.schedule_delay(2.0, func(): GState.ui.toast(str(def["unlockMsg"]), 4.5))
		cleanup_mission(m); M = null; GState.ui.set_objective(""); last_obj = ""; disarm_markers()
		GState.save_mgr.save_game()
	m["st"] = null; GState.ui.set_objective("")
	if def.has("outro") and not def["outro"].is_empty():
		GState.ui.dialog(def["outro"], finish)
	else:
		finish.call()

func fail_mission(reason: String) -> void:
	if M == null: return
	var m: Dictionary = M
	if m["def"].has("job"):
		GState.jobs.job_end(m, reason); return
	GState.ui.big_msg("MISSÃO FALHOU", reason, "bad", 3.6)
	GState.audio.sfx("fail", 0.0, 0.0, 0.8)
	cleanup_mission(m); M = null; GState.ui.set_objective(""); last_obj = ""
	GState.G["freeze"] = false; disarm_markers()

func disarm_markers() -> void:
	for d in QUESTS:
		GState.G["armed"]["q_" + str(d["id"])] = false

func cleanup_mission(m: Dictionary) -> void:
	for e in m["ents"]:
		e["mission"] = null
		if e["kind"] == "ped" and e["alive"]:
			if e["pk"] == "gang":
				e["state"] = "flee"; e["threat"] = GState.G["player"]; e["fleeT"] = 8.0; e["hostile"] = false
			if e["pk"] == "npc":
				e["state"] = "wander"; e["invuln"] = false
		if e["kind"] == "car" and e["driver"] != null and e["driver"]["pk"] != "player" and e["ai"].get("mode", "") != "traffic" and not e["dead"]:
			if ["race", "goto", "flee", "cruise", "chase"].has(e["ai"].get("mode", "")):
				GState.traffic.traffic_from_here(e)
		if e["kind"] == "car":
			e["hold"] = false
	var pks: Array = GState.G["pickups"]
	for i in range(pks.size() - 1, -1, -1):
		if pks[i]["type"] == "package": pks.remove_at(i)
	if m.has("cleanup") and m["cleanup"] is Callable: m["cleanup"].call()
	GState.G["freeze"] = false

func mission_markers() -> Array:
	if M != null: return []
	var out: Array = []; var used: Dictionary = {}
	var places: Dictionary = GState.world.PLACES
	for def in QUESTS:
		var at: Variant = def.get("at", null)
		if at == null or used.has(at) or not quest_avail(def): continue
		if not places.has(at): continue
		used[at] = true
		var p: Dictionary = places[at]
		out.append({"x": p["x"], "y": p["y"], "r": 34.0, "color": def["giver"]["c"], "letter": def["giver"]["l"], "mission": true, "def": def})
	return out

func active_markers() -> Array:
	var out: Array = []
	if M != null and M["target"] != null and not M["target"].get("noRing", false):
		out.append(M["target"])
	for m in mission_markers(): out.append(m)
	if GState.G["waypoint"] != null: out.append(GState.G["waypoint"])
	return out

func service_markers() -> Array:
	var out: Array = []; var places: Dictionary = GState.world.PLACES
	for item in SERVICE:
		var p: Dictionary = places[item[0]]
		out.append({"x": p["x"], "y": p["y"], "r": 26.0, "color": item[2], "letter": item[1], "key": item[0]})
	out.append_array(GState.jobs.job_markers())
	return out

func current_target() -> Variant:
	if M != null: return M["target"]
	if GState.G["waypoint"] != null: return GState.G["waypoint"]
	var f: Dictionary = MiradorCast.focus_ent()
	var best: Variant = null; var bd: float = INF
	for m in mission_markers():
		if m["def"]["line"] == "main": return m
		var d: float = GMath.dist2(f["x"], f["y"], m["x"], m["y"])
		if d < bd: bd = d; best = m
	return best

func check_triggers() -> void:
	var G: Dictionary = GState.G; var pl: Dictionary = G["player"]
	if not pl["alive"] or G["deadT"] > 0.0: return
	var f: Dictionary = MiradorCast.focus_ent()
	if M == null:
		for nm in mission_markers():
			var key: String = "q_" + str(nm["def"]["id"])
			var d: float = GMath.dist(f["x"], f["y"], nm["x"], nm["y"])
			if d > 90.0: G["armed"][key] = true
			if d < 38.0 and G["armed"].get(key, true) != false:
				if G["wanted"] > 0:
					if G["clock"] - float(G["warnT"]) > 4.0:
						G["warnT"] = G["clock"]; GState.ui.toast("Despiste a polícia antes de começar a missão")
				else:
					start_mission(nm["def"]); return
	GState.jobs.check_job_triggers(f)
	var places: Dictionary = GState.world.PLACES
	for item in SERVICE:
		var k: String = item[0]; var p: Dictionary = places[k]
		var d: float = GMath.dist(f["x"], f["y"], p["x"], p["y"])
		if d > 70.0: G["armed"][k] = true; continue
		if d < 30.0 and G["armed"].get(k, true) != false:
			G["armed"][k] = false
			if k == "arsenal":
				if pl["car"] != null: GState.ui.toast("Saia do carro para entrar no Arsenal")
				else: GState.ui.open_shop()
			elif k == "safe":
				if pl["car"] != null: GState.ui.toast("Saia do carro para entrar em casa")
				else:
					pl["hp"] = 100.0; GState.save_mgr.save_game()
					GState.ui.toast("Jogo salvo · vida restaurada")
					GState.audio.sfx("pickup", 0.0, 0.0, 1.0)
			elif k == "paint":
				if pl["car"] == null: GState.ui.toast("Traga um carro para a Pintura Relâmpago"); continue
				if G["wanted"] > 0:
					if G["money"] >= 250.0:
						G["money"] -= 250.0; GState.combat.clear_wanted()
						pl["car"]["color"] = GMath.pick(GState.CAR_COLORS); pl["car"]["hp"] = pl["car"]["maxHp"]; pl["car"]["burn"] = 0.0
						GState.ui.big_msg("CARRO NOVO", "Pintura nova, polícia despistada · -$250", "good", 2.5)
						GState.audio.sfx("cash", 0.0, 0.0, 1.0)
					else: GState.ui.toast("Pintura custa $250")
				elif pl["car"]["hp"] < pl["car"]["maxHp"]:
					if G["money"] >= 100.0:
						G["money"] -= 100.0; pl["car"]["hp"] = pl["car"]["maxHp"]; pl["car"]["burn"] = 0.0
						GState.ui.toast("Carro consertado · -$100"); GState.audio.sfx("cash", 0.0, 0.0, 1.0)
					else: GState.ui.toast("Conserto custa $100")
				else:
					pl["car"]["color"] = GMath.pick(GState.CAR_COLORS)
					GState.ui.toast("Pintura de graça, por conta da casa!")
