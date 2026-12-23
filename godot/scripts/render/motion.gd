class_name MiradorMotion
extends RefCounted
## Camada de movimento por cima das animações gravadas: quadril vira para onde o corpo anda,
## inclinação nas curvas e arrancadas, coluna acompanha a mira, cabeça olha para as coisas
## e os pés assentam no chão inclinado. No espaço do boneco: +Z frente, +Y cima, +X esquerda.

const SPINE: Array = ["Spine", "Spine1", "Spine2"]

func start(S: Dictionary) -> Dictionary:
	S["m"] = {"rel": 0.0, "back": false, "la": 0.0, "lf": 0.0, "roll": 0.0, "pit": 0.0, "aim": 0.0, "ap": 0.0,
		"hy": 0.0, "hp": 0.0, "a": null, "fl": 0.0, "fr": 0.0, "hip": 0.0, "idle": 1.0, "t": randf() * 60.0, "sty": randf_range(-1.0, 1.0), "lk": 0.0, "lkT": 0.0}
	return S["m"]

## gira o osso no espaço do boneco; par = rotação global do pai
static func _turn(skel: Skeleton3D, idx: int, par: Quaternion, q: Quaternion) -> void:
	skel.set_bone_pose_rotation(idx, (par.inverse() * q * par * skel.get_bone_pose_rotation(idx)).normalized())

## direção em que o corpo anda em relação à frente (roda antes de escolher a velocidade das animações)
func steer(p: Dictionary, S: Dictionary, dt: float) -> void:
	var M: Dictionary = S["m"] if S.has("m") else start(S)
	var a: float = p["a"]; var vx: float = p["svx"]; var vy: float = p["svy"]
	var f: float = vx * cos(a) + vy * sin(a); var s: float = -vx * sin(a) + vy * cos(a)
	var sp: float = sqrt(f * f + s * s)
	var to: float = 0.0
	if sp > 4.0:
		var r: float = atan2(s, f)
		if absf(r) > (1.45 if M["back"] else 1.9): M["back"] = true
		else: M["back"] = false
		to = GMath.ang_diff(r, PI) if M["back"] else r
	else: M["back"] = false
	M["rel"] += GMath.ang_diff(to, M["rel"]) * (1.0 - exp(-dt * 11.0))
	# curva e arrancada viram inclinação
	var da: float = 0.0 if M["a"] == null else clampf(GMath.ang_diff(a, float(M["a"])) / maxf(dt, 1e-3), -6.0, 6.0)
	M["a"] = a
	var acc: float = clampf((f - float(M["lf"])) / maxf(dt, 1e-3), -260.0, 260.0); M["lf"] = f
	var k: float = 1.0 - exp(-dt * 7.0)
	M["roll"] += (clampf(da * minf(sp, 90.0) * 0.0011, -0.24, 0.24) - M["roll"]) * k
	M["pit"] += (clampf(acc * 0.0009, -0.13, 0.15) - M["pit"]) * k

func apply(p: Dictionary, S: Dictionary, dt: float, lod: int) -> void:
	var M: Dictionary = S["m"] if S.has("m") else start(S)
	var R: Dictionary = S["R"]; var bi: Dictionary = R["bi"]; var skel: Skeleton3D = S["skel"]
	var is_pl: bool = p["pk"] == "player"; var G: Dictionary = GState.G
	M["t"] += dt
	var solto: bool = S["shot"] == null # sem golpe, tombo ou levantada em curso
	var parado: bool = S["loco"] == "idle" and solto
	M["idle"] += ((1.0 if parado else 0.0) - M["idle"]) * (1.0 - exp(-dt * 7.0))
	var mira: bool = solto and (S["target"].has("aim") or S["target"].has("aimP") or S["target"].has("runShoot"))
	M["aim"] += ((1.0 if mira else 0.0) - M["aim"]) * (1.0 - exp(-dt * 12.0))
	var pt: float = 0.0
	if mira:
		if is_pl: pt = clampf(float(GState.renderer.CAM["pitch"]), -0.6, 0.6) if bool(p.get("aiming", false)) else 0.0
	M["ap"] += (pt - M["ap"]) * (1.0 - exp(-dt * 16.0))
	if lod >= 3: return

	var hip: int = bi["Hips"]
	var hq: Quaternion = skel.get_bone_pose_rotation(hip); var hpos: Vector3 = skel.get_bone_pose_position(hip)
	var u: float = 1.0 / S["body"].scale.y # unidades do boneco por unidade do mundo
	# onde os pés estão na animação
	var feet: bool = lod == 0 and solto and (is_pl or GMath.dist2(p["x"], p["y"], G["player"]["x"], G["player"]["y"]) < 190.0 * 190.0)
	var w_rel: float = 1.0 if solto else 0.0
	var th: float = -float(M["rel"]) * w_rel

	# inclinação do corpo inteiro, com o apoio no chão
	var roll: float = float(M["roll"]) * w_rel; var pit: float = float(M["pit"]) * w_rel
	var qi: Quaternion = Quaternion(Vector3.BACK, roll) * Quaternion(Vector3.RIGHT, pit)
	var qh: Quaternion = qi * Quaternion(Vector3.UP, th * 0.5)
	hpos = qi * hpos
	hq = (qh * hq).normalized()
	skel.set_bone_pose_rotation(hip, hq)
	if absf(th) > 0.01:
		for nm in ["LeftUpLeg", "RightUpLeg"]: _turn(skel, bi[nm], hq, Quaternion(Vector3.UP, th * 0.5))

	# coluna: desfaz o giro do quadril, compensa a inclinação e acompanha a mira
	var W: Quaternion = hq
	var ap: float = float(M["ap"]) * float(M["aim"])
	var bal: float = sin(M["t"] * 0.55) * 0.5 + sin(M["t"] * 0.23 + 1.7) * 0.5 # troca de apoio devagar
	var id: float = M["idle"] * (1.0 - float(M["aim"]))
	for nm in SPINE:
		var q: Quaternion = Quaternion(Vector3.UP, -th * 0.5 / 3.0) * Quaternion(Vector3.BACK, -roll * 0.18 + bal * 0.012 * id) * Quaternion(Vector3.RIGHT, ap / 3.0 - pit * 0.12 + 0.028 * id)
		_turn(skel, bi[nm], W, q)
		W = (W * skel.get_bone_pose_rotation(bi[nm])).normalized()

	# cabeça
	if solto and lod <= 1:
		var yaw_to: float = 0.0; var pi_to: float = 0.0; var peso: float
		if mira:
			pi_to = pt + (0.06 if S["target"].has("aimP") else 0.12); peso = 0.92
		else:
			peso = 0.72 if parado else (0.55 if S["loco"] == "walk" else 0.4)
			if is_pl:
				var d: float = GMath.ang_diff(float(GState.renderer.CAM["yaw"]), p["a"])
				if absf(d) < 2.1 and p["car"] == null: yaw_to = clampf(d, -1.0, 1.0) if float(p.get("reT", 0.0)) <= 0.0 else 0.0; pi_to = clampf(float(GState.renderer.CAM["pitch"]) - 0.2, -0.3, 0.3) * 0.6
				else: yaw_to = float(M["hy"]) * 0.9
			else:
				M["lkT"] -= dt
				if M["lkT"] <= 0.0: # olha para o jogador que passa perto, ou em volta
					M["lkT"] = randf_range(1.2, 3.6); M["lk"] = randf_range(-0.6, 0.6) if randf() < 0.5 else 0.0
					var pl: Dictionary = G["player"]
					M["ver"] = pl["car"] == null and GMath.dist2(p["x"], p["y"], pl["x"], pl["y"]) < 60.0 * 60.0 and randf() < 0.65
				if bool(M.get("ver", false)):
					var dl: float = GMath.ang_diff(atan2(G["player"]["y"] - p["y"], G["player"]["x"] - p["x"]), p["a"])
					yaw_to = clampf(dl, -1.0, 1.0) if absf(dl) < 1.7 else 0.0
				else: yaw_to = M["lk"]
			yaw_to += sin(M["t"] * 0.7) * 0.05 * id
		var kh: float = 1.0 - exp(-dt * (14.0 if mira else 5.5))
		M["hy"] += (yaw_to - M["hy"]) * kh; M["hp"] += (pi_to - M["hp"]) * kh
		var al: Quaternion = Quaternion(Vector3.UP, -float(M["hy"])) * Quaternion(Vector3.RIGHT, float(M["hp"]))
		if mira and not S["target"].has("aimP"): al = al * Quaternion(Vector3.BACK, 0.16 * float(M["aim"])) # encosta o rosto na coronha
		var par: Quaternion = W
		for e in [["Neck", 0.5], ["Head", 1.0]]:
			var ib: int = bi[e[0]]
			var cur: Quaternion = (par * skel.get_bone_pose_rotation(ib)).normalized()
			var meta: Quaternion = (Quaternion.IDENTITY.slerp(al, e[1]) * R["restWQ"][ib]).normalized()
			var nq: Quaternion = cur.slerp(meta, peso)
			skel.set_bone_pose_rotation(ib, (par.inverse() * nq).normalized())
			par = nq

	if not feet:
		skel.set_bone_pose_position(hip, hpos)
		return
	# pés: acompanham o chão inclinado e ficam no lugar quando o quadril balança
	var ff: Array = []
	var wrld: Variant = GState.world
	var h0: float = wrld.surf_h(p["x"], p["y"])
	var ca: float = cos(p["a"]); var sa: float = sin(p["a"]); var menor: float = 0.0
	for side in ["Left", "Right"]:
		var iu: int = bi[side + "UpLeg"]; var il: int = bi[side + "Leg"]; var ift: int = bi[side + "Foot"]
		var qu: Quaternion = (hq * skel.get_bone_pose_rotation(iu)).normalized()
		var ql: Quaternion = (qu * skel.get_bone_pose_rotation(il)).normalized()
		var qf: Quaternion = (ql * skel.get_bone_pose_rotation(ift)).normalized()
		var A: Vector3 = hpos + hq * skel.get_bone_pose_position(iu)
		var B: Vector3 = A + qu * skel.get_bone_pose_position(il)
		var C: Vector3 = B + ql * skel.get_bone_pose_position(ift)
		# ponto do pé no mundo: Z do boneco = frente, X = esquerda
		var wx: float = p["x"] + (C.z * ca + C.x * sa) / u; var wy: float = p["y"] + (C.z * sa - C.x * ca) / u
		var dh: float = clampf(wrld.surf_h(wx, wy) - h0, -2.6, 2.6)
		var key: String = "fl" if side == "Left" else "fr"
		M[key] += (dh - float(M[key])) * (1.0 - exp(-dt * 14.0))
		menor = minf(menor, float(M[key]))
		var hf: float = wrld.surf_h(wx + ca * 1.4, wy + sa * 1.4) - wrld.surf_h(wx - ca * 1.4, wy - sa * 1.4)
		ff.append([iu, il, ift, qu, ql, qf, A, B, C, float(M[key]) * u, clampf(atan2(hf, 2.8), -0.5, 0.5)])
	M["hip"] += (menor - float(M["hip"])) * (1.0 - exp(-dt * 12.0))
	var des := Vector3(bal * 0.011 * id * R["restWP"][hip].y, float(M["hip"]) * u - absf(bal) * 0.004 * id * R["restWP"][hip].y, 0.0)
	hpos += des
	skel.set_bone_pose_position(hip, hpos)
	for e in ff: _leg(skel, hq, e, des)

func _leg(skel: Skeleton3D, hq: Quaternion, e: Array, des: Vector3) -> void:
	var up: float = e[9]
	var A: Vector3 = e[6] + des; var T: Vector3 = e[8] + Vector3(0.0, up, 0.0)
	if (T - e[8] - des).length_squared() < 1e-6 and absf(e[10]) < 0.01: return
	var la: float = (e[7] - e[6]).length(); var lb: float = (e[8] - e[7]).length()
	var d: Vector3 = T - A; var D: float = d.length(); d /= maxf(D, 1e-5)
	D = clampf(D, absf(la - lb) * 1.05, (la + lb) * 0.998)
	var old: Vector3 = (e[8] - e[6]).normalized()
	var knee: Vector3 = e[7] - e[6]; knee -= old * knee.dot(old)
	var pole: Vector3 = (knee.normalized() + Vector3(0.0, 0.0, 0.25)).normalized() if knee.length_squared() > 1e-8 else Vector3.BACK
	pole = (pole - d * pole.dot(d)).normalized()
	var c: float = clampf((la * la + D * D - lb * lb) / (2.0 * la * D), -1.0, 1.0)
	var u1: Vector3 = d * c + pole * sqrt(maxf(0.0, 1.0 - c * c))
	var B: Vector3 = A + u1 * la
	var u2: Vector3 = (A + d * D - B).normalized()
	var qu: Quaternion = (MiradorGunPose.quat_from_unit(e[7] - e[6], u1) * e[3]).normalized()
	var ql: Quaternion = (MiradorGunPose.quat_from_unit(e[8] - e[7], u2) * e[4]).normalized()
	skel.set_bone_pose_rotation(e[0], (hq.inverse() * qu).normalized())
	skel.set_bone_pose_rotation(e[1], (qu.inverse() * ql).normalized())
	skel.set_bone_pose_rotation(e[2], (ql.inverse() * Quaternion(Vector3.RIGHT, -e[10]) * e[5]).normalized())
