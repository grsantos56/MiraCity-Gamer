class_name MiradorAct1
extends RefCounted
## Ato I · Maré Alta (10 missões principais: a1_1 .. a1_10).

static func build() -> Array:
	var C: Variant = MiradorCast
	var missions: Array = [
		{
			"title": "De volta a Mirador", "giver": C.BENE, "at": null, "reward": 250,
			"intro": [
				[C.CAIO, "Mirador... seis anos longe e essa cidade continua quente."],
				[C.BENET, "Isaléo? Que bom que chegou! Os Tubarões estão apertando a oficina. Vem pra cá."],
				[C.BENET, "Pega um carro aí — ninguém vai sentir falta de um — e me encontra na oficina."],
				[C.DICA, "Arraste no lado esquerdo da tela para andar e no lado direito para girar a câmera. Chegue perto de um carro e toque em ENTRAR."],
			],
			"stages": [
				{"text": "Entre em um <b>carro</b> (chegue perto e toque em ENTRAR)", "update": func(_M: Dictionary, _dt: float): return GState.G["player"]["car"] != null},
				{
					"text": "Dirija até a <b>Oficina do Bené</b> (siga o GPS roxo no minimapa)",
					"start": func(M: Dictionary): M["target"] = C.tgt_place("bene", 40.0),
					"update": func(M: Dictionary, _dt: float): return C.near(M["target"], 48.0),
				},
			],
			"outro": [
				[C.BENE, "Olha só quem voltou! Tá a cara do seu pai."],
				[C.BENE, "O Vargas e os Tubarões querem a oficina pra lavar dinheiro. Eu não vendo."],
				[C.BENE, "Fica por aqui. Quando quiser trabalho, é só passar no marcador amarelo."],
				[C.DICA, "Toque em MAPA para ver as ruas de Mirador. Na sua CASA (C) você salva o jogo. No ARSENAL (A) compra armas."],
			],
		},
		{
			"title": "Peça Urgente", "giver": C.BENE, "at": "bene", "reward": 500,
			"intro": [
				[C.BENE, "O Zeca, lá do outro lado da cidade, precisa dessa peça pra ontem."],
				[C.BENE, "Leva a minha picape. Se arrebentar a picape, a peça vai junto. E o relógio tá correndo."],
			],
			"stages": [
				{
					"text": "Entre na <b>picape do Bené</b>",
					"start": func(M: Dictionary):
						var pb: Dictionary = GState.world.PLACES["bene"]
						var s: Dictionary = C.lane_near(pb["x"], pb["y"], 60.0)
						var c: Dictionary = C.m_car(M, "picape", s["x"], s["y"], s["a"], {"color": "#d35400"})
						M["vars"]["car"] = c; c["blipColor"] = "#4aa3ff"; M["blips"] = [c],
					"update": func(M: Dictionary, _dt: float):
						var c: Dictionary = M["vars"]["car"]
						if c["dead"] or c["burn"] > 0.0: return "A picape foi destruída"
						M["target"] = {"x": c["x"], "y": c["y"], "r": 30.0, "color": "#4aa3ff"}
						return GState.G["player"]["car"] == c,
				},
				{
					"text": func(M: Dictionary) -> String: return "Entregue a peça na <b>Oficina do Zeca</b>" if GState.G["player"]["car"] == M["vars"]["car"] else "Volte para a <b>picape</b>!",
					"start": func(M: Dictionary): M["timer"] = 130.0; M["blips"] = [],
					"update": func(M: Dictionary, _dt: float):
						var c: Dictionary = M["vars"]["car"]
						if c["dead"] or c["burn"] > 0.0: return "A picape (e a peça) foi destruída"
						if GState.G["player"]["car"] != c:
							M["target"] = {"x": c["x"], "y": c["y"], "r": 30.0, "color": "#4aa3ff"}; return false
						M["target"] = C.tgt_place("zeca", 44.0)
						return C.near(M["target"], 52.0),
				},
			],
			"outro": [
				[C.ZECA, "Na hora certa! Fala pro Bené que eu tô devendo uma."],
				[C.ZECA, "E cuidado: os Tubarões andam de olho em quem ajuda o velho."],
			],
		},
		{
			"title": "Cobrança", "giver": C.BENE, "at": "bene", "reward": 600,
			"intro": [
				[C.BENE, "O Juninho me deve três meses de conserto. Ele vive de bobeira ali pelo Mercado."],
				[C.BENE, "Não precisa machucar muito. Só… convence ele a pagar."],
				[C.DICA, "Use os PUNHOS: toque em ARMA para trocar e em ATIRAR para socar."],
			],
			"stages": [
				{
					"text": "Encontre o <b>Juninho</b> perto do Mercado",
					"start": func(M: Dictionary):
						var pm: Dictionary = GState.world.PLACES["market"]
						var sp: Dictionary = C.walk_spot(pm["x"], pm["y"], 40.0, 260.0, [GMath.TS, GMath.TPL, GMath.TP])
						var j: Dictionary = C.m_ped(M, "npc", sp["x"], sp["y"], {"name": "Juninho", "state": "idle", "shirt": "#ce93d8", "hp": 70.0})
						j["maxDmg"] = 22.0; M["vars"]["j"] = j; j["blipColor"] = "#ce93d8"; M["blips"] = [j],
					"update": func(M: Dictionary, _dt: float):
						var j: Dictionary = M["vars"]["j"]
						if not j["alive"]: return "O Juninho precisava estar vivo!"
						M["target"] = {"x": j["x"], "y": j["y"], "r": 26.0, "color": "#ce93d8"}
						var f: Dictionary = C.focus_ent()
						return GMath.dist(f["x"], f["y"], j["x"], j["y"]) < 170.0,
				},
				{
					"text": "Alcance o <b>Juninho</b> e dê uns socos nele",
					"start": func(M: Dictionary):
						var j: Dictionary = M["vars"]["j"]
						j["state"] = "flee"; j["threat"] = GState.G["player"]; j["fleeT"] = 999.0; j["fleeSpd"] = 80.0
						GState.ui.say(C.JUN, "Ih, é o sobrinho do Bené! Fui!")
						if GState.G["player"]["car"] == null: GState.G["player"]["weapon"] = "fists"
						j["onHurt"] = func(p: Dictionary, _src):
							if p["hp"] <= 32.0: p["state"] = "surrender"; p["invuln"] = true,
					"update": func(M: Dictionary, _dt: float):
						var j: Dictionary = M["vars"]["j"]
						if not j["alive"]: return "O Juninho precisava estar vivo!"
						M["target"] = {"x": j["x"], "y": j["y"], "r": 22.0, "color": "#ce93d8"}
						if j["state"] == "surrender": return true
						var f: Dictionary = C.focus_ent()
						if GMath.dist(f["x"], f["y"], j["x"], j["y"]) > 1100.0: return "O Juninho fugiu"
						return false,
				},
				{
					"text": "Pegue a <b>grana</b> do Juninho",
					"start": func(M: Dictionary):
						var j: Dictionary = M["vars"]["j"]
						GState.ui.say(C.JUN, "Tá bom, tá bom! Leva tudo, pelo amor!")
						M["vars"]["got"] = false
						var k: Dictionary = GState.combat.add_pickup("package", j["x"] + 22.0, j["y"], {"static": true, "onTake": func(_pk): M["vars"]["got"] = true})
						M["vars"]["bag"] = k; M["target"] = {"x": k["x"], "y": k["y"], "r": 20.0, "color": "#7dffa1"},
					"update": func(M: Dictionary, _dt: float): return bool(M["vars"]["got"]),
				},
				{
					"text": "Leve a grana para o <b>Bené</b>",
					"start": func(M: Dictionary):
						M["target"] = C.tgt_place("bene", 40.0)
						var j: Dictionary = M["vars"]["j"]
						j["state"] = "flee"; j["fleeT"] = 6.0; j["invuln"] = false; M["blips"] = [],
					"update": func(M: Dictionary, _dt: float): return C.near(M["target"], 48.0),
				},
			],
			"outro": [
				[C.BENE, "Ha! Sabia que você resolvia."],
				[C.BENE, "Mas tem coisa pior vindo. O Vargas mandou dizer que hoje à noite os Tubarões passam aqui."],
			],
		},
		{
			"title": "Visita Indesejada", "giver": C.BENE, "at": "bene", "reward": 800,
			"intro": [
				[C.BENE, "Eles estão chegando, Isaléo. Pega essa pistola. Era do seu pai."],
				[C.CAIO, "Fica lá dentro, tio. Deixa comigo."],
				[C.DICA, "Com uma arma na mão, ATIRAR mira sozinho no inimigo mais próximo. Mantenha o botão pressionado."],
			],
			"setup": func(_M: Dictionary):
				GState.combat.give_weapon("pistol", 72); GState.G["player"]["weapon"] = "pistol",
			"stages": [
				{
					"text": func(M: Dictionary) -> String: return "Elimine os <b>Tubarões</b> (" + str(int(M["kills"])) + "/8)",
					"start": func(M: Dictionary):
						var P: Dictionary = GState.world.PLACES["bene"]
						M["vars"]["t"] = 0.0; M["vars"]["wave"] = 1
						for k in range(5):
							var s: Dictionary = C.walk_spot(P["x"], P["y"], 320.0, 460.0)
							var g: Dictionary = C.gang_guy(M, s["x"], s["y"], {"weapon": "pistol" if k < 3 else null})
							g["blipColor"] = "#ff3b3b"
						var bl: Array = []
						for e in M["ents"]:
							if e["kind"] == "ped": bl.append(e)
						M["blips"] = bl,
					"update": func(M: Dictionary, dt: float):
						M["vars"]["t"] += dt
						if int(M["vars"]["wave"]) == 1 and (int(M["kills"]) >= 4 or M["vars"]["t"] > 30.0):
							M["vars"]["wave"] = 2
							var P: Dictionary = GState.world.PLACES["bene"]
							var s: Dictionary = C.lane_near(P["x"], P["y"], 700.0)
							var c: Dictionary = C.m_car(M, "hilux", s["x"], s["y"], s["a"], {"color": "#111111", "stripe": "#d32f2f"})
							var d: Dictionary = C.m_ped(M, "gang", s["x"], s["y"], {"hostile": true, "weapon": "smg", "shirt": "#111111", "cap": "#b71c1c"})
							d["car"] = c; c["driver"] = d; c["crew"] = 2
							c["ai"] = {"mode": "goto", "tx": P["x"], "ty": P["y"], "stop": 120.0, "speed": 330.0, "onArrive": func(car: Dictionary):
								var dr: Variant = GState.vehicles.bail_out(car, false)
								if dr != null: dr["state"] = "attack"
								for q in GState.G["peds"]:
									if q["mission"] == M and q["alive"] and q["car"] == null: q["state"] = "attack"}
							GState.ui.say(C.BENE, "Isaléo! Tem um carro preto chegando cheio de Tubarão!")
						var bl: Array = []
						for p in GState.G["peds"]:
							if p["mission"] == M and p["alive"]: bl.append(p)
						M["blips"] = bl
						return int(M["kills"]) >= 8,
				},
			],
			"outro": [
				[C.BENE, "Eles vão voltar, mas agora sabem que a oficina tem dono."],
				[C.BENE, "Vai falar com a Dona Iracema, no galpão da Rua da Serraria. Ela odeia o Vargas mais do que eu."],
				[C.DICA, "A Submetralhadora foi liberada no Arsenal (A)."],
			],
		},
		{
			"title": "Carga Quente", "giver": C.IRA, "at": "iracema", "reward": 1500,
			"intro": [
				[C.IRA, "Então você é o sobrinho do Bené. Tem cara de quem sabe dirigir."],
				[C.IRA, "Cinco caixas minhas ficaram espalhadas aqui pela Serraria depois de uma batida. Recolhe antes que a polícia ache."],
				[C.IRA, "E se a polícia aparecer… você nunca me viu."],
			],
			"stages": [
				{
					"text": func(M: Dictionary) -> String: return "Recolha as <b>caixas</b> pela Serraria (" + str(int(M["vars"].get("n", 0))) + "/5)",
					"start": func(M: Dictionary):
						M["timer"] = 195.0; M["vars"]["n"] = 0; M["vars"]["pk"] = []
						var spots: Array = []; var I: Dictionary = GState.world.PLACES["iracema"]
						for _k in range(400):
							if spots.size() >= 5: break
							var sp: Dictionary = C.walk_spot(I["x"], I["y"], 500.0, 1900.0, [GMath.TS, GMath.TPL, GMath.TSA, GMath.TG, GMath.TP])
							if GMath.dist(sp["x"], sp["y"], I["x"], I["y"]) < 450.0: continue
							var bad: bool = false
							for q in spots:
								if GMath.dist(q["x"], q["y"], sp["x"], sp["y"]) < 500.0: bad = true; break
							if bad: continue
							spots.append(sp)
						for s in spots:
							var k: Dictionary = GState.combat.add_pickup("package", s["x"], s["y"], {"static": true, "onTake": func(_pk):
								M["vars"]["n"] += 1; GState.float_text(s["x"], s["y"], "Caixa!", "#ffd23f")})
							k["blipColor"] = "#ffd23f"; M["vars"]["pk"].append(k)
						M["vars"]["need"] = spots.size(),
					"update": func(M: Dictionary, _dt: float):
						var bl: Array = []; var b: Variant = null; var bd: float = 1e9; var f: Dictionary = C.focus_ent()
						for k in M["vars"]["pk"]:
							if GState.G["pickups"].has(k):
								bl.append(k)
								var d: float = GMath.dist(f["x"], f["y"], k["x"], k["y"])
								if d < bd: bd = d; b = k
						M["blips"] = bl
						M["target"] = {"x": b["x"], "y": b["y"], "r": 18.0, "color": "#ffd23f", "noRing": true} if b != null else null
						return int(M["vars"]["n"]) >= int(M["vars"]["need"]),
				},
				{
					"text": "A polícia viu tudo! <b>Despiste a polícia</b>",
					"start": func(M: Dictionary): M["blips"] = []; GState.combat.set_min_wanted(2),
					"update": func(_M: Dictionary, _dt: float): return GState.G["wanted"] == 0,
				},
				{
					"text": func(_M: Dictionary) -> String: return "<b>Despiste a polícia</b> primeiro!" if GState.G["wanted"] > 0 else "Leve a carga ao <b>galpão da Iracema</b>",
					"update": func(M: Dictionary, _dt: float):
						if GState.G["wanted"] > 0: M["target"] = null; return false
						M["target"] = C.tgt_place("iracema", 44.0, "#ff8c42")
						return C.near(M["target"], 50.0),
				},
			],
			"outro": [
				[C.IRA, "Limpo e sem polícia atrás. Gostei de você, Isaléo."],
				[C.DICA, "A Escopeta foi liberada no Arsenal."],
			],
		},
		{
			"title": "Caça ao Tubarão", "giver": C.IRA, "at": "iracema", "reward": 2000,
			"intro": [
				[C.IRA, "Um carro do Vargas está rodando pela cidade com o livro-caixa dele."],
				[C.IRA, "Quero aquele carro em pedaços. Atira, bate, joga no Itapecuru, tanto faz."],
			],
			"stages": [
				{
					"text": "Encontre o <b>carro do Tubarão</b>",
					"start": func(M: Dictionary):
						var cen: Dictionary = GState.world.RG["center"]
						var s: Dictionary = C.lane_near(cen["x"] + GMath.rnd(-1500.0, 1500.0), cen["y"] + GMath.rnd(-1500.0, 1500.0), 900.0)
						var c: Dictionary = C.m_car(M, "hilux", s["x"], s["y"], s["a"], {"color": "#151515", "stripe": "#d32f2f", "hp": 420.0})
						var d: Dictionary = C.m_ped(M, "gang", s["x"], s["y"], {"hostile": true, "weapon": "pistol"})
						d["car"] = c; c["driver"] = d; c["crew"] = 1
						GState.traffic.set_traffic(c, s["ei"], s["fw"], s["k"]); c["ai"]["mode"] = "cruise"; c["ai"]["cruise"] = 170.0
						M["vars"]["car"] = c; c["blipColor"] = "#ff3b3b"; M["blips"] = [c],
					"update": func(M: Dictionary, _dt: float):
						var c: Dictionary = M["vars"]["car"]
						M["target"] = {"x": c["x"], "y": c["y"], "r": 30.0, "color": "#ff3b3b"}
						if c["dead"]: return true
						var f: Dictionary = C.focus_ent()
						return GMath.dist(f["x"], f["y"], c["x"], c["y"]) < 420.0,
				},
				{
					"text": "Destrua o <b>carro do Tubarão</b>!",
					"start": func(M: Dictionary):
						var c: Dictionary = M["vars"]["car"]; M["vars"]["far"] = 0.0
						if c["dead"]: return
						c["ai"]["flee"] = true; c["ai"]["mode"] = "flee"
						GState.ui.say(C.IRA, "Ele te viu! Não deixa escapar!"),
					"update": func(M: Dictionary, dt: float):
						var c: Dictionary = M["vars"]["car"]
						M["target"] = {"x": c["x"], "y": c["y"], "r": 30.0, "color": "#ff3b3b"}
						if c["dead"]: return true
						M["counter"] = "Carro do Tubarão: " + str(maxi(0, int(round(c["hp"] / c["maxHp"] * 100.0)))) + "%"
						var f: Dictionary = C.focus_ent()
						if GMath.dist(f["x"], f["y"], c["x"], c["y"]) > 1500.0:
							M["vars"]["far"] += dt
							if M["vars"]["far"] > 7.0: return "O carro do Tubarão escapou"
						else: M["vars"]["far"] = 0.0
						return false,
				},
			],
			"outro": [
				[C.IRA, "Ha! O Vargas vai sentir esse no bolso."],
				[C.IRA, "Hoje à noite tem racha pelas avenidas. Aparece aqui quando estiver pronto."],
			],
		},
		{
			"title": "Racha da Avenida", "giver": C.IRA, "at": "iracema", "reward": 2500,
			"intro": [
				[C.IRA, "O racha de Mirador é do Vargas. Os pilotos dele sempre ganham. Sempre."],
				[C.IRA, "Te arrumei um Uno envenenado. Duas voltas. Chega em primeiro e a grana é sua."],
				[C.DICA, "No carro: joystick para cima acelera, para baixo freia e dá ré, para os lados vira. Segure FREIO nas curvas para derrapar."],
			],
			"setup": func(M: Dictionary):
				var wrld: Variant = GState.world; var cen: Dictionary = wrld.RG["center"]; var nodes: Array = wrld.RG["nodes"]; var edges: Array = wrld.RG["edges"]
				var anchors: Array = []
				for k in range(6):
					var ang: float = float(k) / 6.0 * TAU + 0.4
					var x: float = cen["x"] + cos(ang) * 5200.0; var y: float = cen["y"] + sin(ang) * 3800.0
					var best: int = -1; var bd: float = INF
					for i in range(nodes.size()):
						var n: Dictionary = nodes[i]
						if not n["main"]: continue
						var has_big: bool = false
						for ei in n["adj"]:
							if edges[ei]["c"] <= 4: has_big = true; break
						if not has_big: continue
						var d: float = GMath.dist2(n["x"], n["y"], x, y)
						if d < bd: bd = d; best = i
					if best >= 0 and (anchors.is_empty() or anchors[anchors.size() - 1] != best): anchors.append(best)
				var route: Array = []
				for k in range(anchors.size()):
					var a: Dictionary = nodes[anchors[k]]; var b: Dictionary = nodes[anchors[(k + 1) % anchors.size()]]
					var p: Variant = wrld.route_points(a["x"], a["y"], b["x"], b["y"])
					if p == null: p = [[a["x"], a["y"]], [b["x"], b["y"]]]
					if route.is_empty(): route.append_array(p)
					else: route.append_array(p.slice(1))
				var cps: Array = []; var acc: float = 0.0
				for k in range(1, route.size()):
					acc += GMath.dist(route[k - 1][0], route[k - 1][1], route[k][0], route[k][1])
					if acc >= 550.0 or k == route.size() - 1:
						cps.append({"x": route[k][0], "y": route[k][1]}); acc = 0.0
				M["vars"]["cps"] = cps; M["vars"]["route"] = route
				var s0: Variant = route[0]; var s1: Variant = route[mini(3, route.size() - 1)]
				M["vars"]["start"] = {"x": s0[0], "y": s0[1], "a": atan2(s1[1] - s0[1], s1[0] - s0[0])},
			"stages": [
				{
					"text": "Vá até a <b>largada</b> do racha",
					"start": func(M: Dictionary):
						var st: Dictionary = M["vars"]["start"]
						M["target"] = {"x": st["x"], "y": st["y"], "r": 60.0, "color": "#ffd23f"},
					"update": func(M: Dictionary, _dt: float): return C.near(M["target"], 75.0),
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
						var car: Dictionary = C.m_car(M, "unoz", p0["x"], p0["y"], st["a"], {"color": "#ffd23f", "stripe": "#111111"})
						GState.player_ctrl.enter_car(car, true); M["vars"]["car"] = car
						var cols: Array = ["#d32f2f", "#7b1fa2", "#1565c0"]
						var pos: Array = [[0.0, -14.0], [70.0, 14.0], [70.0, -14.0]]
						var skills: Array = [0.9, 0.87, 0.85]
						var racers: Array = []
						for k in range(3):
							var q: Dictionary = mk.call(pos[k][0], pos[k][1])
							var c: Dictionary = C.m_car(M, "hilux" if k == 2 else "unoz", q["x"], q["y"], st["a"], {"color": cols[k], "stripe": "#ffffff"})
							var d: Dictionary = C.m_ped(M, "gang", q["x"], q["y"], {})
							d["car"] = c; c["driver"] = d
							c["ai"] = {"mode": "race", "cps": M["vars"]["cps"], "cpi": 0, "skill": skills[k], "path": null, "repath": 0.0, "lead": 0.0}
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
						return "Racha: Volta <b>" + str(mini(2, int(M["vars"].get("cpi", 0)) / cps_n + 1)) + "/2</b> · Posição <b>" + str(int(M["vars"].get("pos", 4))) + "º</b>",
					"start": func(M: Dictionary): M["vars"]["cpi"] = 0; M["vars"]["pos"] = 4,
					"update": func(M: Dictionary, _dt: float):
						var pl: Dictionary = GState.G["player"]; var car: Dictionary = M["vars"]["car"]
						var cps: Array = M["vars"]["cps"]; var n: int = cps.size(); var total: int = n * 2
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
			],
			"outro": [
				[C.IRA, "Primeiro lugar! Mirador inteira viu os pilotos do Vargas comendo poeira."],
				[C.IRA, "Fica com o Uno. Você mereceu."],
			],
			"after": func(M: Dictionary):
				if M["vars"].has("car") and M["vars"]["car"] != null: M["vars"]["car"]["mission"] = null,
		},
		{
			"title": "Sequestro", "giver": C.IRA, "at": "iracema", "reward": 3000,
			"intro": [
				[C.IRA, "Isaléo… pegaram o Bené. É o recado do Vargas."],
				[C.IRA, "Ele está num pátio de cargas na saída da cidade, cercado de capangas."],
				[C.CAIO, "Então eu vou buscar ele. Agora."],
			],
			"setup": func(M: Dictionary):
				var pa: Dictionary = GState.world.PLACES["patio"]
				var cx: float = pa["x"]; var cy: float = pa["y"]
				if pa.has("P") and pa["P"] != null and pa["P"].size() >= 4:
					cx = 0.0; cy = 0.0
					for p in pa["P"]: cx += p[0]; cy += p[1]
					cx /= float(pa["P"].size()); cy /= float(pa["P"].size())
				var b: Dictionary = C.m_ped(M, "npc", cx, cy, {"name": "Bené", "state": "idle", "shirt": "#d35400", "hair": "#dddddd", "invuln": true, "skin": "#c68642"})
				M["vars"]["bene"] = b
				for _k in range(8):
					var s: Dictionary = C.walk_spot(cx, cy, 60.0, 240.0, [GMath.TPL, GMath.TS, GMath.TSA, GMath.TG])
					var g: Dictionary = C.gang_guy(M, s["x"], s["y"], {"state": "guard", "home": {"x": s["x"], "y": s["y"]}, "alertR": 400.0})
					g["blipColor"] = "#ff3b3b",
			"stages": [
				{
					"text": func(M: Dictionary) -> String: return "Resgate o Bené: elimine os capangas (" + str(int(M["kills"])) + "/8)",
					"start": func(M: Dictionary):
						var bl: Array = []
						for e in M["ents"]:
							if e["kind"] == "ped" and e["pk"] == "gang": bl.append(e)
						M["blips"] = bl,
					"update": func(M: Dictionary, _dt: float):
						var b: Dictionary = M["vars"]["bene"]
						M["target"] = {"x": b["x"], "y": b["y"], "r": 26.0, "color": "#ffd23f"}
						var bl: Array = []
						for p in M["blips"]:
							if p["alive"]: bl.append(p)
						M["blips"] = bl
						return int(M["kills"]) >= 8,
				},
				{
					"text": func(_M: Dictionary) -> String: return "Encoste o carro ao lado do <b>Bené</b>" if GState.G["player"]["car"] != null else "Pegue um <b>carro</b> e encoste ao lado do <b>Bené</b>",
					"start": func(_M: Dictionary): GState.ui.say(C.BENE, "Isaléo! Sabia que você vinha. Me tira daqui!"),
					"update": func(M: Dictionary, _dt: float):
						var b: Dictionary = M["vars"]["bene"]; var pl: Dictionary = GState.G["player"]
						M["target"] = {"x": b["x"], "y": b["y"], "r": 40.0, "color": "#ffd23f"}
						if pl["car"] != null and GMath.dist(pl["car"]["x"], pl["car"]["y"], b["x"], b["y"]) < 95.0 and pl["car"]["speed"] < 80.0:
							GState.remove_ent(GState.G["peds"], b)
							M["vars"]["car"] = pl["car"]; pl["car"]["mission"] = M
							GState.combat.set_min_wanted(3)
							GState.ui.say(C.BENE, "Pisa fundo! A polícia também tá vindo!")
							return true
						return false,
				},
				{
					"text": func(M: Dictionary) -> String: return "Leve o Bené ao <b>hospital</b>" if GState.G["player"]["car"] == M["vars"]["car"] else "Volte para o <b>carro do Bené</b>!",
					"update": func(M: Dictionary, _dt: float):
						var c: Dictionary = M["vars"]["car"]
						if c["dead"] or c["burn"] > 0.0: return "O Bené não sobreviveu…"
						if GState.G["player"]["car"] != c:
							M["target"] = {"x": c["x"], "y": c["y"], "r": 30.0, "color": "#4aa3ff"}; return false
						M["target"] = C.tgt_place("hosp", 46.0, "#ffffff")
						return C.near(M["target"], 56.0),
				},
			],
			"outro": [
				[C.BENE, "Tô velho pra isso, garoto…"],
				[C.BENE, "O Vargas guarda o dinheiro sujo dele no Banco do Sertão. Quer derrubar ele? Começa por lá."],
				[C.DICA, "O Lança-foguetes foi liberado no Arsenal."],
			],
			"after": func(M: Dictionary):
				if M["vars"].has("car") and M["vars"]["car"] != null: M["vars"]["car"]["mission"] = null,
		},
		{
			"title": "O Grande Golpe", "giver": C.IRA, "at": "iracema", "reward": 25000,
			"intro": [
				[C.IRA, "O cofre do Banco do Sertão está cheio do dinheiro do Vargas."],
				[C.IRA, "Você entra, segura a posição enquanto meu pessoal esvazia o cofre, e some."],
				[C.IRA, "A polícia vem com tudo. Compra um colete no Arsenal antes. Sério."],
			],
			"stages": [
				{
					"text": "Vá até o <b>Banco do Sertão</b>",
					"start": func(M: Dictionary): M["target"] = C.tgt_place("bank", 40.0, "#7dffa1"),
					"update": func(M: Dictionary, _dt: float): return C.near(M["target"], 46.0),
				},
				{
					"text": func(M: Dictionary) -> String:
						if GState.G["player"]["car"] != null: return "Saia do carro e <b>segure a posição</b>"
						return "Esvaziando o cofre… <b>segure a posição!</b>" if M["vars"].get("inside", false) else "Volte para a <b>área do cofre</b>!",
					"start": func(M: Dictionary):
						M["progress"] = 0.0; GState.combat.set_min_wanted(2); GState.audio.sfx("alert", 0.0, 0.0, 1.0)
						GState.ui.say(C.IRA, "Alarme disparado! Segura aí!"); M["vars"]["w2"] = false; M["vars"]["inside"] = false
						var P: Dictionary = GState.world.PLACES["bank"]
						for k in range(4):
							var s: Dictionary = C.walk_spot(P["x"], P["y"], 220.0, 340.0)
							C.gang_guy(M, s["x"], s["y"], {"shirt": "#4b5563", "cap": "#111111", "weapon": "smg" if k % 2 == 1 else "pistol", "name": null}),
					"update": func(M: Dictionary, dt: float):
						var pl: Dictionary = GState.G["player"]; var P: Dictionary = GState.world.PLACES["bank"]
						M["vars"]["inside"] = pl["car"] == null and GMath.dist(pl["x"], pl["y"], P["x"], P["y"]) < 75.0
						if M["vars"]["inside"]: M["progress"] += dt / 16.0
						if M["progress"] > 0.45 and not M["vars"]["w2"]:
							M["vars"]["w2"] = true
							for _k in range(3):
								var s: Dictionary = C.walk_spot(P["x"], P["y"], 260.0, 380.0)
								C.gang_guy(M, s["x"], s["y"], {"shirt": "#4b5563", "cap": "#111111", "weapon": "smg"})
						var bl: Array = []
						for p in GState.G["peds"]:
							if p["mission"] == M and p["alive"]: bl.append(p)
						M["blips"] = bl
						return M["progress"] >= 1.0,
				},
				{
					"text": "Você está com a grana! <b>Fuja e despiste a polícia</b>",
					"start": func(M: Dictionary): M["progress"] = null; M["target"] = null; GState.combat.set_min_wanted(4); M["blips"] = [],
					"update": func(_M: Dictionary, _dt: float): return GState.G["wanted"] == 0,
				},
				{
					"text": func(_M: Dictionary) -> String: return "<b>Despiste a polícia</b> antes de ir para casa" if GState.G["wanted"] > 0 else "Leve o dinheiro para a <b>sua casa</b>",
					"update": func(M: Dictionary, _dt: float):
						if GState.G["wanted"] > 0: M["target"] = null; return false
						M["target"] = C.tgt_place("safe", 40.0, "#4aa3ff")
						return C.near(M["target"], 48.0),
				},
			],
			"outro": [
				[C.IRA, "Vinte e cinco mil pra você, e o Vargas sem um centavo."],
				[C.IRA, "Agora ele só tem a chácara e os capangas. Quando estiver pronto, a gente acaba com isso."],
			],
		},
		{
			"title": "Maré Alta", "giver": C.IRA, "at": "iracema", "reward": 50000,
			"intro": [
				[C.IRA, "O Vargas está trancado na chácara dele, na saída da cidade."],
				[C.IRA, "Termina isso, Isaléo. Por Mirador. Pelo Bené."],
				[C.CAIO, "Hoje a maré vira."],
			],
			"stages": [
				{
					"text": "Vá até a <b>Chácara Vargas</b>",
					"start": func(M: Dictionary):
						var pv: Dictionary = GState.world.PLACES["vargas"]
						M["target"] = {"x": pv["x"], "y": pv["y"], "r": 60.0, "color": "#ff5252"},
					"update": func(M: Dictionary, _dt: float): return C.near(M["target"], 430.0),
				},
				{
					"text": "Invada a chácara e derrube o <b>Vargas</b>",
					"start": func(M: Dictionary):
						var P: Dictionary = GState.world.PLACES["vargas"]; M["target"] = null
						for _k in range(10):
							var s: Dictionary = C.walk_spot(P["x"], P["y"], 80.0, 330.0, [GMath.TPL, GMath.TS, GMath.TSA, GMath.TG])
							var g: Dictionary = C.gang_guy(M, s["x"], s["y"], {"state": "guard", "home": {"x": s["x"], "y": s["y"]}, "alertR": 430.0, "weapon": GMath.pick(["smg", "pistol", "shotgun"])})
							g["blipColor"] = "#ff3b3b"
						var vx: float = P["x"] + P["nx"] * 40.0; var vy: float = P["y"] + P["ny"] * 40.0
						var v: Dictionary = C.m_ped(M, "gang", vx, vy, {
							"name": "VARGAS", "boss": true, "hp": 650.0, "armor": 100.0, "weapon": "shotgun",
							"shirt": "#f5f5f5", "hair": "#222222", "skin": "#e0ac69", "state": "guard", "alertR": 520.0, "hostile": true,
						})
						v["home"] = {"x": vx, "y": vy}; v["accuracy"] = 1.3; M["boss"] = v; v["blipColor"] = "#ff5252"
						var bl: Array = []
						for e in M["ents"]:
							if e["kind"] == "ped": bl.append(e)
						M["blips"] = bl,
					"update": func(M: Dictionary, _dt: float):
						var v: Dictionary = M["boss"]
						var bl: Array = []
						for p in M["blips"]:
							if p["alive"]: bl.append(p)
						M["blips"] = bl
						if not v["alive"]: M["vars"]["vDead"] = true; return true
						if v["hp"] < v["maxHp"] * 0.5: return true
						return false,
				},
				{
					"text": "O Vargas está fugindo! <b>Destrua o carro dele</b>",
					"start": func(M: Dictionary):
						var v: Variant = M["boss"]; M["vars"]["far"] = 0.0
						if v == null or not v["alive"] or M["vars"].get("vDead", false):
							M["vars"]["vDead"] = true; return
						var s: Dictionary = C.lane_near(v["x"], v["y"], 140.0)
						var c: Dictionary = C.m_car(M, "unoz", s["x"], s["y"], s["a"], {"color": "#5a0f0f", "stripe": "#f5f5f5", "hp": 520.0})
						GState.remove_ent(GState.G["peds"], v); v["car"] = c; GState.G["peds"].append(v); c["driver"] = v
						GState.traffic.set_traffic(c, s["ei"], s["fw"], s["k"]); c["ai"]["flee"] = true; c["ai"]["mode"] = "flee"
						M["vars"]["car"] = c; M["boss"] = null; c["blipColor"] = "#ff5252"; M["blips"] = [c]
						GState.ui.say(C.VAR, "Você não vai me pegar, moleque!"),
					"update": func(M: Dictionary, dt: float):
						if M["vars"].get("vDead", false): return true
						var c: Dictionary = M["vars"]["car"]
						M["target"] = {"x": c["x"], "y": c["y"], "r": 30.0, "color": "#ff5252"}
						if c["dead"]: return true
						M["counter"] = "Carro do Vargas: " + str(maxi(0, int(round(c["hp"] / c["maxHp"] * 100.0)))) + "%"
						var f: Dictionary = C.focus_ent()
						if GMath.dist(f["x"], f["y"], c["x"], c["y"]) > 1600.0:
							M["vars"]["far"] += dt
							if M["vars"]["far"] > 8.0: return "O Vargas escapou"
						else: M["vars"]["far"] = 0.0
						return false,
				},
			],
			"outro": [
				[C.IRA, "Acabou. Os Tubarões sumiram de Mirador."],
				[C.BENE, "Seu pai ia ter orgulho de você, garoto."],
				[C.CAIO, "Mirador é nossa. E a oficina continua aberta."],
			],
			"after": func(_M: Dictionary):
				GState.G["finished"] = true
				GState.main.schedule_delay(4.2, func():
					GState.ui.big_msg("ATO I CONCLUÍDO", "A história continua: procure os novos marcadores no mapa", "good", 5.0)
					GState.audio.sfx("mission", 0.0, 0.0, 0.7)),
		},
	]
	for i in range(missions.size()):
		missions[i]["id"] = "a1_" + str(i + 1)
		missions[i]["act"] = 1
		missions[i]["line"] = "main"
		missions[i]["req"] = ["a1_" + str(i)] if i > 0 else []
	return missions
