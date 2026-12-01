extends Node

signal state_changed
signal toast_requested(msg: String, color: Color)
signal subtitle_requested(speaker: String, text: String, duration: float)
signal blackout_triggered(active: bool)

const SAVE_PATH: String = "user://echoes_khartoum_native_v1.json"

var game_started: bool = false
var is_paused: bool = false
var quality_mode: String = "high"

# Player Stats
var hp: float = 100.0
var max_hp: float = 100.0
var armor: float = 75.0
var max_armor: float = 100.0
var cash: int = 450
var kills: int = 0
var medkits: int = 3
var grenades: int = 3
var gold_weapons: bool = false
var third_person: bool = false
var flashlight_on: bool = true

# Kushite Time-Shift [00:00]
var timeshift_energy: float = 100.0
var timeshift_active: bool = false

# World Time & Atmosphere
var time_hours: float = 15.5
var weather_mode: String = "clear"
var blackout_active: bool = false
var blackout_timer: float = 0.0

# Vehicle & Cockpit State
var in_vehicle: bool = false
var cockpit_mode: bool = false
var active_vehicle_id: int = -1
var active_vehicle_name: String = ""
var vehicle_kmh: int = 0
var radio_station_idx: int = 1
const RADIO_STATIONS: Array[String] = [
	"الراديو: مغلق",
	"102.1 FM • لو-فاي النيل",
	"105.0 FM • إيقاع النيلين",
	"98.4 FM • طوارئ الخرطوم",
	"104.0 FM • صوت المقرن (غامض)"
]

# Per-Vehicle Tuning Dictionary: id -> { "color": Color, "turbo": bool, "ram": bool }
var vehicle_tunings: Dictionary = {}

# Weapons Inventory
var current_wpn: String = "akm"
var wpn_order: Array[String] = ["akm", "mp5", "shotgun", "sniper"]
var weapons: Dictionary = {
	"akm":     { "name": "AKM الخرطوم",    "owned": true,  "cost": 0,   "mag": 30, "mag_size": 30, "reserve": 150, "dmg": 34.0, "rate": 0.11, "spread": 0.018, "pellets": 1 },
	"mp5":     { "name": "MP5 تكتيكي",     "owned": false, "cost": 260, "mag": 35, "mag_size": 35, "reserve": 175, "dmg": 24.0, "rate": 0.075,"spread": 0.024, "pellets": 1 },
	"shotgun": { "name": "شوتغن قتالي",    "owned": false, "cost": 340, "mag": 8,  "mag_size": 8,  "reserve": 48,  "dmg": 22.0, "rate": 0.65, "spread": 0.065, "pellets": 6 },
	"sniper":  { "name": "قناصة المقرن",   "owned": false, "cost": 480, "mag": 5,  "mag_size": 5,  "reserve": 30,  "dmg": 135.0,"rate": 0.95, "spread": 0.002, "pellets": 1 }
}

# PlayStation Controller Live Cheats Flags
var cheat_god_mode: bool = false
var cheat_inf_ammo: bool = false
var cheat_explosive_ammo: bool = false
var cheat_super_jump: bool = false
var cheat_moon_gravity: bool = false

func _ready() -> void:
	load_save()

func is_night() -> bool:
	return time_hours >= 18.8 or time_hours <= 5.4

func get_formatted_clock() -> String:
	var h: int = int(floor(time_hours)) % 24
	var m: int = int(floor((time_hours - floor(time_hours)) * 60.0)) % 60
	return "%02d:%02d" % [h, m]

func get_period_label() -> String:
	if time_hours >= 5.0 and time_hours < 7.0:
		return "فجراً"
	elif time_hours >= 7.0 and time_hours < 12.0:
		return "صباحاً"
	elif time_hours >= 12.0 and time_hours < 16.5:
		return "عصراً"
	elif time_hours >= 16.5 and time_hours < 19.0:
		return "غروب"
	return "ليلاً"

func get_district_name(pos: Vector3) -> String:
	if pos.x > 185.0:
		if pos.z < -110.0:
			return "الخرطوم بحري"
		elif pos.z < -34.0:
			return "سوق ستة • شرق النيل"
		elif pos.z > 55.0:
			return "حي أم دوم • شرق النيل"
		return "حي النصر مربع 26 • شرق النيل"
	elif pos.x > 115.0:
		return "حي الفيحاء • شرق النيل"
	elif pos.x > 55.0 and pos.z > -15.0 and pos.z < 30.0:
		return "كبري المنشية"
	elif pos.x < -175.0:
		return "أم درمان القديمة"
	elif pos.x < -95.0:
		return "جزيرة توتي وكبري توتي"
	elif pos.z < -195.0:
		return "المقرن وبرج الفاتح"
	elif pos.z < -45.0:
		return "السوق العربي • الخرطوم"
	elif pos.z > 210.0:
		return "الساحة الخضراء • الخرطوم"
	elif pos.z > 130.0:
		return "شارع الستين والرياض"
	elif pos.z > 30.0 and pos.x > 5.0:
		return "جامعة الخرطوم"
	return "شارع النيل • وسط الخرطوم"

func add_cash(amount: int, reason: String = "") -> void:
	cash += amount
	state_changed.emit()
	if reason != "":
		toast_requested.emit("%s (+%d CP)" % [reason, amount], Color(0.53, 0.94, 0.67))

func notify(msg: String, col: Color = Color(0.98, 0.88, 0.45)) -> void:
	toast_requested.emit(msg, col)

func subtitle(speaker: String, text: String, dur: float = 5.0) -> void:
	subtitle_requested.emit(speaker, text, dur)

func trigger_blackout(duration: float = 24.0) -> void:
	blackout_active = true
	blackout_timer = duration
	blackout_triggered.emit(true)
	subtitle("انقطاع كهربائي شامل — 00:00", "انطفأت محولات الكهرباء في الخرطوم! اعتمد على كشافك وأنوار مركبتك!", 5.5)

func save_game() -> void:
	var data: Dictionary = {
		"cash": cash,
		"kills": kills,
		"medkits": medkits,
		"grenades": grenades,
		"gold_weapons": gold_weapons,
		"mp5": weapons["mp5"]["owned"],
		"shotgun": weapons["shotgun"]["owned"],
		"sniper": weapons["sniper"]["owned"]
	}
	var f: FileAccess = FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	if f:
		f.store_string(JSON.stringify(data))

func load_save() -> void:
	if not FileAccess.file_exists(SAVE_PATH):
		return
	var f: FileAccess = FileAccess.open(SAVE_PATH, FileAccess.READ)
	if not f:
		return
	var parsed = JSON.parse_string(f.get_as_text())
	if typeof(parsed) == TYPE_DICTIONARY:
		cash = int(parsed.get("cash", cash))
		kills = int(parsed.get("kills", kills))
		medkits = int(parsed.get("medkits", medkits))
		grenades = int(parsed.get("grenades", grenades))
		gold_weapons = bool(parsed.get("gold_weapons", false))
		weapons["mp5"]["owned"] = bool(parsed.get("mp5", false))
		weapons["shotgun"]["owned"] = bool(parsed.get("shotgun", false))
		weapons["sniper"]["owned"] = bool(parsed.get("sniper", false))
