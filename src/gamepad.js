// GTA V PlayStation Controller Engine V4
// Fixes PS3/PS4/Generic USB DirectInput button mismatches (e.g. L2/R2 opening Shop)
// Includes 4 PlayStation Profiles + Auto-Calibration + Live 1-Click Custom Button Remapping!

const PAD_PREFS_KEY = 'echoes_khartoum_pad_prefs_v4';

export const ACTION_DEFS = [
  { key: 'fire',       label: 'إطلاق النار',          gtaHint: 'R2 (أو R1 في PS3)',  wizard: true },
  { key: 'ads',        label: 'الزوم والتصويب',        gtaHint: 'L2 (أو L1 في PS3)',  wizard: true },
  { key: 'sprint',     label: 'الجري السريع',          gtaHint: '✕ (ضغط مستمر)',      wizard: true },
  { key: 'jump',       label: 'القفز',                  gtaHint: '□ (مربع)',           wizard: true },
  { key: 'reload',     label: 'تعمير السلاح',          gtaHint: '○ (دائرة)',          wizard: true },
  { key: 'interact',   label: 'التقاط / تفاعل',        gtaHint: '△ (مثلث)',           wizard: true },
  { key: 'swapWeapon', label: 'تبديل السلاح',          gtaHint: 'L1 (أو L2 في PS3)',  wizard: true },
  { key: 'shopToggle', label: 'قائمة GTA والخريطة',     gtaHint: 'Options / Start',    wizard: true },
  { key: 'dash',       label: 'مراوغة سريعة',          gtaHint: 'R1 (أو R2 في PS3)',  wizard: false },
  { key: 'crouch',     label: 'تسلل وانحناء',          gtaHint: 'L3 (ضغط العصا يسار)', wizard: false },
  { key: 'centerCam',  label: 'تصفير النظر للأمام',    gtaHint: 'R3 (ضغط العصا يمين)', wizard: false },
  { key: 'grenade',    label: 'رمي قنبلة',             gtaHint: 'سهم يسار',         wizard: false },
  { key: 'flashlight', label: 'تشغيل/إطفاء الكشاف',    gtaHint: 'سهم يمين',         wizard: false },
  { key: 'heal',       label: 'استخدام الإسعاف',       gtaHint: 'سهم أعلى',         wizard: false },
  { key: 'timeshift',  label: 'شِقّ الزمن (كوش)',      gtaHint: 'سهم أسفل',         wizard: false },
  { key: 'camToggle',  label: 'تبديل المنظور 1st/3rd', gtaHint: 'Select / Share',     wizard: false }
];

const PROFILES = {
  // 1. Standard W3C (Chrome XInput, DS4Windows, PS4/PS5 Standard, Xbox)
  standard: {
    label: 'Standard (PS4/PS5/Xbox)',
    buttons: {
      cross: 0, circle: 1, square: 2, triangle: 3,
      l1: 4, r1: 5, l2: 6, r2: 7,
      select: 8, start: 9, l3: 10, r3: 11,
      dUp: 12, dDown: 13, dLeft: 14, dRight: 15
    },
    useHat: false,
    triggerAxes: null
  },
  // 2. Sony PS3 Raw HID / Sixaxis (054c:0268) — Where L2=8, R2=9, L1=10, R1=11, Start=3!
  ps3_raw: {
    label: 'PS3 أصلي (Raw HID)',
    buttons: {
      select: 0, l3: 1, r3: 2, start: 3,
      dUp: 4, dRight: 5, dDown: 6, dLeft: 7,
      l2: 8, r2: 9, l1: 10, r1: 11,
      triangle: 12, circle: 13, cross: 14, square: 15
    },
    useHat: false,
    triggerAxes: null
  },
  // 3. Sony PS4 DirectInput without DS4Windows
  ds4_raw: {
    label: 'PS4 DirectInput',
    buttons: {
      square: 0, cross: 1, circle: 2, triangle: 3,
      l1: 4, r1: 5, l2: 6, r2: 7,
      select: 8, start: 9, l3: 10, r3: 11,
      dUp: -1, dDown: -1, dLeft: -1, dRight: -1
    },
    useHat: true,
    triggerAxes: { l2: 3, r2: 4 }
  },
  // 4. Generic USB / Twin USB / PlayStation Clone PC Controller
  usb_generic: {
    label: 'ذراع سوني USB تجاري',
    buttons: {
      triangle: 0, circle: 1, cross: 2, square: 3,
      l1: 4, r1: 5, l2: 6, r2: 7,
      select: 8, start: 9, l3: 10, r3: 11,
      dUp: -1, dDown: -1, dLeft: -1, dRight: -1
    },
    useHat: true,
    triggerAxes: null
  }
};

export function getConnectedGamepadsList() {
  if (!navigator.getGamepads) return [];
  const pads = navigator.getGamepads();
  const out = [];
  for (let i = 0; i < pads.length; i++) {
    if (pads[i] && pads[i].connected) out.push(pads[i]);
  }
  return out;
}

export class GamepadManager {
  constructor(onStatusChange, slot = 0) {
    this.onStatusChange = onStatusChange;
    this.slot = slot; // 0 = Player 1 (Pad #1), 1 = Player 2 (Pad #2)
    this.yieldSinglePadToP2 = false; // If only 1 pad is plugged in during Split-Screen, P1 uses KB+Mouse and P2 uses Pad #1!
    this.allowSinglePadFallback = false;
    this.connected = false;
    this.activeIndex = null;
    this.name = '';
    this.mapping = '';
    this.activeProfileKey = 'standard';
    this.prevButtons = [];
    this.prevActions = {};
    this.prevPSRaw = {};
    this.prevHat = { up: false, down: false, left: false, right: false };
    this.restAxes = null;
    this.resolvedRightAxes = [2, 3];
    this.prefs = this._loadPrefs();

    window.addEventListener('gamepadconnected', () => {
      this._syncSlotAssignment();
    });
    window.addEventListener('gamepaddisconnected', (e) => {
      if (e.gamepad.index === this.activeIndex) {
        this.connected = false;
        this.activeIndex = null;
        this.name = '';
        this.restAxes = null;
        this.prevButtons = [];
        this.prevActions = {};
        if (this.onStatusChange) this.onStatusChange(false, '');
      }
      this._syncSlotAssignment();
    });
  }

  reloadPrefs() {
    this.prefs = this._loadPrefs();
    const pad = this._getPad();
    if (pad) {
      this._detectProfile(pad);
      this._detectRightStickAxes(pad);
    }
  }

  _syncSlotAssignment() {
    const list = getConnectedGamepadsList();
    let target = null;
    if (this.slot === 0) {
      if (this.yieldSinglePadToP2 && list.length === 1) target = null;
      else target = list[0] || null;
    } else {
      if (list.length >= 2) target = list[1];
      else if (this.allowSinglePadFallback && list.length === 1) target = list[0];
      else target = null;
    }

    if (!target) {
      if (this.connected) {
        this.connected = false;
        this.activeIndex = null;
        this.name = '';
        this.restAxes = null;
        if (this.onStatusChange) this.onStatusChange(false, '');
      }
      return null;
    }

    if (!this.connected || this.activeIndex !== target.index) {
      this._attachPad(target);
    }
    return target;
  }

  _loadPrefs() {
    const defaults = {
      profileMode: 'auto',  // 'auto' | 'standard' | 'ps3_raw' | 'ds4_raw' | 'usb_generic'
      triggerMode: 'ps4',   // 'ps4' (L2/R2 Aim/Shoot) | 'ps3' (L1/R1 Aim/Shoot like GTA V PS3)
      axisMode: 'auto',     // 'auto' | '2_3' | '2_5' | '3_4'
      invertY: false,
      aimAssist: true,
      sensitivity: 1.0,
      deadzone: 0.2,
      customBindings: {}    // { actionKey: { type: 'btn'|'axis'|'hat', index/dir } }
    };
    try {
      const saved = JSON.parse(localStorage.getItem(PAD_PREFS_KEY)) || {};
      return { ...defaults, ...saved, customBindings: { ...(saved.customBindings || {}) } };
    } catch (_) {
      return defaults;
    }
  }

  savePrefs(partial) {
    this.prefs = { ...this.prefs, ...partial };
    try { localStorage.setItem(PAD_PREFS_KEY, JSON.stringify(this.prefs)); } catch (_) {}
    const pad = this._getPad();
    if (pad) {
      this._detectProfile(pad);
      this._detectRightStickAxes(pad);
    }
  }

  setCustomBinding(actionKey, binding) {
    const next = { ...(this.prefs.customBindings || {}) };
    // Remove identical binding from any other action so two actions NEVER collide!
    const sig = JSON.stringify(binding);
    for (const k of Object.keys(next)) {
      if (JSON.stringify(next[k]) === sig) delete next[k];
    }
    next[actionKey] = binding;
    this.savePrefs({ customBindings: next });
  }

  resetCustomBindings() {
    this.savePrefs({ customBindings: {} });
  }

  _attachPad(pad) {
    this.connected = true;
    this.activeIndex = pad.index;
    this.name = pad.id || 'PlayStation Controller';
    this.mapping = pad.mapping || '';
    this.prevButtons = pad.buttons.map((b) => !!(b && (b.pressed || b.value > 0.45)));
    this.prevActions = {};
    this._detectProfile(pad);
    this.recenter(pad);
    if (this.onStatusChange) this.onStatusChange(true, this.getFriendlyName());
  }

  _detectProfile(pad) {
    if (this.prefs.profileMode !== 'auto' && PROFILES[this.prefs.profileMode]) {
      this.activeProfileKey = this.prefs.profileMode;
      return;
    }
    const id = (pad.id || '').toLowerCase();
    if (pad.mapping === 'standard') {
      this.activeProfileKey = 'standard';
    } else if (id.includes('playstation(r)3') || id.includes('0268') || id.includes('sixaxis') || id.includes('ps3')) {
      this.activeProfileKey = 'ps3_raw';
    } else if (id.includes('05c4') || id.includes('09cc') || id.includes('0ce6') || id.includes('wireless controller') || id.includes('dualshock')) {
      this.activeProfileKey = 'ds4_raw';
    } else if (id.includes('twin') || id.includes('usb') || id.includes('generic') || id.includes('0810') || id.includes('0079')) {
      this.activeProfileKey = 'usb_generic';
    } else {
      this.activeProfileKey = 'standard';
    }
  }

  recenter(explicitPad = null) {
    const pad = explicitPad || this._getPad();
    if (!pad) return false;
    this.restAxes = Array.from(pad.axes, (v) => (Number.isFinite(v) ? v : 0));
    this._detectRightStickAxes(pad);
    return true;
  }

  _detectRightStickAxes(pad) {
    if (this.prefs.axisMode === '2_3') { this.resolvedRightAxes = [2, 3]; return; }
    if (this.prefs.axisMode === '2_5') { this.resolvedRightAxes = [2, 5]; return; }
    if (this.prefs.axisMode === '3_4') { this.resolvedRightAxes = [3, 4]; return; }

    const rest = this.restAxes || Array.from(pad.axes);
    const n = pad.axes.length;
    const isCenteredStick = (idx) => idx < n && Math.abs(rest[idx] || 0) < 0.55;

    if (pad.mapping === 'standard' && isCenteredStick(2) && isCenteredStick(3)) {
      this.resolvedRightAxes = [2, 3];
      return;
    }

    const candidates = [[2, 5], [2, 3], [3, 4], [4, 5]];
    for (const [axX, axY] of candidates) {
      if (isCenteredStick(axX) && isCenteredStick(axY)) {
        this.resolvedRightAxes = [axX, axY];
        return;
      }
    }

    const centered = [];
    for (let i = 2; i < n; i++) if (isCenteredStick(i)) centered.push(i);
    if (centered.length >= 2) this.resolvedRightAxes = [centered[0], centered[1]];
    else this.resolvedRightAxes = [isCenteredStick(2) ? 2 : -1, isCenteredStick(3) ? 3 : -1];
  }

  getFriendlyName() {
    const id = (this.name || '').toLowerCase();
    if (id.includes('dualsense') || id.includes('0ce6')) return 'ذراع سوني PS5';
    if (id.includes('0268') || id.includes('playstation(r)3') || id.includes('ps3')) return 'ذراع سوني PS3';
    if (id.includes('054c') || id.includes('dualshock') || id.includes('wireless controller') || id.includes('playstation') || id.includes('sony')) {
      return 'ذراع سوني (PlayStation)';
    }
    if (id.includes('xbox') || id.includes('xinput')) return 'ذراع Xbox / PC';
    return 'ذراع تحكم USB';
  }

  _getPad() {
    return this._syncSlotAssignment();
  }

  _readStickAxis(pad, idx) {
    if (idx < 0 || idx >= pad.axes.length) return 0;
    const raw = pad.axes[idx] || 0;
    const base = (this.restAxes && idx < this.restAxes.length) ? this.restAxes[idx] : 0;
    if (this.prefs.axisMode === 'auto' && Math.abs(base) >= 0.65) return 0;
    const delta = Math.max(-1, Math.min(1, raw - base));
    const dz = this.prefs.deadzone;
    if (Math.abs(delta) < dz) return 0;
    const norm = (Math.abs(delta) - dz) / (1 - dz);
    return Math.sign(delta) * Math.min(1, norm);
  }

  _readTriggerAxis(pad, axisIdx) {
    if (axisIdx < 0 || axisIdx >= pad.axes.length || !this.restAxes) return false;
    const base = this.restAxes[axisIdx] || 0;
    if (base < -0.65) return (pad.axes[axisIdx] || -1) > -0.2;
    if (base > 0.65) return (pad.axes[axisIdx] || 1) < 0.2;
    return false;
  }

  _readHatSwitch(pad) {
    const out = { up: false, down: false, left: false, right: false };
    if (pad.mapping === 'standard' || pad.axes.length < 10) return out;
    const h = pad.axes[9];
    if (h === undefined || h > 1.15) return out;
    if (h < -0.85 || h > 0.85) out.up = true;
    else if (h > -0.65 && h < -0.2) out.right = true;
    else if (h > -0.1 && h < 0.3) out.down = true;
    else if (h > 0.45 && h < 0.85) out.left = true;
    return out;
  }

  _isCustomPressed(pad, binding, hat) {
    if (!binding) return false;
    if (binding.type === 'btn') {
      const btn = pad.buttons[binding.index];
      return !!(btn && (btn.pressed || btn.value > 0.45));
    }
    if (binding.type === 'axis') {
      return this._readTriggerAxis(pad, binding.index);
    }
    if (binding.type === 'hat') {
      return !!hat[binding.dir];
    }
    return false;
  }

  getBindingLabel(actionKey) {
    const custom = this.prefs.customBindings?.[actionKey];
    if (custom) {
      if (custom.type === 'btn') return `زر #${custom.index} (مخصص)`;
      if (custom.type === 'axis') return `محور #${custom.index} (مخصص)`;
      if (custom.type === 'hat') return `سهم ${custom.dir} (مخصص)`;
    }
    const prof = PROFILES[this.activeProfileKey] || PROFILES.standard;
    const b = prof.buttons;
    const isPS3 = this.prefs.triggerMode === 'ps3';
    const mapIdx = {
      fire: isPS3 ? b.r1 : b.r2,
      ads: isPS3 ? b.l1 : b.l2,
      sprint: b.cross,
      jump: b.square,
      reload: b.circle,
      interact: b.triangle,
      swapWeapon: isPS3 ? b.l2 : b.l1,
      dash: isPS3 ? b.r2 : b.r1,
      crouch: b.l3,
      centerCam: b.r3,
      grenade: b.dLeft,
      flashlight: b.dRight,
      heal: b.dUp,
      shopToggle: b.start,
      timeshift: b.dDown,
      camToggle: b.select
    }[actionKey];
    if (mapIdx !== undefined && mapIdx >= 0) return `زر #${mapIdx}`;
    return 'سهم / تلقائي';
  }

  // Used by the 1-Click Custom Button Remapper & Wizard!
  captureNextInput() {
    const pad = this._getPad();
    if (!pad) return null;
    if (!this.restAxes || this.restAxes.length !== pad.axes.length) this.recenter(pad);

    // 1) Detect any freshly pressed physical button
    for (let i = 0; i < pad.buttons.length; i++) {
      const isDown = !!(pad.buttons[i] && (pad.buttons[i].pressed || pad.buttons[i].value > 0.55));
      const wasDown = !!this.prevButtons[i];
      if (isDown && !wasDown) {
        this.prevButtons = pad.buttons.map((btn) => !!(btn && (btn.pressed || btn.value > 0.45)));
        return { type: 'btn', index: i };
      }
    }

    // 2) Detect trigger axis press (on DirectInput controllers where L2/R2 are axes resting at -1)
    for (let a = 0; a < pad.axes.length; a++) {
      const base = this.restAxes[a] || 0;
      if (Math.abs(base) >= 0.65 && this._readTriggerAxis(pad, a)) {
        return { type: 'axis', index: a };
      }
    }

    // 3) Detect POV Hat direction press
    const hat = this._readHatSwitch(pad);
    for (const dir of ['up', 'down', 'left', 'right']) {
      if (hat[dir] && !this.prevHat[dir]) {
        this.prevHat = hat;
        return { type: 'hat', dir };
      }
    }

    this.prevHat = hat;
    this.prevButtons = pad.buttons.map((btn) => !!(btn && (btn.pressed || btn.value > 0.45)));
    return null;
  }

  rumble(durationMs = 90, weak = 0.35, strong = 0.6) {
    const pad = this._getPad();
    if (!pad) return;
    try {
      if (pad.vibrationActuator && pad.vibrationActuator.playEffect) {
        pad.vibrationActuator.playEffect('dual-rumble', {
          startDelay: 0,
          duration: durationMs,
          weakMagnitude: Math.min(1, weak),
          strongMagnitude: Math.min(1, strong)
        });
      }
    } catch (_) {}
  }

  getDebugInfo() {
    const pad = this._getPad();
    if (!pad) return null;
    const pressedBtns = [];
    for (let i = 0; i < pad.buttons.length; i++) {
      if (pad.buttons[i] && (pad.buttons[i].pressed || pad.buttons[i].value > 0.45)) pressedBtns.push(i);
    }
    return {
      name: this.getFriendlyName(),
      profileLabel: (PROFILES[this.activeProfileKey] || PROFILES.standard).label,
      mapping: pad.mapping || 'DirectInput',
      rightAxes: this.resolvedRightAxes,
      pressedBtns,
      axes: Array.from(pad.axes, (v) => Number(v.toFixed(2)))
    };
  }

  poll() {
    const pad = this._getPad();
    if (!pad) return null;

    if (!this.restAxes || this.restAxes.length !== pad.axes.length) {
      this.recenter(pad);
    }

    const prof = PROFILES[this.activeProfileKey] || PROFILES.standard;
    const bMap = prof.buttons;
    const hat = prof.useHat ? this._readHatSwitch(pad) : { up: false, down: false, left: false, right: false };

    const rawBtn = (idx) => idx >= 0 && !!(pad.buttons[idx] && (pad.buttons[idx].pressed || pad.buttons[idx].value > 0.42));

    const l2Raw = rawBtn(bMap.l2) || (prof.triggerAxes ? this._readTriggerAxis(pad, prof.triggerAxes.l2) : false);
    const r2Raw = rawBtn(bMap.r2) || (prof.triggerAxes ? this._readTriggerAxis(pad, prof.triggerAxes.r2) : false);
    const l1Raw = rawBtn(bMap.l1);
    const r1Raw = rawBtn(bMap.r1);
    const isPS3Trig = this.prefs.triggerMode === 'ps3';

    // Default GTA V logical states from active PlayStation profile
    const defaultHeld = {
      fire:       isPS3Trig ? r1Raw : r2Raw,
      ads:        isPS3Trig ? l1Raw : l2Raw,
      sprint:     rawBtn(bMap.cross),
      jump:       rawBtn(bMap.square),
      reload:     rawBtn(bMap.circle),
      interact:   rawBtn(bMap.triangle),
      swapWeapon: isPS3Trig ? l2Raw : l1Raw,
      dash:       isPS3Trig ? r2Raw : r1Raw,
      crouch:     rawBtn(bMap.l3),
      centerCam:  rawBtn(bMap.r3),
      grenade:    rawBtn(bMap.dLeft) || hat.left,
      flashlight: rawBtn(bMap.dRight) || hat.right,
      heal:       rawBtn(bMap.dUp) || hat.up,
      dpadDown:   rawBtn(bMap.dDown) || hat.down,
      timeshift:  rawBtn(bMap.dDown) || hat.down,
      camToggle:  rawBtn(bMap.select),
      // Shop is STRICTLY bound to Start/Options (NEVER shares L2/R2 indices!)
      shopToggle: rawBtn(bMap.start) || (this.activeProfileKey === 'standard' && rawBtn(17))
    };

    // Apply any user custom bindings cleanly on top
    const custom = this.prefs.customBindings || {};
    const held = {};
    for (const key of Object.keys(defaultHeld)) {
      if (custom[key]) {
        held[key] = this._isCustomPressed(pad, custom[key], hat);
      } else {
        held[key] = defaultHeld[key];
      }
    }

    const jp = (k) => !!held[k] && !this.prevActions[k];

    // Analog Sticks
    const moveX = this._readStickAxis(pad, 0);
    const moveY = this._readStickAxis(pad, 1);
    const [rxIdx, ryIdx] = this.resolvedRightAxes;
    const rawLookX = this._readStickAxis(pad, rxIdx);
    const rawLookY = this._readStickAxis(pad, ryIdx);

    const sens = this.prefs.sensitivity;
    const lookX = Math.sign(rawLookX) * (rawLookX * rawLookX * 0.75 + Math.abs(rawLookX) * 0.25) * sens;
    let lookY = Math.sign(rawLookY) * (rawLookY * rawLookY * 0.75 + Math.abs(rawLookY) * 0.25) * sens;
    if (this.prefs.invertY) lookY = -lookY;

    const result = {
      moveX,
      moveY,
      lookX,
      lookY,
      fire: held.fire,
      ads: held.ads,
      sprint: held.sprint,
      jump: jp('jump'),
      handbrakeHeld: held.jump,
      reload: jp('reload'),
      interact: jp('interact'),
      swapWeapon: jp('swapWeapon'),
      dash: jp('dash'),
      crouch: jp('crouch'),
      centerCam: jp('centerCam'),
      grenade: jp('grenade'),
      flashlight: jp('flashlight'),
      heal: jp('heal'),
      dpadUp: jp('heal'),
      dpadLeft: jp('grenade'),
      dpadRight: jp('flashlight'),
      dpadDown: jp('dpadDown'),
      timeshift: jp('timeshift'),
      camToggle: jp('camToggle'),
      shopToggle: jp('shopToggle'),
      startMenu: jp('shopToggle'),
      l1Tab: rawBtn(bMap.l1) && !this.prevButtons[bMap.l1],
      r1Tab: rawBtn(bMap.r1) && !this.prevButtons[bMap.r1],
      l2Held: l2Raw,
      r2Held: r2Raw,
      confirm: jp('sprint'),
      back: jp('reload'),
      psJustPressed: []
    };

    // Raw physical PlayStation button edge detection for Cheat Code sequences (independent of triggerMode/remaps!)
    const psRaw = {
      CROSS:    rawBtn(bMap.cross),
      CIRCLE:   rawBtn(bMap.circle),
      SQUARE:   rawBtn(bMap.square),
      TRIANGLE: rawBtn(bMap.triangle),
      L1:       l1Raw,
      R1:       r1Raw,
      L2:       l2Raw,
      R2:       r2Raw,
      UP:       rawBtn(bMap.dUp) || hat.up,
      DOWN:     rawBtn(bMap.dDown) || hat.down,
      LEFT:     rawBtn(bMap.dLeft) || hat.left,
      RIGHT:    rawBtn(bMap.dRight) || hat.right
    };
    for (const tok of Object.keys(psRaw)) {
      if (psRaw[tok] && !this.prevPSRaw[tok]) result.psJustPressed.push(tok);
    }
    this.prevPSRaw = psRaw;

    this.prevActions = held;
    this.prevHat = hat;
    this.prevButtons = pad.buttons.map((btn) => !!(btn && (btn.pressed || btn.value > 0.42)));
    return result;
  }
}
