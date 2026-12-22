class_name MiradorAct5
extends RefCounted
## Ato V · Eleição (10 missões principais: a5_01 .. a5_10).

static func build() -> Array:
	var C: Variant = MiradorCast
	var S: Variant = MiradorStages
	return [
		C.qd("a5_01", {
			"act": 5, "title": "Véspera", "giver": C.BENE2, "at": "bene", "reward": 4000, "req": ["a4_12"],
			"intro": [
				[C.BENE2, "O Moura não vai aceitar perder. Vai mandar a milícia inteira pra rua."],
				[C.BENE2, "Você precisa de gente. Fala com o Zeca, com o Pimenta e com o Dudu."],
			],
			"stages": [S.st_visit(["zeca", "arsenal", "dudu"], {"text": "Reúna seus <b>aliados</b>"})],
			"outro": [
				[C.ZECAF, "Tô dentro."],
				[C.PIMENTA, "Arsenal aberto pra você."],
				[C.DUDU, "Todos os mototaxistas da cidade são seus olhos, mano."],
			],
		}),
		C.qd("a5_02", {
			"act": 5, "title": "Munição", "giver": C.PIMENTA, "at": "arsenal", "reward": 5000, "req": ["a5_01"],
			"intro": [
				[C.PIMENTA, "Escondi caixas de munição pela cidade pra quando chegasse esse dia."],
				[C.PIMENTA, "Recolhe as cinco antes que a milícia ache."],
			],
			"stages": [S.st_collect({"at": "arsenal", "n": 5, "r0": 400.0, "r1": 2200.0, "timer": 240.0, "item": "Munição!", "text": "Recolha as <b>caixas de munição</b>"})],
			"after": func(_M: Dictionary):
				GState.combat.give_weapon("smg", 150); GState.combat.give_weapon("shotgun", 20); GState.G["player"]["armor"] = 100.0,
			"outro": [[C.PIMENTA, "Toma: colete novo, munição cheia. Agora sim."]],
		}),
		C.qd("a5_03", {
			"act": 5, "title": "Urnas", "giver": C.LUCIA, "at": "radio", "reward": 6000, "req": ["a5_02"],
			"intro": [
				[C.LUCIA, "Os milicianos roubaram uma van com urnas da Escola Estadual!"],
				[C.LUCIA, "Destrói a van antes que eles troquem as urnas. Depois recupera o que sobrar e leva pra Prefeitura."],
			],
			"stages": [
				S.st_destroy({"type": "van", "name": "van das urnas", "label": "Van", "hp": 400.0, "color": "#eeeeee", "at": "escola", "min": 300.0, "cruise": 170.0}),
				{
					"text": "Recupere as <b>urnas</b>",
					"start": func(M: Dictionary):
						var c: Dictionary = M["vars"]["tgt"]
						M["vars"]["got"] = false
						var k: Dictionary = GState.combat.add_pickup("package", c["x"] + 26.0, c["y"], {"static": true, "onTake": func(_pk): M["vars"]["got"] = true})
						M["vars"]["k"] = k; M["target"] = {"x": k["x"], "y": k["y"], "r": 20.0, "color": "#7dffa1"},
					"update": func(M: Dictionary, _dt: float): return bool(M["vars"]["got"]),
				},
				S.st_drive("prefeitura", {"car": null, "text": "Leve as urnas para a <b>Prefeitura</b>"}),
			],
			"outro": [[C.LUCIA, "As urnas chegaram lacradas. A eleição vai ser limpa."]],
		}),
		C.qd("a5_04", {
			"act": 5, "title": "Cerco", "giver": C.SONIA, "at": "pol", "reward": 6000, "req": ["a5_03"],
			"intro": [
				[C.SONIA, "(presa na delegacia) Isaléo! O Moura mandou a milícia invadir a delegacia pra me calar!"],
				[C.SONIA, "Eu sei que não mereço. Mas sem mim não tem depoimento."],
			],
			"stages": [S.st_hold({"at": "pol", "secs": 75.0, "r": 120.0, "waves": 5, "n": 5, "every": 13.0, "fac": "milicia", "text": "Defenda a <b>Delegacia</b>"})],
			"outro": [[C.SONIA, "Obrigada... Eu vou contar tudo pro juiz. Tudo."]],
		}),
		C.qd("a5_05", {
			"act": 5, "title": "Ponte", "giver": C.IRA2, "at": "hosp", "reward": 7000, "req": ["a5_04"],
			"intro": [
				[C.IRA2, "(do hospital, no celular) Isaléo, três caminhões da milícia vêm da fazenda trazendo gente armada."],
				[C.IRA2, "Se chegarem no centro, vai ser um massacre. Para eles na estrada."],
			],
			"stages": [
				S.st_destroy({"as": "t1", "type": "van", "name": "1º caminhão", "label": "Caminhão 1", "hp": 360.0, "color": "#37474f", "at": "fazenda", "min": 200.0, "cruise": 160.0}),
				S.st_destroy({"as": "t2", "type": "van", "name": "2º caminhão", "label": "Caminhão 2", "hp": 360.0, "color": "#37474f", "at": "fazenda", "min": 200.0, "cruise": 160.0}),
				S.st_destroy({"as": "t3", "type": "van", "name": "3º caminhão", "label": "Caminhão 3", "hp": 360.0, "color": "#37474f", "at": "fazenda", "min": 200.0, "cruise": 160.0}),
			],
			"outro": [[C.IRA2, "Nenhum chegou. Você salvou muita gente hoje, menino."]],
		}),
		C.qd("a5_06", {
			"act": 5, "title": "Rota de Fuga", "giver": C.LUCIA, "at": "radio", "reward": 6500, "req": ["a5_05"],
			"intro": [
				[C.LUCIA, "A apuração começou e o Moura tá perdendo feio."],
				[C.LUCIA, "Ele mandou abastecer o avião na pista de pouso. Vai fugir! Corre!"],
			],
			"stages": [
				S.st_drive("pista", {"car": null, "inCar": true, "timer": 200.0, "text": "Corra até a <b>pista de pouso</b>"}),
				S.st_kill({"at": "pista", "n": 8, "fac": "milicia", "text": "Elimine os <b>seguranças</b> da pista"}),
				S.st_wreck({"at": "pista", "n": 1, "type": "van", "name": "caminhão de combustível", "color": "#e65100", "hp": 240.0}),
			],
			"outro": [[C.LUCIA, "Sem combustível, sem avião. O Moura vai ter que fugir de carro... pra fazenda dele."]],
		}),
		C.qd("a5_07", {
			"act": 5, "title": "Porteira", "giver": C.ZECAF, "at": "zeca", "reward": 8000, "req": ["a5_06"],
			"intro": [
				[C.ZECAF, "O Moura se trancou na fazenda com o resto da milícia."],
				[C.ZECAF, "A gente entra junto. Eu, o Pimenta e o Dudu vamos chamar a atenção pela estrada. Você entra pela porteira."],
			],
			"stages": [
				S.st_go("fazenda", {"text": "Vá até a <b>Fazenda Moura</b>", "r": 80.0}),
				S.st_kill({"at": "fazenda", "n": 14, "fac": "milicia", "text": "Invada a fazenda: elimine a <b>milícia</b>", "guard": true, "first": 8, "weapons": ["smg", "shotgun", "pistol", "rifle"]}),
			],
			"outro": [[C.ZECAF, "(rádio) A milícia tá correndo pro mato! O Moura tá na casa grande!"]],
		}),
		C.qd("a5_08", {
			"act": 5, "title": "O Doutor", "giver": C.ZECAF, "at": "fazenda", "reward": 15000, "req": ["a5_07"],
			"intro": [
				[C.DOUTOR, "Raimundo era teimoso. Você também é. Que família cansativa."],
				[C.CAIO, "Ele só queria a oficina dele. Você tinha a cidade inteira."],
				[C.DOUTOR, "Exatamente. A cidade inteira. Menos aquele pedaço de chão."],
			],
			"stages": [
				S.st_boss({"at": "fazenda", "name": "Dr. Abelardo Moura", "fac": "milicia", "guards": 8, "hp": 900.0, "armor": 150.0, "weapon": "shotgun", "shirt": "#eeeeee", "acc": 1.3}),
				S.st_destroy({"type": "blindado", "name": "carro do Moura", "label": "Carro do Moura", "hp": 800.0, "color": "#212121", "at": "fazenda", "min": 150.0, "cruise": 190.0, "spotR": 9999.0, "fleeSay": [C.DOUTOR, "Você não vai me pegar! Eu sou dono dessa cidade!"], "failEsc": "O Moura escapou"}),
			],
			"outro": [
				[C.DOUTOR, "(entre os destroços) Isso... não acabou..."],
				[C.CAIO, "Acabou sim, doutor. A polícia federal chegou. A delegada falou tudo."],
			],
		}),
		C.qd("a5_09", {
			"act": 5, "title": "A Verdade", "giver": C.LUCIA, "at": "radio", "reward": 8000, "req": ["a5_08"],
			"intro": [
				[C.LUCIA, "Tenho a última fita do seu pai. Ele gravou na noite em que morreu."],
				[C.LUCIA, "Vou pôr no ar agora. Fica aqui com a gente. Ninguém pode cortar essa transmissão."],
			],
			"stages": [
				S.st_hold({"at": "radio", "secs": 60.0, "r": 110.0, "waves": 3, "n": 3, "every": 16.0, "fac": "milicia", "text": "Proteja a <b>Rádio</b> durante a última fita"}),
				S.st_talk([
					[C.RAIM, "(fita) Isaléo, meu filho. Se você está ouvindo isso, eu não consegui."],
					[C.RAIM, "(fita) Não deixa ninguém te dizer que Mirador tem dono. Mirador é de quem vive nela."],
					[C.RAIM, "(fita) Cuida do seu tio. E cuida da oficina. Eu te amo, filho."],
				]),
			],
			"outro": [[C.LUCIA, "(no ar) Esse foi Raimundo Lima. Mecânico, pai, e o homem que disse não."]],
		}),
		C.qd("a5_10", {
			"act": 5, "title": "Mirador Amanhece", "giver": C.BENE2, "at": "bene", "reward": 50000, "req": ["a5_09"], "actEnd": "ATO V CONCLUÍDO",
			"intro": [[C.BENE2, "Vamos visitar seu pai, Isaléo. Ele merece saber."]],
			"stages": [
				S.st_pickup({"at": "bene", "name": "Tio Bené", "shirt": "#d35400", "hair": "#dddddd", "skin": "#c68642", "onBoard": [C.BENE2, "Devagar, que eu já tô velho."]}),
				S.st_drive("cemiterio", {"name": "carro", "text": "Leve o tio Bené ao <b>Cemitério</b>"}),
				S.st_talk([
					[C.BENE2, "Raimundo, meu irmão. O menino conseguiu."],
					[C.CAIO, "Pai... a oficina continua aberta. E Mirador é nossa."],
					[C.BENE2, "Vamos pra casa, filho. Amanhã tem carro pra consertar."],
				]),
			],
			"after": func(_M: Dictionary):
				GState.G["finished"] = true; GState.G["storyDone"] = true
				GState.main.schedule_delay(4.2, func(): GState.ui.show_ending()),
		}),
	]
