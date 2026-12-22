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
