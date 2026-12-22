class_name MiradorCollectibles
extends RefCounted
## 100 pequis dourados e capturáveis estáticos (vida, colete e armas) espalhados por Mirador.

var SHELLS: Array = []

func gen_shells() -> void:
	var r: GMath.Rng32 = GMath.make_rng(4242)
	var wrld: Variant = GState.world
	SHELLS.clear()
	var C: Dictionary = wrld.RG["center"]
	for _k in range(120000):
		if SHELLS.size() >= 100: break
		var x: float = r.next() * wrld.WW; var y: float = r.next() * wrld.WH
		var t: int = wrld.tile_at(x, y)
		if t != GMath.TPL and t != GMath.TP and t != GMath.TSA and t != GMath.TG and t != GMath.TS: continue
		if GMath.dist(x, y, C["x"], C["y"]) > 12500.0: continue
		var open_c: int = 0
		for d in range(4):
			if not wrld.is_solid(wrld.tile_at(x + MiradorWorld.DX[d] * 24.0, y + MiradorWorld.DY[d] * 24.0)):
				open_c += 1
		if open_c < 4: continue
		var close: bool = false
		for q in SHELLS:
			if GMath.dist(q["x"], q["y"], x, y) < 800.0: close = true; break
		if close: continue
		SHELLS.append({"x": x, "y": y, "id": SHELLS.size()})

func place_shells() -> void:
	var found: Array = GState.G["shells"]
	for s in SHELLS:
		if not found.has(s["id"]):
			GState.combat.add_pickup("shell", s["x"], s["y"], {"static": true, "id": s["id"]})

func collect_shell(k: Dictionary) -> void:
	var G: Dictionary = GState.G
	if not G["shells"].has(k["id"]):
		G["shells"].append(k["id"])
	G["money"] += 250.0
	G["stats"]["shells"] = G["shells"].size()
	GState.audio.sfx("mission", 0.0, 0.0, 0.6)
	if G["shells"].size() >= SHELLS.size():
		G["money"] += 50000.0
		GState.ui.big_msg("COLECIONADOR", "Todos os 100 pequis dourados! +$50.000", "good", 3.5)
	else:
		GState.ui.toast("Pequi dourado " + str(G["shells"].size()) + "/" + str(SHELLS.size()) + " · +$250")
	GState.save_mgr.save_game()

func place_static_pickups() -> void:
	var wrld: Variant = GState.world; var P: Dictionary = wrld.PLACES
	var H: Dictionary = P["hosp"]; var Pol: Dictionary = P["pol"]; var K: Dictionary = P["park"]; var S: Dictionary = P["safe"]
	GState.combat.add_pickup("health", H["x"] + H["ny"] * 20.0, H["y"] - H["nx"] * 20.0, {"static": true, "respawn": 60.0})
	GState.combat.add_pickup("armor", Pol["x"] + Pol["ny"] * 20.0, Pol["y"] - Pol["nx"] * 20.0, {"static": true, "respawn": 90.0})
	GState.combat.add_pickup("health", K["x"], K["y"] + 20.0, {"static": true, "respawn": 60.0})
	var k2: Dictionary = MiradorCast.walk_spot(K["x"], K["y"], 30.0, 120.0, [GMath.TP, GMath.TPL, GMath.TS])
	GState.combat.add_pickup("weapon", k2["x"], k2["y"], {"static": true, "respawn": 120.0, "weapon": "pistol", "amt": 36})
	var st: Dictionary = MiradorCast.walk_spot(wrld.RG["center"]["x"] - 3000.0, wrld.RG["center"]["y"] - 1500.0, 0.0, 900.0, [GMath.TP, GMath.TPL])
	GState.combat.add_pickup("weapon", st["x"], st["y"], {"static": true, "respawn": 150.0, "weapon": "shotgun", "amt": 10})
	var port: Dictionary = MiradorCast.walk_spot(P["iracema"]["x"], P["iracema"]["y"], 300.0, 700.0, [GMath.TS, GMath.TPL, GMath.TSA])
	GState.combat.add_pickup("weapon", port["x"], port["y"], {"static": true, "respawn": 150.0, "weapon": "smg", "amt": 60})
	GState.combat.add_pickup("armor", S["x"] + S["ny"] * 30.0, S["y"] - S["nx"] * 30.0, {"static": true, "respawn": 120.0})
