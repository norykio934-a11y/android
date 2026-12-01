extends Node

var _cache: Dictionary = {}

func get_tex(filename: String) -> Texture2D:
	if _cache.has(filename):
		return _cache[filename]
	var path: String = "res://assets/textures/%s" % filename
	if ResourceLoader.exists(path):
		var res = load(path)
		if res is Texture2D:
			_cache[filename] = res
			return res
	return null

func make_triplanar_mat(albedo_file: String, uv_scale: float = 0.25, normal_file: String = "", emissive_file: String = "", tint: Color = Color.WHITE, rough: float = 0.85, metal: float = 0.05) -> StandardMaterial3D:
	var mat: StandardMaterial3D = StandardMaterial3D.new()
	mat.albedo_color = tint
	mat.roughness = rough
	mat.metallic = metal
	mat.uv1_triplanar = true
	mat.uv1_world_triplanar = true
	mat.uv1_scale = Vector3(uv_scale, uv_scale, uv_scale)
	var a_tex: Texture2D = get_tex(albedo_file)
	if a_tex:
		mat.albedo_texture = a_tex
	if normal_file != "":
		var n_tex: Texture2D = get_tex(normal_file)
		if n_tex:
			mat.normal_enabled = true
			mat.normal_texture = n_tex
			mat.normal_scale = 0.75
	if emissive_file != "":
		var e_tex: Texture2D = get_tex(emissive_file)
		if e_tex:
			mat.emission_enabled = true
			mat.emission_texture = e_tex
			mat.emission = Color(1.0, 0.90, 0.70)
			mat.emission_energy_multiplier = 0.0
	return mat

func make_sign_mat(sign_file: String) -> StandardMaterial3D:
	var mat: StandardMaterial3D = StandardMaterial3D.new()
	var t: Texture2D = get_tex(sign_file)
	if t:
		mat.albedo_texture = t
		mat.emission_enabled = true
		mat.emission_texture = t
		mat.emission_energy_multiplier = 0.45
	mat.roughness = 0.45
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	return mat

func make_flat_tex_mat(file_name: String, emissive: bool = false, emit_mult: float = 1.0, alpha: bool = false) -> StandardMaterial3D:
	var mat: StandardMaterial3D = StandardMaterial3D.new()
	var t: Texture2D = get_tex(file_name)
	if t:
		mat.albedo_texture = t
		if emissive:
			mat.emission_enabled = true
			mat.emission_texture = t
			mat.emission_energy_multiplier = emit_mult
	if alpha:
		mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.roughness = 0.35
	return mat
