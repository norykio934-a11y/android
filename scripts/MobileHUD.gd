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
var quality_btns: Dictionary = {}

var lbl_district: Label
var lbl_clock: Label
var lbl_cash: Label
var lbl_wpn: Label
var lbl_fps: Label
var bar_hp: ProgressBar
var bar_armor: ProgressBar
var bar_ts: ProgressBar
var btn_interact: Button
var toast_card: PanelContainer
var lbl_toast: Label
var toast_timer: float = 0.0
var sub_card: PanelContainer
var lbl_sub: Label
var sub_timer: float = 0.0
var crosshair_node: Control

var lbl_veh_name: Label
var lbl_veh_kmh: Label
var lbl_veh_radio: Label

# Multi-Touch Virtual Joystick & Smooth Camera Drag
var joy_zone: Control
var joy_knob: Panel
var joy_touch_idx: int = -1
var joy_center: Vector2 = Vector2.ZERO
var joy_vec: Vector2 = Vector2.ZERO
var look_touch_idx: int = -1

var touch_fire: bool = false
var touch_gas: bool = false
var touch_brake: bool = false
var touch_left: bool = false
var touch_right: bool = false

var minimap_ctrl: Control
var player_node: Node3D
var vehicles_list: Array = []
var _mm_acc: float = 0.0
var _hud_acc: float = 0.0

class TacticalMinimap extends Control:
	var p_ref: Node3D
	var v_list: Array = []

	func _draw() -> void:
		draw_rect(Rect2(Vector2.ZERO, size), Color(0.04, 0.06, 0.11, 0.92), true)
		if not p_ref or not is_instance_valid(p_ref):
			draw_rect(Rect2(Vector2.ZERO, size), Color(0.95, 0.72, 0.25, 0.55), false, 2.0)
			return

		var center: Vector2 = size * 0.5
		var scale_m: float = 0.34
		var px: float = p_ref.global_position.x
		var pz: float = p_ref.global_position.z

		var river_x: float = center.x + (-75.0 - px) * scale_m
		draw_rect(Rect2(Vector2(clampf(river_x - 16.0, 0.0, size.x), 0.0), Vector2(32.0, size.y)), Color(0.06, 0.24, 0.44, 0.72), true)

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
			draw_line(a, b, Color(0.48, 0.54, 0.64, 0.90), 4.0)

		for v in v_list:
			if v and is_instance_valid(v):
				var vp: Vector2 = center + Vector2(v.global_position.x - px, v.global_position.z - pz) * scale_m
				if Rect2(Vector2.ZERO, size).has_point(vp):
					draw_circle(vp, 3.2, Color(0.22, 0.78, 0.98))

		for e in get_tree().get_nodes_in_group("enemies"):
			if e and is_instance_valid(e):
				var ep: Vector2 = center + Vector2(e.global_position.x - px, e.global_position.z - pz) * scale_m
				if Rect2(Vector2.ZERO, size).has_point(ep):
					draw_circle(ep, 3.0, Color(0.96, 0.22, 0.24))

		draw_circle(center, 4.6, Color(0.98, 0.82, 0.25))
		draw_rect(Rect2(Vector2.ZERO, size), Color(0.95, 0.74, 0.28, 0.65), false, 2.0)

func _ready() -> void:
	layer = 10
	_build_hud()
	_build_start_menu()
	_build_pause_modal()
	_build_garage_modal()
	GameState.state_changed.connect(_sync_ui)
	GameState.toast_requested.connect(_show_toast)
	GameState.subtitle_requested.connect(_show_subtitle)
	_highlight_quality_btn("high")
	_sync_ui()

func _make_card_style(bg: Color, border: Color, rad: int = 12, pad: int = 10) -> StyleBoxFlat:
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = bg
	sb.border_color = border
	sb.set_border_width_all(1)
	sb.set_corner_radius_all(rad)
	sb.set_content_margin_all(pad)
	return sb

func _style_btn(btn: Button, bg: Color, fg: Color = Color.WHITE, font_sz: int = 14, radius: int = 12, border_col: Color = Color(1, 1, 1, 0.22)) -> void:
	btn.focus_mode = Control.FOCUS_NONE
	var sb_n: StyleBoxFlat = StyleBoxFlat.new()
	sb_n.bg_color = bg
	sb_n.set_corner_radius_all(radius)
	sb_n.set_border_width_all(1)
	sb_n.border_color = border_col
	sb_n.content_margin_left = 10
	sb_n.content_margin_right = 10
	sb_n.content_margin_top = 6
	sb_n.content_margin_bottom = 6

	var sb_p: StyleBoxFlat = sb_n.duplicate()
	sb_p.bg_color = bg.lightened(0.18)
	sb_p.border_color = Color(0.98, 0.80, 0.30, 0.85)

	btn.add_theme_stylebox_override("normal", sb_n)
	btn.add_theme_stylebox_override("hover", sb_n)
	btn.add_theme_stylebox_override("pressed", sb_p)
	btn.add_theme_color_override("font_color", fg)
	btn.add_theme_color_override("font_pressed_color", fg)
	btn.add_theme_font_size_override("font_size", font_sz)

func _style_bar(bar: ProgressBar, fill_col: Color, height: int = 7) -> void:
	bar.custom_minimum_size = Vector2(166, height)
	bar.show_percentage = false
	var bg: StyleBoxFlat = StyleBoxFlat.new()
	bg.bg_color = Color(0.08, 0.10, 0.16, 0.90)
	bg.set_corner_radius_all(4)
	var fl: StyleBoxFlat = StyleBoxFlat.new()
	fl.bg_color = fill_col
	fl.set_corner_radius_all(4)
	bar.add_theme_stylebox_override("background", bg)
	bar.add_theme_stylebox_override("fill", fl)

func _build_hud() -> void:
	hud_root = Control.new()
	hud_root.set_anchors_preset(Control.PRESET_FULL_RECT)
	hud_root.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hud_root.visible = false
	add_child(hud_root)

	# Clean Tactical 4-Line Crosshair
	crosshair_node = Control.new()
	crosshair_node.set_anchors_preset(Control.PRESET_CENTER)
	crosshair_node.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hud_root.add_child(crosshair_node)
	var ch_bars: Array = [
		Rect2(-12, -1, 8, 2), Rect2(4, -1, 8, 2),
		Rect2(-1, -12, 2, 8), Rect2(-1, 4, 2, 8)
	]
	for r in ch_bars:
		var cr: ColorRect = ColorRect.new()
		cr.color = Color(1, 1, 1, 0.88)
		cr.position = r.position
		cr.size = r.size
		cr.mouse_filter = Control.MOUSE_FILTER_IGNORE
		crosshair_node.add_child(cr)

	# Top-Left Sleek Radar & Vitals Card
	var tl_card: PanelContainer = PanelContainer.new()
	tl_card.position = Vector2(12, 10)
	tl_card.mouse_filter = Control.MOUSE_FILTER_IGNORE
	tl_card.add_theme_stylebox_override("panel", _make_card_style(Color(0.04, 0.06, 0.11, 0.78), Color(0.95, 0.74, 0.28, 0.35), 12, 8))
	hud_root.add_child(tl_card)

	var tl_box: VBoxContainer = VBoxContainer.new()
	tl_box.add_theme_constant_override("separation", 4)
	tl_box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	tl_card.add_child(tl_box)

	var loc_row: HBoxContainer = HBoxContainer.new()
	loc_row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	tl_box.add_child(loc_row)

	lbl_clock = Label.new()
	lbl_clock.text = "15:30"
	lbl_clock.add_theme_font_size_override("font_size", 11)
	lbl_clock.add_theme_color_override("font_color", Color(0.82, 0.88, 0.96))
	loc_row.add_child(lbl_clock)

	lbl_district = Label.new()
	lbl_district.text = "  حي النصر 26"
	lbl_district.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	lbl_district.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	lbl_district.add_theme_font_size_override("font_size", 12)
	lbl_district.add_theme_color_override("font_color", Color(0.98, 0.84, 0.36))
	loc_row.add_child(lbl_district)

	var mm: TacticalMinimap = TacticalMinimap.new()
	mm.custom_minimum_size = Vector2(166, 86)
	mm.mouse_filter = Control.MOUSE_FILTER_IGNORE
	tl_box.add_child(mm)
	minimap_ctrl = mm

	bar_hp = ProgressBar.new()
	_style_bar(bar_hp, Color(0.92, 0.22, 0.24), 7)
	bar_hp.value = 100
	tl_box.add_child(bar_hp)

	bar_armor = ProgressBar.new()
	_style_bar(bar_armor, Color(0.22, 0.68, 0.98), 5)
	bar_armor.value = 75
	tl_box.add_child(bar_armor)

	bar_ts = ProgressBar.new()
	_style_bar(bar_ts, Color(0.96, 0.76, 0.22), 5)
	bar_ts.value = 100
	tl_box.add_child(bar_ts)

	# Top-Right Sleek Status & Pause Card
	var tr_box: VBoxContainer = VBoxContainer.new()
	tr_box.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	tr_box.offset_left = -280
	tr_box.offset_right = -12
	tr_box.offset_top = 10
	tr_box.add_theme_constant_override("separation", 5)
	tr_box.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hud_root.add_child(tr_box)

	var top_row: HBoxContainer = HBoxContainer.new()
	top_row.alignment = BoxContainer.ALIGNMENT_END
	top_row.add_theme_constant_override("separation", 8)
	top_row.mouse_filter = Control.MOUSE_FILTER_IGNORE
	tr_box.add_child(top_row)

	var fps_pill: PanelContainer = PanelContainer.new()
	fps_pill.add_theme_stylebox_override("panel", _make_card_style(Color(0.05, 0.08, 0.14, 0.82), Color(0.3, 0.95, 0.5, 0.35), 10, 5))
	lbl_fps = Label.new()
	lbl_fps.text = "60 FPS"
	lbl_fps.add_theme_font_size_override("font_size", 12)
	lbl_fps.add_theme_color_override("font_color", Color(0.35, 0.96, 0.55))
	fps_pill.add_child(lbl_fps)
	top_row.add_child(fps_pill)

	var cash_pill: PanelContainer = PanelContainer.new()
	cash_pill.add_theme_stylebox_override("panel", _make_card_style(Color(0.05, 0.08, 0.14, 0.82), Color(0.98, 0.78, 0.25, 0.45), 10, 5))
	lbl_cash = Label.new()
	lbl_cash.text = "500 CP"
	lbl_cash.add_theme_font_size_override("font_size", 13)
	lbl_cash.add_theme_color_override("font_color", Color(0.98, 0.84, 0.36))
	cash_pill.add_child(lbl_cash)
	top_row.add_child(cash_pill)

	var btn_pause: Button = Button.new()
	btn_pause.text = "☰ القائمة"
	_style_btn(btn_pause, Color(0.07, 0.10, 0.18, 0.92), Color.WHITE, 13, 10, Color(1, 1, 1, 0.30))
	btn_pause.pressed.connect(toggle_pause_modal.bind(true))
	top_row.add_child(btn_pause)

	var wpn_pill: PanelContainer = PanelContainer.new()
	wpn_pill.size_flags_horizontal = Control.SIZE_SHRINK_END
	wpn_pill.mouse_filter = Control.MOUSE_FILTER_IGNORE
	wpn_pill.add_theme_stylebox_override("panel", _make_card_style(Color(0.05, 0.07, 0.12, 0.78), Color(1, 1, 1, 0.18), 10, 6))
	lbl_wpn = Label.new()
	lbl_wpn.text = "AKM الخرطوم • 30 / 150"
	lbl_wpn.add_theme_font_size_override("font_size", 13)
	lbl_wpn.add_theme_color_override("font_color", Color(0.96, 0.98, 1.0))
	wpn_pill.add_child(lbl_wpn)
	tr_box.add_child(wpn_pill)

	# Styled Toast Banner
	toast_card = PanelContainer.new()
	toast_card.set_anchors_preset(Control.PRESET_CENTER_TOP)
	toast_card.offset_left = -210
	toast_card.offset_right = 210
	toast_card.offset_top = 56
	toast_card.mouse_filter = Control.MOUSE_FILTER_IGNORE
	toast_card.add_theme_stylebox_override("panel", _make_card_style(Color(0.05, 0.08, 0.14, 0.90), Color(0.98, 0.78, 0.25, 0.55), 14, 8))
	toast_card.visible = false
	hud_root.add_child(toast_card)
	lbl_toast = Label.new()
	lbl_toast.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl_toast.add_theme_font_size_override("font_size", 13)
	toast_card.add_child(lbl_toast)

	# Styled Story Subtitle Bar
	sub_card = PanelContainer.new()
	sub_card.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	sub_card.offset_left = -280
	sub_card.offset_right = 280
	sub_card.offset_bottom = -126
	sub_card.offset_top = -182
	sub_card.mouse_filter = Control.MOUSE_FILTER_IGNORE
	sub_card.add_theme_stylebox_override("panel", _make_card_style(Color(0.03, 0.05, 0.10, 0.88), Color(0.98, 0.78, 0.25, 0.45), 12, 10))
	sub_card.visible = false
	hud_root.add_child(sub_card)
	lbl_sub = Label.new()
	lbl_sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl_sub.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	lbl_sub.add_theme_font_size_override("font_size", 13)
	lbl_sub.add_theme_color_override("font_color", Color(0.99, 0.95, 0.84))
	sub_card.add_child(lbl_sub)

	# Contextual Interact CTA Pill
	btn_interact = Button.new()
	btn_interact.text = "ركوب المركبة"
	btn_interact.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	btn_interact.offset_left = -105
	btn_interact.offset_right = 105
	btn_interact.offset_bottom = -72
	btn_interact.offset_top = -114
	btn_interact.visible = false
	_style_btn(btn_interact, Color(0.96, 0.72, 0.16, 0.96), Color(0.05, 0.05, 0.08), 14, 20, Color(1, 0.92, 0.6, 0.9))
	btn_interact.pressed.connect(func(): interact_requested.emit())
	hud_root.add_child(btn_interact)

	# ==================== ON-FOOT PRO CIRCULAR THUMB-ARC TOUCH CONTROLS ====================
	foot_controls = Control.new()
	foot_controls.set_anchors_preset(Control.PRESET_FULL_RECT)
	foot_controls.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hud_root.add_child(foot_controls)

	joy_zone = Control.new()
	joy_zone.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	joy_zone.offset_left = 22
	joy_zone.offset_top = -168
	joy_zone.offset_right = 168
	joy_zone.offset_bottom = -22
	joy_zone.mouse_filter = Control.MOUSE_FILTER_IGNORE
	foot_controls.add_child(joy_zone)

	var joy_ring: Panel = Panel.new()
	joy_ring.set_anchors_preset(Control.PRESET_FULL_RECT)
	joy_ring.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var r_sb: StyleBoxFlat = StyleBoxFlat.new()
	r_sb.bg_color = Color(0.05, 0.08, 0.14, 0.38)
	r_sb.border_color = Color(1, 1, 1, 0.34)
	r_sb.set_border_width_all(2)
	r_sb.set_corner_radius_all(74)
	joy_ring.add_theme_stylebox_override("panel", r_sb)
	joy_zone.add_child(joy_ring)

	joy_knob = Panel.new()
	joy_knob.size = Vector2(54, 54)
	joy_knob.position = Vector2(46, 46)
	joy_knob.mouse_filter = Control.MOUSE_FILTER_IGNORE
	var k_sb: StyleBoxFlat = StyleBoxFlat.new()
	k_sb.bg_color = Color(0.96, 0.74, 0.22, 0.92)
	k_sb.border_color = Color(1, 0.95, 0.80, 0.8)
	k_sb.set_border_width_all(2)
	k_sb.set_corner_radius_all(27)
	joy_knob.add_theme_stylebox_override("panel", k_sb)
	joy_zone.add_child(joy_knob)

	# Clean Bottom-Center Utility Dock Card
	var dock_card: PanelContainer = PanelContainer.new()
	dock_card.set_anchors_preset(Control.PRESET_CENTER_BOTTOM)
	dock_card.offset_left = -205
	dock_card.offset_right = 205
	dock_card.offset_top = -56
	dock_card.offset_bottom = -10
	dock_card.add_theme_stylebox_override("panel", _make_card_style(Color(0.04, 0.06, 0.11, 0.82), Color(1, 1, 1, 0.18), 16, 4))
	foot_controls.add_child(dock_card)

	var util_dock: HBoxContainer = HBoxContainer.new()
	util_dock.alignment = BoxContainer.ALIGNMENT_CENTER
	util_dock.add_theme_constant_override("separation", 6)
	dock_card.add_child(util_dock)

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
		_style_btn(ub, Color(0.11, 0.15, 0.24, 0.90), Color.WHITE, 12, 12)
		ub.pressed.connect(sp[1])
		util_dock.add_child(ub)

	# Large Ergonomic Circular FIRE Button (ONLY button that fires on touchscreen!)
	var btn_fire: Button = Button.new()
	btn_fire.text = "إطلاق"
	btn_fire.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	btn_fire.offset_left = -106
	btn_fire.offset_top = -110
	btn_fire.offset_right = -20
	btn_fire.offset_bottom = -24
	_style_btn(btn_fire, Color(0.86, 0.16, 0.18, 0.94), Color.WHITE, 16, 43, Color(1, 0.65, 0.65, 0.75))
	btn_fire.button_down.connect(func(): touch_fire = true; player_node.try_fire())
	btn_fire.button_up.connect(func(): touch_fire = false)
	foot_controls.add_child(btn_fire)

	# Circular Thumb-Arc Secondary Combat Buttons
	var act_specs: Array = [
		["تعمير", Vector2(-178, -82),  58, Color(0.10, 0.15, 0.24, 0.88), func(): player_node.reload_weapon()],
		["قفز",   Vector2(-166, -154), 56, Color(0.10, 0.15, 0.24, 0.88), func(): player_node.trigger_jump()],
		["منظار", Vector2(-96,  -184), 58, Color(0.16, 0.14, 0.08, 0.90), func(): player_node.is_ads = not player_node.is_ads],
		["مراوغة",Vector2(-156, -222), 54, Color(0.08, 0.18, 0.24, 0.88), func(): player_node.trigger_dash()]
	]
	for ac in act_specs:
		var ab: Button = Button.new()
		var pos_v: Vector2 = ac[1]
		var sz: int = int(ac[2])
		ab.text = String(ac[0])
		ab.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
		ab.offset_left = pos_v.x
		ab.offset_top = pos_v.y
		ab.offset_right = pos_v.x + sz
		ab.offset_bottom = pos_v.y + sz
		_style_btn(ab, ac[3], Color.WHITE, 12, sz / 2, Color(1, 1, 1, 0.30))
		ab.pressed.connect(ac[4])
		foot_controls.add_child(ab)

	# ==================== DRIVING HUD & ERGONOMIC PEDALS ====================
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
	veh_panel.offset_top = -98
	veh_panel.offset_bottom = -10
	veh_panel.add_theme_stylebox_override("panel", _make_card_style(Color(0.04, 0.06, 0.11, 0.88), Color(0.96, 0.74, 0.24, 0.45), 14, 8))
	drive_controls.add_child(veh_panel)

	var vp_v: VBoxContainer = VBoxContainer.new()
	vp_v.add_theme_constant_override("separation", 6)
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
	lbl_veh_top_style(lbl_veh_radio, Color(0.45, 0.84, 0.98))
	vp_top.add_child(lbl_veh_radio)

	var vp_btns: HBoxContainer = HBoxContainer.new()
	vp_btns.alignment = BoxContainer.ALIGNMENT_CENTER
	vp_btns.add_theme_constant_override("separation", 6)
	vp_v.add_child(vp_btns)

	var v_acts: Array = [
		["داخلي", func(): toggle_cockpit_requested.emit()],
		["الأبواب", func(): toggle_doors_requested.emit()],
		["راديو", func(): cycle_radio_requested.emit()],
		["ورشة", func(): open_garage_requested.emit()]
	]
	for va in v_acts:
		var vb: Button = Button.new()
		vb.text = String(va[0])
		_style_btn(vb, Color(0.14, 0.20, 0.30, 0.94), Color.WHITE, 12, 10)
		vb.pressed.connect(va[1])
		vp_btns.add_child(vb)

	cockpit_strip = HBoxContainer.new()
	cockpit_strip.set_anchors_preset(Control.PRESET_CENTER_TOP)
	cockpit_strip.offset_left = -195
	cockpit_strip.offset_right = 195
	cockpit_strip.offset_top = 10
	cockpit_strip.offset_bottom = 44
	cockpit_strip.alignment = BoxContainer.ALIGNMENT_CENTER
	cockpit_strip.add_theme_constant_override("separation", 6)
	cockpit_strip.visible = false
	drive_controls.add_child(cockpit_strip)

	var cm_specs: Array = [
		["خارجي", func(): toggle_cockpit_requested.emit()],
		["الباب", func(): toggle_doors_requested.emit()],
		["راديو", func(): cycle_radio_requested.emit()],
		["بوري", func(): honk_requested.emit()],
		["ورشة", func(): open_garage_requested.emit()]
	]
	for cm in cm_specs:
		var cb: Button = Button.new()
		cb.text = String(cm[0])
		_style_btn(cb, Color(0.06, 0.09, 0.16, 0.82), Color.WHITE, 12, 10)
		cb.pressed.connect(cm[1])
		cockpit_strip.add_child(cb)

	var btn_left: Button = Button.new()
	btn_left.text = "◀"
	btn_left.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	btn_left.offset_left = 18
	btn_left.offset_top = -94
	btn_left.offset_right = 96
	btn_left.offset_bottom = -18
	_style_btn(btn_left, Color(0.07, 0.10, 0.18, 0.85), Color.WHITE, 22, 18)
	btn_left.button_down.connect(func(): touch_left = true)
	btn_left.button_up.connect(func(): touch_left = false)
	drive_controls.add_child(btn_left)

	var btn_right: Button = Button.new()
	btn_right.text = "▶"
	btn_right.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	btn_right.offset_left = 108
	btn_right.offset_top = -94
	btn_right.offset_right = 186
	btn_right.offset_bottom = -18
	_style_btn(btn_right, Color(0.07, 0.10, 0.18, 0.85), Color.WHITE, 22, 18)
	btn_right.button_down.connect(func(): touch_right = true)
	btn_right.button_up.connect(func(): touch_right = false)
	drive_controls.add_child(btn_right)

	var btn_gas: Button = Button.new()
	btn_gas.text = "بنزين"
	btn_gas.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	btn_gas.offset_left = -92
	btn_gas.offset_top = -114
	btn_gas.offset_right = -18
	btn_gas.offset_bottom = -18
	_style_btn(btn_gas, Color(0.10, 0.64, 0.34, 0.90), Color.WHITE, 15, 16)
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
	_style_btn(btn_brk, Color(0.82, 0.16, 0.18, 0.90), Color.WHITE, 14, 16)
	btn_brk.button_down.connect(func(): touch_brake = true)
	btn_brk.button_up.connect(func(): touch_brake = false)
	drive_controls.add_child(btn_brk)

	var btn_horn: Button = Button.new()
	btn_horn.text = "بوري"
	btn_horn.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	btn_horn.offset_left = -92
	btn_horn.offset_top = -168
	btn_horn.offset_right = -18
	btn_horn.offset_bottom = -124
	_style_btn(btn_horn, Color(0.11, 0.15, 0.24, 0.86), Color.WHITE, 13, 14)
	btn_horn.pressed.connect(func(): honk_requested.emit())
	drive_controls.add_child(btn_horn)

	var btn_exit: Button = Button.new()
	btn_exit.text = "نزول"
	btn_exit.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	btn_exit.offset_left = -168
	btn_exit.offset_top = -158
	btn_exit.offset_right = -102
	btn_exit.offset_bottom = -104
	_style_btn(btn_exit, Color(0.95, 0.68, 0.14, 0.94), Color(0.05, 0.05, 0.08), 14, 14)
	btn_exit.pressed.connect(func(): interact_requested.emit())
	drive_controls.add_child(btn_exit)

func lbl_veh_top_style(lbl: Label, col: Color) -> void:
	lbl.add_theme_font_size_override("font_size", 12)
	lbl.add_theme_color_override("font_color", col)

func _highlight_quality_btn(active_key: String) -> void:
	for k in quality_btns.keys():
		var b: Button = quality_btns[k]
		if k == active_key:
			_style_btn(b, Color(0.95, 0.72, 0.18, 0.96), Color(0.05, 0.06, 0.10), 13, 10, Color(1, 0.94, 0.7))
		else:
			_style_btn(b, Color(0.10, 0.14, 0.22, 0.92), Color(0.85, 0.90, 0.96), 13, 10)

func _build_start_menu() -> void:
	menu_panel = PanelContainer.new()
	menu_panel.set_anchors_preset(Control.PRESET_FULL_RECT)
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = Color(0.02, 0.02, 0.05, 0.54)
	menu_panel.add_theme_stylebox_override("panel", sb)
	add_child(menu_panel)

	var center: CenterContainer = CenterContainer.new()
	menu_panel.add_child(center)

	var card: PanelContainer = PanelContainer.new()
	card.custom_minimum_size = Vector2(510, 0)
	card.add_theme_stylebox_override("panel", _make_card_style(Color(0.04, 0.06, 0.11, 0.93), Color(0.88, 0.18, 0.20, 0.80), 18, 24))
	center.add_child(card)

	var vbox: VBoxContainer = VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 14)
	card.add_child(vbox)

	var badge: Label = Label.new()
	badge.text = "النسخة الأصلية الاحترافية V2 • OPENGL ES 3.0 • 60 FPS"
	badge.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	badge.add_theme_font_size_override("font_size", 11)
	badge.add_theme_color_override("font_color", Color(0.98, 0.78, 0.28))
	vbox.add_child(badge)

	var title: Label = Label.new()
	title.text = "الأصداء: الخرطوم 00:00"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_font_size_override("font_size", 32)
	title.add_theme_color_override("font_color", Color(0.99, 0.97, 0.94))
	vbox.add_child(title)

	var desc: Label = Label.new()
	desc.text = "خامات الخرطوم الحقيقية • سيارات بمنظور داخلي ويدين تفاعليتين • ورشة تعديل • تحكم لمس احترافي"
	desc.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	desc.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	desc.add_theme_font_size_override("font_size", 12)
	desc.add_theme_color_override("font_color", Color(0.78, 0.84, 0.92))
	vbox.add_child(desc)

	var q_row: HBoxContainer = HBoxContainer.new()
	q_row.alignment = BoxContainer.ALIGNMENT_CENTER
	q_row.add_theme_constant_override("separation", 8)
	vbox.add_child(q_row)

	var q_modes: Array = [["أداء 60fps", "fast"], ["HD متوازن", "high"], ["ألترا ظلال", "ultra"]]
	for qm in q_modes:
		var qb: Button = Button.new()
		var q_key: String = String(qm[1])
		qb.text = String(qm[0])
		qb.pressed.connect(func(): _highlight_quality_btn(q_key); quality_selected.emit(q_key))
		quality_btns[q_key] = qb
		q_row.add_child(qb)

	var btn_play: Button = Button.new()
	btn_play.text = "▶  ابدأ اللعب الآن"
	btn_play.custom_minimum_size = Vector2(0, 50)
	_style_btn(btn_play, Color(0.86, 0.16, 0.18, 1.0), Color.WHITE, 18, 14, Color(1, 0.72, 0.72, 0.7))
	btn_play.pressed.connect(func():
		menu_panel.visible = false
		hud_root.visible = true
		start_game_requested.emit()
	)
	vbox.add_child(btn_play)

func _build_pause_modal() -> void:
	pause_modal = PanelContainer.new()
	pause_modal.set_anchors_preset(Control.PRESET_FULL_RECT)
	pause_modal.visible = false
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = Color(0.02, 0.03, 0.06, 0.84)
	pause_modal.add_theme_stylebox_override("panel", sb)
	add_child(pause_modal)

	var center: CenterContainer = CenterContainer.new()
	pause_modal.add_child(center)

	var card: PanelContainer = PanelContainer.new()
	card.custom_minimum_size = Vector2(620, 0)
	card.add_theme_stylebox_override("panel", _make_card_style(Color(0.05, 0.07, 0.12, 0.97), Color(0.96, 0.74, 0.24, 0.55), 16, 18))
	center.add_child(card)

	var vbox: VBoxContainer = VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 10)
	card.add_child(vbox)

	var hdr: HBoxContainer = HBoxContainer.new()
	vbox.add_child(hdr)
	var h_lbl: Label = Label.new()
	h_lbl.text = "قائمة الخرطوم • الوقت والمتجر والشفرات"
	h_lbl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	h_lbl.add_theme_font_size_override("font_size", 16)
	h_lbl.add_theme_color_override("font_color", Color(0.98, 0.84, 0.36))
	hdr.add_child(h_lbl)

	var btn_resume: Button = Button.new()
	btn_resume.text = "استئناف اللعب"
	_style_btn(btn_resume, Color(0.10, 0.64, 0.34), Color.WHITE, 13, 10)
	btn_resume.pressed.connect(toggle_pause_modal.bind(false))
	hdr.add_child(btn_resume)

	var t_row: HBoxContainer = HBoxContainer.new()
	t_row.add_theme_constant_override("separation", 6)
	vbox.add_child(t_row)
	var t_btns: Array = [
		["نهار 14:00", func(): GameState.time_hours = 14.0; GameState.weather_mode = "clear"; toggle_pause_modal(false)],
		["غروب 17:45", func(): GameState.time_hours = 17.75; GameState.weather_mode = "clear"; toggle_pause_modal(false)],
		["ليل 21:30",  func(): GameState.time_hours = 21.5; GameState.weather_mode = "clear"; toggle_pause_modal(false)],
		["انقطاع 00:00", func(): GameState.time_hours = 0.0; GameState.trigger_blackout(25.0); toggle_pause_modal(false)]
	]
	for tb in t_btns:
		var b: Button = Button.new()
		b.text = String(tb[0])
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		_style_btn(b, Color(0.12, 0.16, 0.26), Color.WHITE, 12, 10)
		b.pressed.connect(tb[1])
		t_row.add_child(b)

	var w_row: HBoxContainer = HBoxContainer.new()
	w_row.add_theme_constant_override("separation", 6)
	vbox.add_child(w_row)
	for wk in ["mp5", "shotgun", "sniper"]:
		var winfo: Dictionary = GameState.weapons[wk]
		var w_id: String = wk
		var wb: Button = Button.new()
		wb.text = "%s (%d CP)" % [winfo["name"], winfo["cost"]]
		wb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		_style_btn(wb, Color(0.15, 0.21, 0.32), Color.WHITE, 12, 10)
		wb.pressed.connect(func(): buy_weapon_requested.emit(w_id))
		w_row.add_child(wb)

	var c_lbl: Label = Label.new()
	c_lbl.text = "الشفرات السريعة:"
	c_lbl.add_theme_font_size_override("font_size", 12)
	c_lbl.add_theme_color_override("font_color", Color(0.85, 0.90, 0.96))
	vbox.add_child(c_lbl)

	var c_grid: GridContainer = GridContainer.new()
	c_grid.columns = 4
	c_grid.add_theme_constant_override("h_separation", 6)
	c_grid.add_theme_constant_override("v_separation", 6)
	vbox.add_child(c_grid)
	var cheats: Array = [
		["صحة +2500 CP", "full_vital"], ["عدم الموت", "god_mode"],
		["أسلحة ذهبية", "full_arsenal"], ["طلقات متفجرة", "explosive_ammo"],
		["إنزال GT", "spawn_gt"], ["إنزال كروزر", "spawn_cruiser"],
		["قفز خارق", "super_jump"], ["جاذبية القمر", "moon_gravity"]
	]
	for ch in cheats:
		var cb: Button = Button.new()
		var cid: String = String(ch[1])
		cb.text = String(ch[0])
		cb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		_style_btn(cb, Color(0.20, 0.13, 0.24), Color.WHITE, 12, 10)
		cb.pressed.connect(func(): cheat_triggered.emit(cid))
		c_grid.add_child(cb)

func _build_garage_modal() -> void:
	garage_modal = PanelContainer.new()
	garage_modal.set_anchors_preset(Control.PRESET_FULL_RECT)
	garage_modal.visible = false
	var sb: StyleBoxFlat = StyleBoxFlat.new()
	sb.bg_color = Color(0.02, 0.03, 0.06, 0.84)
	garage_modal.add_theme_stylebox_override("panel", sb)
	add_child(garage_modal)

	var center: CenterContainer = CenterContainer.new()
	garage_modal.add_child(center)

	var card: PanelContainer = PanelContainer.new()
	card.custom_minimum_size = Vector2(540, 0)
	card.add_theme_stylebox_override("panel", _make_card_style(Color(0.05, 0.07, 0.12, 0.97), Color(0.96, 0.74, 0.24, 0.55), 16, 18))
	center.add_child(card)

	var vbox: VBoxContainer = VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 10)
	card.add_child(vbox)

	var title: Label = Label.new()
	title.text = "ورشة تعديل وتصفيح المركبة الحالية"
	title.add_theme_font_size_override("font_size", 16)
	title.add_theme_color_override("font_color", Color(0.98, 0.84, 0.36))
	vbox.add_child(title)

	var p_row: HBoxContainer = HBoxContainer.new()
	p_row.add_theme_constant_override("separation", 6)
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
		pb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		_style_btn(pb, Color(0.13, 0.17, 0.26), Color.WHITE, 12, 10)
		pb.pressed.connect(func(): tune_vehicle_requested.emit(p_col, false, false))
		p_row.add_child(pb)

	var u_row: HBoxContainer = HBoxContainer.new()
	u_row.add_theme_constant_override("separation", 8)
	vbox.add_child(u_row)
	var btn_turbo: Button = Button.new()
	btn_turbo.text = "تيربو المحرك (+25% — 220 CP)"
	btn_turbo.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_style_btn(btn_turbo, Color(0.12, 0.44, 0.72), Color.WHITE, 12, 10)
	btn_turbo.pressed.connect(func(): tune_vehicle_requested.emit(Color(-1, -1, -1), true, false))
	u_row.add_child(btn_turbo)

	var btn_ram: Button = Button.new()
	btn_ram.text = "صدام مصفّح (260 CP)"
	btn_ram.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_style_btn(btn_ram, Color(0.72, 0.38, 0.12), Color.WHITE, 12, 10)
	btn_ram.pressed.connect(func(): tune_vehicle_requested.emit(Color(-1, -1, -1), false, true))
	u_row.add_child(btn_ram)

	var btn_close: Button = Button.new()
	btn_close.text = "عودة للقيادة"
	_style_btn(btn_close, Color(0.16, 0.22, 0.30), Color.WHITE, 13, 10)
	btn_close.pressed.connect(toggle_garage_modal.bind(false))
	vbox.add_child(btn_close)

func toggle_pause_modal(open: bool) -> void:
	GameState.is_paused = open
	pause_modal.visible = open
	touch_fire = false
	if open:
		Input.set_mouse_mode(Input.MOUSE_MODE_VISIBLE)
	elif not DisplayServer.is_touchscreen_available():
		Input.set_mouse_mode(Input.MOUSE_MODE_CAPTURED)

func toggle_garage_modal(open: bool) -> void:
	GameState.is_paused = open
	garage_modal.visible = open
	touch_fire = false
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
	toast_card.visible = true
	toast_timer = 3.0

func _show_subtitle(speaker: String, text: String, dur: float) -> void:
	lbl_sub.text = "[%s]\n%s" % [speaker, text]
	sub_card.visible = true
	sub_timer = dur

func _sync_ui() -> void:
	lbl_cash.text = "%d CP" % GameState.cash
	bar_hp.value = (GameState.hp / GameState.max_hp) * 100.0
	bar_armor.value = (GameState.armor / GameState.max_armor) * 100.0
	bar_ts.value = GameState.timeshift_energy
	var w: Dictionary = GameState.weapons[GameState.current_wpn]
	lbl_wpn.text = "%s • %d / %d" % [w["name"], w["mag"], w["reserve"]]

# Virtual Joystick touch capture ONLY inside joy_zone; never interferes with buttons!
func _input(event: InputEvent) -> void:
	if not GameState.game_started or GameState.is_paused:
		return
	if event is InputEventScreenTouch:
		if event.pressed:
			if joy_touch_idx == -1 and not GameState.in_vehicle:
				var jrect: Rect2 = joy_zone.get_global_rect().grow(18.0)
				if jrect.has_point(event.position):
					joy_touch_idx = event.index
					joy_center = joy_zone.global_position + joy_zone.size * 0.5
					_update_joystick(event.position)
		else:
			if event.index == joy_touch_idx:
				joy_touch_idx = -1
				joy_vec = Vector2.ZERO
				joy_knob.position = Vector2(46, 46)
			if event.index == look_touch_idx:
				look_touch_idx = -1
	elif event is InputEventScreenDrag:
		if event.index == joy_touch_idx:
			_update_joystick(event.position)

# Smooth Camera Look ONLY receives touches that did NOT hit any UI button!
func _unhandled_input(event: InputEvent) -> void:
	if not GameState.game_started or GameState.is_paused or GameState.in_vehicle:
		return
	if event is InputEventScreenTouch:
		if event.pressed and look_touch_idx == -1 and event.index != joy_touch_idx:
			look_touch_idx = event.index
		elif not event.pressed and event.index == look_touch_idx:
			look_touch_idx = -1
	elif event is InputEventScreenDrag:
		if event.index == look_touch_idx and player_node and is_instance_valid(player_node):
			player_node.apply_touch_look(event.relative.x, event.relative.y)

func _update_joystick(pos: Vector2) -> void:
	var diff: Vector2 = pos - joy_center
	var max_r: float = 50.0
	if diff.length() > max_r:
		diff = diff.normalized() * max_r
	joy_knob.position = Vector2(46, 46) + diff
	joy_vec = diff / max_r

func _process(delta: float) -> void:
	if toast_timer > 0.0:
		toast_timer -= delta
		if toast_timer <= 0.0:
			toast_card.visible = false
	if sub_timer > 0.0:
		sub_timer -= delta
		if sub_timer <= 0.0:
			sub_card.visible = false

	if not GameState.game_started:
		return

	if player_node and is_instance_valid(player_node):
		player_node.move_input = joy_vec
		player_node.is_firing_held = touch_fire

	foot_controls.visible = not GameState.in_vehicle
	drive_controls.visible = GameState.in_vehicle
	crosshair_node.visible = not GameState.in_vehicle

	if GameState.in_vehicle:
		var vp: Node = drive_controls.get_node_or_null("VehPanel")
		if vp:
			vp.visible = not GameState.cockpit_mode
		cockpit_strip.visible = GameState.cockpit_mode

	# Throttle HUD text updates (4 Hz) & Minimap redraw (15 Hz) for rock-solid 60 FPS on Android!
	_hud_acc += delta
	if _hud_acc >= 0.25:
		_hud_acc = 0.0
		var fps: int = Engine.get_frames_per_second()
		lbl_fps.text = "%d FPS" % fps
		lbl_clock.text = "%s %s" % [GameState.get_formatted_clock(), GameState.get_period_label()]
		bar_ts.value = GameState.timeshift_energy
		if player_node and is_instance_valid(player_node):
			lbl_district.text = "  %s" % GameState.get_district_name(player_node.global_position)
		if GameState.in_vehicle:
			lbl_veh_name.text = GameState.active_vehicle_name
			lbl_veh_kmh.text = "  •  %d KM/H  •  " % GameState.vehicle_kmh
			lbl_veh_radio.text = GameState.RADIO_STATIONS[GameState.radio_station_idx]

	_mm_acc += delta
	if _mm_acc >= 0.066:
		_mm_acc = 0.0
		if minimap_ctrl:
			minimap_ctrl.queue_redraw()
