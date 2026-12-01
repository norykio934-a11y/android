extends Node3D

var player_ref: Node3D
var enemies: Array[CharacterBody3D] = []
var spawn_timer: float = 5.0

class EchoEnemy extends CharacterBody3D:
	var kind: String = "stalker"
	var hp: float = 100.0
	var max_hp: float = 100.0
	var speed: float = 4.4
	var atk_cd: float = 0.0
	var body_mesh: MeshInstance3D
	var eye_l: MeshInstance3D
	var eye_r: MeshInstance3D
	var target_node: Node3D

	func _ready() -> void:
		add_to_group("enemies")
		collision_layer = 8
		collision_mask = 1 | 2 | 4 | 8

		var col: CollisionShape3D = CollisionShape3D.new()
		var cap: CapsuleShape3D = CapsuleShape3D.new()
		cap.radius = 0.65 if kind == "boss" else 0.42
		cap.height = 2.6 if kind == "boss" else 1.75
		col.shape = cap
		col.position = Vector3(0, cap.height * 0.5, 0)
		add_child(col)

		var b_mat: StandardMaterial3D
		if kind == "mimic_disguised":
			b_mat = StandardMaterial3D.new()
			b_mat.albedo_color = Color(0.92, 0.90, 0.84)
		elif kind == "boss":
			b_mat = TexLib.make_triplanar_mat("boss_albedo.jpg", 0.65, "", "boss_emissive.jpg", Color.WHITE, 0.65, 0.15)
			b_mat.emission_energy_multiplier = 1.6
		else:
			b_mat = TexLib.make_triplanar_mat("monster_flesh_albedo.jpg", 0.9, "monster_flesh_normal.png", "", Color(0.75, 0.65, 0.68), 0.72, 0.05)

		body_mesh = MeshInstance3D.new()
		var cm: CylinderMesh = CylinderMesh.new()
		cm.top_radius = 0.36 if kind == "boss" else 0.22
		cm.bottom_radius = 0.48 if kind == "boss" else 0.28
		cm.height = 2.4 if kind == "boss" else 1.65
		body_mesh.mesh = cm
		body_mesh.position = Vector3(0, cm.height * 0.5, 0)
		body_mesh.material_override = b_mat
		add_child(body_mesh)

		var head_m: MeshInstance3D = MeshInstance3D.new()
		var hsp: SphereMesh = SphereMesh.new()
		hsp.radius = 0.32 if kind == "boss" else 0.19
		hsp.height = 0.64 if kind == "boss" else 0.38
		head_m.mesh = hsp
		head_m.position = Vector3(0, 2.38 if kind == "boss" else 1.56, 0)
		head_m.material_override = b_mat
		add_child(head_m)

		var eye_mat: StandardMaterial3D = StandardMaterial3D.new()
		eye_mat.albedo_color = Color(1.0, 0.12, 0.12)
		eye_mat.emission_enabled = true
		eye_mat.emission = Color(1.0, 0.12, 0.12)
		eye_mat.emission_energy_multiplier = 4.0

		var sm: SphereMesh = SphereMesh.new()
		sm.radius = 0.045
		sm.height = 0.09
		eye_l = MeshInstance3D.new()
		eye_l.mesh = sm
		eye_l.material_override = eye_mat
		eye_l.position = Vector3(-0.08, 2.40 if kind == "boss" else 1.58, -0.22)
		eye_l.visible = (kind != "mimic_disguised")
		add_child(eye_l)

		eye_r = eye_l.duplicate()
		eye_r.position.x = 0.08
		add_child(eye_r)

	func take_damage(amount: float, _is_head: bool) -> bool:
		hp -= amount
		if kind == "mimic_disguised":
			_reveal_mimic()
		if hp <= 0.0:
			GameState.kills += 1
			var reward: int = 250 if kind == "boss" else 45
			GameState.add_cash(reward, "قضيت على ملِك الصدع!" if kind == "boss" else "")
			GameState.state_changed.emit()
			queue_free()
			return true
		return false

	func _reveal_mimic() -> void:
		kind = "impostor"
		speed = 6.2
		eye_l.visible = true
		eye_r.visible = true
		var mat: StandardMaterial3D = TexLib.make_triplanar_mat("monster_flesh_albedo.jpg", 0.9, "", "", Color(0.85, 0.25, 0.28), 0.72, 0.05)
		body_mesh.material_override = mat
		SoundManager.play_sfx("growl", 0.0)
		GameState.notify("⚠ كان صدىً مقلّداً متنكراً! لا تثق بأي صوت في الظلام!", Color(0.98, 0.45, 0.45))

	func _physics_process(delta: float) -> void:
		if not GameState.game_started or GameState.is_paused or not target_node or not is_instance_valid(target_node):
			return
		if atk_cd > 0.0:
			atk_cd -= delta

		var to_p: Vector3 = target_node.global_position - global_position
		to_p.y = 0.0
		var dist: float = to_p.length()

		if kind == "mimic_disguised":
			if dist < 24.0 and dist > 0.2:
				look_at(global_position + to_p, Vector3.UP)
			if dist < 13.0:
				_reveal_mimic()
			return

		if dist > 1.85 and dist < 120.0:
			var dir: Vector3 = to_p.normalized()
			look_at(global_position + dir, Vector3.UP)
			velocity.x = dir.x * speed
			velocity.z = dir.z * speed
			velocity.y = -9.8 if not is_on_floor() else 0.0
			move_and_slide()
		elif dist <= 1.85 and atk_cd <= 0.0:
			atk_cd = 1.15
			_damage_player(22.0 if kind == "boss" else 11.0)

	func _damage_player(dmg: float) -> void:
		if GameState.cheat_god_mode:
			return
		var mult: float = 0.35 if GameState.in_vehicle else 1.0
		var rem: float = dmg * mult
		if GameState.armor > 0.0:
			var abs_d: float = minf(GameState.armor, rem * 0.65)
			GameState.armor -= abs_d
			rem -= abs_d
		GameState.hp = maxf(0.0, GameState.hp - rem)
		SoundManager.play_sfx("hurt", -2.0)
		if GameState.hp <= 0.0:
			GameState.hp = GameState.max_hp
			GameState.armor = 50.0
			if not GameState.in_vehicle:
				target_node.global_position = Vector3(241.5, 0.4, 10.0)
			GameState.notify("تم إسعافك وإعادتك إلى منزلك الآمن بحي النصر!", Color(0.98, 0.75, 0.35))
		GameState.state_changed.emit()

func setup(player: Node3D) -> void:
	player_ref = player
	spawn_enemy("boss", Vector3(-24.0, 0.2, -238.0))
	spawn_enemy("mimic_disguised", Vector3(216.0, 0.2, 32.0))
	spawn_enemy("mimic_disguised", Vector3(-8.5, 0.2, -62.0))
	spawn_enemy("stalker", Vector3(204.0, 0.2, -45.0))
	spawn_enemy("stalker", Vector3(14.0, 0.2, -92.0))
	spawn_enemy("stalker", Vector3(-244.0, 0.2, -145.0))

func spawn_enemy(k: String, pos: Vector3) -> void:
	var e: EchoEnemy = EchoEnemy.new()
	e.kind = k
	e.max_hp = 520.0 if k == "boss" else (135.0 if k == "impostor" else 90.0)
	e.hp = e.max_hp
	e.speed = 5.4 if k == "boss" else 4.5
	e.target_node = player_ref
	e.position = pos
	add_child(e)
	enemies.append(e)

func _process(delta: float) -> void:
	if not GameState.game_started or GameState.is_paused or not player_ref:
		return
	spawn_timer -= delta
	if spawn_timer <= 0.0:
		spawn_timer = 14.0 if GameState.is_night() else 24.0
		var alive: int = get_tree().get_nodes_in_group("enemies").size()
		if alive < 10:
			var ang: float = randf() * TAU
			var sp: Vector3 = player_ref.global_position + Vector3(cos(ang) * 44.0, 0.2, sin(ang) * 44.0)
			var k: String = "mimic_disguised" if (GameState.is_night() and randf() < 0.35) else "stalker"
			spawn_enemy(k, sp)
