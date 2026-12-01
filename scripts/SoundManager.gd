extends Node

const SFX_KEYS: Array[String] = [
	"akm", "shotgun", "sniper", "reload", "explosion",
	"growl", "boss_roar", "hit", "headshot", "cash",
	"step", "hurt", "dash", "ambient", "engine",
	"horn", "crash", "thunder", "haboob", "timeshift",
	"perk_drink", "siren", "radio_beep", "wave_horn",
	"gate_metal", "sleep_chime", "mission_complete", "citizen_panic"
]

var streams: Dictionary = {}
var pool: Array[AudioStreamPlayer] = []
var pool_idx: int = 0
var ambient_player: AudioStreamPlayer
var engine_player: AudioStreamPlayer

func _ready() -> void:
	for k in SFX_KEYS:
		var path: String = "res://assets/audio/%s.wav" % k
		if ResourceLoader.exists(path):
			var st = load(path)
			if st:
				streams[k] = st

	for i in range(10):
		var p: AudioStreamPlayer = AudioStreamPlayer.new()
		p.bus = "Master"
		add_child(p)
		pool.append(p)

	ambient_player = AudioStreamPlayer.new()
	ambient_player.volume_db = -16.0
	add_child(ambient_player)
	if streams.has("ambient"):
		var amb = streams["ambient"]
		if amb is AudioStreamWAV:
			amb.loop_mode = AudioStreamWAV.LOOP_FORWARD
		ambient_player.stream = amb
		ambient_player.play()

	engine_player = AudioStreamPlayer.new()
	engine_player.volume_db = -80.0
	add_child(engine_player)
	if streams.has("engine"):
		var eng = streams["engine"]
		if eng is AudioStreamWAV:
			eng.loop_mode = AudioStreamWAV.LOOP_FORWARD
		engine_player.stream = eng

func play_sfx(key: String, vol_db: float = -2.0, pitch_var: float = 0.04, base_pitch: float = 1.0) -> void:
	if not streams.has(key):
		return
	var p: AudioStreamPlayer = pool[pool_idx]
	pool_idx = (pool_idx + 1) % pool.size()
	p.stream = streams[key]
	p.volume_db = vol_db
	p.pitch_scale = maxf(0.4, base_pitch + randf_range(-pitch_var, pitch_var))
	p.play()

func set_engine_running(active: bool, speed_ratio: float = 0.0, is_gt: bool = false, is_raksha: bool = false) -> void:
	if not engine_player or not engine_player.stream:
		return
	if not active:
		if engine_player.playing:
			engine_player.stop()
		return
	if not engine_player.playing:
		engine_player.play()
	var base: float = 1.18 if is_gt else (1.42 if is_raksha else 0.92)
	engine_player.pitch_scale = base + clampf(speed_ratio, 0.0, 1.3) * 0.95
	engine_player.volume_db = lerpf(-13.0, -3.5, clampf(speed_ratio, 0.0, 1.0))
