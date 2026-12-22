class_name MiradorRagdoll
extends RefCounted
## Boneco de pano (PBD) de 15 pontos com hastes rígidas, limites de dobra, colisão com chão/paredes,
## transferência de pose para o Skeleton3D e transição suave para a animação de levantar.

const RD_B: Array = ["Hips", "Spine2", "Head", "LeftArm", "LeftForeArm", "LeftHand", "RightArm", "RightForeArm", "RightHand", "LeftUpLeg", "LeftLeg", "LeftFoot", "RightUpLeg", "RightLeg", "RightFoot"]
const RD_M: Array = [3.0, 2.6, 1.0, 1.0, 0.7, 0.45, 1.0, 0.7, 0.45, 1.8, 1.2, 0.6, 1.8, 1.2, 0.6]
const RD_R: Array = [1.7, 1.8, 1.5, 1.1, 0.9, 0.7, 1.1, 0.9, 0.7, 1.4, 1.1, 0.9, 1.4, 1.1, 0.9]
const RD_C: Array = [
	[0, 9, 1.0], [0, 12, 1.0], [9, 12, 1.0], [0, 1, 1.0], [1, 3, 1.0], [1, 6, 1.0], [3, 6, 1.0],
	[9, 3, 0.18], [12, 6, 0.18], [9, 6, 0.12], [12, 3, 0.12], [0, 3, 0.25], [0, 6, 0.25],
	[1, 2, 1.0], [2, 3, 0.5], [2, 6, 0.5],
	[3, 4, 1.0], [4, 5, 1.0], [6, 7, 1.0], [7, 8, 1.0], [9, 10, 1.0], [10, 11, 1.0], [12, 13, 1.0], [13, 14, 1.0],
]
const RD_L: Array = [[3, 5, 0.42], [6, 8, 0.42], [9, 11, 0.55], [12, 14, 0.55], [0, 2, 0.8], [10, 1, 0.6], [13, 1, 0.6]]
const RD_G: float = 130.0

func frame_q(u: Vector3, r: Vector3) -> Quaternion:
	var y: Vector3 = u.normalized() if u.length_squared() > 1e-8 else Vector3.UP
	var xv: Vector3 = r - y * r.dot(y)
	var x: Vector3 = xv.normalized() if xv.length_squared() > 1e-8 else (Vector3.RIGHT if absf(y.x) < 0.9 else Vector3.FORWARD).cross(y).normalized()
	var z: Vector3 = x.cross(y)
	return Basis(x, y, z).get_rotation_quaternion().normalized()

func rd_prep(R: Dictionary) -> Dictionary:
	if R.has("rdp"): return R["rdp"]
	var W: Array = R["restWP"]; var bi: Dictionary = R["bi"]
	var dir_f: Callable = func(a: String, b: String) -> Vector3: return (W[bi[b]] - W[bi[a]]).normalized()
	var hip_u: Vector3 = dir_f.call("Hips", "Spine2")
	var hip_r: Vector3 = dir_f.call("RightUpLeg", "LeftUpLeg")
	var mid: Vector3 = (W[bi["LeftArm"]] + W[bi["RightArm"]]) * 0.5
	var ch_u: Vector3 = (mid - W[bi["Spine2"]]).normalized()
	var ch_r: Vector3 = dir_f.call("RightArm", "LeftArm")
	var o: Dictionary = {
		"hipU": hip_u, "hipR": hip_r, "chU": ch_u, "chR": ch_r,
		"lim": {
			"LeftArm": dir_f.call("LeftArm", "LeftForeArm"), "LeftForeArm": dir_f.call("LeftForeArm", "LeftHand"),
			"RightArm": dir_f.call("RightArm", "RightForeArm"), "RightForeArm": dir_f.call("RightForeArm", "RightHand"),
			"LeftUpLeg": dir_f.call("LeftUpLeg", "LeftLeg"), "LeftLeg": dir_f.call("LeftLeg", "LeftFoot"),
			"RightUpLeg": dir_f.call("RightUpLeg", "RightLeg"), "RightLeg": dir_f.call("RightLeg", "RightFoot"),
			"Neck": dir_f.call("Neck", "Head"),
		},
		"neckOff": W[bi["Neck"]] - W[bi["Spine2"]],
		"hipQ": frame_q(hip_u, hip_r).inverse(),
		"chQ": frame_q(ch_u, ch_r).inverse(),
	}
	R["rdp"] = o
	return o

func _bone_world_pos(S: Dictionary, bone_name: String) -> Vector3:
	var skel: Skeleton3D = S["skel"]
	var idx: int = S["R"]["bi"][bone_name]
	return skel.global_transform * skel.get_bone_global_pose(idx).origin

func rd_create(S: Dictionary, vx: float, vy: float, vz: float) -> Dictionary:
	var n: int = RD_B.size()
	var X := PackedVector3Array(); X.resize(n)
	var V := PackedVector3Array(); V.resize(n)
	var O := PackedVector3Array(); O.resize(n)
	var GY := PackedFloat32Array(); GY.resize(n)
	for i in range(n):
		X[i] = _bone_world_pos(S, RD_B[i])
		V[i] = Vector3(vx, vz, vy)
	var C: Array = []
	for item in RD_C:
		var a: int = item[0]; var b: int = item[1]
		C.append([a, b, X[a].distance_to(X[b]), item[2], 0])
	var ext: Dictionary = {
		3: X[3].distance_to(X[4]) + X[4].distance_to(X[5]),
		6: X[6].distance_to(X[7]) + X[7].distance_to(X[8]),
		9: X[9].distance_to(X[10]) + X[10].distance_to(X[11]),
		12: X[12].distance_to(X[13]) + X[13].distance_to(X[14]),
		0: X[0].distance_to(X[1]) + X[1].distance_to(X[2]),
		10: X[10].distance_to(X[9]) + X[9].distance_to(X[0]) + X[0].distance_to(X[1]),
		13: X[13].distance_to(X[12]) + X[12].distance_to(X[0]) + X[0].distance_to(X[1]),
	}
	for item in RD_L:
		var a: int = item[0]; var b: int = item[1]
		C.append([a, b, float(ext.get(a, X[a].distance_to(X[b]))) * item[2], 1.0, 1])
	return {"X": X, "V": V, "O": O, "GY": GY, "C": C, "t": 0.0, "still": 0.0, "asleep": false, "done": false, "yaw": S["root"].rotation.y}

func rd_kick(rd: Dictionary, imp: Dictionary) -> void:
	var V: PackedVector3Array = rd["V"]
	var m: String = imp["mode"]
	for i in range(RD_B.size()):
		var k: float = 1.0; var kz: float = 1.0
		if m == "car":
			var leg: bool = i >= 9; var hip: bool = i == 0
			k = 1.15 if leg else (0.85 if hip else 0.55)
			kz = 0.55 if leg else (0.9 if hip else 1.25)
		elif m == "shot":
			k = 1.5 if (i == 1 or i == 2) else (0.9 if i == 0 else 0.55); kz = 0.6
		elif m == "blast" or m == "eject":
			k = 0.85 + randf() * 0.3; kz = 0.85 + randf() * 0.3
		elif m == "punch":
			k = 1.2 if i <= 2 else 0.6; kz = 0.5
		V[i] += Vector3(imp["vx"] * k, imp["vz"] * kz, imp["vy"] * k)
	rd["asleep"] = false; rd["still"] = 0.0

func rd_step(rd: Dictionary, h: float) -> void:
	var X: PackedVector3Array = rd["X"]
	var V: PackedVector3Array = rd["V"]
	var O: PackedVector3Array = rd["O"]
	var GY: PackedFloat32Array = rd["GY"]
	var n: int = RD_B.size()
	var wrld: Variant = GState.world
	for i in range(n):
		O[i] = X[i]
		V[i].y -= RD_G * h
		X[i] += V[i] * h
		GY[i] = wrld.surf_h(X[i].x, X[i].z) + RD_R[i]
	for _it in range(6):
		for c in rd["C"]:
			var a: int = c[0]; var b: int = c[1]
			var diff: Vector3 = X[b] - X[a]
			var d: float = diff.length()
			if d < 1e-4: d = 1e-4
			if c[4] != 0 and d >= c[2]: continue
			var wa: float = 1.0 / RD_M[a]; var wb: float = 1.0 / RD_M[b]
			var k: float = (d - c[2]) / d / (wa + wb) * c[3]
			X[a] += diff * (k * wa)
			X[b] -= diff * (k * wb)
		for i in range(n):
			if X[i].y < GY[i]: X[i].y = GY[i]
	var coll: Variant = GState.collision
	for i in [0, 1, 2]:
		var push: Vector2 = coll.circle_push(X[i].x, X[i].z, 2.2)
		if push.x != 0.0 or push.y != 0.0:
			for q in range(n):
				X[q].x += push.x; X[q].z += push.y
	var mx: float = 0.0
	for i in range(n):
		if X[i].y <= GY[i] + 0.15:
			X[i].x = X[i].x + (O[i].x - X[i].x) * 0.22
			X[i].z = X[i].z + (O[i].z - X[i].z) * 0.22
		V[i] = (X[i] - O[i]) / h * 0.995
		var s: float = V[i].length_squared()
		if s > mx: mx = s
	if mx < 16.0:
		rd["still"] += h
		if rd["still"] > 0.6: rd["asleep"] = true
	else:
		rd["still"] = 0.0

func rd_apply(S: Dictionary, rd: Dictionary) -> void:
	var R: Dictionary = S["R"]; var o: Dictionary = rd_prep(R)
	var X: PackedVector3Array = rd["X"]
	var skel: Skeleton3D = S["skel"]; var bi: Dictionary = R["bi"]
	var inv_m: Transform3D = skel.global_transform.affine_inverse()
	var P: Array = []; P.resize(RD_B.size())
	for i in range(RD_B.size()):
		P[i] = inv_m * X[i]

	var qh: Quaternion = (frame_q(P[1] - P[0], P[9] - P[12]) * o["hipQ"]).normalized()
	var w_hips: Quaternion = (qh * R["restWQ"][bi["Hips"]]).normalized()
	skel.set_bone_pose_rotation(bi["Hips"], w_hips)
	skel.set_bone_pose_position(bi["Hips"], P[0])

	var w_spine: Quaternion = (w_hips * R["restQ"][bi["Spine"]]).normalized()
	skel.set_bone_pose_rotation(bi["Spine"], R["restQ"][bi["Spine"]])
	var w_spine1: Quaternion = (w_spine * R["restQ"][bi["Spine1"]]).normalized()
	skel.set_bone_pose_rotation(bi["Spine1"], R["restQ"][bi["Spine1"]])

	var cu: Vector3 = (P[3] + P[6]) * 0.5 - P[1]
	var qc: Quaternion = (frame_q(cu, P[3] - P[6]) * o["chQ"]).normalized()
	var w_spine2: Quaternion = (qc * R["restWQ"][bi["Spine2"]]).normalized()
	skel.set_bone_pose_rotation(bi["Spine2"], (w_spine1.inverse() * w_spine2).normalized())

	var neck_pos: Vector3 = (qc * o["neckOff"]) + P[1]
	var set_dir: Callable = func(nm: String, parent_w: Quaternion, q_par: Quaternion, d: Vector3):
		if not bi.has(nm): return null
		var idx: int = bi[nm]
		var d0: Vector3 = (q_par * o["lim"][nm]).normalized()
		var q: Quaternion = (MiradorGunPose.quat_from_unit(d0, d.normalized()) * q_par).normalized()
		var w: Quaternion = (q * R["restWQ"][idx]).normalized()
		skel.set_bone_pose_rotation(idx, (parent_w.inverse() * w).normalized())
		return [w, q]

	set_dir.call("Neck", w_spine2, qc, P[2] - neck_pos)
	skel.set_bone_pose_rotation(bi["Head"], R["restQ"][bi["Head"]])

	for pair in [["Left", 3], ["Right", 6]]:
		var side: String = pair[0]; var a: int = pair[1]
		var pw: Quaternion = w_spine2
		if bi.has(side + "Shoulder"):
			var sh_i: int = bi[side + "Shoulder"]
			skel.set_bone_pose_rotation(sh_i, R["restQ"][sh_i])
			pw = (w_spine2 * R["restQ"][sh_i]).normalized()
		var ua: Variant = set_dir.call(side + "Arm", pw, qc, P[a + 1] - P[a])
		if ua != null:
			set_dir.call(side + "ForeArm", ua[0], ua[1], P[a + 2] - P[a + 1])
		skel.set_bone_pose_rotation(bi[side + "Hand"], R["restQ"][bi[side + "Hand"]])

	for pair in [["Left", 9], ["Right", 12]]:
		var side: String = pair[0]; var a: int = pair[1]
		var ul: Variant = set_dir.call(side + "UpLeg", w_hips, qh, P[a + 1] - P[a])
		if ul != null:
			set_dir.call(side + "Leg", ul[0], ul[1], P[a + 2] - P[a + 1])
		skel.set_bone_pose_rotation(bi[side + "Foot"], R["restQ"][bi[side + "Foot"]])

func rd_begin(p: Dictionary, S: Dictionary, imp: Dictionary) -> void:
	if S["rd"] == null:
		for k in S["acts"].keys():
			S["acts"][k]["running"] = false; S["w"][k] = 0.0
		S["shot"] = null; S["blendT"] = 0.0
		var sp: float = S["spd"]; var a: float = p["a"]
		S["rd"] = rd_create(S, cos(a) * sp * 0.6, sin(a) * sp * 0.6, 0.0)
	rd_kick(S["rd"], imp)
	S["rd"]["t"] = 0.0; S["spd"] = 0.0
	p["rag"] = true; p["rdP"] = null

func rd_cancel(p: Dictionary, S: Dictionary) -> void:
	S["rd"] = null; p["rag"] = false
	for k in S["acts"].keys():
		S["acts"][k]["running"] = false; S["w"][k] = 0.0

func rd_update(p: Dictionary, S: Dictionary, dt: float) -> bool:
	var rd: Dictionary = S["rd"]; var X: PackedVector3Array = rd["X"]
	if p["car"] != null or (p["alive"] and GMath.dist2(X[0].x, X[0].z, p["x"], p["y"]) > 60.0 * 60.0):
		rd_cancel(p, S); return false
	if not rd["asleep"]:
		var n: int = mini(4, maxi(1, int(ceil(dt / (1.0 / 90.0)))))
		for _i in range(n): rd_step(rd, dt / float(n))
	rd["t"] += dt
	p["x"] = X[0].x; p["y"] = X[0].z
	S["root"].position = Vector3(X[0].x, GState.world.surf_h(X[0].x, X[0].z), X[0].z)
	S["root"].rotation = Vector3(0.0, rd["yaw"], 0.0)
	rd_apply(S, rd)
	if not p["alive"]:
		if rd["asleep"] and p["rdP"] == null:
			p["rdP"] = {"X": X.duplicate(), "yaw": rd["yaw"]}
		return true
	p["down"] = maxf(p["down"], 0.3)
	if (rd["asleep"] and rd["t"] > 0.9) or rd["t"] > 3.2:
		rd_get_up(p, S)
	return true

func rd_get_up(p: Dictionary, S: Dictionary) -> void:
	var rd: Dictionary = S["rd"]; var X: PackedVector3Array = rd["X"]
	var hx: float = X[0].x; var hz: float = X[0].z
	var beta: float = atan2(X[2].z - hz, X[2].x - hx)
	for k in S["acts"].keys():
		S["acts"][k]["running"] = false; S["w"][k] = 0.0
	var a: Dictionary = GState.characters.ch_act(S, "standup")
	a["time"] = 0.0; a["timeScale"] = 1.0; a["running"] = true; a["paused"] = false; a["weight"] = 1.0
	S["w"]["standup"] = 1.0
	GState.characters.eval_mixer(S, 0.0)
	var root: Node3D = S["root"]
	var hp_loc: Vector3 = root.to_local(_bone_world_pos(S, "Hips"))
	var hd_loc: Vector3 = root.to_local(_bone_world_pos(S, "Head"))
	var a0: float = atan2(hd_loc.z - hp_loc.z, hd_loc.x - hp_loc.x)
	var yaw: float = a0 - beta
	p["a"] = -yaw
	root.rotation = Vector3(0.0, yaw, 0.0)
	root.position = Vector3(hx, GState.world.surf_h(hx, hz), hz)
	var hw: Vector3 = _bone_world_pos(S, "Hips")
	root.position.x += hx - hw.x; root.position.z += hz - hw.z
	p["x"] = root.position.x; p["y"] = root.position.z
	S["px"] = p["x"]; S["py"] = p["y"]; S["spd"] = 0.0; S["loco"] = "idle"
	rd_apply(S, rd)
	var skel: Skeleton3D = S["skel"]
	var snap: Array = []
	for i in range(skel.get_bone_count()):
		snap.append(skel.get_bone_pose_rotation(i))
	S["snap"] = snap; S["snapHip"] = skel.get_bone_pose_position(0)
	S["rd"] = null; p["rag"] = false
	a["time"] = 0.0; a["timeScale"] = 1.5; a["running"] = true
	S["shot"] = "standup"; S["shotT"] = S["R"]["clips"]["standup"]["duration"] / 1.5
	S["blendT"] = 0.4; S["dead"] = false
	p["down"] = S["shotT"] * 0.85

func rd_blend(S: Dictionary, dt: float) -> void:
	if S["blendT"] <= 0.0 or S["snap"] == null: return
	var w: float = clampf(S["blendT"] / 0.4, 0.0, 1.0)
	var skel: Skeleton3D = S["skel"]; var snap: Array = S["snap"]
	for i in range(snap.size()):
		skel.set_bone_pose_rotation(i, skel.get_bone_pose_rotation(i).slerp(snap[i], w))
	skel.set_bone_pose_position(0, skel.get_bone_pose_position(0).lerp(S["snapHip"], w))
	S["blendT"] -= dt
	if S["blendT"] <= 0.0: S["snap"] = null

func rd_restore(p: Dictionary, S: Dictionary) -> void:
	var rd: Dictionary = rd_create(S, 0.0, 0.0, 0.0)
	rd["X"] = p["rdP"]["X"].duplicate(); rd["yaw"] = p["rdP"]["yaw"]; rd["asleep"] = true
	S["rd"] = rd
	S["root"].position = Vector3(rd["X"][0].x, GState.world.surf_h(rd["X"][0].x, rd["X"][0].z), rd["X"][0].z)
	S["root"].rotation = Vector3(0.0, rd["yaw"], 0.0)
	rd_apply(S, rd)
