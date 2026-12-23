class_name MiradorGunPose
extends RefCounted
## Cinemática inversa (IK) dos braços nas armas, juntas de dedos procedurais e recuo de disparo.

const GUN_HOLD: Dictionary = {
	"Pistol_1": {"g": [-0.05, 0.02], "t": 0.22},
	"Pistol_2": {"g": [-0.05, 0.02], "t": 0.22},
	"Pistol_5": {"g": [-0.03, 0.0], "t": 0.22},
	"Revolver_1": {"g": [-0.06, -0.05], "t": 0.35},
	"Revolver_3": {"g": [-0.05, -0.05], "t": 0.35},
	"SubmachineGun_1": {"g": [-0.08, -0.05], "t": 0.3, "f": [1.5, 0.46], "fm": 1.35, "b": 0.5},
	"SubmachineGun_2": {"g": [-0.08, -0.05], "t": 0.3, "f": [1.5, 0.4], "fm": 1.3, "b": 0.3},
	"SubmachineGun_3": {"g": [0.0, -0.08], "t": 0.1, "f": [1.5, 0.0], "fm": 1.5, "v": 1, "b": 0.4},
	"SubmachineGun_5": {"g": [-0.08, -0.05], "t": 0.3, "f": [1.9, 0.4], "fm": 1.3, "b": 0.3},
	"Shotgun_1": {"g": [-0.12, 0.02], "t": 0.75, "f": [2.2, -0.1], "fm": 1.45, "b": 0.12},
	"Shotgun_3": {"g": [-0.12, 0.02], "t": 0.75, "f": [2.1, -0.14], "fm": 1.45, "b": 0.15},
	"Shotgun_4": {"g": [-0.12, 0.02], "t": 0.75, "f": [1.8, -0.08], "fm": 1.2, "b": 0.15},
	"Shotgun_SawedOff": {"g": [-0.12, 0.0], "t": 0.65, "f": [1.9, 0.16], "fm": 1.3, "b": 0.1},
	"AssaultRifle_2": {"g": [-0.02, 0.0], "t": 0.25, "f": [1.95, 0.4], "fm": 1.6, "b": 0.2},
	"AssaultRifle_3": {"g": [-0.02, 0.0], "t": 0.25, "f": [1.95, 0.4], "fm": 1.6, "b": 0.5},
	"AssaultRifle_5": {"g": [-0.02, 0.0], "t": 0.25, "f": [1.95, 0.4], "fm": 1.6, "b": 0.2},
	"AssaultRifle2_1": {"g": [-0.08, 0.02], "t": 0.35, "f": [1.75, 0.47], "fm": 1.3, "b": 0.4},
	"SniperRifle_6": {"g": [-0.15, 0.0], "t": 0.6, "f": [1.9, 0.03], "fm": 1.1, "b": 0.05},
	"rpg": {"g": [1.2, -1.3], "t": 0.1, "f": [3.6, -1.1], "fm": 2.6, "v": 1, "b": 0.0},
}

const IK_CHAIN: Array = [["Hips", ""], ["Spine", "Hips"], ["Spine1", "Spine"], ["Spine2", "Spine1"], ["LeftShoulder", "Spine2"], ["LeftArm", "LeftShoulder"], ["RightShoulder", "Spine2"], ["RightArm", "RightShoulder"]]
const ARM_B: Array = ["LeftArm", "LeftForeArm", "LeftHand", "RightArm", "RightForeArm", "RightHand"]
const FULL_BODY: Dictionary = {"hit": true, "jab": true, "cross": true, "elbow": true, "kick": true, "standup": true}

static func quat_from_unit(a: Vector3, b: Vector3) -> Quaternion:
	var va: Vector3 = a.normalized()
	var vb: Vector3 = b.normalized()
	var d: float = va.dot(vb)
	if d > 0.999999:
		return Quaternion.IDENTITY
	if d < -0.999999:
		var ax: Vector3 = Vector3.RIGHT.cross(va)
		if ax.length_squared() < 1e-6:
			ax = Vector3.UP.cross(va)
		return Quaternion(ax.normalized(), PI)
	return Quaternion(va, vb).normalized()

static func basis_q(d0: Vector3, n0: Vector3, d1: Vector3, n1: Vector3) -> Quaternion:
	var z0: Vector3 = d0.cross(n0).normalized()
	var y0: Vector3 = z0.cross(d0)
	var m0 := Basis(d0, y0, z0).transposed()
	var z1: Vector3 = d1.cross(n1).normalized()
	var y1: Vector3 = z1.cross(d1)
	var m1 := Basis(d1, y1, z1)
	return (m1 * m0).get_rotation_quaternion().normalized()

func add_fingers(R: Dictionary, D: Dictionary, pos: PackedVector3Array, si: PackedInt32Array, sw: PackedFloat32Array) -> void:
	if R.has("hand") and not R["hand"].is_empty():
		return
	R["hand"] = {}
	var bones: Array = D["bones"]
	var n: int = pos.size()
	var wp: Array = []
	var wq: Array = []
	wp.resize(bones.size()); wq.resize(bones.size())
	for i in range(bones.size()):
		var b: Array = bones[i]
		var lp := Vector3(b[2], b[3], b[4])
		var lq := Quaternion(b[5], b[6], b[7], b[8]).normalized()
		var p: int = int(b[1])
		if p < 0:
			wp[i] = lp; wq[i] = lq
		else:
			wp[i] = wp[p] + (wq[p] * lp)
			wq[i] = (wq[p] * lq).normalized()

	var find_b: Callable = func(nm: String) -> int:
		for i in range(bones.size()):
			if bones[i][0] == nm: return i
		return -1
	var ss: Callable = func(a: float, b: float, x: float) -> float:
		var t: float = clampf((x - a) / (b - a), 0.0, 1.0)
		return t * t * (3.0 - 2.0 * t)

	for pair in [["Left", 1.0], ["Right", -1.0]]:
		var side: String = pair[0]; var sx: float = pair[1]
		var hi: int = find_b.call(side + "Hand")
		var ex: int = find_b.call(side + "HandMiddle4")
		var fai: int = find_b.call(side + "ForeArm")
		var h: Vector3 = wp[hi]; var hq: Quaternion = wq[hi]; var hinv: Quaternion = hq.inverse()
		var vs: Array = []
		for i in range(n):
			var w: float = 0.0
			for k in range(4):
				var bn: int = si[i * 4 + k]
				if bn == hi or (ex >= 0 and bn == ex):
					w += sw[i * 4 + k]
			if w > 90.0 / 255.0:
				vs.append([i, pos[i] - h])
		var dir: Vector3 = (h - wp[fai]).normalized()
		var flen: float = 0.0
		for _it in range(3):
			flen = 0.0
			for item in vs:
				flen = maxf(flen, item[1].dot(dir))
			var c := Vector3.ZERO; var m: int = 0
			for item in vs:
				if item[1].dot(dir) > flen * 0.62:
					c += item[1]; m += 1
			if m > 0: dir = c.normalized()
		var a: Vector3 = dir.cross(Vector3.BACK if absf(dir.z) < 0.8 else Vector3.UP).normalized()
		var b: Vector3 = dir.cross(a)
		var tip: Array = []
		for item in vs:
			if item[1].dot(dir) > flen * 0.68: tip.append(item)
		var pal := Vector3.ZERO; var bt: float = 1e9
		for k in range(36):
			var t: float = float(k) * PI / 36.0
			var q: Vector3 = a * cos(t) + b * sin(t)
			var lo: float = 1e9; var hh: float = -1e9
			for item in tip:
				var d: float = item[1].dot(q)
				if d < lo: lo = d
				if d > hh: hh = d
			if hh - lo < bt: bt = hh - lo; pal = q
		if pal.x * dir.y * sx - pal.y * dir.x * sx < 0.0:
			pal = -pal
		var lat: Vector3 = dir.cross(pal).normalized()
		if lat.z < 0.0: lat = -lat
		var wide: float = 0.0
		for item in tip:
			wide = maxf(wide, item[1].dot(lat))
		var f1: int = bones.size()
		var k1: float = 0.5; var k2: float = 0.74
		var o1: Vector3 = hinv * (dir * (flen * k1))
		var o2: Vector3 = hinv * (dir * (flen * (k2 - k1)))
		bones.append([side + "F1", hi, o1.x, o1.y, o1.z, 0.0, 0.0, 0.0, 1.0])
		bones.append([side + "F2", f1, o2.x, o2.y, o2.z, 0.0, 0.0, 0.0, 1.0])
		for item in vs:
			var vi: int = item[0]; var v: Vector3 = item[1]
			var t: float = v.dot(dir) / maxf(flen, 1e-5)
			if t < 0.4 or (t < 0.7 and v.dot(lat) > wide * 1.12):
				continue
			var A: float = ss.call(0.42, 0.58, t)
			var B: float = ss.call(0.67, 0.81, t)
			var W: Dictionary = {}
			for k in range(4):
				var bn: int = si[vi * 4 + k]; var wv: float = sw[vi * 4 + k]
				if wv <= 0.0: continue
				if bn == hi or (ex >= 0 and bn == ex):
					var w0: float = wv * (1.0 - A); if w0 > 0.0: W[hi] = W.get(hi, 0.0) + w0
					var w1: float = wv * A * (1.0 - B); if w1 > 0.0: W[f1] = W.get(f1, 0.0) + w1
					var w2: float = wv * A * B; if w2 > 0.0: W[f1 + 1] = W.get(f1 + 1, 0.0) + w2
				else:
					W[bn] = W.get(bn, 0.0) + wv
			var L: Array = []
			for wk in W.keys(): L.append([wk, W[wk]])
			L.sort_custom(func(x, y): return x[1] > y[1])
			if L.size() > 4: L = L.slice(0, 4)
			var sum: float = 0.0
			for e in L: sum += e[1]
			if sum <= 0.0: sum = 1.0
			for k in range(4):
				if k < L.size():
					si[vi * 4 + k] = L[k][0]
					sw[vi * 4 + k] = L[k][1] / sum
				else:
					si[vi * 4 + k] = 0
					sw[vi * 4 + k] = 0.0
		R["hand"][side] = {"dir": dir, "pal": pal, "len": flen, "axis": (hinv * dir.cross(pal).normalized()).normalized()}

func curl(S: Dictionary, side: String, a: float, b: float) -> void:
	var h_info: Variant = S["R"]["hand"].get(side, null)
	if h_info == null: return
	var ax: Vector3 = h_info["axis"]
	var bi: Dictionary = S["R"]["bi"]
	var skel: Skeleton3D = S["skel"]
	var i1: int = bi.get(side + "F1", -1)
	var i2: int = bi.get(side + "F2", -1)
	if i1 >= 0: skel.set_bone_pose_rotation(i1, Quaternion(ax, a))
	if i2 >= 0: skel.set_bone_pose_rotation(i2, Quaternion(ax, b))

func _ik_node(S: Dictionary, P: Dictionary, Q: Dictionary, n: String, par: String) -> void:
	var idx: int = S["R"]["bi"].get(n, -1)
	if idx < 0: return
	var skel: Skeleton3D = S["skel"]
	var lp: Vector3 = skel.get_bone_pose_position(idx)
	var lq: Quaternion = skel.get_bone_pose_rotation(idx)
	if par.is_empty():
		P[n] = lp; Q[n] = lq
	else:
		P[n] = (Q[par] * lp) + P[par]
		Q[n] = (Q[par] * lq).normalized()

func arm_save(S: Dictionary) -> void:
	var skel: Skeleton3D = S["skel"]
	var bi: Dictionary = S["R"]["bi"]
	var arr: Array = []
	for nm in ARM_B:
		arr.append(skel.get_bone_pose_rotation(bi[nm]))
	S["armQ"] = arr
	S["armDirty"] = true

func arm_restore(S: Dictionary) -> void:
	if not S.get("armDirty", false): return
	var skel: Skeleton3D = S["skel"]
	var bi: Dictionary = S["R"]["bi"]
	var arr: Array = S["armQ"]
	for i in range(ARM_B.size()):
		skel.set_bone_pose_rotation(bi[ARM_B[i]], arr[i])
	S["armDirty"] = false

func arm_ik(S: Dictionary, P: Dictionary, Q: Dictionary, side: String, T: Vector3, hq: Quaternion, pole: Vector3, w: float, dobra: float = 9.0) -> Quaternion:
	var A: String = side + "Arm"; var F: String = side + "ForeArm"; var H: String = side + "Hand"
	var R: Dictionary = S["R"]; var bi: Dictionary = R["bi"]; var skel: Skeleton3D = S["skel"]
	var H0: Dictionary = R["hand"][side]
	var la: float = skel.get_bone_pose_position(bi[F]).length()
	var lf: float = skel.get_bone_pose_position(bi[H]).length()
	var a: Vector3 = P[A]
	var d: Vector3 = T - a
	var D: float = d.length()
	d = d / D if D > 1e-6 else Vector3.FORWARD
	D = clampf(D, absf(la - lf) * 1.05, (la + lf) * 0.995)
	var pl: Vector3 = (pole - d * pole.dot(d)).normalized()
	var ca: float = clampf((la * la + D * D - lf * lf) / maxf(2.0 * la * D, 1e-6), -1.0, 1.0)
	var up: Vector3 = d * ca + pl * sqrt(maxf(0.0, 1.0 - ca * ca))
	var el: Vector3 = a + up * la
	var wr: Vector3 = a + d * D
	var fo: Vector3 = (wr - el).normalized()
	# pulso de gente não dobra mais que "dobra"; devolve a correção para a arma continuar apontada
	var fix := Quaternion.IDENTITY
	var hd: Vector3 = (hq * R["restWQ"][bi[H]].inverse() * H0["dir"]).normalized()
	var ang: float = hd.angle_to(fo)
	if ang > dobra:
		fix = Quaternion(hd.cross(fo).normalized(), ang - dobra)
		hq = (fix * hq).normalized()
	var ra: Vector3 = (R["restWP"][bi[F]] - R["restWP"][bi[A]]).normalized()
	var rf: Vector3 = (R["restWP"][bi[H]] - R["restWP"][bi[F]]).normalized()
	var qa: Quaternion = (quat_from_unit(ra, up) * R["restWQ"][bi[A]]).normalized()
	var r0: Quaternion = quat_from_unit(rf, fo)
	var n0: Vector3 = r0 * H0["pal"]
	var n1: Vector3 = (hq * R["restWQ"][bi[H]].inverse()) * H0["pal"]
	n0 -= fo * n0.dot(fo); n1 -= fo * n1.dot(fo)
	var tw: float = atan2(n0.cross(n1).dot(fo), n0.dot(n1)) if (n0.length_squared() > 1e-6 and n1.length_squared() > 1e-6) else 0.0
	var qf: Quaternion = (Quaternion(fo, tw * 0.55) * r0 * R["restWQ"][bi[F]]).normalized()
	var q5: Quaternion = (Q[side + "Shoulder"].inverse() * qa).normalized()
	var q6: Quaternion = (qa.inverse() * qf).normalized()
	var q7: Quaternion = (qf.inverse() * hq).normalized()
	if w > 0.999:
		skel.set_bone_pose_rotation(bi[A], q5)
		skel.set_bone_pose_rotation(bi[F], q6)
		skel.set_bone_pose_rotation(bi[H], q7)
	else:
		skel.set_bone_pose_rotation(bi[A], skel.get_bone_pose_rotation(bi[A]).slerp(q5, w))
		skel.set_bone_pose_rotation(bi[F], skel.get_bone_pose_rotation(bi[F]).slerp(q6, w))
		skel.set_bone_pose_rotation(bi[H], skel.get_bone_pose_rotation(bi[H]).slerp(q7, w))
	return fix

func hold_for(S: Dictionary, name_k: String, sc: float) -> Dictionary:
	var key: String = name_k + str(sc)
	var R: Dictionary = S["R"]
	if not R.has("holds"): R["holds"] = {}
	if R["holds"].has(key): return R["holds"][key]
	var M: Dictionary = GUN_HOLD.get(name_k, GUN_HOLD["rpg"])
	var u: float = S["body"].scale.y
	var LR: float = R["hand"]["Right"]["len"] * u
	var LL: float = R["hand"]["Left"]["len"] * u
	var ct: float = cos(M["t"]); var st: float = sin(M["t"])
	var mk: Callable = func(side: String, d: Vector3, n: Vector3) -> Quaternion:
		return (basis_q(R["hand"][side]["dir"], R["hand"][side]["pal"], d.normalized(), n) * R["restWQ"][R["bi"][side + "Hand"]]).normalized()
	var dr := Vector3(ct, -st, -0.1)
	var rq: Quaternion = mk.call("Right", dr, Vector3(0.0, 0.0, -1.0))
	var rp: Vector3 = Vector3(M["g"][0] * sc, M["g"][1] * sc, 0.36) + dr * (-0.36 * LR)
	var lq: Quaternion; var lp: Vector3; var lx: int
	if not M.has("f"):
		var dl := Vector3(0.9, -0.28, 0.34)
		lq = mk.call("Left", dl, Vector3(-0.3, 0.1, 1.0).normalized())
		lp = Vector3(M["g"][0] * sc + 0.2, M["g"][1] * sc - 0.22, -0.5) + dl * (-0.38 * LL)
		lx = 0
	elif M.get("v", 0):
		var dl := Vector3(0.98, -0.12, 0.1)
		lq = mk.call("Left", dl, Vector3(0.0, 0.0, 1.0))
		lp = Vector3(0.0, M["f"][1] * sc, -0.36) + dl * (-0.36 * LL)
		lx = 1
	else:
		var dl := Vector3(0.74, 0.05, 0.67)
		lq = mk.call("Left", dl, Vector3(0.0, 1.0, 0.0))
		lp = Vector3(0.0, M["f"][1] * sc - 0.36, 0.05) + dl * (-0.42 * LL)
		lx = 1
	var o: Dictionary = {"M": M, "rq": rq, "rp": rp, "lq": lq, "lp": lp, "lx": lx}
	R["holds"][key] = o
	return o

## carregador na mão durante a troca
func _mag(S: Dictionary, on: bool, pos: Vector3, q: Quaternion, s: float, is_long: bool) -> void:
	if not on:
		if S.get("mag", null) != null: S["mag"].visible = false
		return
	if S.get("mag", null) == null:
		var bm := BoxMesh.new(); bm.size = Vector3(0.55, 1.9, 0.3)
		var mt := StandardMaterial3D.new(); mt.albedo_color = Color("#1b1c1f"); mt.roughness = 0.45; mt.metallic = 0.5
		var mi := MeshInstance3D.new(); mi.mesh = bm; mi.material_override = mt
		S["root"].add_child(mi); S["mag"] = mi
	var ry := Quaternion(Vector3.UP, PI * 0.5)
	S["mag"].visible = true
	S["mag"].scale = Vector3.ONE * (1.0 if is_long else 0.62)
	S["mag"].quaternion = (ry * q).normalized()
	S["mag"].position = ry * ((pos + q * Vector3(0.1, 0.55, 0.35) / s) * s)

func place_char_gun(p: Dictionary, S: Dictionary, dt: float) -> void:
	var G: Dictionary = GState.G
	var busted: bool = p["pk"] == "player" and G["deadKind"] == "busted"
	var w: Variant = p["weapon"] if (p["weapon"] != null and p["weapon"] != "fists" and p["alive"] and not busted and S["rd"] == null and not S["riding"] and p["down"] <= 0.0 and p["state"] != "surrender" and p.get("_carPose", null) == null) else null
	if S["gunKind"] != w:
		if S["gun"] != null:
			S["gun"].queue_free(); S["gun"] = null
		if w != null:
			var nm: Variant = GState.mesh_builder.gun_model_for(p, w)
			S["gunName"] = nm if nm != null else "rpg"
			S["gunSc"] = float(MiradorMeshBuilder.GUN_SCALE.get(w, 1.0)) if nm != null else 1.0
			S["gunBack"] = float(GData.GUND[nm]["x0"]) if nm != null else -5.0
			var gm: MeshInstance3D
			if nm != null:
				gm = GState.mesh_builder.gun_mesh(nm, S["gunSc"])
			else:
				gm = MeshInstance3D.new(); gm.mesh = GState.mesh_builder.rpg_mesh_geo(); gm.material_override = GState.mesh_builder.vc_mat; gm.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
			S["root"].add_child(gm)
			S["gun"] = gm
		S["gunKind"] = w; S["gw"] = 0.0; S["ga"] = 0.0 if S.get("lowGun", false) else 1.0
		var ck: float = 1.0 if S["R"].get("key", null) != null else 0.6
		curl(S, "Right", 1.35 if w != null else 0.22 * ck, 1.3 if w != null else 0.3 * ck)
		curl(S, "Left", 0.22 * ck, 0.3 * ck)
	if S["gun"] == null:
		if S.get("mag", null) != null: S["mag"].visible = false
		return

	var H: Dictionary = hold_for(S, S["gunName"], S["gunSc"])
	var M: Dictionary = H["M"]
	var is_long: bool = M.has("f")
	var rpg: bool = S["gunName"] == "rpg"
	var s: float = S["body"].scale.y; var u: float = 1.0 / s; var sc: float = S["gunSc"]
	var full: bool = S["shot"] != null and FULL_BODY.has(S["shot"])
	var since: float = G["clock"] - float(p.get("shotAt", -9.0))
	var k: float = minf(1.0, dt * (30.0 if since < 0.3 else 12.0))
	# recarga: arma sobe para o peito e a mão esquerda troca o carregador
	var ru: float = -1.0; var re: float = 0.0
	if p["pk"] == "player" and float(p.get("reT", 0.0)) > 0.0 and float(p.get("reM", 0.0)) > 0.0 and not rpg and not full:
		ru = clampf(1.0 - float(p["reT"]) / float(p["reM"]), 0.0, 1.0)
		re = smoothstep(0.0, 0.14, ru) * (1.0 - smoothstep(0.86, 1.0, ru))
	var t_ga: float = 0.0 if S.get("lowGun", false) else 1.0
	S["ga"] += (t_ga - S["ga"]) * k
	if absf(S["ga"] - t_ga) < 0.005: S["ga"] = t_ga
	var tw: float = 0.0 if full else (1.0 if (is_long or (ru >= 0.0 and ru < 0.9)) else (0.0 if S.get("lowGun", false) else 1.0))
	S["gw"] += (tw - S["gw"]) * k
	if absf(S["gw"] - tw) < 0.005: S["gw"] = tw

	arm_save(S)
	var P: Dictionary = {}; var Q: Dictionary = {}
	for pair in IK_CHAIN:
		_ik_node(S, P, Q, pair[0], pair[1])
	var gw: float = S["gw"]
	var sr: Vector3 = P["RightArm"]; var sl: Vector3 = P["LeftArm"]
	var skel: Skeleton3D = S["skel"]; var bi: Dictionary = S["R"]["bi"]
	var reach: float = (skel.get_bone_pose_position(bi["LeftForeArm"]).length() + skel.get_bone_pose_position(bi["LeftHand"]).length()) * 0.97
	var fm: float = float(M.get("fm", 0.0)) if (M.get("v", 0) or not is_long) else lerpf(minf(float(M.get("fm", 0.0)), 1.1), float(M.get("fm", 0.0)), S["ga"])

	var fix := Quaternion.IDENTITY
	if gw > 0.0:
		var cx: float = (sr.x + sl.x) * 0.5; var cy: float = (sr.y + sl.y) * 0.5; var cz: float = (sr.z + sl.z) * 0.5
		var go: Vector3; var gd: Vector3
		if rpg:
			go = Vector3(sr.x - 0.35 * u, sr.y + 1.25 * u, sr.z + 0.6 * u); gd = Vector3(0.0, 0.02, 1.0)
		elif is_long:
			go = Vector3(sr.x + 0.55 * u, sr.y + (0.72 - float(M.get("b", 0.0)) * sc) * u, sr.z + clampf(-S["gunBack"] * sc + 0.75, 2.7, 3.7) * u)
			gd = Vector3(0.0, 0.0, 1.0)
		else:
			go = Vector3(cx - 0.25 * u, cy + 0.75 * u, cz + 4.75 * u); gd = Vector3(0.0, 0.0, 1.0)
		# acompanha a mira para cima e para baixo, girando em volta dos ombros
		var ap: float = float(S["m"]["ap"]) * float(S["m"]["aim"]) if S.has("m") else 0.0
		if absf(ap) > 0.002:
			var qx := Quaternion(Vector3.RIGHT, ap); var c0 := Vector3(cx, cy, cz)
			go = c0 + qx * (go - c0); gd = qx * gd
		if is_long:
			var go2: Vector3 = go if rpg else Vector3(cx - 1.0 * u, cy - 3.1 * u, cz + 2.35 * u)
			var gd2: Vector3 = Vector3(0.0, 0.3, 1.0) if rpg else Vector3(0.85, -0.42, 0.42)
			go = go.lerp(go2, 1.0 - S["ga"]); gd = gd.lerp(gd2, 1.0 - S["ga"])
		if re > 0.0:
			go = go.lerp(Vector3(cx - (0.7 if is_long else 0.3) * u, cy - 1.5 * u, cz + (2.5 if is_long else 3.1) * u), re)
			gd = gd.lerp(Vector3(0.38, 0.34, 1.0), re)
		var kick: float = (1.0 - since / 0.16) * (1.7 if (w == "shotgun" or w == "sniper" or rpg) else (1.0 if w == "pistol" else 0.5)) if (since >= 0.0 and since < 0.16) else 0.0
		if kick > 0.0:
			go.z -= 0.3 * u * kick; gd.y += 0.07 * kick
		gd = gd.normalized()
		var gb: Vector3 = gd.cross(Vector3.UP).normalized()
		var ga: Vector3 = gb.cross(gd)
		var gq: Quaternion = Basis(gd, ga, gb).get_rotation_quaternion().normalized()
		if re > 0.0: gq = (Quaternion(gd, -0.55 * re) * gq).normalized() # vira a arma para ver o encaixe
		var gt: Vector3 = H["lp"]
		if H["lx"] != 0: gt.x += fm * sc
		var rel: Vector3 = (gq * (gt * u)) + go - sl
		var far: float = rel.length() - reach
		if far > 0.0:
			go -= rel.normalized() * minf(far, 2.5 * u)
		var cot: float = lerpf(1.0, clampf(0.85 - float(M["t"]), 0.15, 0.7), S["ga"] * (1.0 - re)) if is_long and not rpg else 1.0 # cotovelo mais aberto quando o cabo é deitado
		fix = arm_ik(S, P, Q, "Right", (gq * (H["rp"] * u)) + go, (gq * H["rq"]).normalized(), Vector3(-0.75, -cot, -0.15), gw, 1.05)

	if not is_long and gw < 1.0 and not full:
		var ra_q: Quaternion = skel.get_bone_pose_rotation(bi["RightArm"])
		var rsh: Quaternion = Q["RightShoulder"]
		ra_q = (rsh.inverse() * Quaternion(Vector3.BACK, -0.2 * (1.0 - gw)) * rsh * ra_q).normalized()
		skel.set_bone_pose_rotation(bi["RightArm"], ra_q)

	_ik_node(S, P, Q, "RightArm", "RightShoulder")
	_ik_node(S, P, Q, "RightForeArm", "RightArm")
	_ik_node(S, P, Q, "RightHand", "RightForeArm")
	var gq_final: Quaternion = (Quaternion.IDENTITY.slerp(fix.inverse(), gw) * Q["RightHand"] * H["rq"].inverse()).normalized()
	var go_final: Vector3 = (gq_final * (H["rp"] * -u)) + P["RightHand"]
	if gw > 0.0:
		var x_v: float = float(M["f"][0]) if H["lx"] != 0 else 0.0
		var gt: Vector3 = Vector3.ZERO
		for _i in range(5):
			gt = H["lp"]
			gt.x += x_v * sc
			gt = (gq_final * (gt * u)) + go_final
			if H["lx"] == 0 or x_v <= fm or gt.distance_to(sl) <= reach:
				break
			x_v = maxf(fm, x_v - (float(M["f"][0]) - fm) * 0.25)
		var pente: bool = false
		if ru >= 0.0:
			var enc: Vector3 = (gq_final * (Vector3((0.95 if is_long else 0.0) * sc, -0.95 * sc, 0.0) * u)) + go_final - (gq_final * (Vector3(0.0, 0.25, 0.0) * u))
			var cinto: Vector3 = P["Hips"] + Vector3(1.5, 1.3, 1.5) * u
			var v: float = 0.0; var longe: float = 0.0 # 0 na arma, 1 no encaixe; longe: 0 encaixe, 1 cinto
			if w == "shotgun": # cartucho por cartucho
				v = smoothstep(0.08, 0.2, ru) * (1.0 - smoothstep(0.84, 0.95, ru))
				longe = 0.5 - 0.5 * cos(clampf((ru - 0.14) / 0.7, 0.0, 1.0) * TAU * 3.0); longe *= 0.8
			else:
				v = smoothstep(0.06, 0.2, ru) * (1.0 - smoothstep(0.76, 0.92, ru))
				longe = smoothstep(0.24, 0.42, ru) * (1.0 - smoothstep(0.46, 0.66, ru))
				pente = ru > 0.2 and ru < 0.68
			gt = gt.lerp(enc.lerp(cinto, longe), v)
			if ru > 0.7 and ru < 0.8 and w != "shotgun": gt.y += sin((ru - 0.7) / 0.1 * PI) * 0.35 * u # tapa para travar
		fix = arm_ik(S, P, Q, "Left", gt, (gq_final * H["lq"]).normalized(), Vector3(0.45, -1.0, 0.0), gw, 1.15 if (is_long or ru >= 0.0) else 9.0)
		_mag(S, pente, gt, gq_final, s, is_long)
	curl(S, "Left", lerpf(0.22, 1.2 if (is_long and not M.get("v", 0)) else 1.25, gw), lerpf(0.3, 1.15 if (is_long and not M.get("v", 0)) else 1.2, gw))
	var ry := Quaternion(Vector3.UP, PI * 0.5)
	S["gun"].position = ry * (go_final * s)
	S["gun"].quaternion = (ry * gq_final).normalized()
