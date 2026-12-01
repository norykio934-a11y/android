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

var mat_asphalt: StandardMaterial3D
var mat_sand: StandardMaterial3D
var mat_grass: StandardMaterial3D
var mat_plaster: StandardMaterial3D
var mat_glass_tower: StandardMaterial3D
var mat_bldg_lit: StandardMaterial3D
var mat_bldg_dark: StandardMaterial3D
var mat_steel: StandardMaterial3D
var mat_gold_kush: StandardMaterial3D
var mat_water: StandardMaterial3D
var mat_lamp_bulb: StandardMaterial3D

func _ready() -> void:
	_init_materials()
	_setup_sky_and_lighting()
	_build_nile_river()
	_build_roads_and_bridges()
	_build_safe_house_compound()
	_build_khartoum_landmarks()
	_build_batched_city_props()

func _init_materials() -> void:
	mat_asphalt = StandardMaterial3D.new()
	mat_asphalt.albedo_color = Color(0.11, 0.12, 0.14)
	mat_asphalt.roughness = 0.78

	mat_sand = StandardMaterial3D.new()
	mat_sand.albedo_color = Color(0.76, 0.62, 0.44)
	mat_sand.roughness = 0.92

	mat_grass = StandardMaterial3D.new()
	mat_grass.albedo_color = Color(0.16, 0.42, 0.18)
	mat_grass.roughness = 0.88

	mat_plaster = StandardMaterial3D.new()
	mat_plaster.albedo_color = Color(0.88, 0.83, 0.74)
	mat_plaster.roughness = 0.85

	mat_glass_tower = StandardMaterial3D.new()
	mat_glass_tower.albedo_color = Color(0.12, 0.24, 0.36)
	mat_glass_tower.metallic = 0.75
	mat_glass_tower.roughness = 0.15
	mat_glass_tower.emission_enabled = true
	mat_glass_tower.emission = Color(0.18, 0.48, 0.72)
	mat_glass_tower.emission_energy_multiplier = 0.35
	night_window_mats.append(mat_glass_tower)

	mat_bldg_lit = StandardMaterial3D.new()
	mat_bldg_lit.albedo_color = Color(0.24, 0.27, 0.33)
	mat_bldg_lit.roughness = 0.72
	mat_bldg_lit.emission_enabled = true
	mat_bldg_lit.emission = Color(1.0, 0.78, 0.36)
	mat_bldg_lit.emission_energy_multiplier = 0.0
	night_window_mats.append(mat_bldg_lit)

	mat_bldg_dark = StandardMaterial3D.new()
	mat_bldg_dark.albedo_color = Color(0.32, 0.30, 0.28)
	mat_bldg_dark.roughness = 0.84

	mat_steel = StandardMaterial3D.new()
	mat_steel.albedo_color = Color(0.28, 0.33, 0.40)
	mat_steel.metallic = 0.72
	mat_steel.roughness = 0.32

	mat_gold_kush = StandardMaterial3D.new()
	mat_gold_kush.albedo_color = Color(0.86, 0.67, 0.28)
	mat_gold_kush.metallic = 0.55
	mat_gold_kush.roughness = 0.38

	mat_water = StandardMaterial3D.new()
	mat_water.albedo_color = Color(0.04, 0.16, 0.26)
	mat_water.metallic = 0.65
	mat_water.roughness = 0.14

	mat_lamp_bulb = StandardMaterial3D.new()
	mat_lamp_bulb.albedo_color = Color(1.0, 0.88, 0.55)
	mat_lamp_bulb.emission_enabled = true
	mat_lamp_bulb.emission = Color(1.0, 0.80, 0.38)
	mat_lamp_bulb.emission_energy_multiplier = 2.6

func _setup_sky_and_lighting() -> void:
	sky_mat = ProceduralSkyMaterial.new()
	sky_mat.sky_top_color = Color(0.14, 0.34, 0.58)
	sky_mat.sky_horizon_color = Color(0.62, 0.74, 0.86)
	sky_mat.ground_bottom_color = Color(0.14, 0.11, 0.08)
	sky_mat.ground_horizon_color = Color(0.45, 0.38, 0.30)
	sky_mat.sun_angle_max = 28.0

	var sky: Sky = Sky.new()
	sky.sky_material = sky_mat

	env_res = Environment.new()
	env_res.background_mode = Environment.BG_SKY
	env_res.sky = sky
	env_res.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	env_res.ambient_light_energy = 0.85
	env_res.tonemap_mode = Environment.TONE_MAPPER_ACES
	env_res.tonemap_exposure = 1.12
	env_res.fog_enabled = true
	env_res.fog_mode = Environment.FOG_MODE_EXPONENTIAL
	env_res.fog_density = 0.0038
	env_res.fog_light_color = Color(0.60, 0.72, 0.84)
	env_res.glow_enabled = true
	env_res.glow_intensity = 0.45
	env_res.glow_bloom = 0.18

	world_env = WorldEnvironment.new()
	world_env.environment = env_res
	add_child(world_env)

	sun_light = DirectionalLight3D.new()
	sun_light.light_color = Color(1.0, 0.94, 0.82)
	sun_light.light_energy = 2.1
	sun_light.shadow_enabled = true
	sun_light.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_2_SPLITS
	sun_light.directional_shadow_max_distance = 105.0
	sun_light.shadow_bias = 0.04
	sun_light.rotation_degrees = Vector3(-42.0, -35.0, 0.0)
	add_child(sun_light)

func apply_quality(mode: String) -> void:
	if mode == "fast":
		sun_light.shadow_enabled = false
		env_res.glow_enabled = false
		get_viewport().msaa_3d = Viewport.MSAA_DISABLED
		get_viewport().scaling_3d_scale = 0.85
	elif mode == "high":
		sun_light.shadow_enabled = true
		sun_light.directional_shadow_max_distance = 95.0
		env_res.glow_enabled = true
		env_res.glow_intensity = 0.40
		get_viewport().msaa_3d = Viewport.MSAA_2X
		get_viewport().scaling_3d_scale = 1.0
	else:
		sun_light.shadow_enabled = true
		sun_light.directional_shadow_max_distance = 145.0
		env_res.glow_enabled = true
		env_res.glow_intensity = 0.65
		get_viewport().msaa_3d = Viewport.MSAA_4X
		get_viewport().scaling_3d_scale = 1.0

func _add_solid_box(parent: Node3D, pos: Vector3, size: Vector3, mat: Material, cast_shd: bool = false) -> MeshInstance3D:
	var body: StaticBody3D = StaticBody3D.new()
	body.position = pos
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

func _build_nile_river() -> void:
	var nile: MeshInstance3D = MeshInstance3D.new()
	var pm: PlaneMesh = PlaneMesh.new()
	pm.size = Vector2(2400.0, 2000.0)
	pm.subdivide_width = 16
	pm.subdivide_depth = 16
	nile.mesh = pm
	nile.material_override = mat_water
	nile.position = Vector3(-20.0, -2.8, -40.0)
	add_child(nile)

func _build_roads_and_bridges() -> void:
	_add_solid_box(self, Vector3(230.0, -1.3, 10.0), Vector3(135.0, 2.6, 260.0), mat_sand)
	_add_solid_box(self, Vector3(20.0, -1.3, 20.0), Vector3(115.0, 2.6, 540.0), mat_sand)
	_add_solid_box(self, Vector3(-135.0, -1.3, -150.0), Vector3(64.0, 2.6, 130.0), mat_sand)
	_add_solid_box(self, Vector3(-255.0, -1.3, -150.0), Vector3(110.0, 2.6, 360.0), mat_sand)
	_add_solid_box(self, Vector3(205.0, -1.3, -240.0), Vector3(120.0, 2.6, 190.0), mat_sand)

	_add_solid_box(self, Vector3(228.0, -0.06, 10.0), Vector3(16.0, 0.20, 250.0), mat_asphalt)
	_add_solid_box(self, Vector3(145.0, -0.06, 10.0), Vector3(175.0, 0.20, 16.0), mat_asphalt)
	_add_solid_box(self, Vector3(0.0, -0.06, 20.0), Vector3(16.0, 0.20, 520.0), mat_asphalt)
	_add_solid_box(self, Vector3(-128.0, -0.06, -150.0), Vector3(260.0, 0.20, 15.0), mat_asphalt)
	_add_solid_box(self, Vector3(-248.0, -0.06, -150.0), Vector3(16.0, 0.20, 340.0), mat_asphalt)
	_add_solid_box(self, Vector3(105.0, -0.06, -210.0), Vector3(210.0, 0.20, 15.0), mat_asphalt)
	_add_solid_box(self, Vector3(202.0, -0.06, -230.0), Vector3(16.0, 0.20, 180.0), mat_asphalt)
	_add_solid_box(self, Vector3(114.0, -0.06, 150.0), Vector3(228.0, 0.20, 15.0), mat_asphalt)

	for px in [76.0, 108.0]:
		_add_solid_box(self, Vector3(px, 10.0, 1.8), Vector3(1.5, 20.0, 1.5), mat_steel, true)
		_add_solid_box(self, Vector3(px, 10.0, 18.2), Vector3(1.5, 20.0, 1.5), mat_steel, true)
		_add_solid_box(self, Vector3(px, 19.5, 10.0), Vector3(1.4, 1.4, 17.5), mat_steel, true)

func _build_safe_house_compound() -> void:
	var ox: float = 234.0
	_add_solid_box(self, Vector3(25.0 + ox, 0.06, 10.0), Vector3(26.0, 0.14, 24.0), mat_plaster)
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
	_add_solid_box(self, Vector3(22.2 + ox, 0.28, 4.8), Vector3(0.8, 0.4, 0.8), ember_mat)

	campfire_light = OmniLight3D.new()
	campfire_light.light_color = Color(1.0, 0.56, 0.18)
	campfire_light.light_energy = 2.4
	campfire_light.omni_range = 14.0
	campfire_light.position = Vector3(22.2 + ox, 1.3, 4.8)
	add_child(campfire_light)

func _build_khartoum_landmarks() -> void:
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

	var burj: MeshInstance3D = MeshInstance3D.new()
	var cyl: CylinderMesh = CylinderMesh.new()
	cyl.top_radius = 6.5
	cyl.bottom_radius = 13.5
	cyl.height = 96.0
	cyl.radial_segments = 16
	burj.mesh = cyl
	burj.scale = Vector3(1.0, 1.0, 0.58)
	burj.material_override = mat_glass_tower
	burj.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
	burj.position = Vector3(-32.0, 48.0, -256.0)
	add_child(burj)

	_add_solid_box(self, Vector3(-16.0, 8.0, -226.0), Vector3(2.4, 16.0, 2.4), mat_gold_kush, true)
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

	var uni_mat: StandardMaterial3D = StandardMaterial3D.new()
	uni_mat.albedo_color = Color(0.68, 0.28, 0.20)
	_add_solid_box(self, Vector3(44.0, 7.0, 58.0), Vector3(12.0, 14.0, 54.0), uni_mat, true)
	_add_solid_box(self, Vector3(0.0, 15.0, 260.0), Vector3(26.0, 2.6, 3.0), mat_grass, true)
	_add_solid_box(self, Vector3(-11.5, 7.5, 260.0), Vector3(2.5, 15.0, 3.0), mat_plaster, true)
	_add_solid_box(self, Vector3(11.5, 7.5, 260.0), Vector3(2.5, 15.0, 3.0), mat_plaster, true)

	var blocks: Array = [
		[Vector3(212.0, 5.5, 34.0), Vector3(14.0, 11.0, 16.0), mat_bldg_lit],
		[Vector3(244.0, 6.5, -36.0), Vector3(16.0, 13.0, 18.0), mat_bldg_lit],
		[Vector3(210.0, 5.0, -76.0), Vector3(14.0, 10.0, 22.0), mat_bldg_dark],
		[Vector3(164.0, 6.0, -18.0), Vector3(24.0, 12.0, 12.0), mat_plaster],
		[Vector3(22.0, 11.0, -28.0), Vector3(16.0, 22.0, 18.0), mat_glass_tower],
		[Vector3(26.0, 9.0, -86.0), Vector3(18.0, 18.0, 24.0), mat_bldg_lit],
		[Vector3(-22.0, 8.0, -64.0), Vector3(14.0, 16.0, 20.0), mat_bldg_lit],
		[Vector3(-268.0, 6.0, -135.0), Vector3(18.0, 12.0, 24.0), mat_bldg_dark],
		[Vector3(220.0, 9.0, -210.0), Vector3(18.0, 18.0, 22.0), mat_bldg_lit]
	]
	for b in blocks:
		_add_solid_box(self, b[0], b[1], b[2], true)

func _build_batched_city_props() -> void:
	var lamp_positions: Array[Vector3] = []
	for z in range(-90, 120, 26):
		lamp_positions.append(Vector3(219.5, 0.0, float(z)))
		lamp_positions.append(Vector3(236.5, 0.0, float(z)))
	for z in range(-180, 220, 28):
		lamp_positions.append(Vector3(-8.5, 0.0, float(z)))
		lamp_positions.append(Vector3(8.5, 0.0, float(z)))
	for x in range(24, 215, 32):
		lamp_positions.append(Vector3(float(x), 0.0, 1.8))

	var pole_mm: MultiMesh = MultiMesh.new()
	pole_mm.transform_format = MultiMesh.TRANSFORM_3D
	var pole_cyl: CylinderMesh = CylinderMesh.new()
	pole_cyl.top_radius = 0.09
	pole_cyl.bottom_radius = 0.15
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

	var tree_spots: Array[Vector3] = []
	for z in range(-80, 110, 22):
		tree_spots.append(Vector3(217.5, 0.0, float(z + 8)))
		tree_spots.append(Vector3(238.5, 0.0, float(z + 8)))
	for z in range(-170, 210, 24):
		tree_spots.append(Vector3(-10.8, 0.0, float(z + 10)))
		tree_spots.append(Vector3(10.8, 0.0, float(z + 10)))

	var crown_mm: MultiMesh = MultiMesh.new()
	crown_mm.transform_format = MultiMesh.TRANSFORM_3D
	var sph: SphereMesh = SphereMesh.new()
	sph.radius = 2.4
	sph.height = 3.8
	crown_mm.mesh = sph
	crown_mm.instance_count = tree_spots.size()
	for i in range(tree_spots.size()):
		crown_mm.set_instance_transform(i, Transform3D(Basis(), tree_spots[i] + Vector3(0, 4.6, 0)))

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
		env_res.fog_density = 0.016
		sun_light.light_energy = 1.1
		env_res.ambient_light_energy = 0.65
	elif night:
		sky_mat.sky_top_color = Color(0.02, 0.03, 0.08)
		sky_mat.sky_horizon_color = Color(0.08, 0.11, 0.20)
		env_res.fog_light_color = Color(0.05, 0.07, 0.14)
		env_res.fog_density = 0.0085 if GameState.blackout_active else 0.0062
		sun_light.light_color = Color(0.55, 0.68, 0.95)
		sun_light.light_energy = 0.22 if GameState.blackout_active else 0.42
		env_res.ambient_light_energy = 0.22 if GameState.blackout_active else 0.48
	elif h >= 16.5:
		sky_mat.sky_top_color = Color(0.18, 0.24, 0.44)
		sky_mat.sky_horizon_color = Color(0.92, 0.48, 0.22)
		env_res.fog_light_color = Color(0.86, 0.48, 0.26)
		env_res.fog_density = 0.0045
		sun_light.light_color = Color(1.0, 0.62, 0.30)
		sun_light.light_energy = 1.85
		env_res.ambient_light_energy = 0.78
	else:
		sky_mat.sky_top_color = Color(0.14, 0.36, 0.62)
		sky_mat.sky_horizon_color = Color(0.64, 0.77, 0.88)
		env_res.fog_light_color = Color(0.64, 0.76, 0.88)
		env_res.fog_density = 0.0036
		sun_light.light_color = Color(1.0, 0.95, 0.84)
		sun_light.light_energy = 2.2
		env_res.ambient_light_energy = 0.90

	var lights_on: bool = night and not GameState.blackout_active
	for b in lamp_bulbs:
		if b.visible != lights_on:
			b.visible = lights_on
	for m in night_window_mats:
		m.emission_energy_multiplier = 1.25 if lights_on else (0.12 if night else 0.0)
	if rift_group:
		rift_group.visible = night
		if night:
			rift_group.scale.y = 1.0 + sin(Time.get_ticks_msec() * 0.003) * 0.14
	if campfire_light:
		campfire_light.light_energy = (2.6 if night else 1.1) + sin(Time.get_ticks_msec() * 0.015) * 0.35
