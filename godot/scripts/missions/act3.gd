class_name MiradorAct3
extends RefCounted
## Ato III · Terra de Ninguém (12 missões principais: a3_01 .. a3_12).

static func build() -> Array:
	var C: Variant = MiradorCast
	var S: Variant = MiradorStages
	return [
		C.qd("a3_01", {
			"act": 3, "title": "O Doutor", "giver": C.LUCIA, "at": "radio", "reward": 2500, "req": ["a2_12"],
			"intro": [
				[C.LUCIA, "O Dr. Abelardo Moura vai se reunir com vereadores na Prefeitura hoje."],
				[C.LUCIA, "Preciso de fotos dele com essa gente. Chega perto, mas não muito. Os seguranças dele são milicianos."],
			],
			"stages": [
				S.st_go("prefeitura", {"text": "Vá até a <b>Prefeitura</b>"}),
				S.st_photo({"at": "prefeitura", "name": "Dr. Abelardo Moura", "shirt": "#eeeeee", "secs": 8.0, "guards": 3, "fac": "milicia", "text": "Fotografe o <b>Dr. Abelardo</b> (nem perto, nem longe demais)"}),
				S.st_drive("radio", {"car": null, "text": "Leve as fotos para a <b>Rádio</b>"}),
			],
			"outro": [
				[C.LUCIA, "Olha esse aqui: o Moura apertando a mão do vereador que liberou a obra da estrada."],
				[C.LUCIA, "Uma foto não prende ninguém. Mas cem fotos fazem barulho."],
			],
		}),
		C.qd("a3_02", {
			"act": 3, "title": "Comboio", "giver": C.IRA2, "at": "iracema", "reward": 3000, "req": ["a3_01"],
			"intro": [
				[C.IRA2, "Minha van leva mercadoria pro Posto Sertanejo. Os milicianos do Moura andam parando meus carros."],
				[C.IRA2, "Vai junto. Se aparecer alguém, você resolve."],
			],
			"stages": [S.st_escort({"from": "iracema", "to": "posto", "type": "van", "name": "van da Iracema", "color": "#ff8c42", "attackers": 3, "every": 14.0})],
			"outro": [[C.IRA2, "Chegou inteira. O Moura vai perceber que não manda na estrada."]],
		}),
		C.qd("a3_03", {
			"act": 3, "title": "Pimenta Ardida", "giver": C.PIMENTA, "at": "arsenal", "reward": 3000, "req": ["a3_02"],
			"setup": func(_M: Dictionary): GState.combat.give_weapon("shotgun", 20),
			"intro": [
				[C.PIMENTA, "Isaléo! Os milicianos do Moura querem fechar meu arsenal. Disseram que vêm hoje."],
				[C.PIMENTA, "Toma essa escopeta. Fica aqui na porta comigo."],
			],
			"stages": [S.st_hold({"at": "arsenal", "secs": 55.0, "r": 110.0, "waves": 4, "n": 4, "every": 12.0, "fac": "milicia", "text": "Defenda o <b>Arsenal do Pimenta</b>"})],
			"outro": [[C.PIMENTA, "Arsenal de pé! Daqui pra frente, quem é amigo do Isaléo tem desconto. Brincadeira. Mas tem prioridade."]],
			"unlockMsg": "Novo: missões do Pimenta (P)",
		}),
		C.qd("a3_04", {
			"act": 3, "title": "Caminho das Pedras", "giver": C.SONIA, "at": "pol", "reward": 3200, "req": ["a3_03"],
			"intro": [
				[C.SONIA, "O Depósito Moura guarda documentos de obras que nunca existiram."],
				[C.SONIA, "Quatro caixas de arquivo. Pega antes que queimem tudo. Você tem pouco tempo."],
			],
			"stages": [
				S.st_collect({"at": "deposito", "n": 4, "r0": 80.0, "r1": 700.0, "gap": 180.0, "timer": 180.0, "guards": 6, "fac": "milicia", "item": "Arquivo!", "text": "Recolha os <b>arquivos</b>"}),
				S.st_lose(2),
				S.st_drive("pol", {"car": null, "text": "Leve os arquivos para a <b>Delegacia</b>"}),
			],
			"outro": [
				[C.SONIA, "Excelente. Isso aqui vale ouro."],
				[C.CAIO, "Vale ouro pra quem, delegada?"],
				[C.SONIA, "Pra justiça, Isaléo. Pra quem mais seria?"],
			],
		}),
		C.qd("a3_05", {
			"act": 3, "title": "Máquinas", "giver": C.BENE2, "at": "bene", "reward": 3200, "req": ["a3_04"],
			"intro": [
				[C.BENE2, "O Moura mandou tratores derrubar as cercas dos sitiantes perto da fazenda dele."],
				[C.BENE2, "Gente que planta mandioca há trinta anos. Eu conheço todo mundo."],
				[C.BENE2, "Os tratores tão parados perto do Posto. Quatro. Faz o que você sabe fazer."],
			],
			"stages": [
				S.st_wreck({"at": "posto", "n": 4, "type": "picape", "name": "tratores", "color": "#f9a825", "hp": 260.0, "guards": 4, "fac": "milicia"}),
				S.st_lose(2),
			],
			"outro": [[C.BENE2, "Os sitiantes vão dormir em paz hoje. Seu pai ia gostar de ver isso."]],
		}),
		C.qd("a3_06", {
			"act": 3, "title": "Jogo Duplo", "giver": C.SONIA, "at": "pol", "reward": 3500, "req": ["a3_05"],
			"intro": [
				[C.SONIA, "Tem uma professora na Escola Estadual que viu demais. Ela vai depor contra gente importante."],
				[C.SONIA, "Quero que ela... desapareça. Entendeu?"],
				[C.CAIO, "(pensando) Não. Não vou fazer isso. Vou tirar ela de lá antes que alguém faça."],
			],
			"stages": [
				S.st_pickup({"at": "escola", "name": "professora Dalva", "shirt": "#f48fb1", "onBoard": [C.CAIO, "Professora, entra. Ninguém vai encostar na senhora."]}),
				S.st_drive("radio", {"name": "carro", "text": "Leve a <b>professora</b> para a Rádio", "wanted": 2, "say": [C.SONIA, "(rádio) Isaléo! O que você tá fazendo?! Todas as viaturas atrás dele!"]}),
			],
			"outro": [
				[C.LUCIA, "Ela vai ficar escondida aqui. E vai contar tudo no ar."],
				[C.LUCIA, "A delegada trabalha pro Moura, Isaléo. Agora a gente tem certeza."],
				[C.CAIO, "E agora ela também tem certeza de que eu não trabalho pra ela."],
			],
		}),
		C.qd("a3_07", {
			"act": 3, "title": "Rádio Livre", "giver": C.LUCIA, "at": "radio", "reward": 3500, "req": ["a3_06"],
			"intro": [
				[C.LUCIA, "A professora vai falar ao vivo em dez minutos. O Moura já sabe."],
				[C.LUCIA, "Os milicianos estão vindo. Segura a porta da rádio até o fim da transmissão."],
			],
			"stages": [S.st_hold({"at": "radio", "secs": 70.0, "r": 110.0, "waves": 5, "n": 4, "every": 12.0, "fac": "milicia", "text": "Defenda a <b>Rádio Sertão</b> durante a transmissão"})],
			"outro": [
				[C.LUCIA, "Foi ao ar! Mirador inteira ouviu!"],
				[C.LUCIA, "(no ar) ...e a professora Dalva confirmou: obras fantasmas, dinheiro desviado, e a delegacia sabia de tudo."],
			],
		}),
		C.qd("a3_08", {
			"act": 3, "title": "A Pista", "giver": C.IRA2, "at": "iracema", "reward": 4000, "req": ["a3_07"],
			"intro": [
				[C.IRA2, "Tem um avião pequeno descendo hoje numa pista de terra no meio do mato. É do Moura."],
				[C.IRA2, "Ele traz dinheiro vivo pra campanha. Quatro malas. Eu quero as quatro."],
			],
			"stages": [
				S.st_go("pista", {"text": "Vá até a <b>pista de pouso</b>", "r": 80.0}),
				S.st_kill({"at": "pista", "n": 8, "fac": "milicia", "text": "Elimine os <b>seguranças</b> da pista", "guard": true, "r0": 80.0, "r1": 420.0}),
				S.st_collect({"at": "pista", "n": 4, "r0": 60.0, "r1": 450.0, "gap": 120.0, "item": "Mala!", "text": "Recolha as <b>malas</b>"}),
				S.st_lose(3),
				S.st_drive("iracema", {"car": null, "noWanted": true, "text": "Leve as malas ao <b>Galpão da Iracema</b>"}),
			],
			"outro": [[C.IRA2, "Dinheiro de campanha, e a campanha sem dinheiro. Tá ficando bonito."]],
		}),
		C.qd("a3_09", {
			"act": 3, "title": "Velhos Amigos", "giver": C.ZECAF, "at": "zeca", "reward": 4000, "req": ["a3_08"],
			"intro": [
				[C.ZECAF, "Isaléo, preciso te contar uma coisa que eu guardei seis anos."],
				[C.ZECAF, "Eu tava com seu pai naquela noite. Era um homem loiro, o Ruço. Capanga do Moura."],
				[C.ZECAF, "Ele ainda dirige uma caminhonete branca. Vai sair agora da Fazenda Moura. Segue ele."],
			],
			"stages": [
				S.st_tail({"from": "fazenda", "to": "ceramica", "type": "picape", "name": "caminhonete do Ruço", "color": "#fafafa", "minD": 90.0, "maxD": 950.0, "speed": 165.0}),
				S.st_plant({"at": "ceramica", "car": "tail", "boom": true, "verb": "plante a bomba na caminhonete", "text": "Plante a <b>bomba</b> na caminhonete do Ruço", "guards": 3, "fac": "milicia"}),
			],
			"outro": [
				[C.ZECAF, "A caminhonete voou. Mas o Ruço não tava dentro. Ele saiu cinco minutos antes."],
				[C.ZECAF, "Agora ele sabe que você sabe. Cuidado, garoto."],
			],
		}),
		C.qd("a3_10", {
			"act": 3, "title": "O Diário", "giver": C.PADRE, "at": "park", "reward": 3500, "req": ["a3_09"],
			"intro": [
				[C.PADRE, "Isaléo. Eu batizei você nessa igreja. Seu pai me deixou uma coisa antes de morrer."],
				[C.PADRE, "Um diário. Mas um rapaz entrou aqui ontem e levou. Um viciado que vende tudo pro Moura."],
				[C.PADRE, "Ele anda pela praça. Pelo amor de Deus, sem matar."],
			],
			"stages": [
				S.st_chase_foot({"at": "park", "name": "Biu", "shirt": "#9e9e9e", "spd": 84.0, "say": [C.PADRE, "É ele! O de camisa cinza!"]}),
				{
					"text": "Pegue o <b>diário</b>",
					"start": func(M: Dictionary):
						var q: Dictionary = M["vars"]["q"]
						M["vars"]["got"] = false
						var k: Dictionary = GState.combat.add_pickup("package", q["x"] + 20.0, q["y"], {"static": true, "onTake": func(_pk): M["vars"]["got"] = true})
						M["vars"]["k"] = k; M["target"] = {"x": k["x"], "y": k["y"], "r": 20.0, "color": "#7dffa1"},
					"update": func(M: Dictionary, _dt: float): return bool(M["vars"]["got"]),
				},
				S.st_go("park", {"text": "Devolva o diário ao <b>Padre Zé</b>"}),
			],
			"outro": [
				[C.PADRE, "(lendo) \"O Moura mandou o Ruço me dar um susto. Se eu não vender, não vai ser só susto.\""],
				[C.PADRE, "Seu pai sabia, filho. Ele sabia e mesmo assim não vendeu."],
			],
			"unlockMsg": "Novo: missões do Padre Zé (Z)",
		}),
		C.qd("a3_11", {
			"act": 3, "title": "Corrida do Ouro", "giver": C.IRA2, "at": "iracema", "reward": 5000, "req": ["a3_10"],
			"intro": [
				[C.IRA2, "O Moura financia um racha com prêmio em ouro pra comprar a simpatia da molecada."],
				[C.IRA2, "Ganha o ouro dele. Vai ser engraçado."],
			],
			"stages": S.st_race({"seed": 3, "R": 4600.0, "anchors": 7, "laps": 2, "skill": 0.94, "rivals": 4, "rivalCars": ["unoz", "hilux", "esportivo"]}),
			"outro": [[C.IRA2, "Ouro do Moura no meu cofre. Mirador inteira tá rindo dele."]],
		}),
		C.qd("a3_12", {
			"act": 3, "title": "Ruço", "giver": C.ZECAF, "at": "zeca", "reward": 7000, "req": ["a3_11"], "actEnd": "ATO III CONCLUÍDO",
			"setup": func(_M: Dictionary): GState.combat.give_weapon("smg", 120),
			"intro": [
				[C.ZECAF, "O Ruço se escondeu na Cerâmica com os milicianos dele."],
				[C.ZECAF, "Ele foi quem puxou o gatilho, Isaléo. Termina isso."],
			],
			"stages": [
				S.st_go("ceramica", {"text": "Vá até a <b>Cerâmica São José</b>", "r": 60.0}),
				S.st_boss({"at": "ceramica", "name": "Ruço", "fac": "milicia", "guards": 10, "hp": 620.0, "armor": 100.0, "weapon": "smg", "shirt": "#ffe0b2", "say": [C.RUCO, "Seu pai implorou, sabia? Você vai implorar também."]}),
				S.st_talk([
					[C.RUCO, "(caído) Foi o Moura... ele deu a ordem... e a delegada Sônia sumiu com o inquérito..."],
					[C.CAIO, "A Sônia?! Ela nem era delegada naquela época."],
					[C.RUCO, "Era escrivã. Foi o Moura que deu a delegacia pra ela... de presente."],
				]),
			],
			"outro": [
				[C.CAIO, "Seis anos, pai. Seis anos."],
				[C.ZECAF, "O Ruço acabou. Mas o Moura e a delegada continuam soltos."],
				[C.CAIO, "Por pouco tempo."],
			],
		}),
	]
