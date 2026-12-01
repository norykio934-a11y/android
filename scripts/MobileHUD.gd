extends CanvasLayer

signal start_game_requested
signal quality_selected(mode: String)
signal interact_requested
signal toggle_cockpit_requested
signal toggle_doors_requested
signal cycle_radio_requested
signal honk_requested
signal cycle_weapon_requested
signal open_garage_requested
signal buy_weapon_requested(wpn_id: String)
signal tune_vehicle_requested(col: Color, turbo: bool, ram: bool)
signal cheat_triggered(cheat_id: String)

var menu_panel: PanelContainer
var hud_root: Control
var foot_controls: Control
var drive_controls: Control
var cockpit_strip: HBoxContainer
var pause_modal: PanelContainer
var garage_modal: PanelContainer

var lbl_district: Label
var lbl_clock: Label
var lbl_cash: Label
var lbl_wpn: Label
var lbl_fps: Label
var bar_hp: ProgressBar
var bar_armor: ProgressBar
var bar_ts: ProgressBar
var btn_interact: Button
var lbl_toast: Label
var toast_timer: float = 0.0
var lbl_sub: Label
var sub_timer: float = 0.0
var crosshair: Label

var lbl_veh_name: Label
var lbl_veh_kmh: Label
var lbl_veh_radio: Label

var joy_zone: Control
var joy_knob: Panel
var joy_touch_idx: int = -1
var joy_center: Vector2 = Vector2.ZERO
var joy_vec: Vector2 = Vector2.ZERO
var look_touch_idx: int = -1
var look_delta: Vector2 = Vector2.ZERO

var touch_fire: bool = false
var touch_gas: bool = false
var touch_brake: bool = false
var touch_left: bool = false
var touch_right: bool = false

var minimap_ctrl: Control
var player_node: Node3D
var vehicles_list: Array = []

class TacticalMinimap extends Control:
	var p_ref: Node3D
	var v_list: Array = []

	func _draw() -> void:
		draw_rect(Rect2(Vector2.ZERO, size), Color(0.03, 0.05, 0.09, 0.88), true)
		draw_rect(Rect2(Vector2.ZERO, size), Color(0.95, 0.72, 0.25, 0.55), false, 2.0)
		if not p_ref or not is_instance_valid(p_ref):
			return

		var center: Vector2 = size * 0.5
		var scale_m: float = 0.34
		var px: float = p_ref.global_position.x
		var pz: float = p_ref.global_position.z

		var river_x: float = center.x + (-75.0 - px) * scale_m
		draw_rect(Rect2(Vector2(clampf(river_x - 16.0, 0.0, size.x), 0.0), Vector2(32.0, size.y)), Color(0.06, 0.24, 0.42, 0.65), true)

		var roads: Array = [
			[Vector2(228.0, -115.0), Vector2(228.0, 135.0)],
			[Vector2(55.0, 10.0), Vector2(235.0, 10.0)],
			[Vector2(0.0, -240.0), Vector2(0.0, 280.0)],
			[Vector2(-258.0, -150.0), Vector2(2.0, -150.0)],
			[Vector2(-248.0, -320.0), Vector2(-248.0, 20.0)]
		]
		for r in roads:
			var r0: Vector2 = r[0]
			var r1: Vector2 = r[1]
			var a: Vector2 = center + Vector2(r0.x - px, r0.y - pz) * scale_m
			var b: Vector2 = center + Vector2(r1.x - px, r1.y - pz) * scale_m
			draw_line(a, b, Color(0.45, 0.50, 0.58, 0.85), 4.0)

		for v in v_list:
			if v and is_instance_valid(v):
				var vp: Vector2 = center + Vector2(v.global_position.x - px, v.global_position.z - pz) * scale_m
				if Rect2(Vector2.ZERO, size).has_point(vp):
					draw_circle(vp, 3.2, Color(0.22, 0.74, 0.97))

		for e in get_tree().get_nodes_in_group("enemies"):
			if e and is_instance_valid(e):
				var ep: Vector2 = center + Vector2(e.global_position.x - px, e.global_position.z - pz) * scale_m
				if Rect2(Vector2.ZERO, size).has_point(ep):
					draw_circle(ep, 3.0, Color(0.95, 0.22, 0.22))

		draw_circle(center, 4.5, Color(0.98, 0.82, 0.25))

func _ready() -> void:
	layer = 10
	_build_hud()
	_build_start_menu()
	_build_pause_modal()
	_build_garage_modal()
	GameState.state_changed.connect(_sync_ui)
	GameState.toast_requested.connect(_show_toast)
	GameState.subtitle_requested.connect(_show_subtitle)
	_sync_ui()

func _style_btn(btn: Button, bg: Color, fg: Color = Color.WHITE, font_sz: int = 15) -> void:
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = bg
	sb.set_corner_radius_all(10)
	sb.set_border_width_all(1)
	sb.border_color = Color(1, 1, 1, 0.22)
	sb.content_margin_left = 12
	sb.content_margin_right = 12
	sb.content_margin_top = 8
	sb.content_margin_bottom = 8
	btn.add_theme_stylebox_override("normal", sb)
	btn.add_theme_stylebox_override("hover", sb)
	btn.add_theme_stylebox_override("pressed", sb)
	btn.add_theme_color_override("font_color", fg)
	btn.add_theme_font_size_override("font_size", font_sz)

func _build_hud() -> void:
	hud_root = Control.new()
	hud_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	hud_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hud_root.visible = false
	add_child(hud_root)

	crosshair = Label.new()
	crosshair.text = "+"
	crosshair.add_theme_font_size_override("font_size", 24)
	crosshair.add_theme_color_override("font_color", Color(1, 1, 1, 0.85))
	crosshair.set_anchors_preset(Control.PRESET_CENTER)
	crosshair.offset_left = -10
	crosshair.offset_top = -16
	hud_root.add_child(crosshair)

	var tl_box: VBoxContainer = VBoxContainer.new()
	tl_box.position = Vector2(14, 12)
	hud_root.add_child(tl_box)

	lbl_district = Label.new()
	lbl_district.text = "حي النصر مربع 26 • شرق النيل"
	lbl_district.add_theme_font_size_override("font_size", 15)
	lbl_district.add_theme_color_override("font_color", Color(0.98, 0.85, 0.42))
	tl_box.add_child(lbl_district)

	lbl_clock = Label.new()
	lbl_clock.text = "15:30 عصراً"
	lbl_clock.add_theme_font_size_override("font_size", 13)
	tl_box.add_child(lbl_clock)

	var mm: TacticalMinimap = TacticalMinimap.new()
	mm.custom_minimum_size = Vector2(168, 96)
	tl_box.add_child(mm)
	minimap_ctrl = mm

	bar_hp = ProgressBar.new()
	bar_hp.custom_minimum_size = Vector2(168, 8)
	bar_hp.show_percentage = false
	bar_hp.value = 100
	tl_box.add_child(bar_hp)

	bar_armor = ProgressBar.new()
	bar_armor.custom_minimum_size = Vector2(168, 6)
	bar_armor.show_percentage = false
	bar_armor.value = 75
	tl_box.add_child(bar_armor)

	bar_ts = ProgressBar.new()
	bar_ts.custom_minimum_size = Vector2(168, 6)
	bar_ts.show_percentage = false
	bar_ts.value = 100
	tl_box.add_child(bar_ts)

	var tr_box: VBoxContainer = VBoxContainer.new()
	tr_box.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	tr_box.offset_left = -260
	tr_box.offset_right = -14
	tr_box.offset_top = 12
	tr_box.alignment = BoxContainer.ALIGNMENT_END
	hud_root.add_child(tr_box)

	var top_row: HBoxContainer = HBoxContainer.new()
	top_row.alignment = BoxContainer.ALIGNMENT_END
	tr_box.add_child(top_row)

	lbl_fps = Label.new()
	lbl_fps.text = "60 FPS"
	lbl_fps.add_theme_color_override("font_color", Color(0.3, 0.95, 0.5))
	top_row.add_child(lbl_fps)

	lbl_cash = Label.new()
	lbl_cash.text = "  450 CP  "
	lbl_cash.add_theme_font_size_override("font_size", 17)
	lbl_cash.add_theme_color_override("font_color", Color(0.3, 0.95, 0.55))
	top_row.add_child(lbl_cash)

	var btn_pause: Button = Button.new()
	btn_pause.text = "☰ القائمة"
	_style_btn(btn_pause, Color(0.08, 0.11, 0.18, 0.88), Color.WHITE, 14)
	btn_pause.pressed.connect(toggle_pause_modal.bind(true))
	top_row.add_child(btn_pause)

	lbl_wpn = Label.new()
	lbl_wpn.text = "AKM الخرطوم • 30 / 150"
	lbl_wpn.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	lbl_wpn.add_theme_font_size_override("font_size", 14)
	tr_box.add_child(lbl_wpn)

	lbl_toast = Label.new()
	lbl_toast.set_anchors_preset(Control.PRESET_CENTER_TOP)
	lbl_toast.offset_left = -240
	lbl_toast.offset_right = 240
	lbl_toast.offset_top = 56
	lbl_toast.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl_toast.add_theme_font_size_override("font_size", 15)
	lbl_toast.visible = false
	hud_root.add_child(lbl_toast)

	lbl_sub = Label.new()
	lbl_sub.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	lbl_sub.offset_left = -300
	lbl_sub.offset_right = 300
	lbl_sub.offset_bottom = -110
	lbl_sub.offset_top = -165
	lbl_sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl_sub.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	lbl_sub.add_theme_font_size_override("font_size", 15)
	lbl_sub.add_theme_color_override("font_color", Color(0.99, 0.95, 0.82))
	lbl_sub.visible = false
	hud_root.add_child(lbl_sub)

	btn_interact = Button.new()
	btn_interact.text = "ركوب المركبة [E]"
	btn_interact.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	btn_interact.offset_left = -95
	btn_interact.offset_right = 95
	btn_interact.offset_bottom = -78
	btn_interact.offset_top = -116
	btn_interact.visible = false
	_style_btn(btn_interact, Color(0.95, 0.70, 0.16, 0.95), Color(0.05, 0.05, 0.08), 15)
	btn_interact.pressed.connect(func(): interact_requested.emit())
	hud_root.add_child(btn_interact)

	foot_controls = Control.new()
	foot_controls.set_anchors_preset(Control.PRESET_FULL_RECT)
	foot_controls.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hud_root.add_child(foot_controls)

	joy_zone = Control.new()
	joy_zone.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	joy_zone.offset_left = 18
	joy_zone.offset_top = -175
	joy_zone.offset_right = 175
	joy_zone.offset_bottom = -18
	foot_controls.add_child(joy_zone)

	var joy_ring: Panel = Panel.new()
	joy_ring.set_anchors_preset(Control.PRESET_FULL_RECT)
	joy_ring.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var r_sb: StyleBoxFlat = StyleBoxFlat.new()
	r_sb.bg_color = Color(1, 1, 1, 0.07)
	r_sb.border_color = Color(1, 1, 1, 0.25)
	r_sb.set_border_width_all(2)
	r_sb.set_corner_radius_all(80)
	joy_ring.add_theme_stylebox_override("panel", r_sb)
	joy_zone.add_child(joy_ring)

	joy_knob = Panel.new()
	joy_knob.size = Vector2(54, 54)
	joy_knob.position = Vector2(51, 51)
	joy_knob.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var k_sb: StyleBoxFlat = StyleBoxFlat.new()
	k_sb.bg_color = Color(0.96, 0.72, 0.22, 0.85)
	k_sb.set_corner_radius_all(27)
	joy_knob.add_theme_stylebox_override("panel", k_sb)
	joy_zone.add_child(joy_knob)

	var util_dock: HBoxContainer = HBoxContainer.new()
	util_dock.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	util_dock.offset_left = -195
	util_dock.offset_right = 195
	util_dock.offset_top = -56
	util_dock.offset_bottom = -12
	util_dock.alignment = BoxContainer.ALIGNMENT_CENTER
	foot_controls.add_child(util_dock)

	var u_specs: Array = [
		["سلاح", func(): cycle_weapon_requested.emit()],
		["إسعاف", func(): player_node.use_medkit()],
		["قنبلة", func(): player_node.throw_grenade()],
		["الزمن", func(): player_node.toggle_timeshift()],
		["منظور", func(): GameState.third_person = not GameState.third_person]
	]
	for sp in u_specs:
		var ub: Button = Button.new()
		ub.text = String(sp[0])
		_style_btn(ub, Color(0.08, 0.11, 0.18, 0.84), Color.WHITE, 13)
		ub.pressed.connect(sp[1])
		util_dock.add_child(ub)

	var btn_fire: Button = Button.new()
	btn_fire.text = "إطلاق"
	btn_fire.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	btn_fire.offset_left = -104
	btn_fire.offset_top = -112
	btn_fire.offset_right = -20
	btn_fire.offset_bottom = -28
	_style_btn(btn_fire, Color(0.86, 0.16, 0.18, 0.90), Color.WHITE, 17)
	btn_fire.button_down.connect(func(): touch_fire = true; player_node.try_fire())
	btn_fire.button_up.connect(func(): touch_fire = false)
	foot_controls.add_child(btn_fire)

	var act_specs: Array = [
		["تعمير", Vector2(-176, -84), func(): player_node.reload_weapon()],
		["قفز",   Vector2(-162, -152), func(): player_node.trigger_jump()],
		["منظار", Vector2(-92, -182), func(): player_node.is_ads = not player_node.is_ads],
		["مراوغة",Vector2(-158, -218), func(): player_node.trigger_dash()]
	]
	for ac in act_specs:
		var ab: Button = Button.new()
		var pos_v: Vector2 = ac[1]
		ab.text = String(ac[0])
		ab.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
		ab.offset_left = pos_v.x
		ab.offset_top = pos_v.y
		ab.offset_right = pos_v.x + 64
		ab.offset_bottom = pos_v.y + 52
		_style_btn(ab, Color(0.09, 0.13, 0.21, 0.85), Color.WHITE, 13)
		ab.pressed.connect(ac[2])
		foot_controls.add_child(ab)

	drive_controls = Control.new()
	drive_controls.set_anchors_preset(Control.PRESET_FULL_RECT)
	drive_controls.mouse_filter = Control.MOUSE_FILTER_IGNORE
	drive_controls.visible = false
	hud_root.add_child(drive_controls)

	var veh_panel: PanelContainer = PanelContainer.new()
	veh_panel.name = "VehPanel"
	veh_panel.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	veh_panel.offset_left = -225
	veh_panel.offset_right = 225
	veh_panel.offset_top = -105
	veh_panel.offset_bottom = -12
	var vp_sb: StyleBoxFlat = StyleBoxFlat.new()
	vp_sb.bg_color = Color(0.05, 0.07, 0.12, 0.86)
	vp_sb.set_corner_radius_all(12)
	veh_panel.add_theme_stylebox_override("panel", vp_sb)
	drive_controls.add_child(veh_panel)

	var vp_v: VBoxContainer = VBoxContainer.new()
	veh_panel.add_child(vp_v)

	var vp_top: HBoxContainer = HBoxContainer.new()
	vp_top.alignment = BoxContainer.ALIGNMENT_CENTER
	vp_v.add_child(vp_top)

	lbl_veh_name = Label.new()
	lbl_veh_name.text = "بوكس هايلوكس"
	lbl_veh_top_style(lbl_veh_name, Color(0.98, 0.85, 0.42))
	vp_top.add_child(lbl_veh_name)

	lbl_veh_kmh = Label.new()
	lbl_veh_kmh.text = "  •  0 KM/H  •  "
	lbl_veh_top_style(lbl_veh_kmh, Color.WHITE)
	vp_top.add_child(lbl_veh_kmh)

	lbl_veh_radio = Label.new()
	lbl_veh_radio.text = "102.1 FM"
	lbl_veh_top_style(lbl_veh_radio, Color(0.45, 0.82, 0.98))
	vp_top.add_child(lbl_veh_radio)

	var vp_btns: HBoxContainer = HBoxContainer.new()
	vp_btns.alignment = BoxContainer.ALIGNMENT_CENTER
	vp_v.add_child(vp_btns)

	var v_acts: Array = [
		["منظور داخلي [P]", func(): toggle_cockpit_requested.emit()],
		["الأبواب [O]",      func(): toggle_doors_requested.emit()],
		["راديو [J]",       func(): cycle_radio_requested.emit()],
		["🔧 ورشة",         func(): open_garage_requested.emit()]
	]
	for va in v_acts:
		var vb: Button = Button.new()
		vb.text = String(va[0])
		_style_btn(vb, Color(0.14, 0.20, 0.30, 0.92), Color.WHITE, 12)
		vb.pressed.connect(va[1])
		vp_btns.add_child(vb)

	cockpit_strip = HBoxContainer.new()
	cockpit_strip.set_anchors_preset(Control.PRESET_CENTER_TOP)
	cockpit_strip.offset_left = -210
	cockpit_strip.offset_right = 210
	cockpit_strip.offset_top = 10
	cockpit_strip.offset_bottom = 44
	cockpit_strip.alignment = BoxContainer.ALIGNMENT_CENTER
	cockpit_strip.visible = false
	drive_controls.add_child(cockpit_strip)

	var cm_specs: Array = [
		["خارجي [P]", func(): toggle_cockpit_requested.emit()],
		["الباب [O]", func(): toggle_doors_requested.emit()],
		["راديو",     func(): cycle_radio_requested.emit()],
		["بوري",      func(): honk_requested.emit()],
		["🔧 ورشة",   func(): open_garage_requested.emit()]
	]
	for cm in cm_specs:
		var cb: Button = Button.new()
		cb.text = String(cm[0])
		_style_btn(cb, Color(0.06, 0.09, 0.16, 0.76), Color.WHITE, 12)
		cb.pressed.connect(cm[1])
		cockpit_strip.add_child(cb)

	var btn_left: Button = Button.new()
	btn_left.text = "◀ يسار"
	btn_left.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	btn_left.offset_left = 16
	btn_left.offset_top = -92
	btn_left.offset_right = 102
	btn_left.offset_bottom = -18
	_style_btn(btn_left, Color(0.08, 0.12, 0.20, 0.78), Color.WHITE, 15)
	btn_left.button_down.connect(func(): touch_left = true)
	btn_left.button_up.connect(func(): touch_left = false)
	drive_controls.add_child(btn_left)

	var btn_right: Button = Button.new()
	btn_right.text = "يمين ▶"
	btn_right.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	btn_right.offset_left = 112
	btn_right.offset_top = -92
	btn_right.offset_right = 198
	btn_right.offset_bottom = -18
	_style_btn(btn_right, Color(0.08, 0.12, 0.20, 0.78), Color.WHITE, 15)
	btn_right.button_down.connect(func(): touch_right = true)
	btn_right.button_up.connect(func(): touch_right = false)
	drive_controls.add_child(btn_right)

	var btn_gas: Button = Button.new()
	btn_gas.text = "بنزين"
	btn_gas.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	btn_gas.offset_left = -92
	btn_gas.offset_top = -112
	btn_gas.offset_right = -16
	btn_gas.offset_bottom = -18
	_style_btn(btn_gas, Color(0.10, 0.65, 0.34, 0.85), Color.WHITE, 16)
	btn_gas.button_down.connect(func(): touch_gas = true)
	btn_gas.button_up.connect(func(): touch_gas = false)
	drive_controls.add_child(btn_gas)

	var btn_brk: Button = Button.new()
	btn_brk.text = "فرملة"
	btn_brk.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	btn_brk.offset_left = -168
	btn_brk.offset_top = -94
	btn_brk.offset_right = -102
	btn_brk.offset_bottom = -18
	_style_btn(btn_brk, Color(0.80, 0.16, 0.18, 0.85), Color.WHITE, 15)
	btn_brk.button_down.connect(func(): touch_brake = true)
	btn_brk.button_up.connect(func(): touch_brake = false)
	drive_controls.add_child(btn_brk)

	var btn_horn: Button = Button.new()
	btn_horn.text = "بوري"
	btn_horn.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	btn_horn.offset_left = -92
	btn_horn.offset_top = -168
	btn_horn.offset_right = -16
	btn_horn.offset_bottom = -122
	_style_btn(btn_horn, Color(0.12, 0.16, 0.24, 0.80), Color.WHITE, 13)
	btn_horn.pressed.connect(func(): honk_requested.emit())
	drive_controls.add_child(btn_horn)

	var btn_exit: Button = Button.new()
	btn_exit.text = "نزول"
	btn_exit.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	btn_exit.offset_left = -168
	btn_exit.offset_top = -156
	btn_exit.offset_right = -102
	btn_exit.offset_bottom = -104
	_style_btn(btn_exit, Color(0.92, 0.65, 0.12, 0.90), Color(0.05, 0.05, 0.08), 14)
	btn_exit.pressed.connect(func(): interact_requested.emit())
	drive_controls.add_child(btn_exit)

func lbl_veh_top_style(lbl: Label, col: Color) -> void:
	lbl.add_theme_font_size_override("font_size", 13)
	lbl.add_theme_color_override("font_color", col)

func _build_start_menu() -> void:
	menu_panel = PanelContainer.new()
	menu_panel.set_anchors_preset(Control.PRESET_FULL_RECT)
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = Color(0.02, 0.02, 0.04, 0.62)
	menu_panel.add_theme_stylebox_override("panel", sb)
	add_child(menu_panel)

	var center: CenterContainer = CenterContainer.new()
	menu_panel.add_child(center)

	var card: PanelContainer = PanelContainer.new()
	card.custom_minimum_size = Vector2(540, 0)
	var csb: StyleBoxFlat = StyleBoxFlat.new()
	csb.bg_color = Color(0.05, 0.06, 0.10, 0.94)
	csb.border_color = Color(0.86, 0.16, 0.18, 0.75)
	csb.set_border_width_all(2)
	csb.set_corner_radius_all(14)
	csb.set_content_margin_all(24)
	card.add_theme_stylebox_override("panel", csb)
	center.add_child(card)

	var vbox: VBoxContainer = VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 12)
	card.add_child(vbox)

	var badge: Label = Label.new()
	badge.text = "محرك GODOT 4 الأصلي • VULKAN / OPENGL ES • 60 FPS"
	badge.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	badge.add_theme_font_size_override("font_size", 12)
	badge.add_theme_color_override("font_color", Color(0.98, 0.75, 0.25))
	vbox.add_child(badge)

	var title: Label = Label.new()
	title.text = "الأصداء: الخرطوم 00:00"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_font_size_override("font_size", 32)
	title.add_theme_color_override("font_color", Color(0.98, 0.96, 0.92))
	vbox.add_child(title)

	var desc: Label = Label.new()
	desc.text = "الخرطوم الكبرى • سيارات منحوتة بمنظور داخلي ويدين تفاعليتين • ورشة تعديل لكل سيارة • شفرات يد البليستيشن"
	desc.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	desc.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	desc.add_theme_font_size_override("font_size", 13)
	desc.add_theme_color_override("font_color", Color(0.80, 0.84, 0.90))
	vbox.add_child(desc)

	var btn_play: Button = Button.new()
	btn_play.text = "ابدأ اللعب في الخرطوم الكبرى"
	_style_btn(btn_play, Color(0.86, 0.16, 0.18, 1.0), Color.WHITE, 18)
	btn_play.pressed.connect(func():
		menu_panel.visible = false
		hud_root.visible = true
		start_game_requested.emit()
	)
	vbox.add_child(btn_play)

	var q_row: HBoxContainer = HBoxContainer.new()
	q_row.alignment = BoxContainer.ALIGNMENT_CENTER
	vbox.add_child(q_row)

	var q_modes: Array = [["أداء 60fps", "fast"], ["HD واقعي", "high"], ["الترا ظلال", "ultra"]]
	for qm in q_modes:
		var qb: Button = Button.new()
		var q_key: String = String(qm[1])
		qb.text = String(qm[0])
		_style_btn(qb, Color(0.12, 0.16, 0.24, 1.0), Color.WHITE, 13)
		qb.pressed.connect(func(): quality_selected.emit(q_key))
		q_row.add_child(qb)

func _build_pause_modal() -> void:
	pause_modal = PanelContainer.new()
	pause_modal.set_anchors_preset(Control.PRESET_FULL_RECT)
	pause_modal.visible = false
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = Color(0.02, 0.03, 0.06, 0.86)
	pause_modal.add_theme_stylebox_override("panel", sb)
	add_child(pause_modal)

	var center: CenterContainer = CenterContainer.new()
	pause_modal.add_child(center)

	var card: PanelContainer = PanelContainer.new()
	card.custom_minimum_size = Vector2(640, 0)
	var csb: StyleBoxFlat = StyleBoxFlat.new()
	csb.bg_color = Color(0.06, 0.08, 0.13, 0.97)
	csb.set_corner_radius_all(12)
	csb.set_content_margin_all(18)
	card.add_theme_stylebox_override("panel", csb)
	center.add_child(card)

	var vbox: VBoxContainer = VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 10)
	card.add_child(vbox)

	var hdr: HBoxContainer = HBoxContainer.new()
	vbox.add_child(hdr)
	var h_lbl: Label = Label.new()
	h_lbl.text = "قائمة الخرطوم • المتجر والوقت والشفرات"
	h_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h_lbl.add_theme_font_size_override("font_size", 18)
	hdr.add_child(h_lbl)

	var btn_resume: Button = Button.new()
	btn_resume.text = "استئناف اللعب"
	_style_btn(btn_resume, Color(0.12, 0.65, 0.35), Color.WHITE, 14)
	btn_resume.pressed.connect(toggle_pause_modal.bind(false))
	hdr.add_child(btn_resume)

	var t_row: HBoxContainer = HBoxContainer.new()
	vbox.add_child(t_row)
	var t_btns: Array = [
		["☀️ نهار (14:00)", func(): GameState.time_hours = 14.0; GameState.weather_mode = "clear"; toggle_pause_modal(false)],
		["🌅 غروب (17:45)", func(): GameState.time_hours = 17.75; GameState.weather_mode = "clear"; toggle_pause_modal(false)],
		["🌃 ليل (21:30)",  func(): GameState.time_hours = 21.5; GameState.weather_mode = "clear"; toggle_pause_modal(false)],
		["⚡ انقطاع 00:00",  func(): GameState.time_hours = 0.0; GameState.trigger_blackout(25.0); toggle_pause_modal(false)]
	]
	for tb in t_btns:
		var b: Button = Button.new()
		b.text = String(tb[0])
		_style_btn(b, Color(0.14, 0.18, 0.28), Color.WHITE, 12)
		b.pressed.connect(tb[1])
		t_row.add_child(b)

	var w_row: HBoxContainer = HBoxContainer.new()
	vbox.add_child(w_row)
	for wk in ["mp5", "shotgun", "sniper"]:
		var winfo: Dictionary = GameState.weapons[wk]
		var w_id: String = wk
		var wb: Button = Button.new()
		wb.text = "%s (%d CP)" % [winfo["name"], winfo["cost"]]
		_style_btn(wb, Color(0.16, 0.22, 0.32), Color.WHITE, 12)
		wb.pressed.connect(func(): buy_weapon_requested.emit(w_id))
		w_row.add_child(wb)

	var c_lbl: Label = Label.new()
	c_lbl.text = "شفرات يد البليستيشن السريعة (تعمل أيضاً بالتتابع المباشر أثناء اللعب!):"
	c_lbl.add_theme_font_size_override("font_size", 13)
	c_lbl.add_theme_color_override("font_color", Color(0.98, 0.82, 0.35))
	vbox.add_child(c_lbl)

	var c_row1: HBoxContainer = HBoxContainer.new()
	vbox.add_child(c_row1)
	var cheats1: Array = [
		["صحة +2500 CP", "full_vital"],
		["عدم الموت", "god_mode"],
		["كل الأسلحة + الذهبي", "full_arsenal"],
		["طلقات متفجرة", "explosive_ammo"]
	]
	for ch in cheats1:
		var cb: Button = Button.new()
		var cid: String = String(ch[1])
		cb.text = String(ch[0])
		_style_btn(cb, Color(0.24, 0.14, 0.22), Color.WHITE, 12)
		cb.pressed.connect(func(): cheat_triggered.emit(cid))
		c_row1.add_child(cb)

	var c_row2: HBoxContainer = HBoxContainer.new()
	vbox.add_child(c_row2)
	var cheats2: Array = [
		["إنزال GT تيربو", "spawn_gt"],
		["إنزال لاندكروزر V8", "spawn_cruiser"],
		["قفز خارق", "super_jump"],
		["جاذبية القمر", "moon_gravity"]
	]
	for ch in cheats2:
		var cb: Button = Button.new()
		var cid: String = String(ch[1])
		cb.text = String(ch[0])
		_style_btn(cb, Color(0.14, 0.22, 0.28), Color.WHITE, 12)
		cb.pressed.connect(func(): cheat_triggered.emit(cid))
		c_row2.add_child(cb)

func _build_garage_modal() -> void:
	garage_modal = PanelContainer.new()
	garage_modal.set_anchors_preset(Control.PRESET_FULL_RECT)
	garage_modal.visible = false
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = Color(0.02, 0.03, 0.06, 0.86)
	garage_modal.add_theme_stylebox_override("panel", sb)
	add_child(garage_modal)

	var center: CenterContainer = CenterContainer.new()
	garage_modal.add_child(center)

	var card: PanelContainer = PanelContainer.new()
	card.custom_minimum_size = Vector2(560, 0)
	var csb: StyleBoxFlat = StyleBoxFlat.new()
	csb.bg_color = Color(0.06, 0.08, 0.13, 0.97)
	csb.set_corner_radius_all(12)
	csb.set_content_margin_all(20)
	card.add_theme_stylebox_override("panel", csb)
	center.add_child(card)

	var vbox: VBoxContainer = VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 12)
	card.add_child(vbox)

	var title: Label = Label.new()
	title.text = "🔧 ورشة تعديل وتصفيح المركبة الحالية (تُعدّل سيارتك فقط!)"
	title.add_theme_font_size_override("font_size", 17)
	title.add_theme_color_override("font_color", Color(0.98, 0.82, 0.35))
	vbox.add_child(title)

	var p_row: HBoxContainer = HBoxContainer.new()
	vbox.add_child(p_row)
	var paints: Array = [
		["أبيض ناصع", Color(0.90, 0.92, 0.94)],
		["أسود تكتيكي", Color(0.10, 0.11, 0.14)],
		["أحمر رياضي", Color(0.86, 0.15, 0.18)],
		["ذهبي غروب", Color(0.95, 0.65, 0.12)]
	]
	for pt in paints:
		var pb: Button = Button.new()
		var p_col: Color = pt[1]
		pb.text = String(pt[0])
		_style_btn(pb, Color(0.14, 0.18, 0.26), Color.WHITE, 13)
		pb.pressed.connect(func(): tune_vehicle_requested.emit(p_col, false, false))
		p_row.add_child(pb)

	var u_row: HBoxContainer = HBoxContainer.new()
	vbox.add_child(u_row)
	var btn_turbo: Button = Button.new()
	btn_turbo.text = "تركيب تيربو المحرك (+25% سرعة — 220 CP)"
	_style_btn(btn_turbo, Color(0.12, 0.45, 0.72), Color.WHITE, 13)
	btn_turbo.pressed.connect(func(): tune_vehicle_requested.emit(Color(-1, -1, -1), true, false))
	u_row.add_child(btn_turbo)

	var btn_ram: Button = Button.new()
	btn_ram.text = "تركيب صدام فولاذي مصفّح (260 CP)"
	_style_btn(btn_ram, Color(0.72, 0.38, 0.12), Color.WHITE, 13)
	btn_ram.pressed.connect(func(): tune_vehicle_requested.emit(Color(-1, -1, -1), false, true))
	u_row.add_child(btn_ram)

	var btn_close: Button = Button.new()
	btn_close.text = "عودة للقيادة"
	_style_btn(btn_close, Color(0.18, 0.22, 0.30), Color.WHITE, 14)
	btn_close.pressed.connect(toggle_garage_modal.bind(false))
	vbox.add_child(btn_close)

func toggle_pause_modal(open: bool) -> void:
	GameState.is_paused = open
	pause_modal.visible = open
	if open:
		Input.set_mouse_mode(Input.MOUSE_MODE_VISIBLE)
	elif not DisplayServer.is_touchscreen_available():
		Input.set_mouse_mode(Input.MOUSE_MODE_CAPTURED)

func toggle_garage_modal(open: bool) -> void:
	GameState.is_paused = open
	garage_modal.visible = open
	if open:
		Input.set_mouse_mode(Input.MOUSE_MODE_VISIBLE)
	elif not DisplayServer.is_touchscreen_available():
		Input.set_mouse_mode(Input.MOUSE_MODE_CAPTURED)

func set_interact_prompt(txt: String) -> void:
	btn_interact.visible = txt != ""
	btn_interact.text = txt

func _show_toast(msg: String, col: Color) -> void:
	lbl_toast.text = msg
	lbl_toast.add_theme_color_override("font_color", col)
	lbl_toast.visible = true
	toast_timer = 3.2

func _show_subtitle(speaker: String, text: String, dur: float) -> void:
	lbl_sub.text = "[%s]\n%s" % [speaker, text]
	lbl_sub.visible = true
	sub_timer = dur

func _sync_ui() -> void:
	lbl_cash.text = "  %d CP  " % GameState.cash
	bar_hp.value = (GameState.hp / GameState.max_hp) * 100.0
	bar_armor.value = (GameState.armor / GameState.max_armor) * 100.0
	bar_ts.value = GameState.timeshift_energy
	var w: Dictionary = GameState.weapons[GameState.current_wpn]
	lbl_wpn.text = "%s • %d / %d" % [w["name"], w["mag"], w["reserve"]]

func _input(event: InputEvent) -> void:
	if not GameState.game_started or GameState.is_paused:
		return
	if event is InputEventScreenTouch:
		if event.pressed:
			var jrect: Rect2 = joy_zone.get_global_rect().grow(24.0)
			if joy_touch_idx == -1 and jrect.has_point(event.position) and not GameState.in_vehicle:
				joy_touch_idx = event.index
				joy_center = joy_zone.global_position + joy_zone.size * 0.5
				_update_joystick(event.position)
			elif look_touch_idx == -1 and event.position.x > get_viewport().get_visible_rect().size.x * 0.35:
				look_touch_idx = event.index
		else:
			if event.index == joy_touch_idx:
				joy_touch_idx = -1
				joy_vec = Vector2.ZERO
				joy_knob.position = Vector2(51, 51)
			elif event.index == look_touch_idx:
				look_touch_idx = -1
	elif event is InputEventScreenDrag:
		if event.index == joy_touch_idx:
			_update_joystick(event.position)
		elif event.index == look_touch_idx:
			look_delta += event.relative * 0.08

func _update_joystick(pos: Vector2) -> void:
	var diff: Vector2 = pos - joy_center
	var max_r: float = 54.0
	if diff.length() > max_r:
		diff = diff.normalized() * max_r
	joy_knob.position = Vector2(51, 51) + diff
	joy_vec = diff / max_r

func _process(delta: float) -> void:
	if toast_timer > 0.0:
		toast_timer -= delta
		if toast_timer <= 0.0:
			lbl_toast.visible = false
	if sub_timer > 0.0:
		sub_timer -= delta
		if sub_timer <= 0.0:
			lbl_sub.visible = false

	if not GameState.game_started:
		return

	lbl_fps.text = "%d FPS" % Engine.get_frames_per_second()
	lbl_clock.text = "%s %s" % [GameState.get_formatted_clock(), GameState.get_period_label()]
	bar_ts.value = GameState.timeshift_energy

	if player_node and is_instance_valid(player_node):
		lbl_district.text = GameState.get_district_name(player_node.global_position)
		player_node.move_input = joy_vec
		player_node.look_input = look_delta
		player_node.is_firing_held = touch_fire
		look_delta = Vector2.ZERO

	foot_controls.visible = not GameState.in_vehicle
	drive_controls.visible = GameState.in_vehicle
	crosshair.visible = not GameState.in_vehicle

	if GameState.in_vehicle:
		var vp: Node = drive_controls.get_node_or_null("VehPanel")
		if vp:
			vp.visible = not GameState.cockpit_mode
		cockpit_strip.visible = GameState.cockpit_mode
		lbl_veh_name.text = GameState.active_vehicle_name
		lbl_veh_kmh.text = "  •  %d KM/H  •  " % GameState.vehicle_kmh
		lbl_veh_radio.text = GameState.RADIO_STATIONS[GameState.radio_station_idx]

	if minimap_ctrl:
		minimap_ctrl.queue_redraw()
