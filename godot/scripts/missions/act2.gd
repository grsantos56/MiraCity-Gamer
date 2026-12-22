class_name MiradorAct2
extends RefCounted
## Ato II · O Vazio (12 missões principais: a2_01 .. a2_12).

static func build() -> Array:
	var C: Variant = MiradorCast
	var S: Variant = MiradorStages
	return [
		C.qd("a2_01", {
			"act": 2, "title": "Cinzas", "giver": C.BENE2, "at": "bene", "reward": 1200, "req": ["a1_10"],
			"intro": [
				[C.BENE2, "Isaléo, o Vargas caiu, mas os restos dele ainda andam por aí."],
				[C.BENE2, "Dois carros de moleque passaram aqui de madrugada. Jogaram gasolina na porta da oficina."],
				[C.CAIO, "E fugiram pra onde?"],
				[C.BENE2, "Estão no galpão abandonado da Cerâmica, contando vantagem. Vai lá antes que voltem."],
			],
			"stages": [
				S.st_go("ceramica", {"text": "Vá até a <b>Cerâmica São José</b>"}),
				S.st_kill({"at": "ceramica", "n": 7, "fac": "tubarao", "text": "Acabe com os <b>incendiários</b>", "say": [C.CAIO, "Isso é pela oficina do meu tio."]}),
				S.st_go("bene", {"text": "Volte para a <b>Oficina do Bené</b>"}),
			],
			"outro": [
				[C.BENE2, "Pronto. Agora todo mundo sabe que a oficina tem dono."],
				[C.BENE2, "Mas olha, tem uma mulher da polícia rondando aqui. Delegada nova. Disse que quer falar com você."],
			],
		}),
		C.qd("a2_02", {
			"act": 2, "title": "A Nova Delegada", "giver": C.SONIA, "at": "pol", "reward": 1500, "req": ["a2_01"],
			"intro": [
				[C.SONIA, "Isaléo, não é? Senta. Eu sou a Sônia, a delegada nova."],
				[C.SONIA, "Eu sei do Banco do Sertão. Sei de tudo. E posso esquecer... se você me ajudar."],
				[C.SONIA, "Os Carcarás, uma quadrilha lá do cerrado, roubaram o malote de um comerciante. Estão numa Hilux preta."],
				[C.SONIA, "Recupera o malote. Você ganha minha amizade. Eu ganho uma prisão limpa."],
			],
			"stages": [
				S.st_destroy({"type": "hilux", "name": "Hilux dos Carcarás", "label": "Hilux", "hp": 380.0, "color": "#111111", "fleeSay": [C.TONHO, "(rádio) É o sobrinho do mecânico! Acelera!"]}),
				{
					"text": "Pegue o <b>malote</b>",
					"start": func(M: Dictionary):
						var c: Dictionary = M["vars"]["tgt"]
						M["vars"]["got"] = false
						var k: Dictionary = GState.combat.add_pickup("package", c["x"] + 24.0, c["y"], {"static": true, "onTake": func(_pk): M["vars"]["got"] = true})
						M["target"] = {"x": k["x"], "y": k["y"], "r": 20.0, "color": "#7dffa1"}; M["vars"]["k"] = k,
					"update": func(M: Dictionary, _dt: float): return bool(M["vars"]["got"]),
				},
				S.st_drive("pol", {"car": null, "text": "Leve o malote para a <b>Delegacia</b>"}),
			],
			"outro": [
				[C.SONIA, "Bom trabalho. Vou guardar seu nome numa gaveta... por enquanto."],
				[C.SONIA, "A gente ainda vai conversar muito, Isaléo."],
			],
		}),
		C.qd("a2_03", {
			"act": 2, "title": "Ondas do Rádio", "giver": C.LUCIA, "at": "radio", "reward": 1500, "req": ["a2_02"],
			"intro": [
				[C.LUCIA, "Você é o filho do Seu Raimundo? Eu sou a Lúcia, da Rádio Sertão."],
				[C.LUCIA, "Seu pai dava entrevista aqui todo sábado. Até a semana em que morreu."],
				[C.LUCIA, "Tem uma testemunha esperando na Rodoviária. Ela viu alguma coisa naquela noite. Me leva até lá?"],
			],
			"stages": [
				S.st_pickup({"at": "radio", "name": "Lúcia", "shirt": "#4fc3f7", "hair": "#3e2723", "skin": "#8d5524", "onBoard": [C.LUCIA, "Vamos. E dirige direito, que eu tô com o gravador ligado."]}),
				S.st_drive("rodoviaria", {"name": "carro", "text": "Leve a Lúcia até a <b>Rodoviária</b>"}),
				S.st_hold({"at": "rodoviaria", "secs": 40.0, "r": 120.0, "waves": 3, "n": 3, "fac": "carcara", "text": "Proteja a entrevista da <b>Lúcia</b>", "say": [C.LUCIA, "Segura eles! Só preciso de uns minutos!"]}),
				S.st_drive("radio", {"name": "carro", "text": "Leve a Lúcia de volta à <b>Rádio</b>"}),
			],
			"outro": [
				[C.LUCIA, "A testemunha disse que viu uma caminhonete branca na noite em que seu pai morreu."],
				[C.LUCIA, "Caminhonete de fazenda. Isso não foi briga de bar, Isaléo."],
				[C.CAIO, "Então alguém mandou matar ele."],
			],
		}),
		C.qd("a2_04", {
			"act": 2, "title": "Mototáxi Fantasma", "giver": C.DUDU, "at": "dudu", "reward": 1200, "req": ["a2_03"],
			"intro": [
				[C.DUDU, "Isaléo, meu parceiro! Lembra de mim? Dudu, do mototáxi!"],
				[C.DUDU, "Roubaram minha moto, mano. Foi o Juninho, aquele caloteiro do Mercado. Vendeu pros Carcarás."],
				[C.DUDU, "Ele tá rodando com ela agora mesmo pela cidade."],
			],
			"stages": [
				S.st_destroy({"type": "moto", "name": "moto do Dudu", "label": "Moto", "hp": 160.0, "color": "#ff9800", "cruise": 150.0, "text": "Encontre a <b>moto do Dudu</b>", "text2": "Derrube o <b>Juninho</b> da moto!", "fleeSay": [C.JUN2, "Ih, de novo você?!"], "failEsc": "O Juninho fugiu com a moto"}),
				S.st_chase_foot({"at": "dudu", "from": "tgt", "name": "Juninho", "say": [C.JUN2, "Para de me bater, eu devolvo, eu devolvo!"]}),
				S.st_go("dudu", {"text": "Volte para o <b>Ponto do Mototáxi</b>"}),
			],
			"outro": [
				[C.DUDU, "A moto virou sucata, mas o Juninho nunca mais rouba ninguém. Valeu, Isaléo!"],
				[C.DUDU, "Quando quiser ganhar um troco, passa no ponto. Tem corrida o dia inteiro."],
			],
			"unlockMsg": "Novo: missões do Dudu Mototáxi (D) e o bico de Mototáxi",
		}),
		C.qd("a2_05", {
			"act": 2, "title": "Linha Cruzada", "giver": C.SONIA, "at": "pol", "reward": 1800, "req": ["a2_04"],
			"intro": [
				[C.SONIA, "Os Carcarás abastecem no Posto Sertanejo. O carro do chefe deles tá parado lá agora."],
				[C.SONIA, "Coloca essa escuta embaixo do para-choque. Sem barulho."],
				[C.SONIA, "Depois segue o carro até o esconderijo. De longe."],
			],
			"stages": [
				S.st_go("posto", {"text": "Vá até o <b>Posto Sertanejo</b>"}),
				{
					"text": "Saia do carro e coloque a <b>escuta</b> no carro dos Carcarás",
					"start": func(M: Dictionary):
						var P: Dictionary = C.place_xy("posto")
						var s: Dictionary = C.lane_near(P["x"], P["y"], 20.0)
						var c: Dictionary = C.m_car(M, "hilux", s["x"], s["y"], s["a"], {"color": "#5d4037", "hp": 600.0})
						c["parked"] = true; M["vars"]["tcar"] = c; M["progress"] = 0.0; c["blipColor"] = "#ffd23f"; M["blips"] = [c],
					"update": func(M: Dictionary, dt: float):
						var c: Dictionary = M["vars"]["tcar"]; var pl: Dictionary = GState.G["player"]
						M["target"] = {"x": c["x"], "y": c["y"], "r": 26.0, "color": "#ffd23f"}
						if pl["car"] == null and GMath.dist(pl["x"], pl["y"], c["x"], c["y"]) < 36.0: M["progress"] += dt / 4.0
						return M["progress"] >= 1.0,
				},
				{
					"text": "Volte para um carro: o <b>Carcará</b> vai sair",
					"start": func(M: Dictionary):
						M["progress"] = null; GState.ui.say(C.SONIA, "(rádio) Escuta ligada. Ele tá saindo, segue de longe!")
						var c: Dictionary = M["vars"]["tcar"]
						var d: Dictionary = C.m_ped(M, "gang", c["x"], c["y"], {"shirt": "#6d4c41", "invuln": true})
						d["car"] = c; c["driver"] = d; c["parked"] = false
						var P: Dictionary = C.place_xy("carcara")
						M["vars"]["arrived"] = false; M["vars"]["far"] = 0.0
						c["ai"] = {"mode": "goto", "tx": P["x"], "ty": P["y"], "stop": 70.0, "speed": 160.0, "onArrive": func(_car): M["vars"]["arrived"] = true},
					"update": func(M: Dictionary, dt: float):
						var c: Dictionary = M["vars"]["tcar"]
						M["target"] = {"x": c["x"], "y": c["y"], "r": 28.0, "color": "#ffd23f", "noRing": true}
						var f: Dictionary = C.focus_ent(); var d: float = GMath.dist(f["x"], f["y"], c["x"], c["y"])
						if d > 1000.0:
							M["vars"]["far"] += dt
							if M["vars"]["far"] > 8.0: return "Você perdeu o Carcará de vista"
						else: M["vars"]["far"] = 0.0
						return bool(M["vars"]["arrived"]),
				},
			],
			"outro": [
				[C.SONIA, "(rádio) Casarão velho na saída da cidade. Agora eu sei onde eles dormem."],
				[C.SONIA, "(rádio) Bom menino. Some daí antes que te vejam."],
			],
		}),
		C.qd("a2_06", {
			"act": 2, "title": "Telhas e Tijolos", "giver": C.IRA2, "at": "iracema", "reward": 2200, "req": ["a2_05"],
			"intro": [
				[C.IRA2, "Fiquei sabendo que você anda fazendo favor pra polícia. Cuidado com isso."],
				[C.IRA2, "Os Carcarás usam os caminhões da Cerâmica pra levar mercadoria roubada."],
				[C.IRA2, "Três caminhões. Quero os três em chamas."],
			],
			"stages": [
				S.st_wreck({"at": "ceramica", "n": 3, "type": "van", "name": "caminhões", "color": "#bf360c", "hp": 220.0, "guards": 5, "fac": "carcara"}),
				S.st_lose(2),
			],
			"outro": [
				[C.IRA2, "Fogo na Cerâmica e ninguém preso. É assim que se faz."],
				[C.IRA2, "Agora eles vão saber que Mirador tem dona. E não é a delegada."],
			],
		}),
		C.qd("a2_07", {
			"act": 2, "title": "Fitas", "giver": C.LUCIA, "at": "radio", "reward": 1600, "req": ["a2_06"],
			"intro": [
				[C.LUCIA, "Achei uma coisa no arquivo da rádio. Uma caixa com o nome do seu pai."],
				[C.LUCIA, "Tem três fitas faltando. Os técnicos antigos espalharam tudo quando a rádio mudou de prédio."],
				[C.LUCIA, "Uma tá na Escola, uma no Mercado e outra lá na Praça. Busca pra mim?"],
			],
			"stages": [
				S.st_visit(["escola", "market", "park"], {"text": "Busque as <b>fitas</b> do seu pai"}),
				S.st_drive("radio", {"car": null, "text": "Leve as fitas para a <b>Rádio</b>"}),
			],
			"outro": [
				[C.RAIM, "(fita) ...se alguma coisa me acontecer, quem quiser saber a verdade procure o padre Zé."],
				[C.RAIM, "(fita) O Doutor quer a terra da oficina. Eu disse não. Disse não três vezes."],
				[C.CAIO, "O Doutor? Que doutor?"],
				[C.LUCIA, "Só tem um doutor em Mirador que manda em alguma coisa, Isaléo."],
			],
		}),
		C.qd("a2_08", {
			"act": 2, "title": "Sangue no Asfalto", "giver": C.IRA2, "at": "iracema", "reward": 3000, "req": ["a2_07"],
			"intro": [
				[C.IRA2, "Os Carcarás desafiaram meu pessoal pra um racha. Valendo o ponto da Rua da Serraria."],
				[C.IRA2, "Você corre por mim. Duas voltas. Não me envergonha."],
			],
			"stages": S.st_race({"seed": 2, "R": 3800.0, "anchors": 6, "laps": 2, "skill": 0.92, "rivalCars": ["hilux", "unoz", "compacto"]}),
			"outro": [[C.IRA2, "Ganhou de novo! Os Carcarás vão ter que procurar outra rua."]],
		}),
		C.qd("a2_09", {
			"act": 2, "title": "Leilão", "giver": C.SONIA, "at": "pol", "reward": 2400, "req": ["a2_08"],
			"intro": [
				[C.SONIA, "Tem um carro apreendido no pátio de cargas. Vai a leilão amanhã."],
				[C.SONIA, "Só que dentro do estepe tem uma coisa que não pode ir a leilão. Entendeu?"],
				[C.SONIA, "Traz o carro aqui inteiro. Os Carcarás também querem ele."],
			],
			"stages": S.st_steal({"at": "patio", "type": "compacto", "name": "carro apreendido", "color": "#90a4ae", "guards": 6, "fac": "carcara", "to": "pol", "minHp": 0.45}),
			"outro": [
				[C.SONIA, "Perfeito. Você é útil, Isaléo. Muito útil."],
				[C.CAIO, "Um dia a senhora vai me dizer o que tinha nesse estepe."],
				[C.SONIA, "Um dia. Não hoje."],
			],
		}),
		C.qd("a2_10", {
			"act": 2, "title": "Os Carcarás", "giver": C.IRA2, "at": "iracema", "reward": 3500, "req": ["a2_09"],
			"setup": func(_M: Dictionary): GState.combat.give_weapon("smg", 90),
			"intro": [
				[C.IRA2, "Chega de mandar recado. O casarão dos Carcarás fica na saída da cidade."],
				[C.IRA2, "O irmão do Tonho, o Zé Carcará, é quem guarda o dinheiro deles. Derruba ele."],
				[C.IRA2, "Te dei munição de submetralhadora. Usa."],
			],
			"stages": [
				S.st_go("carcara", {"text": "Vá até o <b>Casarão dos Carcarás</b>", "r": 60.0}),
				S.st_boss({"at": "carcara", "name": "Zé Carcará", "fac": "carcara", "guards": 8, "hp": 480.0, "armor": 60.0, "weapon": "shotgun", "shirt": "#8d6e63", "say": [C.TONHO, "(rádio) Zé! O sobrinho do mecânico tá aí! Segura ele!"]}),
			],
			"outro": [
				[C.IRA2, "O Zé caiu. O Tonho vai querer vingança."],
				[C.IRA2, "Fica esperto, Isaléo. Ele não é como o Vargas. Ele não tem nada a perder."],
			],
		}),
		C.qd("a2_11", {
			"act": 2, "title": "Recado", "giver": C.DUDU, "at": "dudu", "reward": 2500, "req": ["a2_10"],
			"intro": [
				[C.DUDU, "(áudio de celular) Isaléo... os Carcarás me pegaram... tô no Matadouro..."],
				[C.TONHO, "(áudio) Um irmão por um amigo, sobrinho do mecânico. Vem buscar. Se tiver coragem."],
			],
			"stages": [
				S.st_go("matadouro", {"text": "Vá até o <b>Matadouro</b>", "r": 60.0}),
				S.st_kill({"at": "matadouro", "n": 9, "fac": "carcara", "text": "Elimine os <b>Carcarás</b>", "guard": true}),
				S.st_pickup({"at": "matadouro", "name": "Dudu", "shirt": "#ffb74d", "onBoard": [C.DUDU, "Sabia que você vinha! Me tira daqui, tô todo quebrado!"]}),
				S.st_drive("hosp", {"name": "carro", "text": "Leve o Dudu ao <b>Hospital</b>", "timer": 150.0}),
			],
			"outro": [
				[C.DUDU, "Valeu, irmão. Te devo a vida. Literalmente."],
				[C.CAIO, "Descansa. O Tonho é problema meu agora."],
			],
		}),
		C.qd("a2_12", {
			"act": 2, "title": "Ponte Caída", "giver": C.IRA2, "at": "iracema", "reward": 5000, "req": ["a2_11"], "actEnd": "ATO II CONCLUÍDO",
			"intro": [
				[C.IRA2, "O Tonho tá fugindo com o dinheiro que sobrou. Vai tentar sair pela estrada do rio."],
				[C.IRA2, "Se ele cruzar a ponte do Itapecuru, a gente nunca mais vê esse dinheiro."],
			],
			"stages": [
				S.st_destroy({"type": "unoz", "name": "carro do Tonho", "label": "Carro do Tonho", "hp": 520.0, "color": "#4e342e", "stripe": "#d7ccc8", "min": 900.0, "cruise": 190.0, "fleeSay": [C.TONHO, "Você matou meu irmão! Mas o Doutor vai acabar com você!"], "failEsc": "O Tonho escapou"}),
				S.st_talk([
					[C.TONHO, "(ferido, no chão) Você acha que ganhou alguma coisa?"],
					[C.TONHO, "A gente só trabalhava pro Doutor. O Vargas também. Todo mundo trabalha pro Doutor."],
					[C.CAIO, "Que doutor? Fala!"],
					[C.TONHO, "Abelardo Moura. Pergunta pro padre o que o Moura fez com o seu pai."],
				]),
			],
			"outro": [
				[C.IRA2, "Abelardo Moura... o fazendeiro que quer ser prefeito."],
				[C.IRA2, "Isaléo, isso agora é outro tamanho de briga."],
				[C.CAIO, "É a mesma briga, Iracema. Desde o dia em que mataram meu pai."],
			],
		}),
	]
