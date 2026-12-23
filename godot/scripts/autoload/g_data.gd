extends Node
## Carregador de dados JSON (OSM, prédios, DEM, animações, rigs, modelos 3D, texturas e armas)

var OSMD: Dictionary = {}
var BLDD: Array = []
var DEMD: Dictionary = {}
var ANIMD: Dictionary = {}
var RIGD: Dictionary = {}
var M3D: Dictionary = {}
var TEXD: Dictionary = {}
var GUND: Dictionary = {}

var tex_images: Dictionary = {} # key -> Image (RGBA8)
var tex_textures: Dictionary = {} # key -> ImageTexture
var normal_textures: Dictionary = {} # key -> ImageTexture (tangent-space normal map)
var roughness_textures: Dictionary = {} # key -> ImageTexture (grayscale roughness map)
var loaded: bool = false

const BB_ARVORE_META: Dictionary = {
	"w": 1.0885278550730044,
	"y0": -0.005388751757787181,
	"y1": 1.0831391033152171,
}

func load_all() -> bool:
	if loaded:
		return true
	OSMD = _load_json("res://data/osm.json")
	var bld: Variant = _load_json("res://data/buildings.json")
	BLDD = bld if bld is Array else []
	DEMD = _load_json("res://data/dem.json")
	ANIMD = _load_json("res://data/anim.json")
	RIGD = _load_json("res://data/rigs.json")
	M3D = _load_json("res://data/models.json")
	TEXD = _load_json("res://data/textures.json")
	GUND = _load_json("res://data/guns.json")
	if OSMD.is_empty() or DEMD.is_empty() or ANIMD.is_empty():
		push_error("GData: Falha ao carregar arquivos JSON em res://data/")
		return false
	TEXD["bbArvoreMeta"] = BB_ARVORE_META
	_decode_textures()
	loaded = true
	return true

func _load_json(path: String) -> Variant:
	var f: FileAccess = FileAccess.open(path, FileAccess.READ)
	if f == null:
		push_error("GData: Arquivo não encontrado: " + path)
		return {}
	var txt: String = f.get_as_text()
	f.close()
	var parsed: Variant = JSON.parse_string(txt)
	if parsed == null:
		push_error("GData: JSON inválido em " + path)
		return {}
	return parsed

func decode_data_url_image(data_url: String) -> Image:
	var comma: int = data_url.find(",")
	if comma < 0:
		return null
	var header: String = data_url.substr(0, comma).to_lower()
	var b64: String = data_url.substr(comma + 1)
	var raw: PackedByteArray = Marshalls.base64_to_raw(b64)
	var img: Image = Image.new()
	var err: int = ERR_INVALID_DATA
	if header.find("webp") >= 0:
		err = img.load_webp_from_buffer(raw)
	elif header.find("png") >= 0:
		err = img.load_png_from_buffer(raw)
	else:
		err = img.load_jpg_from_buffer(raw)
	if err != OK:
		push_error("GData: Erro ao decodificar imagem (" + str(err) + ") " + header)
		return null
	return img

func _decode_textures() -> void:
	for k in TEXD.keys():
		var v: Variant = TEXD[k]
		if v is String and v.begins_with("data:image/"):
			var img: Image = decode_data_url_image(v)
			if img != null:
				if k == "terra":
					img = _soft_soil(img)
				tex_images[k] = img

func _soft_soil(img: Image) -> Image:
	var out: Image = img.duplicate()
	if out.get_format() != Image.FORMAT_RGBA8:
		out.convert(Image.FORMAT_RGBA8)
	var raw: PackedByteArray = out.get_data()
	var n: int = raw.size()
	var i: int = 0
	while i < n:
		var r: float = float(raw[i])
		var g: float = float(raw[i + 1])
		var b: float = float(raw[i + 2])
		var l: float = r * 0.3 + g * 0.59 + b * 0.11
		raw[i] = clampi(int(l + (r - l) * 0.5 + 6.0), 0, 255)
		raw[i + 1] = clampi(int(l + (g - l) * 0.5 + 2.0), 0, 255)
		raw[i + 2] = clampi(int(l + (b - l) * 0.5 - 4.0), 0, 255)
		i += 4
	out.set_data(out.get_width(), out.get_height(), false, Image.FORMAT_RGBA8, raw)
	return out

func get_tex(k: String, generate_mipmaps: bool = true) -> ImageTexture:
	if tex_textures.has(k):
		return tex_textures[k]
	var img: Image = tex_images.get(k, null)
	if img == null:
		return null
	var copy: Image = img.duplicate()
	if generate_mipmaps and not copy.has_mipmaps():
		copy.generate_mipmaps()
	var t: ImageTexture = ImageTexture.create_from_image(copy)
	tex_textures[k] = t
	return t

func make_normal_tex_from_image(src: Image, strength: float = 1.6, max_dim: int = 256, wrap: bool = true) -> ImageTexture:
	if src == null or src.is_empty():
		return null
	var img: Image = src.duplicate()
	if img.get_format() != Image.FORMAT_RGBA8:
		img.convert(Image.FORMAT_RGBA8)
	var w: int = img.get_width()
	var h: int = img.get_height()
	if w > max_dim or h > max_dim:
		var scale_f: float = float(max_dim) / float(maxi(w, h))
		w = maxi(8, int(round(float(w) * scale_f)))
		h = maxi(8, int(round(float(h) * scale_f)))
		img.resize(w, h, Image.INTERPOLATE_BILINEAR)
	var raw: PackedByteArray = img.get_data()
	var lum := PackedFloat32Array()
	lum.resize(w * h)
	var inv255: float = 1.0 / 255.0
	for i in range(w * h):
		var o: int = i * 4
		lum[i] = (float(raw[o]) * 0.299 + float(raw[o + 1]) * 0.587 + float(raw[o + 2]) * 0.114) * inv255

	var out_raw := PackedByteArray()
	out_raw.resize(w * h * 4)
	for y in range(h):
		var ym: int = (y - 1 + h) % h if wrap else maxi(0, y - 1)
		var yp: int = (y + 1) % h if wrap else mini(h - 1, y + 1)
		var rm: int = ym * w
		var r0: int = y * w
		var rp: int = yp * w
		for x in range(w):
			var xm: int = (x - 1 + w) % w if wrap else maxi(0, x - 1)
			var xp: int = (x + 1) % w if wrap else mini(w - 1, x + 1)
			var tl: float = lum[rm + xm]; var tc: float = lum[rm + x]; var tr: float = lum[rm + xp]
			var ml: float = lum[r0 + xm]; var mr: float = lum[r0 + xp]
			var bl: float = lum[rp + xm]; var bc: float = lum[rp + x]; var br: float = lum[rp + xp]
			var dx: float = ((tr + 2.0 * mr + br) - (tl + 2.0 * ml + bl)) * strength
			var dy: float = ((bl + 2.0 * bc + br) - (tl + 2.0 * tc + tr)) * strength
			var nx: float = -dx
			var ny: float = -dy
			var nz: float = 1.0
			var inv_l: float = 1.0 / sqrt(nx * nx + ny * ny + nz * nz)
			var o: int = (r0 + x) * 4
			out_raw[o] = clampi(int((nx * inv_l * 0.5 + 0.5) * 255.0), 0, 255)
			out_raw[o + 1] = clampi(int((ny * inv_l * 0.5 + 0.5) * 255.0), 0, 255)
			out_raw[o + 2] = clampi(int((nz * inv_l * 0.5 + 0.5) * 255.0), 0, 255)
			out_raw[o + 3] = 255
	var nimg: Image = Image.create_from_data(w, h, false, Image.FORMAT_RGBA8, out_raw)
	nimg.generate_mipmaps()
	return ImageTexture.create_from_image(nimg)

func get_normal_tex(k: String, strength: float = 1.6, max_dim: int = 256) -> ImageTexture:
	var ck: String = k + "_" + str(int(round(strength * 10.0)))
	if normal_textures.has(ck):
		return normal_textures[ck]
	var img: Image = tex_images.get(k, null)
	if img == null:
		return null
	var nt: ImageTexture = make_normal_tex_from_image(img, strength, max_dim, true)
	if nt != null:
		normal_textures[ck] = nt
	return nt

func make_roughness_tex_from_image(src: Image, r_min: float = 0.25, r_max: float = 0.90, invert: bool = false, max_dim: int = 256) -> ImageTexture:
	if src == null or src.is_empty():
		return null
	var img: Image = src.duplicate()
	if img.get_format() != Image.FORMAT_RGBA8:
		img.convert(Image.FORMAT_RGBA8)
	var w: int = img.get_width(); var h: int = img.get_height()
	if w > max_dim or h > max_dim:
		var sf: float = float(max_dim) / float(maxi(w, h))
		w = maxi(8, int(round(float(w) * sf)))
		h = maxi(8, int(round(float(h) * sf)))
		img.resize(w, h, Image.INTERPOLATE_BILINEAR)
	var raw: PackedByteArray = img.get_data()
	var out := PackedByteArray(); out.resize(w * h * 4)
	var inv255: float = 1.0 / 255.0
	for i in range(w * h):
		var o: int = i * 4
		var l: float = (float(raw[o]) * 0.299 + float(raw[o + 1]) * 0.587 + float(raw[o + 2]) * 0.114) * inv255
		var t: float = (1.0 - l) if invert else l
		var rv: int = clampi(int(lerpf(r_min, r_max, t) * 255.0), 0, 255)
		out[o] = rv; out[o + 1] = rv; out[o + 2] = rv; out[o + 3] = 255
	var rimg: Image = Image.create_from_data(w, h, false, Image.FORMAT_RGBA8, out)
	rimg.generate_mipmaps()
	return ImageTexture.create_from_image(rimg)

func get_roughness_tex(k: String, r_min: float = 0.35, r_max: float = 0.92, invert: bool = true, max_dim: int = 256) -> ImageTexture:
	var ck: String = k + "_" + str(int(r_min * 100.0)) + "_" + str(int(r_max * 100.0)) + ("i" if invert else "")
	if roughness_textures.has(ck):
		return roughness_textures[ck]
	var img: Image = tex_images.get(k, null)
	if img == null:
		return null
	var rt: ImageTexture = make_roughness_tex_from_image(img, r_min, r_max, invert, max_dim)
	if rt != null:
		roughness_textures[ck] = rt
	return rt
