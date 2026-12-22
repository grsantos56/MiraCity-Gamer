class_name MiradorAct4
extends RefCounted
## Ato IV · O Doutor (12 missões principais: a4_01 .. a4_12).

static func build() -> Array:
	var C: Variant = MiradorCast
	var S: Variant = MiradorStages
	return [
		C.qd("a4_01", {
			"act": 4, "title": "Comício", "giver": C.LUCIA, "at": "radio", "reward": 4000, "req": ["a3_12"],
			"intro": [
				[C.LUCIA, "O Moura vai fazer um comício na Praça hoje, com carro de som e tudo."],
				[C.LUCIA, "Ninguém vai ouvir discurso de assassino se o carro de som virar fogueira."],
			],
			"stages": [
				S.st_wreck({"at": "park", "n": 2, "type": "van", "name": "carros de som", "color": "#1e88e5", "hp": 220.0, "guards": 4, "fac": "milicia"}),
				S.st_lose(3),
			],
			"outro": [[C.LUCIA, "(no ar) O comício do Dr. Abelardo foi cancelado por \"problemas técnicos\". Que pena."]],
		}),
		C.qd("a4_02", {
			"act": 4, "title": "Armadilha", "giver": C.SONIA, "at": "pol", "reward": 3000, "req": ["a4_01"],
			"intro": [
				[C.SONIA, "Isaléo, vamos fazer as pazes. Me encontra no Posto Sertanejo. Sozinho."],
				[C.CAIO, "(pensando) É armadilha. Mas se eu não for, ela vem atrás de mim de qualquer jeito."],
			],
			"stages": [
				S.st_go("posto", {"text": "Vá até o <b>Posto Sertanejo</b>"}),
				S.st_kill({"at": "posto", "n": 6, "fac": "milicia", "text": "É uma emboscada! Elimine os <b>milicianos</b>", "say": [C.SONIA, "(megafone) Isaléo, você está preso por assalto ao Banco do Sertão!"]}),
				S.st_lose(4, {"text": "A polícia chegou com tudo! <b>Despiste a polícia</b>"}),
			],
			"outro": [
				[C.CAIO, "(no celular) Delegada, da próxima vez manda mais gente."],
				[C.SONIA, "(no celular) Da próxima vez eu mando o Exército, moleque."],
			],
		}),
		C.qd("a4_03", {
			"act": 4, "title": "Foragido", "giver": C.BENE2, "at": "bene", "reward": 2500, "req": ["a4_02"],
			"intro": [
				[C.BENE2, "Seu rosto tá na televisão, Isaléo. Procurado por assalto."],
				[C.BENE2, "Leva esse Uno velho e se esconde em casa. Não passa perto de viatura."],
			],
			"stages": [
				S.st_car("uno", {"at": "bene", "name": "Uno velho", "color": "#8d6e63"}),
				S.st_drive("safe", {"name": "Uno velho", "text": "Vá para <b>casa</b> sem chamar atenção", "wanted": 2, "noWanted": true}),
			],
			"outro": [[C.CAIO, "(sozinho) A Sônia controla a polícia. O Moura controla a Sônia. Eu preciso de provas que ninguém consiga sumir."]],
		}),
		C.qd("a4_04", {
			"act": 4, "title": "Provas", "giver": C.LUCIA, "at": "radio", "reward": 4500, "req": ["a4_03"],
			"intro": [
				[C.LUCIA, "O notebook do Moura tá no Depósito. Planilhas, conversas, tudo."],
				[C.LUCIA, "Pega e traz pra rádio rápido. Antes que eles percebam e apaguem tudo de longe."],
			],
			"stages": [
				S.st_go("deposito", {"text": "Vá até o <b>Depósito Moura</b>", "r": 60.0}),
				S.st_kill({"at": "deposito", "n": 8, "fac": "milicia", "text": "Elimine os <b>seguranças</b>", "guard": true}),
				{
					"text": "Pegue o <b>notebook</b>",
					"start": func(M: Dictionary):
						var s: Dictionary = C.spot("deposito", 10.0, 60.0)
						M["vars"]["got"] = false
						var k: Dictionary = GState.combat.add_pickup("package", s["x"], s["y"], {"static": true, "onTake": func(_pk): M["vars"]["got"] = true})
						M["vars"]["k"] = k; M["target"] = {"x": k["x"], "y": k["y"], "r": 20.0, "color": "#7dffa1"},
					"update": func(M: Dictionary, _dt: float): return bool(M["vars"]["got"]),
				},
				S.st_drive("radio", {"car": null, "timer": 150.0, "text": "Leve o notebook para a <b>Rádio</b> antes que apaguem tudo"}),
			],
			"outro": [
				[C.LUCIA, "Tá tudo aqui. Cada centavo desviado, cada pagamento pra delegada."],
				[C.LUCIA, "Agora a gente precisa de mais uma coisa: o dinheiro sujo em si."],
			],
		}),
		C.qd("a4_05", {
			"act": 4, "title": "Caixa Dois", "giver": C.IRA2, "at": "iracema", "reward": 6000, "req": ["a4_04"],
			"intro": [
				[C.IRA2, "Um carro-forte leva o caixa dois da campanha do Moura hoje."],
				[C.IRA2, "Para o carro-forte, tira o motorista e traz ele pra mim. Inteiro, se der."],
			],
			"stages": [S.st_destroy({"type": "blindado", "name": "carro-forte", "label": "Carro-forte", "hp": 900.0, "color": "#455a64", "cruise": 150.0, "text": "Encontre o <b>carro-forte</b>", "text2": "Danifique o <b>carro-forte</b> até ele parar", "failEsc": "O carro-forte escapou"})],
			"outro": [
				[C.IRA2, "Explodiu com dinheiro e tudo? Paciência. Pelo menos o Moura também não fica com ele."],
				[C.IRA2, "Às vezes queimar o dinheiro do inimigo vale mais que guardar."],
			],
		}),
		C.qd("a4_06", {
			"act": 4, "title": "Cabos Eleitorais", "giver": C.DUDU, "at": "dudu", "reward": 3000, "req": ["a4_05"],
			"intro": [
				[C.DUDU, "Isaléo, os capangas do Moura tão ameaçando o povo do bairro pra votar nele."],
				[C.DUDU, "Eles andam a pé, de colete com o número do Moura. Dá uma lição neles."],
			],
			"stages": [S.st_kill({"at": "dudu", "n": 6, "fac": "milicia", "weapons": [null, null, "pistol"], "text": "Dê uma lição nos <b>cabos eleitorais</b>", "r0": 200.0, "r1": 700.0})],
			"outro": [[C.DUDU, "O bairro respirou, mano. Hoje ninguém mandou em voto de ninguém."]],
		}),
		C.qd("a4_07", {
			"act": 4, "title": "Interceptação", "giver": C.LUCIA, "at": "radio", "reward": 4500, "req": ["a4_06"],
			"intro": [
				[C.LUCIA, "A Sônia vai encontrar o Moura hoje. A gente precisa de uma foto dos dois juntos."],
				[C.LUCIA, "Ela sai da delegacia daqui a pouco. Segue ela."],
			],
			"stages": [
				S.st_tail({"from": "pol", "to": "fazenda", "type": "policia", "name": "carro da delegada", "color": "#f5f7fa", "minD": 110.0, "maxD": 1000.0, "speed": 175.0}),
				S.st_photo({"at": "fazenda", "name": "a delegada com o Moura", "shirt": "#b0bec5", "secs": 8.0, "guards": 4, "fac": "milicia", "text": "Fotografe a <b>delegada com o Moura</b>"}),
			],
			"outro": [[C.LUCIA, "Os dois juntos, na fazenda, trocando um envelope. Isso derruba qualquer um."]],
		}),
		C.qd("a4_08", {
			"act": 4, "title": "A Queda da Delegada", "giver": C.IRA2, "at": "iracema", "reward": 6000, "req": ["a4_07"],
			"intro": [
				[C.IRA2, "A delegada tá fugindo da cidade. Sabe que a foto vai sair amanhã."],
				[C.IRA2, "Pega ela antes. Viva. Quero ela confessando na rádio."],
			],
			"stages": [
				S.st_destroy({"type": "policia", "name": "carro da delegada", "label": "Carro da delegada", "hp": 500.0, "color": "#f5f7fa", "min": 800.0, "cruise": 180.0, "fleeSay": [C.SONIA, "Você não sabe com quem tá mexendo!"]}),
				S.st_talk([[C.SONIA, "(saindo do carro) Tá bom! Tá bom! Eu falo! Eu falo tudo!"]]),
				S.st_pickup({"at": "pol", "from": "tgt", "name": "Delegada Sônia", "shirt": "#b0bec5", "onBoard": [C.SONIA, "Me leva pra rádio. Mas me protege do Moura."]}),
				S.st_drive("radio", {"name": "carro", "text": "Leve a delegada para a <b>Rádio</b>", "wanted": 3, "noWanted": false}),
			],
			"outro": [
				[C.SONIA, "(no ar) Eu, Sônia Brito, confesso que recebi dinheiro do Dr. Abelardo Moura..."],
				[C.LUCIA, "Ao vivo, Mirador. Vocês ouviram."],
			],
		}),
		C.qd("a4_09", {
			"act": 4, "title": "Racha Final", "giver": C.IRA2, "at": "iracema", "reward": 7000, "req": ["a4_08"],
			"intro": [[C.IRA2, "Os pilotos do Moura querem uma última corrida. Três voltas. Se você ganhar, eles saem da cidade."]],
			"stages": S.st_race({"seed": 4, "R": 5200.0, "anchors": 8, "laps": 3, "skill": 0.95, "rivals": 4, "rivalCars": ["esportivo", "unoz", "hilux"]}),
			"outro": [[C.IRA2, "Os pilotos dele foram embora de cabeça baixa. Que dia bonito."]],
		}),
		C.qd("a4_10", {
			"act": 4, "title": "Milícia", "giver": C.PIMENTA, "at": "arsenal", "reward": 6000, "req": ["a4_09"],
			"setup": func(_M: Dictionary): GState.combat.give_weapon("rpg", 3),
			"intro": [
				[C.PIMENTA, "O Moura comprou armas pesadas. Estão num depósito da fazenda."],
				[C.PIMENTA, "Te dou três foguetes por conta da casa. Usa com carinho."],
			],
			"stages": [
				S.st_go("fazenda", {"text": "Vá até a <b>Fazenda Moura</b>", "r": 80.0}),
				S.st_plant({"at": "fazenda", "boom": true, "guards": 6, "fac": "milicia", "verb": "plante a bomba no depósito de armas", "text": "Plante a <b>bomba</b> no depósito de armas"}),
				S.st_lose(3),
			],
			"outro": [[C.PIMENTA, "Escutei o estouro daqui do arsenal! Hahaha!"]],
		}),
		C.qd("a4_11", {
			"act": 4, "title": "Debate", "giver": C.LUCIA, "at": "radio", "reward": 5000, "req": ["a4_10"],
			"intro": [
				[C.LUCIA, "Hoje tem debate dos candidatos na rádio. O Moura vai mandar gente pra impedir."],
				[C.LUCIA, "Uma hora e meia de transmissão. Bom, uma hora e meia no rádio, um minuto e meio pra você."],
			],
			"stages": [S.st_hold({"at": "radio", "secs": 90.0, "r": 110.0, "waves": 6, "n": 4, "every": 12.0, "fac": "milicia", "text": "Defenda a <b>Rádio</b> durante o debate"})],
			"outro": [[C.LUCIA, "O Moura nem apareceu no debate. Os outros candidatos falaram o que quiseram dele."]],
		}),
		C.qd("a4_12", {
			"act": 4, "title": "Traição", "giver": C.IRA2, "at": "iracema", "reward": 7000, "req": ["a4_11"], "actEnd": "ATO IV CONCLUÍDO",
			"intro": [
				[C.JUN2, "(ligando) Isaléo... desculpa. Eu contei pro Moura onde fica o galpão da Iracema."],
				[C.JUN2, "Eles tão lá agora. Ela tá ferida."],
				[C.CAIO, "Juninho, se ela morrer..."],
			],
			"stages": [
				S.st_kill({"at": "iracema", "n": 8, "fac": "milicia", "text": "Expulse os <b>milicianos</b> do galpão"}),
				S.st_pickup({"at": "iracema", "name": "Dona Iracema", "shirt": "#ff8c42", "onBoard": [C.IRA2, "Demorou, menino... vai, me leva logo..."]}),
				S.st_drive("hosp", {"name": "carro", "timer": 140.0, "text": "Leve a Iracema ao <b>Hospital</b>, rápido"}),
			],
			"outro": [
				[C.IRA2, "(no hospital) Vou sobreviver, Isaléo. Mas agora é você que tem que terminar isso."],
				[C.CAIO, "Amanhã é a eleição. Amanhã acaba."],
			],
		}),
	]
