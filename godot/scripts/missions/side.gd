class_name MiradorSide
extends RefCounted
## 25 missões secundárias (Dudu Mototáxi, Pimenta, Zeca, Tio Bené, Padre Zé, Fitas do Seu Raimundo).

static func build() -> Array:
	var C: Variant = MiradorCast
	var S: Variant = MiradorStages
	return [
		# ---- Dudu Mototáxi ----
		C.qd("d1", {
			"line": "dudu", "title": "Primeira Corrida", "giver": C.DUDU, "at": "dudu", "reward": 600, "req": ["a2_04"],
			"intro": [
				[C.DUDU, "Bora aprender o ofício! Tem uma senhora no Mercado querendo ir pra Rodoviária."],
				[C.DUDU, "Ela tem ônibus daqui a pouco. Vai na moto, que é mais rápido."],
			],
			"stages": [
				S.st_car("moto", {"at": "dudu", "name": "moto do ponto", "color": "#ff9800"}),
				S.st_pickup({"at": "market", "name": "Dona Socorro", "shirt": "#e91e63", "onBoard": [{"n": "Dona Socorro", "c": "#e91e63", "l": "S"}, "Ai, meu filho, devagar que eu tenho pressão alta!"]}),
				S.st_drive("rodoviaria", {"name": "moto", "timer": 150.0, "text": "Leve a passageira à <b>Rodoviária</b>"}),
			],
			"outro": [[C.DUDU, "Chegou a tempo! Você leva jeito pra isso."]],
			"unlockMsg": "Novo bico liberado: Mototáxi (T) no ponto do Dudu",
		}),
		C.qd("d2", {
			"line": "dudu", "title": "Passageira Apressada", "giver": C.DUDU, "at": "dudu", "reward": 800, "req": ["d1"],
			"intro": [
				[C.DUDU, "Uma enfermeira saiu do plantão e tem que chegar no Posto pra pegar carona pra São Luís."],
				[C.DUDU, "O último carro sai em menos de dois minutos!"],
			],
			"stages": [
				S.st_pickup({"at": "hosp", "name": "enfermeira Kátia", "shirt": "#ffffff"}),
				S.st_drive("posto", {"name": "veículo", "timer": 110.0, "text": "Leve a enfermeira ao <b>Posto Sertanejo</b>"}),
			],
			"outro": [[C.DUDU, "Mais uma cliente satisfeita. O ponto tá ficando famoso."]],
		}),
		C.qd("d3", {
			"line": "dudu", "title": "Encomenda Estranha", "giver": C.DUDU, "at": "dudu", "reward": 1200, "req": ["d2"],
			"intro": [
				[C.DUDU, "Um cara pagou adiantado pra levar um pacote do Matadouro até a Escola."],
				[C.DUDU, "Pacote pesado, cheirando a encrenca. Vai você, que eu tenho medo."],
			],
			"stages": [
				S.st_collect({"at": "matadouro", "n": 1, "r0": 40.0, "r1": 200.0, "guards": 3, "fac": "carcara", "item": "Pacote!", "text": "Pegue o <b>pacote</b> no Matadouro"}),
				S.st_drive("escola", {"car": null, "text": "Entregue o pacote na <b>Escola</b>"}),
			],
			"outro": [[C.DUDU, "Eram livros! Livros da biblioteca que os Carcarás tinham roubado. Que mundo."]],
		}),
		C.qd("d4", {
			"line": "dudu", "title": "Moto Nova", "giver": C.DUDU, "at": "dudu", "reward": 1500, "req": ["d3"],
			"intro": [
				[C.DUDU, "Minha moto não tem mais conserto. Mas os Carcarás têm uma moto zerada no casarão deles."],
				[C.DUDU, "Eles me devem uma. Pega pra mim?"],
			],
			"stages": S.st_steal({"at": "carcara", "type": "moto", "name": "moto zerada", "color": "#ff9800", "guards": 5, "fac": "carcara", "to": "dudu", "minHp": 0.5}),
			"outro": [[C.DUDU, "Que máquina! Agora o ponto do Dudu tem a moto mais bonita de Mirador."]],
		}),
		C.qd("d5", {
			"line": "dudu", "title": "Rival do Ponto", "giver": C.DUDU, "at": "dudu", "reward": 2000, "req": ["d4"],
			"intro": [[C.DUDU, "O pessoal do outro ponto desafiou a gente. Corrida de moto, valendo a esquina da praça."]],
			"stages": S.st_race({"seed": 11, "R": 2600.0, "anchors": 5, "laps": 2, "skill": 0.9, "car": "moto", "rivalCars": ["moto"], "rivals": 3}),
			"outro": [[C.DUDU, "A esquina é nossa! Ponto do Dudu, campeão!"]],
		}),
		C.qd("d6", {
			"line": "dudu", "title": "Rei do Mototáxi", "giver": C.DUDU, "at": "dudu", "reward": 3000, "req": ["d5"],
			"intro": [[C.DUDU, "Dia de festa na cidade, todo mundo quer moto. Três corridas seguidas, sem descanso!"]],
			"stages": [
				S.st_car("moto", {"at": "dudu", "name": "moto", "color": "#ff9800"}),
				S.st_pickup({"as": "p1", "at": "park", "name": "Seu Chico", "shirt": "#8bc34a"}),
				S.st_drive("cemiterio", {"name": "moto", "timer": 120.0, "text": "Leve o Seu Chico ao <b>Cemitério</b>"}),
				S.st_pickup({"as": "p2", "at": "escola", "name": "Maria Clara", "shirt": "#ffeb3b"}),
				S.st_drive("market", {"name": "moto", "timer": 120.0, "text": "Leve a Maria Clara ao <b>Mercado</b>"}),
				S.st_pickup({"as": "p3", "at": "market", "name": "Zé da Feira", "shirt": "#795548"}),
				S.st_drive("matadouro", {"name": "moto", "timer": 140.0, "text": "Leve o Zé ao <b>Matadouro</b>"}),
			],
			"outro": [[C.DUDU, "Você é o rei do mototáxi, Isaléo! Pode passar no ponto quando quiser fazer um extra."]],
		}),

		# ---- Pimenta ----
		C.qd("p1", {
			"line": "pimenta", "title": "Teste de Mira", "giver": C.PIMENTA, "at": "arsenal", "reward": 1500, "req": ["a3_03"],
			"intro": [
				[C.PIMENTA, "Quem trabalha comigo precisa saber atirar. Na pista de pouso tem uns milicianos treinando."],
				[C.PIMENTA, "Treina neles."],
			],
			"stages": [
				S.st_go("pista", {"text": "Vá até a <b>pista de pouso</b>", "r": 80.0}),
				S.st_kill({"at": "pista", "n": 10, "fac": "milicia", "text": "Derrube os <b>milicianos</b>"}),
			],
			"outro": [[C.PIMENTA, "Nada mal. Nada mal mesmo."]],
		}),
		C.qd("p2", {
			"line": "pimenta", "title": "Entrega Pesada", "giver": C.PIMENTA, "at": "arsenal", "reward": 2000, "req": ["p1"],
			"intro": [[C.PIMENTA, "Caixa de munição pra um cliente na velha Chácara Vargas. Pesada e delicada. Não bate."]],
			"stages": [
				S.st_car("picape", {"at": "arsenal", "name": "picape do Pimenta", "color": "#7a1f1f"}),
				S.st_drive("vargas", {"name": "picape do Pimenta", "minHp": 0.6, "timer": 200.0, "text": "Entregue a carga na <b>Chácara Vargas</b>"}),
			],
			"outro": [[C.PIMENTA, "Cliente satisfeito, caixa inteira. Você é dos meus."]],
		}),
		C.qd("p3", {
			"line": "pimenta", "title": "Cliente Caloteiro", "giver": C.PIMENTA, "at": "arsenal", "reward": 1800, "req": ["p2"],
			"intro": [
				[C.PIMENTA, "O Bigode levou duas pistolas fiado e sumiu. Anda pelo Mercado."],
				[C.PIMENTA, "Só quero meu dinheiro. Mas um soco ou dois não fazem mal."],
			],
			"stages": [
				S.st_chase_foot({"at": "market", "name": "Bigode", "shirt": "#607d8b", "say": [{"n": "Bigode", "c": "#607d8b", "l": "B"}, "Ô, ô, calma! Eu ia pagar!"]}),
				S.st_go("arsenal", {"text": "Volte ao <b>Arsenal</b> com o dinheiro"}),
			],
			"outro": [[C.PIMENTA, "Hahaha! O Bigode pagou com juros e um olho roxo."]],
		}),
		C.qd("p4", {
			"line": "pimenta", "title": "Concorrência", "giver": C.PIMENTA, "at": "arsenal", "reward": 2500, "req": ["p3"],
			"intro": [
				[C.PIMENTA, "Tem um contrabandista vendendo arma barata e ruim na cidade. Arma ruim mata gente inocente."],
				[C.PIMENTA, "A van dele anda pela cidade. Some com ela."],
			],
			"stages": [S.st_destroy({"type": "van", "name": "van do contrabandista", "label": "Van", "hp": 380.0, "color": "#4e342e"})],
			"outro": [[C.PIMENTA, "Mercado limpo. Agora só tem arma boa em Mirador: a minha."]],
		}),
		C.qd("p5", {
			"line": "pimenta", "title": "Caça ao Rato", "giver": C.PIMENTA, "at": "arsenal", "reward": 3000, "req": ["p4"],
			"intro": [[C.PIMENTA, "Um dedo-duro passou a lista dos meus clientes pra milícia. Ele tá fugindo de carro."]],
			"stages": [S.st_destroy({"type": "unoz", "name": "carro do dedo-duro", "label": "Carro", "hp": 300.0, "color": "#9e9e9e", "min": 1200.0, "cruise": 200.0, "spotR": 520.0})],
			"outro": [[C.PIMENTA, "A lista queimou junto. Meus clientes agradecem."]],
		}),
		C.qd("p6", {
			"line": "pimenta", "title": "Arsenal Completo", "giver": C.PIMENTA, "at": "arsenal", "reward": 5000, "req": ["p5"],
			"intro": [[C.PIMENTA, "Última: espalhei caixas de armas por esconderijos da cidade durante a guerra. Traz todas."]],
			"stages": [S.st_collect({"at": "arsenal", "n": 6, "r0": 500.0, "r1": 2600.0, "timer": 330.0, "item": "Armas!", "text": "Recolha as <b>caixas de armas</b>"})],
			"outro": [[C.PIMENTA, "Você é o melhor sócio que eu já tive. Tem serviço pra você sempre: contratos, entende?"]],
			"unlockMsg": "Novo bico liberado: Contratos (K) no Arsenal",
		}),

		# ---- Zeca: exportação ----
		C.qd("z1", {
			"line": "zeca", "title": "Hilux Preta", "giver": C.ZECAF, "at": "zeca", "reward": 2000, "req": ["a3_09"],
			"intro": [
				[C.ZECAF, "Tenho um comprador em Imperatriz pagando bem por carro bom. Sem perguntas."],
				[C.ZECAF, "Uma Hilux preta parada na Rodoviária. Tem segurança. Traz sem arranhar muito."],
			],
			"stages": S.st_steal({"at": "rodoviaria", "type": "hilux", "name": "Hilux preta", "color": "#111111", "guards": 3, "fac": "milicia", "to": "zeca", "minHp": 0.6}),
			"outro": [[C.ZECAF, "Linda. O comprador vai adorar."]],
		}),
		C.qd("z2", {
			"line": "zeca", "title": "O Uno da Escada", "giver": C.ZECAF, "at": "zeca", "reward": 2000, "req": ["z1"],
			"intro": [
				[C.ZECAF, "Esse é especial: um Uno com escada no teto, de um eletricista do Mercado."],
				[C.ZECAF, "Colecionador é bicho estranho. Traz ele."],
			],
			"stages": S.st_steal({"at": "market", "type": "uno", "name": "Uno da escada", "color": "#f5f5f5", "guards": 0, "to": "zeca", "minHp": 0.5}),
			"outro": [[C.ZECAF, "Hahaha, a escada ainda tá aí! Perfeito."]],
		}),
		C.qd("z3", {
			"line": "zeca", "title": "Viatura", "giver": C.ZECAF, "at": "zeca", "reward": 3500, "req": ["z2"],
			"intro": [
				[C.ZECAF, "O comprador quer uma viatura. Não me pergunta por quê."],
				[C.ZECAF, "Tem uma parada na Delegacia. Vai dar polícia, então despista antes de vir."],
			],
			"stages": S.st_steal({"at": "pol", "type": "policia", "name": "viatura", "guards": 0, "to": "zeca", "minHp": 0.5, "wanted": 2}),
			"outro": [[C.ZECAF, "Rapaz, você é doido. E eu gosto disso."]],
		}),
		C.qd("z4", {
			"line": "zeca", "title": "Moto Envenenada", "giver": C.ZECAF, "at": "zeca", "reward": 2500, "req": ["z3"],
			"intro": [[C.ZECAF, "Uma moto preparada no Posto Sertanejo. Os donos são da milícia."]],
			"stages": S.st_steal({"at": "posto", "type": "moto", "name": "moto envenenada", "color": "#212121", "guards": 4, "fac": "milicia", "to": "zeca", "minHp": 0.5}),
			"outro": [[C.ZECAF, "Essa vai voar na estrada de Imperatriz."]],
		}),
		C.qd("z5", {
			"line": "zeca", "title": "Coleção Completa", "giver": C.ZECAF, "at": "zeca", "reward": 6000, "req": ["z4"],
			"intro": [[C.ZECAF, "O último da lista: um esportivo vermelho do filho de um vereador, parado na Prefeitura."]],
			"stages": S.st_steal({"at": "prefeitura", "type": "esportivo", "name": "esportivo vermelho", "color": "#d50000", "guards": 4, "fac": "milicia", "to": "zeca", "minHp": 0.6}),
			"outro": [[C.ZECAF, "Lista completa! A partir de agora o comprador manda pedidos toda semana."]],
			"unlockMsg": "Novo bico liberado: Exportação (X) na Oficina do Zeca",
		}),

		# ---- Tio Bené ----
		C.qd("b1", {
			"line": "bene", "title": "Reboque", "giver": C.BENE2, "at": "bene", "reward": 900, "req": ["a2_01"],
			"intro": [[C.BENE2, "O Zeca precisa de um motor que eu tenho aqui. Leva na picape, devagar."]],
			"stages": [
				S.st_car("picape", {"at": "bene", "name": "picape", "color": "#d35400"}),
				S.st_drive("zeca", {"name": "picape", "minHp": 0.5, "text": "Leve o motor à <b>Oficina do Zeca</b>"}),
			],
			"outro": [[C.ZECAF, "Motor entregue! Diz pro Bené que a cerveja é por minha conta."]],
		}),
		C.qd("b2", {
			"line": "bene", "title": "Peças Raras", "giver": C.BENE2, "at": "bene", "reward": 1500, "req": ["b1"],
			"intro": [[C.BENE2, "Tem um ferro-velho perto da Cerâmica com peça de carro antigo. Quatro peças que eu preciso."]],
			"stages": [
				S.st_collect({"at": "ceramica", "n": 4, "r0": 150.0, "r1": 900.0, "gap": 200.0, "item": "Peça!", "text": "Recolha as <b>peças</b>"}),
				S.st_go("bene", {"text": "Leve as peças para a <b>Oficina</b>"}),
			],
			"outro": [[C.BENE2, "Isso aqui é ouro pra mecânico velho. Sabe pra que são? Pro carro do seu pai."]],
		}),
		C.qd("b3", {
			"line": "bene", "title": "O Carro do Meu Pai", "giver": C.BENE2, "at": "bene", "reward": 2500, "req": ["b2", "a3_10"],
			"intro": [
				[C.BENE2, "O Opala... quer dizer, o carro do seu pai tá desmontado há seis anos."],
				[C.BENE2, "Faltam as rodas no pátio de cargas, o banco no Posto e o volante no Matadouro."],
			],
			"stages": [
				S.st_visit(["patio", "posto", "matadouro"], {"text": "Busque as peças do <b>carro do seu pai</b>"}),
				S.st_go("bene", {"text": "Volte para a <b>Oficina</b>"}),
			],
			"outro": [[C.BENE2, "Amanhã ele tá rodando. Você vai ver."]],
		}),
		C.qd("b4", {
			"line": "bene", "title": "Herança", "giver": C.BENE2, "at": "bene", "reward": 5000, "req": ["b3"],
			"intro": [[C.BENE2, "Pronto. Azul como ele gostava. Dá uma volta com ele. Passa no cemitério e volta."]],
			"stages": [
				S.st_car("compacto", {"at": "bene", "name": "carro do seu pai", "color": "#1565c0", "stripe": "#ffffff"}),
				S.st_drive("cemiterio", {"name": "carro do seu pai", "text": "Leve o carro do seu pai ao <b>Cemitério</b>"}),
				S.st_drive("bene", {"name": "carro do seu pai", "minHp": 0.5, "text": "Volte para a <b>Oficina</b> sem estragar o carro"}),
			],
			"outro": [[C.BENE2, "Ele é seu agora, Isaléo. Cuida bem."]],
			"after": func(M: Dictionary):
				if M["vars"].has("car") and M["vars"]["car"] != null: M["vars"]["car"]["mission"] = null,
		}),

		# ---- Padre Zé ----
		C.qd("pz1", {
			"line": "padre", "title": "O Sino", "giver": C.PADRE, "at": "park", "reward": 1200, "req": ["a3_10"],
			"intro": [[C.PADRE, "O sino novo da igreja chegou na Rodoviária. Pesado e frágil. Me ajuda a trazer?"]],
			"stages": [
				S.st_car("picape", {"at": "rodoviaria", "name": "picape com o sino", "color": "#6d4c41"}),
				S.st_drive("park", {"name": "picape com o sino", "minHp": 0.7, "text": "Leve o sino até a <b>Praça</b>"}),
			],
			"outro": [[C.PADRE, "Domingo ele toca pela primeira vez. Por você, filho."]],
		}),
		C.qd("pz2", {
			"line": "padre", "title": "Quermesse", "giver": C.PADRE, "at": "park", "reward": 2000, "req": ["pz1"],
			"intro": [[C.PADRE, "Na quermesse de hoje, uns restos dos Tubarões prometeram aparecer pra roubar a arrecadação."]],
			"stages": [S.st_hold({"at": "park", "secs": 60.0, "r": 140.0, "waves": 4, "n": 3, "every": 14.0, "fac": "tubarao", "text": "Proteja a <b>quermesse</b>"})],
			"outro": [[C.PADRE, "Quermesse salva! O bolo de puba é por minha conta."]],
		}),
		C.qd("pz3", {
			"line": "padre", "title": "Confissão", "giver": C.PADRE, "at": "park", "reward": 2500, "req": ["pz2"],
			"intro": [[C.PADRE, "Um rapaz levou a caixinha de doações dos pobres. Tá correndo pela praça agora!"]],
			"stages": [
				S.st_chase_foot({"at": "park", "name": "Ladrão da caixinha", "shirt": "#212121", "spd": 86.0}),
				S.st_go("park", {"text": "Devolva a caixinha ao <b>Padre Zé</b>"}),
			],
			"outro": [[C.PADRE, "Deus escreve certo por linhas tortas. E às vezes manda um mecânico."]],
		}),

		# ---- Fitas do Seu Raimundo ----
		C.qd("f1", {
			"line": "fitas", "title": "Lado B", "giver": C.LUCIA, "at": "radio", "reward": 20000, "req": ["a2_07"],
			"cond": func() -> bool: return GState.G["tapes"].size() >= GState.jobs.TAPES.size(),
			"intro": [[C.LUCIA, "Você achou todas as fitas perdidas do seu pai! Tem uma que ninguém nunca ouviu: o lado B."]],
			"stages": [
				S.st_talk([
					[C.RAIM, "(fita) Isaléo, se você chegou até aqui, você é teimoso como eu."],
					[C.RAIM, "(fita) Debaixo da bancada da oficina tem uma caixa. É sua. Não é dinheiro. É o meu primeiro jogo de chaves."],
					[C.RAIM, "(fita) Um homem é o que ele conserta, filho. Conserta Mirador."],
				]),
			],
			"outro": [[C.LUCIA, "Vou guardar essa fita no cofre da rádio. Pra sempre."]],
		}),
	]
