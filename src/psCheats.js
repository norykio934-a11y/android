// ==================== V37: PLAYSTATION CONTROLLER CHEAT CODES (PS3 / PS4 / PS5 / USB) ====================
// Authentic GTA-style live PlayStation button combo listener + Start Menu PlayStation Cheats Tab!

const TOKEN_META = {
  CROSS:    { label: '✕',  cls: 'ps-x' },
  CIRCLE:   { label: '○',  cls: 'ps-o' },
  SQUARE:   { label: '□',  cls: 'ps-sq' },
  TRIANGLE: { label: '△',  cls: 'ps-tr' },
  L1:       { label: 'L1', cls: 'ps-sh' },
  R1:       { label: 'R1', cls: 'ps-sh' },
  L2:       { label: 'L2', cls: 'ps-sh' },
  R2:       { label: 'R2', cls: 'ps-sh' },
  UP:       { label: '↑',  cls: 'ps-dir' },
  DOWN:     { label: '↓',  cls: 'ps-dir' },
  LEFT:     { label: '←',  cls: 'ps-dir' },
  RIGHT:    { label: '→',  cls: 'ps-dir' }
};

export const PS_CHEAT_LIST = [
  {
    id: 'full_vital',
    title: 'صحة ودرع 100% + 2500 CP',
    desc: 'تعبئة الصحة والدرع بالكامل وإصلاح سيارتك وإضافة +2500 CP فوراً.',
    toggle: false,
    combo: ['CIRCLE', 'L1', 'TRIANGLE', 'R2', 'CROSS', 'SQUARE']
  },
  {
    id: 'god_mode',
    title: 'عدم الموت (God Mode)',
    desc: 'مناعة كاملة ضد ضربات الوحوش والزعماء والانفجارات.',
    toggle: true,
    combo: ['RIGHT', 'CROSS', 'RIGHT', 'LEFT', 'RIGHT', 'R1']
  },
  {
    id: 'full_arsenal',
    title: 'كل الأسلحة + الذهبي + ذخيرة لا نهائية',
    desc: 'يفتح جميع الأسلحة الـ 5 بطلاء كوش الذهبي مع ذخيرة وقنابل لا تنفد.',
    toggle: true,
    combo: ['TRIANGLE', 'R2', 'LEFT', 'L1', 'CROSS', 'RIGHT', 'TRIANGLE']
  },
  {
    id: 'explosive_ammo',
    title: 'طلقات متفجرة (Explosive Bullets)',
    desc: 'كل طلقة تطلقها تُحدث انفجاراً نارياً يدمّر الوحوش حول نقطة الإصابة.',
    toggle: true,
    combo: ['RIGHT', 'SQUARE', 'CROSS', 'LEFT', 'R1', 'R2']
  },
  {
    id: 'inf_timeshift',
    title: 'طاقة شق الزمن لا نهائية',
    desc: 'تبقى طاقة بُعد كوش الذهبي [↓] ممتلئة 100% دائماً دون نفاد.',
    toggle: true,
    combo: ['DOWN', 'LEFT', 'CROSS', 'UP', 'R1', 'L1']
  },
  {
    id: 'spawn_gt',
    title: 'إنزال سيارة سباق GT تيربو أمامك',
    desc: 'تُنزل أمامك فوراً سيارة GT خارقة مهيأة بأعلى سرعة وتسارع.',
    toggle: false,
    combo: ['R1', 'CIRCLE', 'R2', 'RIGHT', 'L1', 'L2']
  },
  {
    id: 'spawn_cruiser',
    title: 'إنزال لاندكروزر V8 مدرّع أمامك',
    desc: 'تُنزل أمامك فوراً لاندكروزر V8 مضاعف القوة والسرعة.',
    toggle: false,
    combo: ['CIRCLE', 'CIRCLE', 'L1', 'CIRCLE', 'CIRCLE', 'R1']
  },
  {
    id: 'spawn_box_raksha',
    title: 'إنزال بوكس تيربو / ركشة صاروخية',
    desc: 'يتناوب بين إنزال بوكس هايلوكس 4x4 مصفّح وركشة تيربو صاروخية أمامك.',
    toggle: false,
    combo: ['R2', 'L1', 'CIRCLE', 'RIGHT', 'L1', 'R1']
  },
  {
    id: 'super_jump_run',
    title: 'قفز خارق وسرعة جري مضاعفة',
    desc: 'قفز عالي جداً فوق الشوارع والمباني وسرعة ركض مضاعفة.',
    toggle: true,
    combo: ['LEFT', 'LEFT', 'TRIANGLE', 'TRIANGLE', 'RIGHT', 'RIGHT']
  },
  {
    id: 'moon_gravity',
    title: 'جاذبية القمر (Moon Gravity)',
    desc: 'جاذبية خفيفة سينمائية تجعل القفزات عالية وبطيئة في الهواء.',
    toggle: true,
    combo: ['LEFT', 'LEFT', 'L1', 'R1', 'L1', 'RIGHT']
  },
  {
    id: 'cycle_weather',
    title: 'تغيير الطقس / انقطاع كهرباء 00:00',
    desc: 'يبدّل فوراً بين: سماء صافية ← عاصفة هبوب ← برق ورعد ← انقطاع 00:00.',
    toggle: false,
    combo: ['R2', 'CROSS', 'L1', 'L1', 'L2', 'L2', 'SQUARE']
  },
  {
    id: 'clear_city_open',
    title: 'تصفير المطاردة + فتح كامل الخرطوم',
    desc: 'يمسح نجوم المطاردة والوحوش القريبة ويفتح جميع الـ 35 حياً والـ 8 كباري.',
    toggle: false,
    combo: ['R1', 'R1', 'CIRCLE', 'R2', 'RIGHT', 'LEFT']
  }
];

function renderComboBadgesHtml(combo) {
  return combo.map((tok) => {
    const m = TOKEN_META[tok] || { label: tok, cls: 'ps-sh' };
    return `<span class="ps-key ${m.cls}">${m.label}</span>`;
  }).join('<span class="ps-sep">›</span>');
}

export class PlayStationCheatManager {
  constructor(gamepad, audio, callbacks) {
    this.gamepad = gamepad;
    this.audio = audio;
    this.cb = callbacks; // { onExecute(id, activeState), showToast }

    this.buffer = [];
    this.lastPressMs = 0;
    this.usedAny = false;
    this.focusIdx = 0;
    this._weatherStep = 0;
    this._boxToggle = false;

    this.flags = {
      godMode: false,
      infAmmo: false,
      explosiveAmmo: false,
      infTimeShift: false,
      superJumpRun: false,
      moonGravity: false
    };
  }

  isActive(id) {
    if (id === 'god_mode') return this.flags.godMode;
    if (id === 'full_arsenal') return this.flags.infAmmo;
    if (id === 'explosive_ammo') return this.flags.explosiveAmmo;
    if (id === 'inf_timeshift') return this.flags.infTimeShift;
    if (id === 'super_jump_run') return this.flags.superJumpRun;
    if (id === 'moon_gravity') return this.flags.moonGravity;
    return false;
  }

  // Feed raw PlayStation physical button edges every gameplay frame!
  feedGamepad(pad) {
    if (!pad || !pad.psJustPressed || pad.psJustPressed.length === 0) return;
    const now = performance.now();
    if (now - this.lastPressMs > 3600) {
      this.buffer.length = 0;
    }
    this.lastPressMs = now;

    for (let i = 0; i < pad.psJustPressed.length; i++) {
      this.buffer.push(pad.psJustPressed[i]);
      if (this.buffer.length > 12) this.buffer.shift();
      if (this._checkCombos()) {
        this.buffer.length = 0;
        break;
      }
    }
  }

  _checkCombos() {
    const len = this.buffer.length;
    for (let i = 0; i < PS_CHEAT_LIST.length; i++) {
      const ch = PS_CHEAT_LIST[i];
      const cLen = ch.combo.length;
      if (len < cLen) continue;
      let match = true;
      for (let k = 0; k < cLen; k++) {
        if (this.buffer[len - cLen + k] !== ch.combo[k]) {
          match = false;
          break;
        }
      }
      if (match) {
        this.activate(ch.id, true);
        return true;
      }
    }
    return false;
  }

  activate(id, fromLiveCombo = false) {
    const def = PS_CHEAT_LIST.find((c) => c.id === id);
    if (!def) return;

    this.usedAny = true;
    let nextState = true;

    if (id === 'god_mode') { this.flags.godMode = !this.flags.godMode; nextState = this.flags.godMode; }
    else if (id === 'full_arsenal') { this.flags.infAmmo = !this.flags.infAmmo; nextState = this.flags.infAmmo; }
    else if (id === 'explosive_ammo') { this.flags.explosiveAmmo = !this.flags.explosiveAmmo; nextState = this.flags.explosiveAmmo; }
    else if (id === 'inf_timeshift') { this.flags.infTimeShift = !this.flags.infTimeShift; nextState = this.flags.infTimeShift; }
    else if (id === 'super_jump_run') { this.flags.superJumpRun = !this.flags.superJumpRun; nextState = this.flags.superJumpRun; }
    else if (id === 'moon_gravity') { this.flags.moonGravity = !this.flags.moonGravity; nextState = this.flags.moonGravity; }

    this.gamepad?.rumble?.(220, 0.55, 0.85);
    this.audio?.play?.(nextState ? 'perk_drink' : 'radio_beep', { volume: 0.85 });

    const extra = {};
    if (id === 'cycle_weather') {
      extra.weatherIdx = this._weatherStep % 4;
      this._weatherStep++;
    } else if (id === 'spawn_box_raksha') {
      extra.kind = this._boxToggle ? 'raksha' : 'hilux';
      this._boxToggle = !this._boxToggle;
    }

    const customMsg = this.cb.onExecute?.(id, nextState, extra);
    const statusTxt = def.toggle ? (nextState ? 'مفعّلة ✓' : 'متوقفة') : 'تم التنفيذ ✓';
    const prefix = fromLiveCombo ? '🎮 شفرة اليد: ' : '🎮 الشفرة: ';
    this.cb.showToast?.(customMsg || `${prefix}${def.title} (${statusTxt})`, nextState ? '#fde047' : '#cbd5e1');
  }

  renderCheatsTab(gridId = 'ps-cheats-grid', statusId = 'ps-cheats-status') {
    const grid = document.getElementById(gridId);
    const stat = document.getElementById(statusId);
    if (stat) {
      stat.textContent = this.usedAny
        ? '⚠ تم استخدام شفرات في هذه الجلسة (تم إيقاف تسجيل النقاط في لوحة الأبطال مؤقتاً) — استخدم الأسهم + ✕ أو أدخل التتابع مباشرة أثناء اللعب!'
        : 'أدخل أي تتابع بأزرار يد البليستيشن (PS3/PS4/PS5) مباشرة أثناء اللعب — أو فعّل أي شفرة هنا بالأسهم + ✕!';
    }
    if (!grid) return;
    grid.innerHTML = '';

    PS_CHEAT_LIST.forEach((ch, idx) => {
      const on = ch.toggle && this.isActive(ch.id);
      const card = document.createElement('div');
      card.className = 'cheat-card' + (on ? ' cheat-on' : '') + (idx === this.focusIdx ? ' pad-focus' : '');

      const head = document.createElement('div');
      head.className = 'cheat-head';
      head.innerHTML = `<span class="cheat-title">${ch.title}</span><span class="cheat-badge ${on ? 'on' : ''}">${ch.toggle ? (on ? 'مفعّلة ✓' : 'إيقاف') : 'فوري'}</span>`;

      const comboRow = document.createElement('div');
      comboRow.className = 'ps-combo-row';
      comboRow.dir = 'ltr';
      comboRow.innerHTML = renderComboBadgesHtml(ch.combo);

      const desc = document.createElement('div');
      desc.className = 'cheat-desc';
      desc.textContent = ch.desc;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 's-buy' + (on ? ' equip' : '');
      btn.textContent = ch.toggle ? (on ? 'إيقاف الشفرة [✕]' : 'تفعيل الشفرة [✕]') : 'تنفيذ الشفرة الآن [✕]';
      btn.onclick = () => {
        this.focusIdx = idx;
        this.activate(ch.id, false);
        this.renderCheatsTab(gridId, statusId);
      };

      card.append(head, comboRow, desc, btn);
      grid.appendChild(card);
    });
  }

  handleMenuGamepad(pad) {
    if (!pad) return;
    const n = PS_CHEAT_LIST.length;
    if (pad.dpadRight || pad.dpadDown) {
      this.focusIdx = (this.focusIdx + 1) % n;
      this.audio?.playClick?.();
      this.renderCheatsTab();
    } else if (pad.dpadLeft || pad.dpadUp) {
      this.focusIdx = (this.focusIdx + n - 1) % n;
      this.audio?.playClick?.();
      this.renderCheatsTab();
    } else if (pad.confirm) {
      const ch = PS_CHEAT_LIST[this.focusIdx];
      if (ch) {
        this.activate(ch.id, false);
        this.renderCheatsTab();
      }
    }
  }
}
