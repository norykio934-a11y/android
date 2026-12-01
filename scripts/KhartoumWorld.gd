extends Node3D

var sun_light: DirectionalLight3D
var world_env: WorldEnvironment
var sky_mat: ProceduralSkyMaterial
var env_res: Environment

var safe_gate: Node3D
var gate_open: bool = true
var gate_target_z: float = 16.5

var lamp_bulbs: Array[MeshInstance3D] = []
var night_window_mats: Array[StandardMaterial3D] = []
var rift_group: Node3D
var campfire_light: OmniLight3D

# Rich Textured PBR Materials (from assets/textures/)
var mat_asphalt: StandardMaterial3D
var mat_curb: StandardMaterial3D
var mat_sand: StandardMaterial3D
var mat_grass: StandardMaterial3D
var mat_plaster: StandardMaterial3D
var mat_courtyard: StandardMaterial3D
var mat_rug: StandardMaterial3D
var mat_burj: StandardMaterial3D
var mat_bldg1: StandardMaterial3D
var mat_bldg2: StandardMaterial3D
var mat_uni: StandardMaterial3D
var mat_clay: StandardMaterial3D
var mat_kush: StandardMaterial3D
var mat_steel: StandardMaterial3D
var mat_water: StandardMaterial3D
var mat_lamp_bulb: StandardMaterial3D
var mat_dash_line: StandardMaterial3D

func _ready() -> void:
	_init_materials()
	_setup_sky_and_lighting()
	_build_nile_river()
	_build_roads_and_bridges()
	_build_safe_house_compound()
	_build_khartoum_landmarks()
	_build_arabic_street_signs()
	_build_batched_city_props()

func _init_materials() -> void:
	mat_asphalt = TexLib.make_triplanar_mat("asphalt_albedo.jpg", 0.085, "asphalt_normal.png", "", Color(0.82, 0.84, 0.88), 0.78, 0.12)
	mat_curb = TexLib.make_triplanar_mat("curb_albedo.jpg", 0.25, "", "", Color.WHITE, 0.80, 0.05)
	mat_sand = TexLib.make_triplanar_mat("sand_ground.jpg", 0.045, "", "", Color(0.95, 0.88, 0.78), 0.94, 0.02)
	mat_plaster = TexLib.make_triplanar_mat("house_plaster.jpg", 0.22, "", "", Color(0.96, 0.93, 0.88), 0.86, 0.02)
	mat_courtyard = TexLib.make_triplanar_mat("courtyard_tile.jpg", 0.28, "", "", Color.WHITE, 0.78, 0.05)
	mat_rug = TexLib.make_flat_tex_mat("rug_sudan.jpg", false, 0.0, false)

	mat_burj = TexLib.make_triplanar_mat("burj_albedo.jpg", 0.05, "", "burj_emissive.jpg", Color(0.88, 0.94, 1.0), 0.18, 0.72)
	night_window_mats.append(mat_burj)

	mat_bldg1 = TexLib.make_triplanar_mat("building_albedo_1.jpg", 0.09, "building_normal.png", "building_emissive_1.jpg", Color.WHITE, 0.72, 0.12)
	night_window_mats.append(mat_bldg1)

	mat_bldg2 = TexLib.make_triplanar_mat("building_albedo_2.jpg", 0.09, "building_normal.png", "building_emissive_2.jpg", Color.WHITE, 0.76, 0.10)
	night_window_mats.append(mat_bldg2)

	mat_uni = TexLib.make_triplanar_mat("university_facade.jpg", 0.09, "", "", Color(0.95, 0.82, 0.76), 0.82, 0.05)
	mat_clay = TexLib.make_triplanar_mat("omdurman_clay.jpg", 0.14, "", "", Color.WHITE, 0.92, 0.02)
	mat_kush = TexLib.make_triplanar_mat("kush_stone.jpg", 0.18, "", "", Color(0.96, 0.86, 0.65), 0.65, 0.25)

	mat_grass = StandardMaterial3D.new()
	mat_grass.albedo_color = Color(0.15, 0.39, 0.17)
	mat_grass.roughness = 0.88

	mat_steel = StandardMaterial3D.new()
	mat_steel.albedo_color = Color(0.28, 0.34, 0.42)
	mat_steel.metallic = 0.75
	mat_steel.roughness = 0.30

	mat_water = StandardMaterial3D.new()
	mat_water.albedo_color = Color(0.05, 0.22, 0.34)
	mat_water.metallic = 0.55
	mat_water.roughness = 0.18
	var wn: Texture2D = TexLib.get_tex("nile_normal.png")
	if wn:
		mat_water.normal_enabled = true
		mat_water.normal_texture = wn
		mat_water.normal_scale = 0.55
		mat_water.uv1_scale = Vector3(38.0, 38.0, 1.0)

	mat_lamp_bulb = StandardMaterial3D.new()
	mat_lamp_bulb.albedo_color = Color(1.0, 0.90, 0.58)
	mat_lamp_bulb.emission_enabled = true
	mat_lamp_bulb.emission = Color(1.0, 0.82, 0.40)
	mat_lamp_bulb.emission_energy_multiplier = 2.8

	mat_dash_line = StandardMaterial3D.new()
	mat_dash_line.albedo_color = Color(0.92, 0.94, 0.96)
	mat_dash_line.roughness = 0.55

func _setup_sky_and_lighting() -> void:
	sky_mat = ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color(0.14, 0.36, 0.62)
	sky_mat.sky_horizon_color = Color(0.64, 0.76, 0.88)
	sky_mat.ground_bottom_color = Color(0.14, 0.11, 0.08)
	sky_mat.ground_horizon_color = Color(0.45, 0.38, 0.30)
	sky_mat.sun_angle_max = 26.0

	var sky: Sky = Sky.new()
	sky.sky_material = sky_mat

	env_res = Environment.new()
	env_res.background_mode = Environment.BG_SKY
	env_res.sky = sky
	env_res.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env_res.ambient_light_energy = 0.92
	env_res.tonemap_mode = Environment.TONE_MAPPER_FILMIC
	env_res.tonemap_exposure = 1.08
	env_res.fog_enabled = true
	env_res.fog_mode = Environment.FOG_MODE_EXPONENTIAL
	env_res.fog_density = 0.0032
	env_res.fog_light_color = Color(0.64, 0.76, 0.88)
	env_res.glow_enabled = false

	world_env = WorldEnvironment.new()
	world_env.environment = env_res
	add_child(world_env)

	sun_light = DirectionalLight3D.new()
	sun_light.light_color = Color(1.0, 0.95, 0.84)
	sun_light.light_energy = 1.95
	sun_light.shadow_enabled = true
	sun_light.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	sun_light.directional_shadow_max_distance = 85.0
	sun_light.shadow_bias = 0.05
	sun_light.rotation_degrees = Vector3(-44.0, -35.0, 0.0)
	add_child(sun_light)

func apply_quality(mode: String) -> void:
	if mode == "fast":
		sun_light.shadow_enabled = false
		get_viewport().msaa_3d = Viewport.MSAA_DISABLED
		get_viewport().scaling_3d_scale = 0.82
	elif mode == "high":
		sun_light.shadow_enabled = true
		sun_light.directional_shadow_max_distance = 75.0
		get_viewport().msaa_3d = Viewport.MSAA_DISABLED
		get_viewport().scaling_3d_scale = 0.95
	else:
		sun_light.shadow_enabled = true
		sun_light.directional_shadow_max_distance = 120.0
		get_viewport().msaa_3d = Viewport.MSAA_2X
		get_viewport().scaling_3d_scale = 1.0

func _add_solid_box(parent: Node3D, pos: Vector3, size: Vector3, mat: Material, cast_shd: bool = false) -> MeshInstance3D:
	var body: StaticBody3D = StaticBody3D.new()
	body.position = pos
	body.collision_layer = 1
	body.collision_mask = 0
	var col: CollisionShape3D = CollisionShape3D.new()
	var shp: BoxShape3D = BoxShape3D.new()
	shp.size = size
	col.shape = shp
	body.add_child(col)

	var mi: MeshInstance3D = MeshInstance3D.new()
	var bm: BoxMesh = BoxMesh.new()
	bm.size = size
	mi.mesh = bm
	mi.material_override = mat
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if cast_shd else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	body.add_child(mi)
	parent.add_child(body)
	return mi

func _add_visual_strip(parent: Node3D, pos: Vector3, size: Vector3, mat: Material) -> MeshInstance3D:
	var mi: MeshInstance3D = MeshInstance3D.new()
	var pm: PlaneMesh = PlaneMesh.new()
	pm.size = Vector2(size.x, size.z)
	mi.mesh = pm
	mi.material_override = mat
	mi.position = pos
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(mi)
	return mi

func _add_sign_board(pos: Vector3, rot_y_deg: float, w: float, h: float, tex_file: String, with_poles: bool = true) -> void:
	var holder: Node3D = Node3D.new()
	holder.position = pos
	holder.rotation_degrees = Vector3(0.0, rot_y_deg, 0.0)
	add_child(holder)

	var board: MeshInstance3D = MeshInstance3D.new()
	var bm: BoxMesh = BoxMesh.new()
	bm.size = Vector3(w, h, 0.14)
	board.mesh = bm
	board.material_override = TexLib.make_sign_mat(tex_file)
	holder.add_child(board)

	if with_poles:
		for sx in [-w * 0.42, w * 0.42]:
			var pole: MeshInstance3D = MeshInstance3D.new()
			var pm: CylinderMesh = CylinderMesh.new()
			pm.top_radius = 0.08
			pm.bottom_radius = 0.10
			pm.height = pos.y
			pole.mesh = pm
			pole.material_override = mat_steel
			pole.position = Vector3(sx, -pos.y * 0.5, 0.0)
			holder.add_child(pole)

func _build_nile_river() -> void:
	var nile: MeshInstance3D = MeshInstance3D.new()
	var pm: PlaneMesh = PlaneMesh.new()
	pm.size = Vector2(2400.0, 2000.0)
	pm.subdivide_width = 16
	pm.subdivide_depth = 16
	nile.mesh = pm
	nile.material_override = mat_water
	nile.position = Vector3(-20.0, -2.55, -40.0)
	nile.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(nile)

func _build_roads_and_bridges() -> void:
	# ALL solid land slabs & bridge decks have EXACT top surface y = 0.0 (height 2.4 at y = -1.2)
	# -> ZERO edge lips, ZERO car snagging, ZERO physics bumps!
	_add_solid_box(self, Vector3(230.0, -1.2, 10.0), Vector3(145.0, 2.4, 270.0), mat_sand)
	_add_solid_box(self, Vector3(20.0, -1.2, 20.0), Vector3(120.0, 2.4, 540.0), mat_sand)
	_add_solid_box(self, Vector3(-135.0, -1.2, -150.0), Vector3(68.0, 2.4, 130.0), mat_sand)
	_add_solid_box(self, Vector3(-255.0, -1.2, -150.0), Vector3(115.0, 2.4, 360.0), mat_sand)
	_add_solid_box(self, Vector3(205.0, -1.2, -240.0), Vector3(125.0, 2.4, 190.0), mat_sand)

	# Solid Flush Bridge Decks connecting East Nile, Khartoum, Tuti, Omdurman & Bahri (top = y = 0.0!)
	_add_solid_box(self, Vector3(120.0, -1.2, 10.0), Vector3(120.0, 2.4, 18.0), mat_asphalt)
	_add_solid_box(self, Vector3(-128.0, -1.2, -150.0), Vector3(260.0, 2.4, 17.0), mat_asphalt)
	_add_solid_box(self, Vector3(105.0, -1.2, -210.0), Vector3(210.0, 2.4, 17.0), mat_asphalt)
	_add_solid_box(self, Vector3(114.0, -1.2, 150.0), Vector3(230.0, 2.4, 17.0), mat_asphalt)

	# Visual Crisp Textured Asphalt Avenues (y = 0.02, NO collision -> glass-smooth 60 FPS driving!)
	_add_visual_strip(self, Vector3(228.0, 0.025, 10.0), Vector3(16.0, 0.0, 260.0), mat_asphalt)
	_add_visual_strip(self, Vector3(145.0, 0.030, 10.0), Vector3(175.0, 0.0, 16.0), mat_asphalt)
	_add_visual_strip(self, Vector3(0.0, 0.025, 20.0), Vector3(16.0, 0.0, 520.0), mat_asphalt)
	_add_visual_strip(self, Vector3(-128.0, 0.030, -150.0), Vector3(260.0, 0.0, 15.0), mat_asphalt)
	_add_visual_strip(self, Vector3(-248.0, 0.025, -150.0), Vector3(16.0, 0.0, 340.0), mat_asphalt)
	_add_visual_strip(self, Vector3(105.0, 0.030, -210.0), Vector3(210.0, 0.0, 15.0), mat_asphalt)
	_add_visual_strip(self, Vector3(202.0, 0.025, -230.0), Vector3(16.0, 0.0, 180.0), mat_asphalt)
	_add_visual_strip(self, Vector3(114.0, 0.030, 150.0), Vector3(228.0, 0.0, 15.0), mat_asphalt)

	# Yellow/Black Khartoum Road Curbs along Share'a 105 & Nile St
	_add_visual_strip(self, Vector3(219.6, 0.035, 10.0), Vector3(0.8, 0.0, 250.0), mat_curb)
	_add_visual_strip(self, Vector3(236.4, 0.035, 10.0), Vector3(0.8, 0.0, 250.0), mat_curb)
	_add_visual_strip(self, Vector3(-8.4, 0.035, 20.0), Vector3(0.8, 0.0, 500.0), mat_curb)
	_add_visual_strip(self, Vector3(8.4, 0.035, 20.0), Vector3(0.8, 0.0, 500.0), mat_curb)

	# Al-Manshiya Bridge Iconic Steel Pylons & Safety Rails
	for px in [76.0, 108.0]:
		_add_solid_box(self, Vector3(px, 10.0, 1.5), Vector3(1.5, 20.0, 1.5), mat_steel, true)
		_add_solid_box(self, Vector3(px, 10.0, 18.5), Vector3(1.5, 20.0, 1.5), mat_steel, true)
		_add_solid_box(self, Vector3(px, 19.5, 10.0), Vector3(1.4, 1.4, 18.2), mat_steel, true)
	for bz in [1.4, 18.6]:
		_add_solid_box(self, Vector3(105.0, 0.65, bz), Vector3(88.0, 1.3, 0.45), mat_steel)

	# Batched White Dashed Lane Markings (1 draw call via MultiMeshInstance3D!)
	var dashes: Array[Transform3D] = []
	for z in range(-105, 125, 10):
		dashes.append(Transform3D(Basis(), Vector3(228.0, 0.04, float(z))))
	for z in range(-220, 260, 10):
		dashes.append(Transform3D(Basis(), Vector3(0.0, 0.04, float(z))))
	for x in range(18, 218, 10):
		dashes.append(Transform3D(Basis(Vector3.UP, PI * 0.5), Vector3(float(x), 0.04, 10.0)))

	var d_mm: MultiMesh = MultiMesh.new()
	d_mm.transform_format = MultiMesh.TRANSFORM_3D
	var d_mesh: PlaneMesh = PlaneMesh.new()
	d_mesh.size = Vector2(0.38, 4.2)
	d_mm.mesh = d_mesh
	d_mm.instance_count = dashes.size()
	for i in range(dashes.size()):
		d_mm.set_instance_transform(i, dashes[i])
	var d_inst: MultiMeshInstance3D = MultiMeshInstance3D.new()
	d_inst.multimesh = d_mm
	d_inst.material_override = mat_dash_line
	add_child(d_inst)

func _build_safe_house_compound() -> void:
	var ox: float = 234.0
	_add_visual_strip(self, Vector3(25.0 + ox, 0.04, 10.0), Vector3(26.0, 0.0, 24.0), mat_courtyard)
	_add_visual_strip(self, Vector3(22.5 + ox, 0.055, 12.0), Vector3(4.5, 0.0, 3.2), mat_rug)

	_add_solid_box(self, Vector3(25.0 + ox, 1.6, -1.8), Vector3(26.0, 3.2, 0.6), mat_plaster, true)
	_add_solid_box(self, Vector3(25.0 + ox, 1.6, 21.8), Vector3(26.0, 3.2, 0.6), mat_plaster, true)
	_add_solid_box(self, Vector3(38.0 + ox, 2.2, 10.0), Vector3(0.6, 4.4, 24.0), mat_plaster, true)
	_add_solid_box(self, Vector3(12.2 + ox, 1.6, 2.0), Vector3(0.6, 3.2, 7.6), mat_plaster, true)
	_add_solid_box(self, Vector3(12.2 + ox, 1.6, 18.0), Vector3(0.6, 3.2, 7.6), mat_plaster, true)
	_add_solid_box(self, Vector3(12.2 + ox, 3.8, 10.0), Vector3(0.8, 0.6, 9.0), mat_steel, true)

	safe_gate = Node3D.new()
	safe_gate.position = Vector3(12.2 + ox, 0.0, 16.5)
	_add_solid_box(safe_gate, Vector3(0.0, 1.5, 0.0), Vector3(0.22, 3.0, 8.2), mat_steel, true)
	add_child(safe_gate)

	_add_solid_box(self, Vector3(32.5 + ox, 1.9, 10.0), Vector3(9.5, 3.8, 14.0), mat_plaster, true)

	var ember_mat: StandardMaterial3D = StandardMaterial3D.new()
	ember_mat.albedo_color = Color(1.0, 0.45, 0.1)
	ember_mat.emission_enabled = true
	ember_mat.emission = Color(1.0, 0.42, 0.08)
	ember_mat.emission_energy_multiplier = 3.2
	_add_solid_box(self, Vector3(22.2 + ox, 0.25, 4.8), Vector3(0.8, 0.4, 0.8), ember_mat)

	campfire_light = OmniLight3D.new()
	campfire_light.light_color = Color(1.0, 0.56, 0.18)
	campfire_light.light_energy = 2.4
	campfire_light.omni_range = 15.0
	campfire_light.position = Vector3(22.2 + ox, 1.3, 4.8)
	add_child(campfire_light)

func _build_khartoum_landmarks() -> void:
	# 1. Al-Nasr Block 26 Mosque
	_add_solid_box(self, Vector3(208.0, 3.1, -14.0), Vector3(12.0, 6.2, 11.0), mat_plaster, true)
	_add_solid_box(self, Vector3(213.4, 8.5, -9.2), Vector3(1.5, 17.0, 1.5), mat_plaster, true)
	var dome: MeshInstance3D = MeshInstance3D.new()
	var sm: SphereMesh = SphereMesh.new()
	sm.radius = 3.4
	sm.height = 3.8
	dome.mesh = sm
	dome.material_override = mat_grass
	dome.position = Vector3(208.0, 6.4, -14.0)
	add_child(dome)

	# 2. Iconic Curved Glass Burj Al-Fateh (Textured with burj_albedo + burj_emissive!)
	var burj: MeshInstance3D = MeshInstance3D.new()
	var cyl: CylinderMesh = CylinderMesh.new()
	cyl.top_radius = 6.5
	cyl.bottom_radius = 13.5
	cyl.height = 96.0
	cyl.radial_segments = 18
	burj.mesh = cyl
	burj.scale = Vector3(1.0, 1.0, 0.58)
	burj.material_override = mat_burj
	burj.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	burj.position = Vector3(-32.0, 48.0, -256.0)
	add_child(burj)

	# 3. Kushite Obelisk & Crimson 00:00 Sky Rift at Al-Mugran
	_add_solid_box(self, Vector3(-16.0, 8.0, -226.0), Vector3(2.4, 16.0, 2.4), mat_kush, true)
	rift_group = Node3D.new()
	rift_group.position = Vector3(-28.0, 74.0, -264.0)
	var rift_mat: StandardMaterial3D = StandardMaterial3D.new()
	rift_mat.albedo_color = Color(0.95, 0.12, 0.16)
	rift_mat.emission_enabled = true
	rift_mat.emission = Color(0.98, 0.14, 0.18)
	rift_mat.emission_energy_multiplier = 4.2
	var rift_mesh: MeshInstance3D = MeshInstance3D.new()
	var rbox: BoxMesh = BoxMesh.new()
	rbox.size = Vector3(86.0, 3.2, 2.5)
	rift_mesh.mesh = rbox
	rift_mesh.material_override = rift_mat
	rift_mesh.rotation_degrees = Vector3(0, 0, -14.0)
	rift_group.add_child(rift_mesh)
	add_child(rift_group)

	# 4. University of Khartoum Red-Brick Hall & Green Square Arch
	_add_solid_box(self, Vector3(44.0, 7.0, 58.0), Vector3(12.0, 14.0, 54.0), mat_uni, true)
	_add_solid_box(self, Vector3(0.0, 15.0, 260.0), Vector3(26.0, 2.6, 3.0), mat_grass, true)
	_add_solid_box(self, Vector3(-11.5, 7.5, 260.0), Vector3(2.5, 15.0, 3.0), mat_plaster, true)
	_add_solid_box(self, Vector3(11.5, 7.5, 260.0), Vector3(2.5, 15.0, 3.0), mat_plaster, true)

	# 5. Authentic Textured City Blocks across East Nile, Nile St, Souq, Omdurman & Bahri
	var blocks: Array = [
		[Vector3(210.0, 6.0, 34.0),  Vector3(14.0, 12.0, 18.0), mat_bldg1],
		[Vector3(244.0, 7.0, -36.0), Vector3(16.0, 14.0, 20.0), mat_bldg2],
		[Vector3(208.0, 5.5, -76.0), Vector3(14.0, 11.0, 24.0), mat_bldg1],
		[Vector3(245.0, 5.0, 54.0),  Vector3(16.0, 10.0, 20.0), mat_plaster],
		[Vector3(164.0, 6.0, -18.0), Vector3(26.0, 12.0, 14.0), mat_plaster],
		[Vector3(164.0, 5.5, 36.0),  Vector3(24.0, 11.0, 14.0), mat_bldg2],
		[Vector3(24.0, 12.0, -28.0), Vector3(16.0, 24.0, 20.0), mat_burj],
		[Vector3(26.0, 9.5, -86.0),  Vector3(18.0, 19.0, 26.0), mat_bldg1],
		[Vector3(-24.0, 8.5, -64.0), Vector3(16.0, 17.0, 22.0), mat_bldg2],
		[Vector3(26.0, 10.0, -145.0),Vector3(18.0, 20.0, 24.0), mat_bldg1],
		[Vector3(-268.0, 6.0, -135.0),Vector3(18.0, 12.0, 24.0), mat_clay],
		[Vector3(-230.0, 5.5, -185.0),Vector3(16.0, 11.0, 20.0), mat_clay],
		[Vector3(220.0, 9.5, -210.0),Vector3(18.0, 19.0, 22.0), mat_bldg2]
	]
	for b in blocks:
		_add_solid_box(self, b[0], b[1], b[2], true)

func _build_arabic_street_signs() -> void:
	# Authentic Sudanese Arabic Landmark & Shop Signs from V41!
	_add_sign_board(Vector3(246.2, 4.9, 10.0), 90.0, 6.6, 1.9, "sign_safehouse.jpg", false)
	_add_sign_board(Vector3(204.0, 5.4, 10.0), 90.0, 7.6, 2.2, "sign_alnasr.jpg", true)
	_add_sign_board(Vector3(228.0, 5.4, -34.0), 0.0, 7.6, 2.2, "sign_souq6.jpg", true)
	_add_sign_board(Vector3(228.0, 5.4, 62.0), 0.0, 7.6, 2.2, "sign_umdom.jpg", true)
	_add_sign_board(Vector3(164.0, 5.2, -10.6), 0.0, 7.4, 2.1, "sign_east_hosp.jpg", false)
	_add_sign_board(Vector3(64.0, 5.4, 10.0), 90.0, 7.4, 2.1, "sign_manshiya.jpg", true)
	_add_sign_board(Vector3(14.0, 4.8, 58.0), 90.0, 7.2, 2.1, "sign_university.jpg", true)
	_add_sign_board(Vector3(14.0, 4.8, -82.0), 90.0, 7.2, 2.1, "sign_souq.jpg", true)
	_add_sign_board(Vector3(0.0, 5.4, -198.0), 0.0, 7.4, 2.1, "sign_burj_plaza.jpg", true)
	_add_sign_board(Vector3(-42.0, 5.4, -150.0), 90.0, 6.8, 2.0, "sign_tuti.jpg", true)
	_add_sign_board(Vector3(-226.0, 5.4, -150.0), 90.0, 7.6, 2.2, "sign_omdurman.jpg", true)
	_add_sign_board(Vector3(217.5, 3.8, 34.0), 90.0, 5.6, 1.6, "sign_baqala.jpg", false)
	_add_sign_board(Vector3(236.5, 3.8, -36.0), 90.0, 5.6, 1.6, "sign_jabana.jpg", false)

func _build_batched_city_props() -> void:
	var lamp_positions: Array[Vector3] = []
	for z in range(-90, 120, 26):
		lamp_positions.append(Vector3(219.2, 0.0, float(z)))
		lamp_positions.append(Vector3(236.8, 0.0, float(z)))
	for z in range(-180, 220, 28):
		lamp_positions.append(Vector3(-8.8, 0.0, float(z)))
		lamp_positions.append(Vector3(8.8, 0.0, float(z)))
	for x in range(24, 215, 34):
		lamp_positions.append(Vector3(float(x), 0.0, 1.5))

	var pole_mm: MultiMesh = MultiMesh.new()
	pole_mm.transform_format = MultiMesh.TRANSFORM_3D
	var pole_cyl: CylinderMesh = CylinderMesh.new()
	pole_cyl.top_radius = 0.09
	pole_cyl.bottom_radius = 0.14
	pole_cyl.height = 7.4
	pole_mm.mesh = pole_cyl
	pole_mm.instance_count = lamp_positions.size()

	for i in range(lamp_positions.size()):
		var lp: Vector3 = lamp_positions[i]
		pole_mm.set_instance_transform(i, Transform3D(Basis(), lp + Vector3(0, 3.7, 0)))

		var bulb: MeshInstance3D = MeshInstance3D.new()
		var bs: SphereMesh = SphereMesh.new()
		bs.radius = 0.34
		bs.height = 0.68
		bulb.mesh = bs
		bulb.material_override = mat_lamp_bulb
		bulb.position = lp + Vector3(0, 7.45, 0)
		bulb.visible = false
		add_child(bulb)
		lamp_bulbs.append(bulb)

	var pole_inst: MultiMeshInstance3D = MultiMeshInstance3D.new()
	pole_inst.multimesh = pole_mm
	pole_inst.material_override = mat_steel
	add_child(pole_inst)

	# Batched Sudanese Neem Trees (Trunks + Lush Green Crowns in 2 draw calls!)
	var tree_spots: Array[Vector3] = []
	for z in range(-80, 110, 24):
		tree_spots.append(Vector3(216.5, 0.0, float(z + 8)))
		tree_spots.append(Vector3(239.5, 0.0, float(z + 8)))
	for z in range(-170, 210, 26):
		tree_spots.append(Vector3(-11.2, 0.0, float(z + 10)))
		tree_spots.append(Vector3(11.2, 0.0, float(z + 10)))

	var trunk_mat: StandardMaterial3D = StandardMaterial3D.new()
	trunk_mat.albedo_color = Color(0.28, 0.18, 0.11)
	var trunk_mm: MultiMesh = MultiMesh.new()
	trunk_mm.transform_format = MultiMesh.TRANSFORM_3D
	var tcyl: CylinderMesh = CylinderMesh.new()
	tcyl.top_radius = 0.18
	tcyl.bottom_radius = 0.28
	tcyl.height = 3.4
	trunk_mm.mesh = tcyl
	trunk_mm.instance_count = tree_spots.size()

	var crown_mm: MultiMesh = MultiMesh.new()
	crown_mm.transform_format = MultiMesh.TRANSFORM_3D
	var sph: SphereMesh = SphereMesh.new()
	sph.radius = 2.4
	sph.height = 3.6
	crown_mm.mesh = sph
	crown_mm.instance_count = tree_spots.size()

	for i in range(tree_spots.size()):
		trunk_mm.set_instance_transform(i, Transform3D(Basis(), tree_spots[i] + Vector3(0, 1.7, 0)))
		crown_mm.set_instance_transform(i, Transform3D(Basis(), tree_spots[i] + Vector3(0, 4.5, 0)))

	var trunk_inst: MultiMeshInstance3D = MultiMeshInstance3D.new()
	trunk_inst.multimesh = trunk_mm
	trunk_inst.material_override = trunk_mat
	add_child(trunk_inst)

	var crown_inst: MultiMeshInstance3D = MultiMeshInstance3D.new()
	crown_inst.multimesh = crown_mm
	crown_inst.material_override = mat_grass
	add_child(crown_inst)

func toggle_safe_gate() -> bool:
	gate_open = not gate_open
	gate_target_z = 16.5 if gate_open else 10.0
	SoundManager.play_sfx("gate_metal", -3.0)
	return gate_open

func _process(delta: float) -> void:
	if safe_gate:
		safe_gate.position.z = lerpf(safe_gate.position.z, gate_target_z, minf(1.0, delta * 5.0))

	# Gentle scrolling Nile Water ripple
	if mat_water:
		mat_water.uv1_offset.y = fmod(mat_water.uv1_offset.y + delta * 0.04, 1.0)

	if GameState.game_started and not GameState.is_paused:
		GameState.time_hours = fmod(GameState.time_hours + delta * 0.032, 24.0)
		if GameState.blackout_active:
			GameState.blackout_timer -= delta
			if GameState.blackout_timer <= 0.0:
				GameState.blackout_active = false
				GameState.blackout_triggered.emit(false)
				GameState.notify("عادت الكهرباء إلى شوارع الخرطوم!", Color(0.98, 0.90, 0.35))

	_update_atmosphere()

func _update_atmosphere() -> void:
	var h: float = GameState.time_hours
	var night: bool = GameState.is_night()

	var sun_ang: float = ((h - 6.0) / 12.0) * PI
	if not night:
		sun_light.rotation_degrees = Vector3(-clampf(sin(sun_ang) * 68.0, 12.0, 75.0), -35.0 + cos(sun_ang) * 40.0, 0.0)
	else:
		sun_light.rotation_degrees = Vector3(-28.0, -145.0, 0.0)

	if GameState.weather_mode == "haboob":
		sky_mat.sky_top_color = Color(0.48, 0.30, 0.16)
		sky_mat.sky_horizon_color = Color(0.72, 0.48, 0.26)
		env_res.fog_light_color = Color(0.70, 0.46, 0.24)
		env_res.fog_density = 0.015
		sun_light.light_energy = 1.05
		env_res.ambient_light_energy = 0.65
	elif night:
		sky_mat.sky_top_color = Color(0.02, 0.03, 0.08)
		sky_mat.sky_horizon_color = Color(0.08, 0.12, 0.22)
		env_res.fog_light_color = Color(0.05, 0.08, 0.15)
		env_res.fog_density = 0.0080 if GameState.blackout_active else 0.0055
		sun_light.light_color = Color(0.55, 0.70, 0.96)
		sun_light.light_energy = 0.26 if GameState.blackout_active else 0.48
		env_res.ambient_light_energy = 0.24 if GameState.blackout_active else 0.50
	elif h >= 16.5:
		sky_mat.sky_top_color = Color(0.18, 0.24, 0.44)
		sky_mat.sky_horizon_color = Color(0.92, 0.48, 0.22)
		env_res.fog_light_color = Color(0.86, 0.48, 0.26)
		env_res.fog_density = 0.0040
		sun_light.light_color = Color(1.0, 0.64, 0.32)
		sun_light.light_energy = 1.75
		env_res.ambient_light_energy = 0.80
	else:
		sky_mat.sky_top_color = Color(0.14, 0.36, 0.62)
		sky_mat.sky_horizon_color = Color(0.64, 0.77, 0.88)
		env_res.fog_light_color = Color(0.64, 0.76, 0.88)
		env_res.fog_density = 0.0032
		sun_light.light_color = Color(1.0, 0.95, 0.84)
		sun_light.light_energy = 1.95
		env_res.ambient_light_energy = 0.92

	var lights_on: bool = night and not GameState.blackout_active
	for b in lamp_bulbs:
		if b.visible != lights_on:
			b.visible = lights_on
	for m in night_window_mats:
		m.emission_energy_multiplier = 1.55 if lights_on else (0.12 if night else 0.0)
	if rift_group:
		rift_group.visible = night
		if night:
			rift_group.scale.y = 1.0 + sin(Time.get_ticks_msec() * 0.003) * 0.14
	if campfire_light:
		campfire_light.light_energy = (2.6 if night else 1.1) + sin(Time.get_ticks_msec() * 0.015) * 0.35
