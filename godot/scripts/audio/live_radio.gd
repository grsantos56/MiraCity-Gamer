class_name MiradorLiveRadio
extends Node
## Rádio online real estilo Euro Truck Simulator 2 (HTTP/HTTPS Icecast/Shoutcast MP3 ao vivo).
## - Estação padrão: Rádio Radial 87.9 FM (Mirador - MA)
## - Suporta adicionar/remover streams personalizados salvos em user://live_streams_v2.json
## - Suporta colar linhas no formato do ETS2 (url|nome|genero)
## - Transporte direto via StreamPeerTCP + StreamPeerTLS (compatível com Shoutcast HTTP/1.0, ICY e Icecast)
## - Decodificação nativa de frames MP3 em thread de fundo com buffer duplo contínuo (zero travamentos)

const STREAMS_PATH: String = "user://live_streams_v2.json"

const DEFAULT_STATIONS: Array = [
	{"name": "Rádio Radial 87.9 FM", "genre": "Mirador - MA · Ao Vivo", "url": "https://live10.livemus.com.br:27662/stream"},
]

# Tabelas MPEG Layer III (bitrate em kbps e sample rate em Hz)
const BR_V1: Array = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0]
const BR_V2: Array = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160, 0]
const SR_V1: Array = [44100, 48000, 32000, 0]
const SR_V2: Array = [22050, 24000, 16000, 0]
const SR_V25: Array = [11025, 12000, 8000, 0]

var stations: Array = []
var current_index: int = 0 # 0 = desligado, 1..stations.size() = rádio real
var status_text: String = "Desligado"
var is_streaming_ok: bool = false

var _players: Array = []
var _active_slot: int = 0
var _crossfade_t: float = 0.0
var _vol_linear: float = 0.0

var _mutex: Mutex = Mutex.new()
var _thread: Thread = null
var _stop_flag: bool = false
var _gen_id: int = 0
var _target_url: String = ""
var _chunk_queue: Array = []
var _thread_status: String = "idle"
var _thread_err: String = ""
var _buf_pct: int = 0

func _ready() -> void:
	load_stations()
	for _i in range(2):
		var p := AudioStreamPlayer.new()
		p.bus = "Music"
		p.volume_db = -80.0
		add_child(p)
		_players.append(p)
	_thread = Thread.new()
	_thread.start(_worker_loop)

func _exit_tree() -> void:
	_mutex.lock()
	_stop_flag = true
	_gen_id += 1
	_mutex.unlock()
	if _thread != null and _thread.is_started():
		_thread.wait_to_finish()

func load_stations() -> void:
	stations.clear()
	if FileAccess.file_exists(STREAMS_PATH):
		var f: FileAccess = FileAccess.open(STREAMS_PATH, FileAccess.READ)
		if f != null:
			var parsed: Variant = JSON.parse_string(f.get_as_text())
			f.close()
			if parsed is Array and not parsed.is_empty():
				for item in parsed:
					if item is Dictionary and item.has("url") and not str(item["url"]).strip_edges().is_empty():
						stations.append({
							"name": str(item.get("name", "Rádio Personalizada")),
							"genre": str(item.get("genre", "Ao Vivo")),
							"url": str(item["url"]).strip_edges(),
							"custom": bool(item.get("custom", false)),
						})
	if stations.is_empty():
		reset_defaults()

func save_stations() -> void:
	var f: FileAccess = FileAccess.open(STREAMS_PATH, FileAccess.WRITE)
	if f != null:
		f.store_string(JSON.stringify(stations, "\t"))
		f.close()

func reset_defaults() -> void:
	stations.clear()
	for s in DEFAULT_STATIONS:
		stations.append({"name": s["name"], "genre": s["genre"], "url": s["url"], "custom": false})
	save_stations()

func _parse_ets2_line(raw: String) -> Dictionary:
	var line: String = raw.strip_edges()
	# Aceita linha completa do live_streams.sii: stream_data[0]: "http://...|Nome|Gênero|PT|128|0"
	var q1: int = line.find("\"")
	var q2: int = line.rfind("\"")
	if q1 >= 0 and q2 > q1:
		line = line.substr(q1 + 1, q2 - q1 - 1).strip_edges()
	var url: String = line
	var nm: String = ""
	var gn: String = ""
	if line.find("|") >= 0:
		var parts: PackedStringArray = line.split("|")
		url = parts[0].strip_edges()
		if parts.size() > 1: nm = parts[1].strip_edges()
		if parts.size() > 2: gn = parts[2].strip_edges()
	return {"url": url, "name": nm, "genre": gn}

func add_station(p_name: String, p_genre: String, p_url: String) -> Dictionary:
	var parsed: Dictionary = _parse_ets2_line(p_url)
	var raw_url: String = str(parsed["url"])
	var nm: String = p_name.strip_edges()
	var gn: String = p_genre.strip_edges()
	if nm.is_empty(): nm = str(parsed["name"])
	if gn.is_empty(): gn = str(parsed["genre"])
	if raw_url.is_empty() or (not raw_url.begins_with("http://") and not raw_url.begins_with("https://")):
		return {"ok": false, "err": "Informe uma URL http:// ou https:// (ou cole a linha do live_streams.sii)"}
	if nm.is_empty(): nm = "Rádio " + str(stations.size() + 1)
	if gn.is_empty(): gn = "Ao Vivo"
	var entry: Dictionary = {"name": nm, "genre": gn, "url": raw_url, "custom": true}
	stations.append(entry)
	save_stations()
	return {"ok": true, "index": stations.size(), "entry": entry}

func import_sii_file(path: String) -> Dictionary:
	if not FileAccess.file_exists(path):
		return {"ok": false, "err": "Arquivo não encontrado"}
	var f: FileAccess = FileAccess.open(path, FileAccess.READ)
	if f == null:
		return {"ok": false, "err": "Não foi possível abrir o arquivo"}
	var txt: String = f.get_as_text()
	f.close()
	var existing: Dictionary = {}
	for s in stations:
		existing[str(s["url"])] = true
	var added: int = 0
	for raw_ln in txt.replace("\r\n", "\n").split("\n"):
		var ln: String = raw_ln.strip_edges()
		if not ln.begins_with("stream_data["):
			continue
		var p: Dictionary = _parse_ets2_line(ln)
		var u: String = str(p["url"])
		if u.is_empty() or (not u.begins_with("http://") and not u.begins_with("https://")):
			continue
		if existing.has(u):
			continue
		existing[u] = true
		var nm: String = str(p["name"])
		var gn: String = str(p["genre"])
		if nm.is_empty(): nm = "Rádio " + str(stations.size() + 1)
		if gn.is_empty(): gn = "RadioTrucker"
		stations.append({"name": nm, "genre": gn, "url": u, "custom": true})
		added += 1
	if added > 0:
		save_stations()
		return {"ok": true, "added": added}
	return {"ok": false, "err": "Nenhuma estação nova encontrada nesse .sii"}

func remove_station(idx_1based: int) -> void:
	var i: int = idx_1based - 1
	if i < 0 or i >= stations.size(): return
	stations.remove_at(i)
	save_stations()
	if current_index == idx_1based:
		select_station(0)
	elif current_index > idx_1based:
		current_index -= 1

func station_label(idx: int) -> String:
	if idx <= 0 or idx > stations.size():
		return "Rádio desligado"
	var s: Dictionary = stations[idx - 1]
	return str(s["name"]) + " · " + str(s["genre"])

func select_station(idx: int) -> void:
	var clamped: int = clampi(idx, 0, stations.size())
	if clamped == current_index and (clamped == 0 or not _target_url.is_empty()):
		return
	current_index = clamped
	is_streaming_ok = false
	for p in _players:
		p.stop(); p.stream = null; p.volume_db = -80.0
	_crossfade_t = 0.0

	var url: String = ""
	if clamped > 0:
		url = str(stations[clamped - 1]["url"])
		status_text = "Conectando: " + str(stations[clamped - 1]["name"]) + "…"
	else:
		status_text = "Desligado"

	_mutex.lock()
	_gen_id += 1
	_target_url = url
	_chunk_queue.clear()
	_thread_status = "connecting" if not url.is_empty() else "idle"
	_thread_err = ""
	_buf_pct = 0
	_mutex.unlock()

func update_radio(dt: float, target_vol: float) -> void:
	var rate: float = 24.0 if target_vol <= 0.0005 else 8.0
	_vol_linear = lerpf(_vol_linear, target_vol, minf(1.0, dt * rate))
	if current_index <= 0 or (target_vol <= 0.0005 and _vol_linear <= 0.002):
		_vol_linear = 0.0
		for p in _players:
			p.volume_db = -80.0
			if p.playing: p.stop()
		if current_index <= 0:
			is_streaming_ok = false
		return

	_mutex.lock()
	var st: String = _thread_status
	var err_msg: String = _thread_err
	var pct: int = _buf_pct
	var q_size: int = _chunk_queue.size()
	_mutex.unlock()

	var s_name: String = str(stations[current_index - 1]["name"])
	if st == "error":
		is_streaming_ok = false
		status_text = "Sem sinal (" + err_msg + ") · tocando reserva"
		for p in _players:
			if p.playing: p.stop()
		return
	elif st == "connecting":
		status_text = "Conectando: " + s_name + "…"
	elif st == "buffering" and not is_streaming_ok:
		status_text = "Carregando áudio: " + s_name + " (" + str(pct) + "%)"

	var cur: AudioStreamPlayer = _players[_active_slot]
	var nxt: AudioStreamPlayer = _players[1 - _active_slot]

	# Dispara o próximo chunk logo antes do atual terminar (crossfade suave de 35ms)
	var need_next: bool = false
	if not cur.playing:
		need_next = true
	elif cur.stream != null:
		var slen: float = cur.stream.get_length()
		if slen > 0.1:
			var rem: float = slen - cur.get_playback_position()
			if rem <= 0.045:
				need_next = true

	if need_next and q_size > 0:
		var next_chunk: Variant = null
		_mutex.lock()
		if not _chunk_queue.is_empty():
			next_chunk = _chunk_queue.pop_front()
		_mutex.unlock()
		if next_chunk != null:
			var wav_mp3 := AudioStreamMP3.new()
			wav_mp3.data = next_chunk
			wav_mp3.loop = false
			if wav_mp3.get_length() > 0.05:
				var init_db: float = linear_to_db(maxf(0.0001, maxf(_vol_linear, target_vol))) if maxf(_vol_linear, target_vol) > 0.001 else -80.0
				if not cur.playing:
					cur.stream = wav_mp3
					cur.volume_db = init_db
					cur.play()
					_crossfade_t = 0.0
				else:
					nxt.stream = wav_mp3
					nxt.volume_db = -80.0
					nxt.play()
					_active_slot = 1 - _active_slot
					_crossfade_t = 0.035
				is_streaming_ok = true
				status_text = "Ao vivo: " + s_name
			else:
				status_text = "Erro MP3 (" + str(next_chunk.size()) + "B)"

	if _crossfade_t > 0.0:
		_crossfade_t = maxf(0.0, _crossfade_t - dt)
		var k: float = 1.0 - _crossfade_t / 0.035
		var a: AudioStreamPlayer = _players[_active_slot]
		var b: AudioStreamPlayer = _players[1 - _active_slot]
		a.volume_db = linear_to_db(maxf(0.0001, _vol_linear * k)) if _vol_linear > 0.001 else -80.0
		b.volume_db = linear_to_db(maxf(0.0001, _vol_linear * (1.0 - k))) if _vol_linear > 0.001 else -80.0
		if _crossfade_t <= 0.0 and b.playing:
			b.stop()
	else:
		var a: AudioStreamPlayer = _players[_active_slot]
		var b: AudioStreamPlayer = _players[1 - _active_slot]
		a.volume_db = linear_to_db(maxf(0.0001, _vol_linear)) if _vol_linear > 0.001 else -80.0
		if b.playing: b.stop()

# ================== WORKER THREAD (TCP/TLS DIRETO PARA SHOUTCAST / ICECAST) ==================
func _worker_loop() -> void:
	while true:
		_mutex.lock()
		var stop_now: bool = _stop_flag
		var gen: int = _gen_id
		var url: String = _target_url
		_mutex.unlock()
		if stop_now: return
		if url.is_empty():
			OS.delay_msec(80)
			continue
		var ok: bool = _stream_url(url, gen)
		# Se HTTPS falhar em porta customizada (ex: Shoutcast), tenta HTTP direto como fallback
		if not ok and not _aborted(gen) and url.begins_with("https://"):
			_mutex.lock()
			if _gen_id == gen:
				_thread_status = "connecting"
				_thread_err = ""
			_mutex.unlock()
			var http_alt: String = "http://" + url.substr(8)
			_stream_url(http_alt, gen)
		# Se caiu ou trocou de estação, aguarda um instante antes de reconectar
		_mutex.lock()
		var still_same: bool = (not _stop_flag) and (_gen_id == gen) and (_target_url == url)
		_mutex.unlock()
		if still_same:
			for _k in range(25):
				OS.delay_msec(100)
				if _aborted(gen): break

func _parse_url(url: String) -> Dictionary:
	var use_tls: bool = url.begins_with("https://")
	var rest: String = url.substr(8 if use_tls else 7)
	var slash: int = rest.find("/")
	var host_port: String = rest.substr(0, slash) if slash >= 0 else rest
	var req_path: String = rest.substr(slash) if slash >= 0 else "/"
	var port: int = 443 if use_tls else 80
	var host: String = host_port
	var colon: int = host_port.rfind(":")
	if colon >= 0:
		host = host_port.substr(0, colon)
		var p_str: String = host_port.substr(colon + 1)
		if p_str.is_valid_int(): port = int(p_str)
	return {"tls": use_tls, "host": host, "port": port, "path": req_path}

func _set_err(gen: int, msg: String) -> void:
	_mutex.lock()
	if _gen_id == gen:
		_thread_status = "error"
		_thread_err = msg
	_mutex.unlock()

func _aborted(gen: int) -> bool:
	_mutex.lock()
	var a: bool = _stop_flag or _gen_id != gen
	_mutex.unlock()
	return a

static func _find_header_end(buf: PackedByteArray) -> Array:
	var n: int = buf.size()
	for i in range(n - 3):
		if buf[i] == 13 and buf[i + 1] == 10 and buf[i + 2] == 13 and buf[i + 3] == 10:
			return [i, 4]
	for i in range(n - 1):
		if buf[i] == 10 and buf[i + 1] == 10:
			return [i, 2]
	return [-1, 0]

func _close_peers(tcp: StreamPeerTCP, tls: StreamPeerTLS) -> void:
	if tls != null:
		tls.disconnect_from_stream()
	if tcp != null:
		tcp.disconnect_from_host()

func _stream_url(start_url: String, gen: int) -> bool:
	var cur_url: String = start_url
	var tcp: StreamPeerTCP = null
	var tls: StreamPeerTLS = null
	var peer: StreamPeer = null
	var raw := PackedByteArray()
	var connected_ok: bool = false

	for _redir in range(6):
		if _aborted(gen): return false
		var u: Dictionary = _parse_url(cur_url)
		tcp = StreamPeerTCP.new()
		tls = null
		var err: int = tcp.connect_to_host(str(u["host"]), int(u["port"]))
		if err != OK:
			_set_err(gen, "conexão TCP"); return false
		var deadline: int = Time.get_ticks_msec() + 9000
		while true:
			tcp.poll()
			var st: int = tcp.get_status()
			if st == StreamPeerTCP.STATUS_CONNECTED:
				break
			if st != StreamPeerTCP.STATUS_CONNECTING:
				_set_err(gen, "host indisponível"); _close_peers(tcp, null); return false
			if _aborted(gen): _close_peers(tcp, null); return false
			if Time.get_ticks_msec() > deadline:
				_set_err(gen, "tempo esgotado"); _close_peers(tcp, null); return false
			OS.delay_msec(15)
		tcp.set_no_delay(true)

		if bool(u["tls"]):
			tls = StreamPeerTLS.new()
			err = tls.connect_to_stream(tcp, str(u["host"]), TLSOptions.client_unsafe())
			if err != OK:
				_set_err(gen, "erro TLS"); _close_peers(tcp, tls); return false
			deadline = Time.get_ticks_msec() + 9000
			while true:
				tls.poll()
				var tst: int = tls.get_status()
				if tst == StreamPeerTLS.STATUS_CONNECTED:
					break
				if tst != StreamPeerTLS.STATUS_HANDSHAKING:
					_set_err(gen, "TLS recusado"); _close_peers(tcp, tls); return false
				if _aborted(gen): _close_peers(tcp, tls); return false
				if Time.get_ticks_msec() > deadline:
					_set_err(gen, "tempo esgotado TLS"); _close_peers(tcp, tls); return false
				OS.delay_msec(15)
			peer = tls
		else:
			peer = tcp

		var host_hdr: String = str(u["host"])
		var p_num: int = int(u["port"])
		if (bool(u["tls"]) and p_num != 443) or (not bool(u["tls"]) and p_num != 80):
			host_hdr += ":" + str(p_num)
		var req: String = (
			"GET " + str(u["path"]) + " HTTP/1.0\r\n"
			+ "Host: " + host_hdr + "\r\n"
			+ "User-Agent: MiradorRadio/1.0\r\n"
			+ "Accept: audio/mpeg, */*\r\n"
			+ "Icy-MetaData: 0\r\n"
			+ "Connection: close\r\n\r\n"
		)
		err = peer.put_data(req.to_utf8_buffer())
		if err != OK:
			_set_err(gen, "envio falhou"); _close_peers(tcp, tls); return false

		# Lê cabeçalhos HTTP / ICY até \r\n\r\n
		var hdr_buf := PackedByteArray()
		var hdr_text: String = ""
		raw = PackedByteArray()
		deadline = Time.get_ticks_msec() + 9000
		while true:
			if _aborted(gen): _close_peers(tcp, tls); return false
			if tls != null: tls.poll()
			else: tcp.poll()
			var avail: int = peer.get_available_bytes()
			if avail > 0:
				var res: Array = peer.get_partial_data(mini(avail, 8192))
				if int(res[0]) != OK:
					_set_err(gen, "leitura de cabeçalho"); _close_peers(tcp, tls); return false
				var part: PackedByteArray = res[1]
				if not part.is_empty():
					hdr_buf.append_array(part)
					var found: Array = _find_header_end(hdr_buf)
					if int(found[0]) >= 0:
						var idx: int = int(found[0])
						var slen: int = int(found[1])
						hdr_text = hdr_buf.slice(0, idx).get_string_from_utf8()
						if idx + slen < hdr_buf.size():
							raw = hdr_buf.slice(idx + slen)
						break
					if hdr_buf.size() > 16384:
						_set_err(gen, "cabeçalho inválido"); _close_peers(tcp, tls); return false
			else:
				var alive: bool = (tls.get_status() == StreamPeerTLS.STATUS_CONNECTED) if tls != null else (tcp.get_status() == StreamPeerTCP.STATUS_CONNECTED)
				if not alive:
					_set_err(gen, "conexão fechada"); _close_peers(tcp, tls); return false
				if Time.get_ticks_msec() > deadline:
					_set_err(gen, "sem resposta"); _close_peers(tcp, tls); return false
				OS.delay_msec(12)

		var lines: PackedStringArray = hdr_text.replace("\r\n", "\n").split("\n")
		var status_line: String = lines[0].strip_edges() if not lines.is_empty() else ""
		var sp: PackedStringArray = status_line.split(" ", false)
		var code: int = int(sp[1]) if (sp.size() >= 2 and sp[1].is_valid_int()) else 0
		if code in [301, 302, 303, 307, 308]:
			var loc: String = ""
			for ln in lines:
				if ln.to_lower().begins_with("location:"):
					loc = ln.substr(9).strip_edges(); break
			_close_peers(tcp, tls)
			if loc.is_empty():
				_set_err(gen, "redirect inválido"); return false
			if loc.begins_with("/"):
				cur_url = ("https://" if bool(u["tls"]) else "http://") + host_hdr + loc
			else:
				cur_url = loc
			continue
		if code != 200:
			_set_err(gen, "HTTP " + str(code)); _close_peers(tcp, tls); return false
		connected_ok = true
		break

	if not connected_ok:
		_set_err(gen, "muitos redirects"); _close_peers(tcp, tls); return false

	_mutex.lock()
	if _gen_id == gen:
		_thread_status = "buffering"
		_buf_pct = 0
	_mutex.unlock()

	var frame_buf := PackedByteArray()
	var frame_count: int = 0
	var first_chunk: bool = true
	var got_any_chunk: bool = false
	var idle_ticks: int = 0

	while not _aborted(gen):
		_mutex.lock()
		var qlen: int = _chunk_queue.size()
		_mutex.unlock()
		if qlen >= 4:
			OS.delay_msec(40)
			continue

		if tls != null: tls.poll()
		else: tcp.poll()
		var avail: int = peer.get_available_bytes()
		if avail > 0:
			idle_ticks = 0
			var res: Array = peer.get_partial_data(mini(avail, 16384))
			if int(res[0]) != OK:
				break
			var chunk: PackedByteArray = res[1]
			if not chunk.is_empty():
				raw.append_array(chunk)
		else:
			var alive: bool = (tls.get_status() == StreamPeerTLS.STATUS_CONNECTED) if tls != null else (tcp.get_status() == StreamPeerTCP.STATUS_CONNECTED)
			if not alive:
				break
			idle_ticks += 1
			if idle_ticks > 800: # ~10s sem dados
				break
			OS.delay_msec(12)

		if raw.size() < 4:
			continue

		# Extrai frames MP3 completos e alinhados pelo cabeçalho MPEG
		var pos: int = 0
		var rsz: int = raw.size()
		while pos + 4 <= rsz:
			if raw[pos] != 0xFF or (raw[pos + 1] & 0xE0) != 0xE0:
				pos += 1
				continue
			var flen: int = _mp3_frame_len(raw, pos)
			if flen < 24 or flen > 2880:
				pos += 1
				continue
			if pos + flen + 2 > rsz:
				break
			if raw[pos + flen] != 0xFF or (raw[pos + flen + 1] & 0xE0) != 0xE0:
				pos += 1
				continue
			frame_buf.append_array(raw.slice(pos, pos + flen))
			frame_count += 1
			pos += flen

			var target_frames: int = 35 if first_chunk else 115 # ~0.9s no 1º pacote, ~3.0s nos demais
			if first_chunk:
				_mutex.lock()
				if _gen_id == gen:
					_buf_pct = mini(99, int(frame_count * 100 / target_frames))
				_mutex.unlock()
			if frame_count >= target_frames:
				var ready_bytes: PackedByteArray = frame_buf
				frame_buf = PackedByteArray()
				frame_count = 0
				first_chunk = false
				got_any_chunk = true
				_mutex.lock()
				if _gen_id == gen:
					_thread_status = "streaming"
					_chunk_queue.append(ready_bytes)
				_mutex.unlock()
		if pos > 0:
			raw = raw.slice(pos) if pos < rsz else PackedByteArray()

	_close_peers(tcp, tls)
	if not got_any_chunk and not _aborted(gen):
		_set_err(gen, "sem áudio MP3")
	return got_any_chunk

static func _mp3_frame_len(buf: PackedByteArray, off: int) -> int:
	var b1: int = buf[off + 1]
	var b2: int = buf[off + 2]
	var ver: int = (b1 >> 3) & 0x03
	var layer: int = (b1 >> 1) & 0x03
	if ver == 1 or layer != 1: # apenas Layer III válido
		return -1
	var br_idx: int = (b2 >> 4) & 0x0F
	var sr_idx: int = (b2 >> 2) & 0x03
	var pad: int = (b2 >> 1) & 0x01
	if br_idx == 0 or br_idx == 15 or sr_idx == 3:
		return -1
	var br: int = BR_V1[br_idx] if ver == 3 else BR_V2[br_idx]
	var sr: int = SR_V1[sr_idx] if ver == 3 else (SR_V2[sr_idx] if ver == 2 else SR_V25[sr_idx])
	if br <= 0 or sr <= 0:
		return -1
	var coeff: int = 144000 if ver == 3 else 72000
	return int((coeff * br) / sr) + pad
