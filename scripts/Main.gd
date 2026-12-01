extends Node3D

const WorldScript = preload("res://scripts/KhartoumWorld.gd")
const VehicleScript = preload("res://scripts/VehicleController.gd")
const PlayerScript = preload("res://scripts/PlayerController.gd")
const EnemyScript = preload("res://scripts/EnemySpawner.gd")
const HudScript = preload("res://scripts/MobileHUD.gd")

var world: Node3D
var player: CharacterBody3D
var spawner: Node3D
var hud: CanvasLayer
var menu_cam: Camera3D

var vehicles: Array[CharacterBody3D] = []
var active_vehicle: CharacterBody3D = null
var last_driven_vehicle: CharacterBody3D = null

var ps_combo_buf: Array[String] = []
var ps_last_ms: int = 0

func _ready() -> void:
	world = WorldScript.new()
	add_child(world)

	player = PlayerScript.new()
	player.position = Vector3(241.5, 0.2, 10.0)
	player.yaw = PI * 0.5
	add_child(player)

	_spawn_khartoum_vehicles()

	spawner = EnemyScript.new()
	add_child(spawner)
	spawner.setup(player)

	menu_cam = Camera3D.new()
	menu_cam.fov = 68.0
	menu_cam.current = true
	add_child(menu_cam)

	hud = HudScript.new()
	add_child(hud)
	hud.player_node = player
	var mm = hud.minimap_ctrl
	if mm:
		mm.p_ref = player
		mm.v_list = vehicles

	_connect_signals()
	world.apply_quality("high")

func _connect_signals() -> void:
	hud.start_game_requested.connect(_on_start_game)
	hud.quality_selected.connect(func(m: String): GameState.quality_mode = m; world.apply_quality(m))
	hud.interact_requested.connect(_on_interact)
	hud.toggle_cockpit_requested.connect(_on_toggle_cockpit)
	hud.toggle_doors_requested.connect(func(): if active_vehicle: active_vehicle.toggle_doors())
	hud.cycle_radio_requested.connect(_on_cycle_radio)
	hud.honk_requested.connect(func(): if active_vehicle: active_vehicle.honk())
	hud.cycle_weapon_requested.connect(_on_cycle_weapon)
	hud.open_garage_requested.connect(func(): hud.toggle_garage_modal(true))
	hud.buy_weapon_requested.connect(_on_buy_weapon)
	hud.tune_vehicle_requested.connect(_on_tune_vehicle)
	hud.cheat_triggered.connect(_execute_cheat)

func _spawn_khartoum_vehicles() -> void:
	var specs: Array = [
		[0, "hilux",   "بوكس هايلوكس — حي النصر (4x4)",     Vector3(239.2, 0.1, -2.5),  0.0,       Color(0.90, 0.92, 0.94)],
		[1, "gt",      "سيارة سباق GT — حي النصر",           Vector3(217.5, 0.1, 20.0),  0.0,       Color(0.88, 0.12, 0.24)],
		[2, "raksha",  "ركشة حي النصر مربع 26",                Vector3(240.0, 0.1, 18.0),  PI * 0.5,  Color(0.94, 0.72, 0.10)],
		[3, "cruiser", "لاندكروزر V8 — شارع النيل",           Vector3(7.2, 0.1, -18.0),   PI,        Color(0.10, 0.11, 0.14)],
		[4, "gt",      "سيارة سباق GT — المقرن وبرج الفاتح", Vector3(-12.0, 0.1, -195.0),0.0,       Color(0.96, 0.62, 0.08)],
		[5, "hilux",   "بوكس طوارئ أم درمان",                Vector3(-240.0, 0.1, -142.0),PI * 0.5, Color(0.72, 0.62, 0.46)],
		[6, "cruiser", "لاندكروزر V8 — الساحة الخضراء",       Vector3(14.0, 0.1, 240.0),  PI,        Color(0.24, 0.32, 0.22)],
		[7, "gt",      "سيارة سباق GT — الخرطوم بحري",       Vector3(212.0, 0.1, -215.0),PI,        Color(0.08, 0.58, 0.88)]
	]
	for sp in specs:
		var v: CharacterBody3D = VehicleScript.new()
		v.vehicle_id = int(sp[0])
		v.kind = String(sp[1])
		v.display_name = String(sp[2])
		v.position = sp[3]
		v.rotation.y = float(sp[4])
		v.base_color = sp[5]
		add_child(v)
		vehicles.append(v)

func _on_start_game() -> void:
	GameState.game_started = true
	menu_cam.current = false
	player.camera.current = true
	if not DisplayServer.is_touchscreen_available():
		Input.set_mouse_mode(Input.MOUSE_MODE_CAPTURED)
	GameState.subtitle("حي النصر مربع 26 — الخرطوم", "أهلاً بك في الإصدار الأصلي V2! اركب البوكس أو الـ GT واستكشف الخرطوم بسلاسة.", 5.5)

func _find_nearest_vehicle(max_dist: float = 4.8) -> CharacterBody3D:
	var best: CharacterBody3D = null
	var best_d: float = max_dist
	for v in vehicles:
		var d: float = player.global_position.distance_to(v.global_position)
		if d < best_d:
			best_d = d
			best = v
	return best

func _on_interact() -> void:
	if GameState.in_vehicle and active_vehicle:
		active_vehicle.is_driven = false
		SoundManager.set_engine_running(false)
		var exit_pos: Vector3 = active_vehicle.global_position + (-active_vehicle.transform.basis.x * 2.6) + Vector3(0.0, 0.25, 0.0)
		player.global_position = exit_pos
		player.yaw = active_vehicle.rotation.y
		player.set_driving_mode(false)
		active_vehicle = null
		GameState.in_vehicle = false
		GameState.cockpit_mode = false
		player.camera.current = true
		GameState.notify("نزلت من المركبة", Color(0.65, 0.85, 0.98))
		return

	if player.global_position.distance_to(Vector3(246.2, 1.0, 10.0)) < 4.5:
		var opened: bool = world.toggle_safe_gate()
		GameState.notify("تم فتح بوابة الحوش" if opened else "تم إغلاق وتأمين بوابة الحوش", Color(0.95, 0.80, 0.45))
		return

	var v: CharacterBody3D = _find_nearest_vehicle(5.0)
	if v:
		active_vehicle = v
		last_driven_vehicle = v
		v.is_driven = true
		GameState.in_vehicle = true
		GameState.active_vehicle_id = v.vehicle_id
		GameState.active_vehicle_name = v.display_name
		player.set_driving_mode(true)
		SoundManager.play_sfx("gate_metal", -6.0, 0.04, 1.2)
		GameState.notify("ركبت %s" % v.display_name, Color(0.45, 0.96, 0.65))

func _on_toggle_cockpit() -> void:
	if not GameState.in_vehicle:
		return
	GameState.cockpit_mode = not GameState.cockpit_mode
	SoundManager.play_sfx("radio_beep", -6.0)
	GameState.notify("منظور القيادة الداخلي" if GameState.cockpit_mode else "منظور القيادة الخارجي", Color(0.45, 0.84, 0.98))

func _on_cycle_radio() -> void:
	GameState.radio_station_idx = (GameState.radio_station_idx + 1) % GameState.RADIO_STATIONS.size()
	SoundManager.play_sfx("radio_beep", -4.0)
	if active_vehicle:
		active_vehicle.trigger_hand_action("radio")
	var st_name: String = GameState.RADIO_STATIONS[GameState.radio_station_idx]
	GameState.notify(st_name, Color(0.45, 0.84, 0.98))
	if GameState.radio_station_idx == 4:
		GameState.subtitle("صوت المقرن 104.0 FM", "«يا من تسمعني في الخرطوم.. الساعة توقفت عند 00:00.. لا تثق بأي صوت يناديك في الظلام!»", 6.0)

func _on_cycle_weapon() -> void:
	var idx: int = GameState.wpn_order.find(GameState.current_wpn)
	for step in range(1, GameState.wpn_order.size() + 1):
		var cand: String = GameState.wpn_order[(idx + step) % GameState.wpn_order.size()]
		if bool(GameState.weapons[cand]["owned"]):
			GameState.current_wpn = cand
			SoundManager.play_sfx("reload", -6.0, 0.04, 1.25)
			GameState.state_changed.emit()
			return

func _on_buy_weapon(wk: String) -> void:
	var w: Dictionary = GameState.weapons[wk]
	if bool(w["owned"]):
		GameState.current_wpn = wk
		GameState.state_changed.emit()
		return
	var cost: int = int(w["cost"])
	if GameState.cash >= cost:
		GameState.cash -= cost
		w["owned"] = true
		GameState.current_wpn = wk
		GameState.save_game()
		SoundManager.play_sfx("cash", -2.0)
		GameState.notify("تم شراء وتجهيز %s!" % w["name"], Color(0.45, 0.96, 0.65))
		GameState.state_changed.emit()
	else:
		GameState.notify("رصيد CP غير كافٍ!", Color(0.98, 0.45, 0.45))

func _on_tune_vehicle(col: Color, turbo: bool, ram: bool) -> void:
	var target: CharacterBody3D = active_vehicle if active_vehicle else (last_driven_vehicle if last_driven_vehicle else _find_nearest_vehicle(14.0))
	if not target:
		target = vehicles[0]
	if col.r >= 0.0:
		target.apply_tuning(col, target.turbo_installed, target.ram_installed)
		SoundManager.play_sfx("cash", -4.0)
		GameState.notify("تم تغيير طلاء %s!" % target.display_name, Color(0.98, 0.85, 0.42))
	elif turbo and not target.turbo_installed:
		if GameState.cash >= 220:
			GameState.cash -= 220
			target.apply_tuning(target.base_color, true, target.ram_installed)
			SoundManager.play_sfx("mission_complete", -2.0)
			GameState.notify("تم تركيب تيربو المحرك على %s!" % target.display_name, Color(0.45, 0.96, 0.65))
			GameState.state_changed.emit()
	elif ram and not target.ram_installed:
		if GameState.cash >= 260:
			GameState.cash -= 260
			target.apply_tuning(target.base_color, target.turbo_installed, true)
			SoundManager.play_sfx("mission_complete", -2.0)
			GameState.notify("تم تركيب الصدام الفولاذي على %s!" % target.display_name, Color(0.45, 0.96, 0.65))
			GameState.state_changed.emit()

func _execute_cheat(id: String) -> void:
	SoundManager.play_sfx("perk_drink", -2.0)
	if id == "full_vital":
		GameState.hp = GameState.max_hp
		GameState.armor = GameState.max_armor
		GameState.add_cash(2500, "شفرة: صحة ودرع + 2500 CP")
	elif id == "god_mode":
		GameState.cheat_god_mode = not GameState.cheat_god_mode
		GameState.notify("شفرة عدم الموت: %s" % ("مفعّلة" if GameState.cheat_god_mode else "متوقفة"))
	elif id == "full_arsenal":
		GameState.cheat_inf_ammo = true
		GameState.gold_weapons = true
		for k in GameState.wpn_order:
			GameState.weapons[k]["owned"] = true
			GameState.weapons[k]["mag"] = GameState.weapons[k]["mag_size"]
		player.apply_gold_skin()
		GameState.notify("تم فتح كل الأسلحة الذهبية وذخيرة لا نهائية!")
	elif id == "explosive_ammo":
		GameState.cheat_explosive_ammo = not GameState.cheat_explosive_ammo
		GameState.notify("شفرة الطلقات المتفجرة: %s" % ("مفعّلة" if GameState.cheat_explosive_ammo else "متوقفة"))
	elif id == "super_jump":
		GameState.cheat_super_jump = not GameState.cheat_super_jump
		GameState.notify("شفرة القفز الخارق: %s" % ("مفعّلة" if GameState.cheat_super_jump else "متوقفة"))
	elif id == "moon_gravity":
		GameState.cheat_moon_gravity = not GameState.cheat_moon_gravity
		GameState.notify("شفرة جاذبية القمر: %s" % ("مفعّلة" if GameState.cheat_moon_gravity else "متوقفة"))
	elif id == "spawn_gt" or id == "spawn_cruiser":
		var want_k: String = "gt" if id == "spawn_gt" else "cruiser"
		for v in vehicles:
			if v.kind == want_k and v != active_vehicle:
				v.global_position = player.global_position + (-player.transform.basis.z * 5.8) + Vector3(0, 0.2, 0)
				v.rotation.y = player.rotation.y + PI * 0.5
				GameState.notify("تم إنزال %s أمامك!" % v.display_name)
				break
	GameState.state_changed.emit()

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventJoypadButton and event.pressed and GameState.game_started:
		var tok: String = ""
		match event.button_index:
			JOY_BUTTON_A: tok = "CROSS"
			JOY_BUTTON_B: tok = "CIRCLE"
			JOY_BUTTON_X: tok = "SQUARE"
			JOY_BUTTON_Y: tok = "TRIANGLE"
			JOY_BUTTON_LEFT_SHOULDER: tok = "L1"
			JOY_BUTTON_RIGHT_SHOULDER: tok = "R1"
			JOY_BUTTON_DPAD_UP: tok = "UP"
			JOY_BUTTON_DPAD_DOWN: tok = "DOWN"
			JOY_BUTTON_DPAD_LEFT: tok = "LEFT"
			JOY_BUTTON_DPAD_RIGHT: tok = "RIGHT"
			JOY_BUTTON_START:
				hud.toggle_pause_modal(not GameState.is_paused)
				return
		if tok != "":
			_feed_ps_combo(tok)

	if not GameState.game_started:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		match event.keycode:
			KEY_ESCAPE, KEY_TAB: hud.toggle_pause_modal(not GameState.is_paused)
			KEY_E: _on_interact()
			KEY_P:
				if GameState.in_vehicle:
					_on_toggle_cockpit()
				else:
					GameState.third_person = not GameState.third_person
			KEY_O:
				if active_vehicle:
					active_vehicle.toggle_doors()
			KEY_J:
				if GameState.in_vehicle:
					_on_cycle_radio()
			KEY_H:
				if active_vehicle:
					active_vehicle.honk()
			KEY_T:
				player.toggle_timeshift()
			KEY_F:
				GameState.flashlight_on = not GameState.flashlight_on
			KEY_R:
				player.reload_weapon()
			KEY_Q:
				_on_cycle_weapon()
			KEY_G:
				player.throw_grenade()
			KEY_B:
				hud.toggle_garage_modal(not hud.garage_modal.visible)

func _feed_ps_combo(tok: String) -> void:
	var now: int = Time.get_ticks_msec()
	if now - ps_last_ms > 3600:
		ps_combo_buf.clear()
	ps_last_ms = now
	ps_combo_buf.append(tok)
	if ps_combo_buf.size() > 10:
		ps_combo_buf.pop_front()

	var combos: Dictionary = {
		"full_vital":     ["CIRCLE", "L1", "TRIANGLE", "CROSS", "SQUARE"],
		"god_mode":       ["RIGHT", "CROSS", "RIGHT", "LEFT", "RIGHT", "R1"],
		"full_arsenal":   ["TRIANGLE", "LEFT", "L1", "CROSS", "RIGHT", "TRIANGLE"],
		"explosive_ammo": ["RIGHT", "SQUARE", "CROSS", "LEFT", "R1"],
		"spawn_gt":       ["R1", "CIRCLE", "RIGHT", "L1"],
		"spawn_cruiser":  ["CIRCLE", "CIRCLE", "L1", "CIRCLE", "R1"],
		"super_jump":     ["LEFT", "LEFT", "TRIANGLE", "TRIANGLE", "RIGHT", "RIGHT"],
		"moon_gravity":   ["LEFT", "LEFT", "L1", "R1", "L1", "RIGHT"]
	}
	for cid in combos.keys():
		var seq: Array = combos[cid]
		if ps_combo_buf.size() >= seq.size():
			var tail: Array = ps_combo_buf.slice(ps_combo_buf.size() - seq.size(), ps_combo_buf.size())
			if tail == seq:
				ps_combo_buf.clear()
				Input.vibrate_handheld(220)
				_execute_cheat(String(cid))
				return

func _process(delta: float) -> void:
	if not GameState.game_started:
		var t: float = Time.get_ticks_msec() * 0.00022
		GameState.time_hours = 0.15
		menu_cam.global_position = Vector3(-4.0 + sin(t) * 6.0, 6.2, -165.0 + cos(t) * 14.0)
		menu_cam.look_at(Vector3(-28.0, 26.0, -256.0), Vector3.UP)
		return

	if GameState.in_vehicle and active_vehicle and is_instance_valid(active_vehicle):
		var steer_axis: float = (1.0 if hud.touch_right else 0.0) - (1.0 if hud.touch_left else 0.0)
		var joy_lx: float = Input.get_joy_axis(0, JOY_AXIS_LEFT_X)
		if absf(joy_lx) > 0.15:
			steer_axis = joy_lx
		var gas_val: float = 1.0 if hud.touch_gas else maxf(0.0, Input.get_joy_axis(0, JOY_AXIS_TRIGGER_RIGHT))
		var brk_val: float = 1.0 if hud.touch_brake else maxf(0.0, Input.get_joy_axis(0, JOY_AXIS_TRIGGER_LEFT))

		active_vehicle.in_throttle = gas_val
		active_vehicle.in_brake = brk_val
		active_vehicle.in_steer = steer_axis

		# Keep player synced logically while collision is disabled!
		player.global_position = active_vehicle.global_position
		hud.set_interact_prompt("")

		if GameState.cockpit_mode:
			player.camera.global_transform = active_vehicle.cockpit_cam_anchor.global_transform
		else:
			var desired_pos: Vector3 = active_vehicle.chase_cam_anchor.global_transform.origin
			var look_tgt: Vector3 = active_vehicle.global_position + (-active_vehicle.transform.basis.z * 5.2) + Vector3(0, 1.5, 0)
			# Raycast wall protection against World Layer 1 so camera NEVER clips into buildings!
			var space: PhysicsDirectSpaceState3D = get_world_3d().direct_space_state
			var q: PhysicsRayQueryParameters3D = PhysicsRayQueryParameters3D.create(active_vehicle.global_position + Vector3(0, 1.8, 0), desired_pos, 1)
			var hit: Dictionary = space.intersect_ray(q)
			if not hit.is_empty():
				var hp: Vector3 = hit["position"]
				desired_pos = hp.lerp(active_vehicle.global_position + Vector3(0, 1.8, 0), 0.18)

			player.camera.global_position = player.camera.global_position.lerp(desired_pos, minf(1.0, delta * 10.0))
			if player.camera.global_position.distance_to(look_tgt) > 0.1:
				player.camera.look_at(look_tgt, Vector3.UP)
	else:
		var lx: float = Input.get_joy_axis(0, JOY_AXIS_LEFT_X)
		var ly: float = Input.get_joy_axis(0, JOY_AXIS_LEFT_Y)
		if absf(lx) > 0.15 or absf(ly) > 0.15:
			player.move_input = Vector2(lx, ly)
		var rx: float = Input.get_joy_axis(0, JOY_AXIS_RIGHT_X)
		var ry: float = Input.get_joy_axis(0, JOY_AXIS_RIGHT_Y)
		if absf(rx) > 0.15 or absf(ry) > 0.15:
			player.look_input = Vector2(rx, ry) * 1.4

		var near_v: CharacterBody3D = _find_nearest_vehicle(4.8)
		if near_v:
			hud.set_interact_prompt("قيادة %s" % near_v.display_name)
		elif player.global_position.distance_to(Vector3(246.2, 1.0, 10.0)) < 4.5:
			hud.set_interact_prompt("فتح / إغلاق بوابة الحوش")
		else:
			hud.set_interact_prompt("")
