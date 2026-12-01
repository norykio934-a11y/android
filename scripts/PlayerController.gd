extends CharacterBody3D

signal enemy_hit(is_headshot: bool, killed: bool)

var col_shape: CollisionShape3D
var head: Node3D
var camera: Camera3D
var flashlight: SpotLight3D
var weapon_rig: Node3D
var muzzle_flash: MeshInstance3D
var muzzle_light: OmniLight3D
var body_avatar: Node3D

var is_touch_device: bool = false
var yaw: float = 0.0
var pitch: float = 0.0
var fire_cd: float = 0.0
var dash_cd: float = 0.0
var dash_vel: Vector3 = Vector3.ZERO
var recoil_kick: float = 0.0
var step_timer: float = 0.0
var flash_timer: float = 0.0

var move_input: Vector2 = Vector2.ZERO
var look_input: Vector2 = Vector2.ZERO
var is_firing_held: bool = false
var is_ads: bool = false

var wpn_metal_mat: StandardMaterial3D
var wpn_wood_mat: StandardMaterial3D

func _ready() -> void:
	is_touch_device = DisplayServer.is_touchscreen_available() or OS.has_feature("mobile") or OS.has_feature("android")
	collision_layer = 2
	collision_mask = 1 | 4
	_build_collision()
	_build_camera_and_weapon_rig()
	_build_third_person_avatar()

func _build_collision() -> void:
	col_shape = CollisionShape3D.new()
	var cap: CapsuleShape3D = CapsuleShape3D.new()
	cap.radius = 0.40
	cap.height = 1.72
	col_shape.shape = cap
	col_shape.position = Vector3(0.0, 0.86, 0.0)
	add_child(col_shape)

func set_driving_mode(driving: bool) -> void:
	if col_shape:
		col_shape.disabled = driving
	is_firing_held = false
	is_ads = false
	velocity = Vector3.ZERO
	weapon_rig.visible = not driving and not GameState.third_person
	body_avatar.visible = not driving and GameState.third_person
	if driving:
		flashlight.light_energy = 0.0

func apply_touch_look(dx: float, dy: float) -> void:
	if not GameState.game_started or GameState.is_paused or GameState.in_vehicle:
		return
	var mult: float = 0.55 if is_ads else 1.0
	yaw -= dx * 0.0052 * mult
	pitch = clampf(pitch - dy * 0.0044 * mult, -1.32, 1.32)

func _build_camera_and_weapon_rig() -> void:
	head = Node3D.new()
	head.position = Vector3(0.0, 1.62, 0.0)
	add_child(head)

	camera = Camera3D.new()
	camera.fov = 72.0
	camera.near = 0.14
	camera.far = 420.0
	camera.current = true
	head.add_child(camera)

	flashlight = SpotLight3D.new()
	flashlight.light_color = Color(1.0, 0.95, 0.85)
	flashlight.light_energy = 0.0
	flashlight.spot_range = 48.0
	flashlight.spot_angle = 34.0
	flashlight.position = Vector3(0.18, -0.14, -0.2)
	camera.add_child(flashlight)

	weapon_rig = Node3D.new()
	weapon_rig.position = Vector3(0.25, -0.23, -0.44)
	camera.add_child(weapon_rig)

	wpn_metal_mat = TexLib.make_flat_tex_mat("gun_metal.jpg")
	wpn_metal_mat.metallic = 0.82
	wpn_metal_mat.roughness = 0.28

	wpn_wood_mat = TexLib.make_flat_tex_mat("gun_wood.jpg")
	wpn_wood_mat.roughness = 0.62

	var receiver: MeshInstance3D = MeshInstance3D.new()
	var rb: BoxMesh = BoxMesh.new()
	rb.size = Vector3(0.062, 0.088, 0.46)
	receiver.mesh = rb
	receiver.material_override = wpn_metal_mat
	weapon_rig.add_child(receiver)

	var barrel: MeshInstance3D = MeshInstance3D.new()
	var bb: CylinderMesh = CylinderMesh.new()
	bb.top_radius = 0.013
	bb.bottom_radius = 0.016
	bb.height = 0.36
	barrel.mesh = bb
	barrel.rotation_degrees = Vector3(90.0, 0, 0)
	barrel.position = Vector3(0.0, 0.022, -0.35)
	barrel.material_override = wpn_metal_mat
	weapon_rig.add_child(barrel)

	var handguard: MeshInstance3D = MeshInstance3D.new()
	var hb: BoxMesh = BoxMesh.new()
	hb.size = Vector3(0.056, 0.062, 0.22)
	handguard.mesh = hb
	handguard.position = Vector3(0.0, -0.005, -0.22)
	handguard.material_override = wpn_wood_mat
	weapon_rig.add_child(handguard)

	var stock: MeshInstance3D = MeshInstance3D.new()
	var sb: BoxMesh = BoxMesh.new()
	sb.size = Vector3(0.052, 0.082, 0.24)
	stock.mesh = sb
	stock.position = Vector3(0.0, -0.025, 0.29)
	stock.material_override = wpn_wood_mat
	weapon_rig.add_child(stock)

	var mag: MeshInstance3D = MeshInstance3D.new()
	var mb: BoxMesh = BoxMesh.new()
	mb.size = Vector3(0.042, 0.16, 0.064)
	mag.mesh = mb
	mag.position = Vector3(0.0, -0.11, -0.06)
	mag.rotation_degrees = Vector3(14.0, 0, 0)
	mag.material_override = wpn_metal_mat
	weapon_rig.add_child(mag)

	muzzle_flash = MeshInstance3D.new()
	var mq: QuadMesh = QuadMesh.new()
	mq.size = Vector2(0.28, 0.28)
	muzzle_flash.mesh = mq
	muzzle_flash.material_override = TexLib.make_flat_tex_mat("glow_gold.png", true, 2.2, true)
	muzzle_flash.position = Vector3(0.0, 0.022, -0.56)
	muzzle_flash.visible = false
	weapon_rig.add_child(muzzle_flash)

	muzzle_light = OmniLight3D.new()
	muzzle_light.light_color = Color(1.0, 0.72, 0.25)
	muzzle_light.light_energy = 0.0
	muzzle_light.omni_range = 10.0
	muzzle_light.position = Vector3(0.0, 0.02, -0.55)
	weapon_rig.add_child(muzzle_light)

func _build_third_person_avatar() -> void:
	body_avatar = Node3D.new()
	body_avatar.visible = false
	var robe_mat: StandardMaterial3D = StandardMaterial3D.new()
	robe_mat.albedo_color = Color(0.92, 0.89, 0.82)
	var skin_mat: StandardMaterial3D = StandardMaterial3D.new()
	skin_mat.albedo_color = Color(0.46, 0.28, 0.14)

	var torso: MeshInstance3D = MeshInstance3D.new()
	var cm: CylinderMesh = CylinderMesh.new()
	cm.top_radius = 0.20
	cm.bottom_radius = 0.28
	cm.height = 1.32
	torso.mesh = cm
	torso.position = Vector3(0, 0.72, 0)
	torso.material_override = robe_mat
	body_avatar.add_child(torso)

	var hd: MeshInstance3D = MeshInstance3D.new()
	var sm: SphereMesh = SphereMesh.new()
	sm.radius = 0.17
	sm.height = 0.34
	hd.mesh = sm
	hd.position = Vector3(0, 1.54, 0)
	hd.material_override = skin_mat
	body_avatar.add_child(hd)

	add_child(body_avatar)

func apply_gold_skin() -> void:
	if wpn_metal_mat:
		var gt: Texture2D = TexLib.get_tex("gun_kush_gold.jpg")
		if gt:
			wpn_metal_mat.albedo_texture = gt
		wpn_metal_mat.albedo_color = Color(1.0, 0.92, 0.65)
		wpn_metal_mat.metallic = 0.94
		wpn_metal_mat.roughness = 0.14

func _unhandled_input(event: InputEvent) -> void:
	# CRITICAL FIX: Touchscreens NEVER use mouse events to aim or shoot!
	if is_touch_device:
		return
	if not GameState.game_started or GameState.is_paused or GameState.in_vehicle:
		return
	if event is InputEventMouseMotion and Input.get_mouse_mode() == Input.MOUSE_MODE_CAPTURED:
		var sens: float = 0.0014 if is_ads else 0.0026
		yaw -= event.relative.x * sens
		pitch = clampf(pitch - event.relative.y * sens, -1.32, 1.32)
	elif event is InputEventMouseButton and event.pressed:
		if Input.get_mouse_mode() != Input.MOUSE_MODE_CAPTURED:
			Input.set_mouse_mode(Input.MOUSE_MODE_CAPTURED)
			return
		if event.button_index == MOUSE_BUTTON_LEFT:
			try_fire()
		elif event.button_index == MOUSE_BUTTON_RIGHT:
			is_ads = not is_ads

func _physics_process(delta: float) -> void:
	if fire_cd > 0.0:
		fire_cd -= delta
	if dash_cd > 0.0:
		dash_cd -= delta
	if flash_timer > 0.0:
		flash_timer -= delta
		if flash_timer <= 0.0 and muzzle_flash:
			muzzle_flash.visible = false
	if muzzle_light and muzzle_light.light_energy > 0.0:
		muzzle_light.light_energy = maxf(0.0, muzzle_light.light_energy - delta * 45.0)

	if GameState.timeshift_active:
		GameState.timeshift_energy -= delta * 14.0
		if GameState.timeshift_energy <= 0.0:
			GameState.timeshift_energy = 0.0
			toggle_timeshift(false)
	else:
		GameState.timeshift_energy = minf(100.0, GameState.timeshift_energy + delta * 8.5)

	if not GameState.game_started or GameState.is_paused or GameState.in_vehicle:
		return

	weapon_rig.visible = not GameState.third_person
	body_avatar.visible = GameState.third_person
	flashlight.light_energy = 3.8 if (GameState.is_night() and GameState.flashlight_on) else 0.0

	# Gamepad Right-Stick Look
	if look_input.length_squared() > 0.0001:
		var l_sens: float = 1.4 if is_ads else 2.4
		yaw -= look_input.x * l_sens * delta
		pitch = clampf(pitch - look_input.y * l_sens * delta, -1.32, 1.32)

	rotation.y = yaw
	head.rotation.x = pitch
	if GameState.third_person:
		camera.position = Vector3(0.45, 0.35, 3.2)
	else:
		camera.position = Vector3.ZERO

	var target_fov: float = 42.0 if (is_ads and GameState.current_wpn == "sniper") else (54.0 if is_ads else 72.0)
	camera.fov = lerpf(camera.fov, target_fov, minf(1.0, delta * 12.0))
	recoil_kick = lerpf(recoil_kick, 0.0, minf(1.0, delta * 14.0))
	weapon_rig.position = weapon_rig.position.lerp(
		Vector3(0.0 if is_ads else 0.25, -0.18 if is_ads else -0.23, -0.44 + recoil_kick),
		minf(1.0, delta * 16.0)
	)

	# STRICT SEPARATION: Only hold-fire from dedicated Touch FIRE button OR captured Desktop mouse!
	var pc_mouse_fire: bool = (not is_touch_device) and (Input.get_mouse_mode() == Input.MOUSE_MODE_CAPTURED) and Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT)
	if is_firing_held or pc_mouse_fire:
		try_fire()

	var mv: Vector2 = move_input
	if Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP):
		mv.y -= 1.0
	if Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN):
		mv.y += 1.0
	if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT):
		mv.x -= 1.0
	if Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT):
		mv.x += 1.0
	if mv.length() > 1.0:
		mv = mv.normalized()

	var sprint: bool = Input.is_key_pressed(KEY_SHIFT) or mv.length() > 0.82
	var base_spd: float = 8.6 if sprint else 5.6
	if GameState.cheat_super_jump:
		base_spd *= 1.65

	var dir: Vector3 = transform.basis * Vector3(mv.x, 0.0, mv.y)
	dir.y = 0.0
	if dir.length_squared() > 0.001:
		dir = dir.normalized()

	dash_vel = dash_vel.lerp(Vector3.ZERO, minf(1.0, delta * 9.0))
	velocity.x = dir.x * base_spd + dash_vel.x
	velocity.z = dir.z * base_spd + dash_vel.z

	var grav: float = 5.6 if GameState.cheat_moon_gravity else 18.0
	if not is_on_floor():
		velocity.y -= grav * delta
	elif Input.is_key_pressed(KEY_SPACE):
		trigger_jump()

	move_and_slide()

	if is_on_floor() and dir.length_squared() > 0.1:
		step_timer -= delta * (1.45 if sprint else 1.0)
		if step_timer <= 0.0:
			step_timer = 0.42
			SoundManager.play_sfx("step", -12.0, 0.08)

func trigger_jump() -> void:
	if is_on_floor() and not GameState.in_vehicle:
		velocity.y = 14.0 if GameState.cheat_super_jump else (9.6 if GameState.cheat_moon_gravity else 6.8)
		SoundManager.play_sfx("step", -6.0, 0.05, 1.2)

func trigger_dash() -> void:
	if dash_cd > 0.0 or GameState.in_vehicle:
		return
	dash_cd = 1.0
	var fwd: Vector3 = -transform.basis.z
	fwd.y = 0.0
	dash_vel = fwd.normalized() * 19.0
	SoundManager.play_sfx("dash", -3.0)

func toggle_timeshift(force_state = null) -> void:
	if force_state != null:
		GameState.timeshift_active = bool(force_state)
	else:
		if not GameState.timeshift_active and GameState.timeshift_energy < 15.0:
			GameState.notify("طاقة شق الزمن غير كافية!", Color(0.98, 0.55, 0.55))
			return
		GameState.timeshift_active = not GameState.timeshift_active

	Engine.time_scale = 0.45 if GameState.timeshift_active else 1.0
	SoundManager.play_sfx("timeshift", -2.0)
	if GameState.timeshift_active:
		GameState.notify("بُعد كوش الذهبي نشط — تباطؤ الزمن!", Color(0.95, 0.78, 0.35))

func try_fire() -> void:
	if fire_cd > 0.0 or GameState.in_vehicle or GameState.is_paused:
		return
	var w: Dictionary = GameState.weapons[GameState.current_wpn]
	if int(w["mag"]) <= 0:
		reload_weapon()
		return

	if not GameState.cheat_inf_ammo:
		w["mag"] = int(w["mag"]) - 1
	fire_cd = float(w["rate"]) * (0.85 if GameState.gold_weapons else 1.0)
	recoil_kick = 0.065
	muzzle_light.light_energy = 4.2
	if muzzle_flash:
		muzzle_flash.visible = true
		muzzle_flash.rotation.z = randf() * TAU
		flash_timer = 0.05

	var sfx_key: String = "shotgun" if GameState.current_wpn == "shotgun" else ("sniper" if GameState.current_wpn == "sniper" else "akm")
	SoundManager.play_sfx(sfx_key, -2.0, 0.04, 1.35 if GameState.current_wpn == "mp5" else 1.0)
	GameState.state_changed.emit()

	var space: PhysicsDirectSpaceState3D = get_world_3d().direct_space_state
	var origin: Vector3 = camera.global_position
	var pellets: int = int(w["pellets"])
	var spread: float = float(w["spread"]) * (0.25 if is_ads else 1.0)

	for p in range(pellets):
		var forward: Vector3 = -camera.global_transform.basis.z
		forward += camera.global_transform.basis.x * randf_range(-spread, spread)
		forward += camera.global_transform.basis.y * randf_range(-spread, spread)
		var end_pt: Vector3 = origin + forward.normalized() * 110.0

		var query: PhysicsRayQueryParameters3D = PhysicsRayQueryParameters3D.create(origin, end_pt)
		query.exclude = [get_rid()]
		var hit: Dictionary = space.intersect_ray(query)
		if not hit.is_empty():
			var collider = hit["collider"]
			var hit_pos: Vector3 = hit["position"]
			if collider and collider.has_method("take_damage"):
				var hit_y: float = hit_pos.y - collider.global_position.y
				var is_head: bool = hit_y > 1.35
				var dmg: float = float(w["dmg"]) * (2.2 if is_head else 1.0)
				var killed: bool = collider.take_damage(dmg, is_head)
				enemy_hit.emit(is_head, killed)
				SoundManager.play_sfx("headshot" if is_head else "hit", -2.0)
			if GameState.cheat_explosive_ammo:
				_trigger_explosion_at(hit_pos)

	if int(w["mag"]) == 0 and int(w["reserve"]) > 0:
		reload_weapon()

func reload_weapon() -> void:
	var w: Dictionary = GameState.weapons[GameState.current_wpn]
	var need: int = int(w["mag_size"]) - int(w["mag"])
	if need <= 0 or int(w["reserve"]) <= 0:
		return
	var take: int = mini(need, int(w["reserve"]))
	w["mag"] = int(w["mag"]) + take
	w["reserve"] = int(w["reserve"]) - take
	SoundManager.play_sfx("reload", -2.0)
	GameState.state_changed.emit()

func use_medkit() -> void:
	if GameState.medkits <= 0 or GameState.hp >= GameState.max_hp:
		return
	GameState.medkits -= 1
	GameState.hp = minf(GameState.max_hp, GameState.hp + 60.0)
	SoundManager.play_sfx("perk_drink", -2.0)
	GameState.notify("تم استخدام حقيبة الإسعاف (+60 صحة)", Color(0.45, 0.96, 0.65))
	GameState.state_changed.emit()

func throw_grenade() -> void:
	if not GameState.cheat_inf_ammo:
		if GameState.grenades <= 0:
			return
		GameState.grenades -= 1
	GameState.state_changed.emit()
	var target: Vector3 = global_position + (-transform.basis.z * 14.0)
	target.y = 0.2
	_trigger_explosion_at(target)

func _trigger_explosion_at(pos: Vector3) -> void:
	SoundManager.play_sfx("explosion", 0.0, 0.06)
	for enemy in get_tree().get_nodes_in_group("enemies"):
		if enemy and is_instance_valid(enemy) and enemy.has_method("take_damage"):
			var d: float = enemy.global_position.distance_to(pos)
			if d < 10.5:
				var killed: bool = enemy.take_damage(210.0 * (1.0 - d / 11.5), false)
				enemy_hit.emit(false, killed)
