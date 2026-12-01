extends CharacterBody3D

@export var vehicle_id: int = 0
@export var kind: String = "hilux"
@export var display_name: String = "بوكس هايلوكس — حي النصر"
@export var base_color: Color = Color(0.90, 0.92, 0.94)

var paint_mat: StandardMaterial3D
var glass_mat: StandardMaterial3D
var dark_mat: StandardMaterial3D
var chrome_mat: StandardMaterial3D
var leather_mat: StandardMaterial3D

var body_pivot: Node3D
var door_pivot_l: Node3D
var door_pivot_r: Node3D
var steering_wheel: Node3D
var cockpit_cam_anchor: Node3D
var chase_cam_anchor: Node3D
var headlight_spot: SpotLight3D
var ram_bumper: Node3D

var hands_root: Node3D
var left_hand: Node3D
var right_hand: Node3D
var left_arm: MeshInstance3D
var right_arm: MeshInstance3D
var hand_anim_type: String = ""
var hand_anim_t: float = 0.0

var wheels: Array[Node3D] = []
var front_steers: Array[Node3D] = []

var is_driven: bool = false
var speed: float = 0.0
var steer_visual: float = 0.0
var door_open: bool = false
var door_angle: float = 0.0
var horn_cd: float = 0.0

var base_max_speed: float = 26.0
var base_accel: float = 17.5
var turbo_installed: bool = false
var ram_installed: bool = false

var in_throttle: float = 0.0
var in_brake: float = 0.0
var in_steer: float = 0.0

func _ready() -> void:
	collision_layer = 4
	collision_mask = 1 | 4 | 8
	_setup_specs()
	_build_collision()
	_build_sculpted_vehicle()
	apply_tuning(base_color, false, false)

func _setup_specs() -> void:
	if kind == "gt":
		base_max_speed = 36.0
		base_accel = 25.0
	elif kind == "cruiser":
		base_max_speed = 29.0
		base_accel = 19.5
	elif kind == "raksha":
		base_max_speed = 20.0
		base_accel = 15.5
	else:
		base_max_speed = 26.0
		base_accel = 18.0

func _build_collision() -> void:
	var col: CollisionShape3D = CollisionShape3D.new()
	var shp: BoxShape3D = BoxShape3D.new()
	shp.size = Vector3(1.32, 1.4, 2.45) if kind == "raksha" else Vector3(2.02, 1.50, 4.70)
	col.shape = shp
	col.position = Vector3(0.0, 0.80, 0.0)
	add_child(col)

func _mk_box(parent: Node3D, pos: Vector3, size: Vector3, mat: Material, cast_shd: bool = true) -> MeshInstance3D:
	var mi: MeshInstance3D = MeshInstance3D.new()
	var bm: BoxMesh = BoxMesh.new()
	bm.size = size
	mi.mesh = bm
	mi.material_override = mat
	mi.position = pos
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if cast_shd else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(mi)
	return mi

func _mk_quad(parent: Node3D, pos: Vector3, w: float, h: float, mat: Material, rot_deg: Vector3 = Vector3.ZERO) -> MeshInstance3D:
	var mi: MeshInstance3D = MeshInstance3D.new()
	var qm: QuadMesh = QuadMesh.new()
	qm.size = Vector2(w, h)
	mi.mesh = qm
	mi.material_override = mat
	mi.position = pos
	mi.rotation_degrees = rot_deg
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(mi)
	return mi

func _build_sculpted_vehicle() -> void:
	paint_mat = StandardMaterial3D.new()
	paint_mat.albedo_color = base_color
	paint_mat.metallic = 0.68
	paint_mat.roughness = 0.16

	glass_mat = StandardMaterial3D.new()
	glass_mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	glass_mat.albedo_color = Color(0.55, 0.84, 0.98, 0.28)
	glass_mat.roughness = 0.08
	glass_mat.cull_mode = BaseMaterial3D.CULL_DISABLED

	dark_mat = StandardMaterial3D.new()
	dark_mat.albedo_color = Color(0.08, 0.09, 0.12)
	dark_mat.roughness = 0.78

	chrome_mat = StandardMaterial3D.new()
	chrome_mat.albedo_color = Color(0.90, 0.93, 0.97)
	chrome_mat.metallic = 0.92
	chrome_mat.roughness = 0.14

	leather_mat = StandardMaterial3D.new()
	leather_mat.albedo_color = Color(0.22, 0.17, 0.14)
	leather_mat.roughness = 0.82

	var hl_mat: StandardMaterial3D = TexLib.make_flat_tex_mat("car_headlight_led.png", true, 1.35)
	var tl_mat: StandardMaterial3D = TexLib.make_flat_tex_mat("car_taillight_led.png", true, 1.25)
	var plate_mat: StandardMaterial3D = TexLib.make_flat_tex_mat("car_plate_sudan.png", false)
	var shad_mat: StandardMaterial3D = TexLib.make_flat_tex_mat("contact_shadow.png", false, 0.0, true)

	body_pivot = Node3D.new()
	add_child(body_pivot)

	# Grounded Contact Shadow right under the car (gives instant AAA realism even without dynamic shadows!)
	var cshad: MeshInstance3D = _mk_quad(self, Vector3(0.0, 0.045, 0.0), 2.3 if kind == "raksha" else 3.2, 3.2 if kind == "raksha" else 5.8, shad_mat, Vector3(-90.0, 0.0, 0.0))
	cshad.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

	if kind == "gt":
		var gr_mat: StandardMaterial3D = TexLib.make_flat_tex_mat("car_grille_gt.png")
		_mk_box(body_pivot, Vector3(0, 0.30, 0), Vector3(1.98, 0.14, 4.55), dark_mat)
		_mk_box(body_pivot, Vector3(0, 0.56, -1.52), Vector3(2.00, 0.44, 1.54), paint_mat)
		_mk_box(body_pivot, Vector3(0, 0.64, 1.56), Vector3(2.00, 0.56, 1.48), paint_mat)
		_mk_box(body_pivot, Vector3(0, 1.24, 0.22), Vector3(1.56, 0.08, 1.28), paint_mat)
		_mk_box(body_pivot, Vector3(0, 1.15, 2.12), Vector3(2.12, 0.08, 0.36), dark_mat)
		_mk_box(body_pivot, Vector3(0, 0.24, -2.26), Vector3(2.08, 0.08, 0.40), dark_mat)
		_mk_quad(body_pivot, Vector3(0, 0.42, -2.30), 1.44, 0.24, gr_mat, Vector3(0, 180.0, 0))
		_mk_quad(body_pivot, Vector3(-0.72, 0.60, -2.30), 0.46, 0.18, hl_mat, Vector3(0, 180.0, 0))
		_mk_quad(body_pivot, Vector3(0.72, 0.60, -2.30), 0.46, 0.18, hl_mat, Vector3(0, 180.0, 0))
		_mk_quad(body_pivot, Vector3(-0.72, 0.72, 2.31), 0.50, 0.18, tl_mat, Vector3.ZERO)
		_mk_quad(body_pivot, Vector3(0.72, 0.72, 2.31), 0.50, 0.18, tl_mat, Vector3.ZERO)
		_mk_quad(body_pivot, Vector3(0, 0.48, 2.31), 0.56, 0.20, plate_mat, Vector3.ZERO)
		var wf: MeshInstance3D = _mk_box(body_pivot, Vector3(0, 0.98, -0.62), Vector3(1.66, 0.03, 0.78), glass_mat, false)
		wf.rotation_degrees = Vector3(44.0, 0, 0)
		_build_doors_and_cockpit(0.97, 0.36, -0.76, 1.50, 0.44, 0.42, -0.42, 1.03, 0.24, -0.66, 0.68)
		_build_wheels(0.37, 1.02, -1.44, 1.40)
	elif kind == "cruiser":
		var gr_mat: StandardMaterial3D = TexLib.make_flat_tex_mat("car_grille_cruiser.png")
		_mk_box(body_pivot, Vector3(0, 0.46, 0), Vector3(2.02, 0.16, 4.74), dark_mat)
		_mk_box(body_pivot, Vector3(0, 0.86, -1.72), Vector3(2.04, 0.72, 1.38), paint_mat)
		_mk_box(body_pivot, Vector3(0, 0.86, 1.66), Vector3(2.04, 0.72, 1.48), paint_mat)
		_mk_box(body_pivot, Vector3(0, 1.94, 0.56), Vector3(1.90, 0.10, 3.08), paint_mat)
		_mk_box(body_pivot, Vector3(0, 0.50, -2.44), Vector3(2.10, 0.28, 0.26), dark_mat)
		_mk_quad(body_pivot, Vector3(0, 0.92, -2.42), 1.24, 0.46, gr_mat, Vector3(0, 180.0, 0))
		_mk_quad(body_pivot, Vector3(-0.78, 0.96, -2.42), 0.44, 0.22, hl_mat, Vector3(0, 180.0, 0))
		_mk_quad(body_pivot, Vector3(0.78, 0.96, -2.42), 0.44, 0.22, hl_mat, Vector3(0, 180.0, 0))
		_mk_quad(body_pivot, Vector3(-0.78, 0.96, 2.41), 0.46, 0.24, tl_mat, Vector3.ZERO)
		_mk_quad(body_pivot, Vector3(0.78, 0.96, 2.41), 0.46, 0.24, tl_mat, Vector3.ZERO)
		_mk_quad(body_pivot, Vector3(0, 0.52, -2.58), 0.56, 0.20, plate_mat, Vector3(0, 180.0, 0))
		_mk_quad(body_pivot, Vector3(0, 0.54, 2.42), 0.56, 0.20, plate_mat, Vector3.ZERO)
		var wf: MeshInstance3D = _mk_box(body_pivot, Vector3(0, 1.56, -0.96), Vector3(1.76, 0.82, 0.03), glass_mat, false)
		wf.rotation_degrees = Vector3(18.0, 0, 0)
		_build_doors_and_cockpit(0.98, 0.48, -1.04, 1.42, 0.72, 0.68, -0.46, 1.52, 0.02, -0.92, 1.12)
		_build_wheels(0.46, 1.05, -1.54, 1.44)
	elif kind == "raksha":
		_mk_box(body_pivot, Vector3(0, 0.34, 0), Vector3(1.26, 0.10, 2.38), dark_mat)
		_mk_box(body_pivot, Vector3(0, 0.72, -1.06), Vector3(1.28, 0.76, 0.56), paint_mat)
		_mk_box(body_pivot, Vector3(0, 0.64, 0.74), Vector3(1.28, 0.56, 0.92), paint_mat)
		var canopy_mat: StandardMaterial3D = StandardMaterial3D.new()
		canopy_mat.albedo_color = Color(0.96, 0.80, 0.12)
		_mk_box(body_pivot, Vector3(0, 1.84, 0.10), Vector3(1.32, 0.12, 2.02), canopy_mat)
		_mk_box(body_pivot, Vector3(0, 1.44, -1.12), Vector3(1.14, 0.64, 0.03), glass_mat, false)
		_mk_quad(body_pivot, Vector3(0, 0.86, -1.35), 0.34, 0.20, hl_mat, Vector3(0, 180.0, 0))
		_mk_quad(body_pivot, Vector3(0, 0.56, 1.21), 0.44, 0.16, plate_mat, Vector3.ZERO)
		_build_doors_and_cockpit(0.0, 0.48, 0.0, 0.0, 0.0, 0.0, 0.0, 1.34, -0.14, -0.76, 0.98)
		_build_wheels(0.29, 0.66, -1.18, 0.82, true)
	else:
		var gr_mat: StandardMaterial3D = TexLib.make_flat_tex_mat("car_grille_hilux.png")
		_mk_box(body_pivot, Vector3(0, 0.44, 0), Vector3(1.96, 0.14, 4.86), dark_mat)
		_mk_box(body_pivot, Vector3(0, 0.82, -1.76), Vector3(1.98, 0.68, 1.42), paint_mat)
		_mk_box(body_pivot, Vector3(0, 0.82, 0.52), Vector3(1.94, 0.72, 0.12), paint_mat)
		_mk_box(body_pivot, Vector3(0, 1.86, -0.16), Vector3(1.84, 0.09, 1.38), paint_mat)
		_mk_box(body_pivot, Vector3(-0.91, 0.82, 1.52), Vector3(0.14, 0.68, 1.92), paint_mat)
		_mk_box(body_pivot, Vector3(0.91, 0.82, 1.52), Vector3(0.14, 0.68, 1.92), paint_mat)
		_mk_box(body_pivot, Vector3(0, 0.82, 2.44), Vector3(1.96, 0.68, 0.14), paint_mat)
		_mk_box(body_pivot, Vector3(0, 0.48, -2.50), Vector3(2.04, 0.28, 0.26), dark_mat)
		_mk_quad(body_pivot, Vector3(0, 0.88, -2.48), 1.18, 0.42, gr_mat, Vector3(0, 180.0, 0))
		_mk_quad(body_pivot, Vector3(-0.76, 0.90, -2.48), 0.42, 0.22, hl_mat, Vector3(0, 180.0, 0))
		_mk_quad(body_pivot, Vector3(0.76, 0.90, -2.48), 0.42, 0.22, hl_mat, Vector3(0, 180.0, 0))
		_mk_quad(body_pivot, Vector3(-0.76, 0.86, 2.52), 0.38, 0.24, tl_mat, Vector3.ZERO)
		_mk_quad(body_pivot, Vector3(0.76, 0.86, 2.52), 0.38, 0.24, tl_mat, Vector3.ZERO)
		_mk_quad(body_pivot, Vector3(0, 0.48, -2.64), 0.56, 0.20, plate_mat, Vector3(0, 180.0, 0))
		_mk_quad(body_pivot, Vector3(0, 0.62, 2.52), 0.56, 0.20, plate_mat, Vector3.ZERO)
		var wf: MeshInstance3D = _mk_box(body_pivot, Vector3(0, 1.50, -0.93), Vector3(1.70, 0.78, 0.03), glass_mat, false)
		wf.rotation_degrees = Vector3(22.0, 0, 0)
		_build_doors_and_cockpit(0.96, 0.46, -1.04, 1.48, 0.68, 0.64, -0.44, 1.47, 0.00, -0.92, 1.08)
		_build_wheels(0.43, 1.02, -1.54, 1.44)

	ram_bumper = Node3D.new()
	ram_bumper.visible = false
	_mk_box(ram_bumper, Vector3(0, 0.62, -2.68), Vector3(2.22, 0.54, 0.30), dark_mat)
	_mk_box(ram_bumper, Vector3(0, 1.02, -2.70), Vector3(2.16, 0.09, 0.09), chrome_mat)
	body_pivot.add_child(ram_bumper)

	headlight_spot = SpotLight3D.new()
	headlight_spot.light_color = Color(1.0, 0.95, 0.84)
	headlight_spot.light_energy = 0.0
	headlight_spot.spot_range = 65.0
	headlight_spot.spot_angle = 36.0
	headlight_spot.position = Vector3(0.0, 1.15, -2.45)
	body_pivot.add_child(headlight_spot)

	chase_cam_anchor = Node3D.new()
	chase_cam_anchor.position = Vector3(0.0, 2.75 if kind == "gt" else 3.35, 6.4 if kind == "raksha" else 7.6)
	add_child(chase_cam_anchor)

func _build_doors_and_cockpit(hinge_x: float, sill_y: float, front_z: float, door_len: float, body_h: float, win_h: float, driver_x: float, eye_y: float, eye_z: float, dash_z: float, dash_y: float) -> void:
	if door_len > 0.1:
		door_pivot_l = Node3D.new()
		door_pivot_l.position = Vector3(-hinge_x, sill_y, front_z)
		_mk_box(door_pivot_l, Vector3(0.0, body_h * 0.5, door_len * 0.5), Vector3(0.09, body_h, door_len), paint_mat)
		_mk_box(door_pivot_l, Vector3(0.0, body_h + win_h * 0.5, door_len * 0.5), Vector3(0.02, win_h, door_len * 0.88), glass_mat, false)
		_mk_box(door_pivot_l, Vector3(-0.06, body_h * 0.78, door_len * 0.76), Vector3(0.05, 0.05, 0.22), chrome_mat, false)
		body_pivot.add_child(door_pivot_l)

		door_pivot_r = Node3D.new()
		door_pivot_r.position = Vector3(hinge_x, sill_y, front_z)
		_mk_box(door_pivot_r, Vector3(0.0, body_h * 0.5, door_len * 0.5), Vector3(0.09, body_h, door_len), paint_mat)
		_mk_box(door_pivot_r, Vector3(0.0, body_h + win_h * 0.5, door_len * 0.5), Vector3(0.02, win_h, door_len * 0.88), glass_mat, false)
		body_pivot.add_child(door_pivot_r)

	var cabin_w: float = 1.15 if kind == "raksha" else 1.74
	_mk_box(body_pivot, Vector3(0, dash_y, dash_z), Vector3(cabin_w, 0.32, 0.42), dark_mat, false)

	var gauge_mat: StandardMaterial3D = TexLib.make_flat_tex_mat("car_dash_cluster.png", true, 1.35)
	_mk_quad(body_pivot, Vector3(driver_x, dash_y + 0.18, dash_z + 0.22), 0.48, 0.16, gauge_mat, Vector3.ZERO)

	var radio_mat: StandardMaterial3D = TexLib.make_flat_tex_mat("car_radio_screen.png", true, 1.25)
	_mk_quad(body_pivot, Vector3(0.0, dash_y + 0.14, dash_z + 0.22), 0.34, 0.19, radio_mat, Vector3.ZERO)

	steering_wheel = Node3D.new()
	steering_wheel.position = Vector3(driver_x, dash_y + 0.12, dash_z + 0.34)
	steering_wheel.rotation_degrees = Vector3(-18.0, 0, 0)
	var rim: MeshInstance3D = MeshInstance3D.new()
	var tm: TorusMesh = TorusMesh.new()
	tm.inner_radius = 0.145
	tm.outer_radius = 0.175
	rim.mesh = tm
	rim.rotation_degrees = Vector3(90.0, 0, 0)
	rim.material_override = dark_mat
	steering_wheel.add_child(rim)
	_mk_box(steering_wheel, Vector3.ZERO, Vector3(0.30, 0.032, 0.025), chrome_mat, false)
	body_pivot.add_child(steering_wheel)

	cockpit_cam_anchor = Node3D.new()
	cockpit_cam_anchor.position = Vector3(driver_x, eye_y, eye_z)
	body_pivot.add_child(cockpit_cam_anchor)

	hands_root = Node3D.new()
	hands_root.visible = false
	var skin_mat: StandardMaterial3D = StandardMaterial3D.new()
	skin_mat.albedo_color = Color(0.46, 0.28, 0.14)
	var sleeve_mat: StandardMaterial3D = StandardMaterial3D.new()
	sleeve_mat.albedo_color = Color(0.12, 0.16, 0.23)

	left_hand = _mk_box(hands_root, Vector3.ZERO, Vector3(0.06, 0.07, 0.08), skin_mat, false)
	right_hand = _mk_box(hands_root, Vector3.ZERO, Vector3(0.06, 0.07, 0.08), skin_mat, false)
	left_arm = _mk_box(hands_root, Vector3.ZERO, Vector3(0.075, 0.075, 1.0), sleeve_mat, false)
	right_arm = _mk_box(hands_root, Vector3.ZERO, Vector3(0.075, 0.075, 1.0), sleeve_mat, false)
	body_pivot.add_child(hands_root)

func _build_wheels(rad: float, track_x: float, front_z: float, rear_z: float, is_three: bool = false) -> void:
	var tire_mat: StandardMaterial3D = StandardMaterial3D.new()
	tire_mat.albedo_color = Color(0.08, 0.09, 0.11)
	tire_mat.roughness = 0.90
	var rim_mat: StandardMaterial3D = TexLib.make_flat_tex_mat("car_rim_alloy.png", false)
	rim_mat.metallic = 0.85
	rim_mat.roughness = 0.22

	var coords: Array = []
	if is_three:
		coords = [[0.0, front_z, true], [-track_x, rear_z, false], [track_x, rear_z, false]]
	else:
		coords = [[-track_x, front_z, true], [track_x, front_z, true], [-track_x, rear_z, false], [track_x, rear_z, false]]

	for c in coords:
		var piv: Node3D = Node3D.new()
		piv.position = Vector3(float(c[0]), rad, float(c[1]))
		var spin: Node3D = Node3D.new()
		piv.add_child(spin)

		var w: MeshInstance3D = MeshInstance3D.new()
		var cm: CylinderMesh = CylinderMesh.new()
		cm.top_radius = rad
		cm.bottom_radius = rad
		cm.height = 0.30
		cm.radial_segments = 14
		w.mesh = cm
		w.rotation_degrees = Vector3(0, 0, 90.0)
		w.material_override = tire_mat
		spin.add_child(w)

		var rim: MeshInstance3D = MeshInstance3D.new()
		var rm: CylinderMesh = CylinderMesh.new()
		rm.top_radius = rad * 0.72
		rm.bottom_radius = rad * 0.72
		rm.height = 0.32
		rm.radial_segments = 12
		rim.mesh = rm
		rim.rotation_degrees = Vector3(0, 0, 90.0)
		rim.material_override = rim_mat
		spin.add_child(rim)

		add_child(piv)
		wheels.append(spin)
		if bool(c[2]):
			front_steers.append(piv)

func apply_tuning(col: Color, turbo: bool, ram: bool) -> void:
	base_color = col
	turbo_installed = turbo
	ram_installed = ram
	if paint_mat:
		paint_mat.albedo_color = col
	if ram_bumper:
		ram_bumper.visible = ram
	GameState.vehicle_tunings[vehicle_id] = { "color": col, "turbo": turbo, "ram": ram }

func toggle_doors() -> void:
	if not door_pivot_l:
		return
	door_open = not door_open
	trigger_hand_action("door")
	SoundManager.play_sfx("gate_metal", -6.0, 0.05, 1.35)

func honk() -> void:
	if horn_cd > 0.0:
		return
	horn_cd = 0.55
	trigger_hand_action("horn")
	SoundManager.play_sfx("horn", -2.0, 0.03, 1.38 if kind == "raksha" else 1.0)

func trigger_hand_action(act: String) -> void:
	hand_anim_type = act
	hand_anim_t = 0.0

func _physics_process(delta: float) -> void:
	if horn_cd > 0.0:
		horn_cd -= delta

	if door_pivot_l:
		var tgt: float = 1.05 if door_open else 0.0
		door_angle = lerpf(door_angle, tgt, minf(1.0, delta * 8.0))
		door_pivot_l.rotation.y = door_angle
		if door_pivot_r:
			door_pivot_r.rotation.y = -door_angle

	if not is_driven or GameState.is_paused:
		speed = lerpf(speed, 0.0, minf(1.0, delta * 3.0))
		if hands_root:
			hands_root.visible = false
		return

	var throttle: float = in_throttle
	var brake: float = in_brake
	var steer: float = -in_steer if absf(in_steer) > 0.05 else 0.0
	if Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP):
		throttle = 1.0
	if Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN):
		brake = 1.0
	if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT):
		steer = 1.0
	if Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT):
		steer = -1.0

	var max_spd: float = base_max_speed * (1.28 if turbo_installed else 1.0)
	var acc: float = base_accel * (1.30 if turbo_installed else 1.0)

	if throttle > 0.05:
		speed += acc * throttle * delta
	elif brake > 0.05:
		if speed > 0.8:
			speed -= acc * 2.1 * brake * delta
		else:
			speed -= acc * 0.8 * brake * delta
	else:
		speed *= pow(0.28, delta)
		if absf(speed) < 0.08:
			speed = 0.0

	speed = clampf(speed, -9.5, max_spd)

	var spd_factor: float = minf(1.0, absf(speed) / 4.2)
	var rev_sign: float = 1.0 if speed >= 0.0 else -1.0
	if absf(steer) > 0.04 and spd_factor > 0.04:
		rotation.y += steer * 2.05 * spd_factor * rev_sign * delta

	steer_visual = lerpf(steer_visual, steer * 0.42, minf(1.0, delta * 10.0))
	body_pivot.rotation.z = lerpf(body_pivot.rotation.z, steer * spd_factor * 0.07 * rev_sign, minf(1.0, delta * 8.0))
	for piv in front_steers:
		piv.rotation.y = steer_visual
	for w in wheels:
		w.rotation.x -= speed * delta * 2.2
	if steering_wheel:
		steering_wheel.rotation.z = steer_visual * 3.6

	var forward: Vector3 = -transform.basis.z
	velocity.x = forward.x * speed
	velocity.z = forward.z * speed
	velocity.y = -9.8 if not is_on_floor() else 0.0
	move_and_slide()

	if get_slide_collision_count() > 0 and absf(speed) > 8.5:
		SoundManager.play_sfx("crash", -4.0)
		speed *= 0.45

	GameState.vehicle_kmh = int(roundf(absf(speed) * 4.2))
	SoundManager.set_engine_running(true, absf(speed) / max_spd, kind == "gt", kind == "raksha")
	if headlight_spot:
		headlight_spot.light_energy = 4.5 if GameState.is_night() else 0.0

	_update_driver_hands(delta)

func _update_driver_hands(delta: float) -> void:
	if not hands_root or not steering_wheel:
		return
	hands_root.visible = GameState.cockpit_mode and is_driven
	if not hands_root.visible:
		return

	var blend: float = 0.0
	if hand_anim_type != "":
		hand_anim_t += delta
		if hand_anim_t >= 0.55:
			hand_anim_type = ""
			hand_anim_t = 0.0
		else:
			blend = sin((hand_anim_t / 0.55) * PI)

	var wc: Vector3 = steering_wheel.position
	var wz: float = steering_wheel.rotation.z
	var rad: float = 0.165
	var l_pos: Vector3 = wc + Vector3(-cos(wz) * rad, sin(wz) * rad, 0.02)
	var r_pos: Vector3 = wc + Vector3(cos(wz) * rad, -sin(wz) * rad, 0.02)

	if hand_anim_type == "horn":
		r_pos = r_pos.lerp(wc + Vector3(0.0, 0.0, 0.02), blend)
	elif hand_anim_type == "radio":
		r_pos = r_pos.lerp(Vector3(0.0, wc.y + 0.02, wc.z - 0.10), blend)
	elif hand_anim_type == "door":
		l_pos = l_pos.lerp(wc + Vector3(-0.46, -0.06, 0.10), blend)

	left_hand.position = l_pos
	right_hand.position = r_pos

	var sh_l: Vector3 = cockpit_cam_anchor.position + Vector3(-0.24, -0.28, 0.08)
	var sh_r: Vector3 = cockpit_cam_anchor.position + Vector3(0.24, -0.28, 0.08)
	_align_arm(left_arm, sh_l, l_pos)
	_align_arm(right_arm, sh_r, r_pos)

func _align_arm(arm: MeshInstance3D, a: Vector3, b: Vector3) -> void:
	var diff: Vector3 = b - a
	var dist: float = maxf(0.08, diff.length())
	arm.position = a + diff * 0.5
	arm.scale = Vector3(1.0, 1.0, dist)
	var dir: Vector3 = diff.normalized()
	var up_ref: Vector3 = Vector3.UP if absf(dir.y) < 0.98 else Vector3.FORWARD
	arm.basis = Basis.looking_at(dir, up_ref)
