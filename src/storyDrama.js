import * as THREE from 'three';
import { createContactShadowTexture } from './khartoumRealism.js';
import { STORY_DECISIONS, resolveEndingPath } from './story.js';

// ==================== V35: DEEP STORY DRAMA ENGINE ====================
// 1. Living Safe House Survivors (Uncle Mahgoub, Eng. Salem & Dr. Salma) + Warm Courtyard Campfire
//    who react to Time of Day, Haboob, Blackouts & Your Decisions, and offer real free camp aid!
// 2. Mysterious «صوت المقرن 104 FM» Broadcast Arc (6 sequential episodes + Omdurman TV Tower Twist!)
// 3. 3 Pivotal Moral/Strategic Decisions Modal (#decision-modal) leading to 3 Distinct Story Endings!

const RADIO_104_EPISODES = [
  {
    ep: 1,
    speaker: '📻 صوت المقرن 104.0 FM (تردد مجهول)',
    text: '«يا من تسمعني في شرق النيل.. لا تطفئ هذا التردد. الساعة توقفت عند 00:00، والصدع يراقب الشوارع. اجمع شتاتك قبل أن يبتلع الظلام الكباري.»'
  },
  {
    ep: 2,
    speaker: '📻 صوت المقرن 104.0 FM',
    text: '«تحذير عاجل للسائقين على شارع النيل والمنشية: إذا لوّح لك أحدهم في الظلام وقال إن سيارته تعطلت.. لا تتوقف. الأصداء بدأت تتعلم لهجتنا.»'
  },
  {
    ep: 3,
    speaker: '📻 صوت المقرن 104.0 FM',
    text: '«هل تذكر كيف توقفت البوصلات في مطار الخرطوم؟ الإشارة ليست قادمة من السماء.. بل من تحت التقاء النيلين. ابحث عن الأختام الكوشية داخل بُعد شق الزمن!»'
  },
  {
    ep: 4,
    speaker: '📻 صوت المقرن 104.0 FM',
    text: '«غريب.. تسألني من أين أبث؟ أنا هنا في الأستوديو الرئيسي.. لكن الغريب أن نافذتي تطل على نيل لا يتحرك، وساعة الحائط لم تتحرك منذ منتصف الليل.»'
  },
  {
    ep: 5,
    speaker: '📻 صوت المقرن 104.0 FM (إشارة متقطعة)',
    text: '«د. سلمى فحصت سجل البث في أم درمان للتو.. تقول إن تردد 104 FM مقطوع منذ سنوات! إذن.. كيف تسمعني الآن وأنت تقود في الخرطوم؟!»'
  },
  {
    ep: 6,
    speaker: '📻 كشف سر 104.0 FM — برج الإذاعة بأم درمان',
    text: '«الحقيقة الصادمة: المرسِل ليس في برج الإذاعة.. التردد ينبعث من داخل بوابة المقرن نفسها! الصوت الذي كان يوجهك طوال الليل هو صدى لنسختك من ليلة 00:00 سابقة حاولت إنقاذك!»'
  }
];

function addGlow(parent, tex, scale, x, y, z) {
  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  sp.scale.set(scale, scale, 1);
  sp.position.set(x, y, z);
  parent.add(sp);
  return sp;
}

export class StoryDramaManager {
  constructor(scene, physics, textures, safeHouse, audio, carRadio, isMobile, callbacks) {
    this.scene = scene;
    this.physics = physics;
    this.tex = textures;
    this.safeHouse = safeHouse;
    this.audio = audio;
    this.carRadio = carRadio;
    this.isMobile = isMobile;
    this.cb = callbacks; // { addCash, addXp, showToast, showSub, onDecisionEffect, onCampHeal, onCampAmmo, onCampJabana, onModalToggle }

    // Story State (persisted via getSaveData / loadSaveData!)
    this.decisions = {};      // { radar_signal, soba_power, mugran_fate }
    this.radio104Stage = 0;   // 0..6 episodes heard
    this.tvTowerDiscovered = false;
    this.salemInCamp = false;
    this.salmaInCamp = false;

    // Decision Modal State
    this.decisionOpen = false;
    this.activeDecision = null;
    this.focusOptIdx = 0;

    // Ambient timers
    this._radioTimer = 24;
    this._campChatterCd = 8;
    this._wasInSafeHouse = false;
    this._campAidCd = { mahgoub: 0, salem: 0, salma: 0 };

    // Build Safe House Courtyard Warm Campfire + 3 Living Survivors
    this.campGroup = new THREE.Group();
    this.campfireEmber = null;
    this.campfireGlow = null;
    this.campResidents = []; // { id, name, root, x, z, unlocked, bobPhase }
    this._buildSafeHouseCampAndSurvivors();

    // Hook CarRadio 104.0 FM pulse
    if (this.carRadio) {
      this.carRadio.onMysteryPulse = () => {
        if (this.radio104Stage < RADIO_104_EPISODES.length) {
          this.playNext104Episode(false);
        }
      };
    }
  }

  getSaveData() {
    return {
      decisions: { ...this.decisions },
      radio104Stage: this.radio104Stage,
      tvTowerDiscovered: this.tvTowerDiscovered,
      salemInCamp: this.salemInCamp,
      salmaInCamp: this.salmaInCamp
    };
  }

  loadSaveData(data) {
    if (!data) return;
    if (data.decisions && typeof data.decisions === 'object') this.decisions = { ...data.decisions };
    if (typeof data.radio104Stage === 'number') this.radio104Stage = data.radio104Stage;
    if (typeof data.tvTowerDiscovered === 'boolean') this.tvTowerDiscovered = data.tvTowerDiscovered;
    if (typeof data.salemInCamp === 'boolean') this.salemInCamp = data.salemInCamp;
    if (typeof data.salmaInCamp === 'boolean') this.salmaInCamp = data.salmaInCamp;
    this._syncCampResidentsVisibility();
  }

  resetForMode(mode, missionNum = 1) {
    if (mode === 'freeroam') {
      // In Free-Roam, all 3 Survivors are living together around your Al-Nasr courtyard fire right away!
      this.salemInCamp = true;
      this.salmaInCamp = true;
    } else if (mode === 'story') {
      this.salemInCamp = missionNum >= 4;
      this.salmaInCamp = missionNum >= 6;
    } else {
      this.salemInCamp = false;
      this.salmaInCamp = false;
    }
    this._syncCampResidentsVisibility();
  }

  markSurvivorRescued(who) {
    if (who === 'salem') this.salemInCamp = true;
    if (who === 'salma') this.salmaInCamp = true;
    this._syncCampResidentsVisibility();
  }

  _syncCampResidentsVisibility() {
    for (let i = 0; i < this.campResidents.length; i++) {
      const r = this.campResidents[i];
      if (r.id === 'camp_mahgoub') r.unlocked = true;
      else if (r.id === 'camp_salem') r.unlocked = this.salemInCamp;
      else if (r.id === 'camp_salma') r.unlocked = this.salmaInCamp;
      r.root.visible = r.unlocked;
    }
  }

  // ==================== 1. SAFE HOUSE LIVING SURVIVORS & WARM COURTYARD HEARTH ====================
  _buildSafeHouseCampAndSurvivors() {
    const ox = this.safeHouse ? this.safeHouse.ox : 234.0;
    const oz = this.safeHouse ? this.safeHouse.oz : 0.0;

    // Warm Sudanese Courtyard Hearth (Kanon Charcoal Fire + Brass Jabana + 3 Stools) at (22.2+ox, 4.8+oz) = (256.2, 4.8)
    // Carefully clear of Gate (246,10), Generator (249.6,2), Repair Bay (253,16.5) & Inner Room (x>260)!
    const fx = 22.2 + ox;
    const fz = 4.8 + oz;
    const hearth = new THREE.Group();
    hearth.position.set(fx, 0.12, fz);

    const ironMat = new THREE.MeshLambertMaterial({ color: 0x1e222b });
    const clayMat = new THREE.MeshLambertMaterial({ color: 0x8b4528 });
    const woodMat = new THREE.MeshLambertMaterial({ color: 0x5c3e26 });
    const emberMat = new THREE.MeshBasicMaterial({ color: 0xff6b1a });
    const flameMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.88 });

    const kanon = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.28, 0.42, 10), ironMat); kanon.position.y = 0.21;
    const embers = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 10), emberMat); embers.position.y = 0.41;
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.48, 7), flameMat); flame.position.y = 0.64;
    const jabana = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), clayMat); jabana.position.set(0.24, 0.50, 0.14);
    const jNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, 0.22, 6), clayMat); jNeck.position.set(0.24, 0.66, 0.14);
    hearth.add(kanon, embers, flame, jabana, jNeck);

    // 3 Low Wooden Sudanese Stools (Banbar) around the warm fire
    [[-0.95, -0.55], [0.95, -0.45], [0.15, 1.05]].forEach(([sx, sz]) => {
      const stool = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.46), woodMat);
      stool.position.set(sx, 0.18, sz);
      hearth.add(stool);
    });

    this.campfireEmber = flame;
    this.campfireGlow = addGlow(hearth, this.tex.glowGold, 4.6, 0, 0.9, 0);
    this.campGroup.add(hearth);
    this.physics.addBox(fx, fz, 1.1, 1.1);

    // Build 3 Distinct Interactive Safe House Survivors
    const skinMat = new THREE.MeshLambertMaterial({ color: 0x764723 });
    const shadMat = new THREE.MeshBasicMaterial({ map: createContactShadowTexture(), transparent: true, opacity: 0.58, depthWrite: false });

    const specs = [
      { id: 'camp_mahgoub', name: 'العم محجوب (حوش حي النصر)', x: 21.2 + ox, z: 3.1 + oz, outfit: 'jalabiya', col: 0xf1ece1, accent: 0xf5b942 },
      { id: 'camp_salem',   name: 'المهندس سالم (الصيانة والذخيرة)', x: 19.2 + ox, z: 4.8 + oz, outfit: 'casual',   col: 0x2563eb, accent: 0x38bdf8 },
      { id: 'camp_salma',   name: 'د. سلمى (الإسعاف وأبحاث 104 FM)', x: 23.4 + ox, z: 6.4 + oz, outfit: 'tobe',     col: 0x0d9488, accent: 0x4ade80 }
    ];

    specs.forEach((sp, idx) => {
      const root = new THREE.Group();
      root.position.set(sp.x, 0.12, sp.z);

      const bMat = new THREE.MeshLambertMaterial({ color: sp.col });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.27, 1.34, 8), bMat); body.position.y = 0.72;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), skinMat); head.position.y = 1.54;
      const shad = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.92), shadMat); shad.rotation.x = -Math.PI / 2; shad.position.y = 0.03;
      const beaconDot = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), new THREE.MeshBasicMaterial({ color: sp.accent }));
      beaconDot.position.y = 2.08;
      root.add(body, head, shad, beaconDot);

      if (sp.outfit === 'jalabiya') {
        const emma = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.15, 8), new THREE.MeshLambertMaterial({ color: 0xffffff }));
        emma.position.y = 1.66;
        root.add(emma);
      } else if (sp.outfit === 'tobe') {
        const wrap = new THREE.Mesh(new THREE.SphereGeometry(0.185, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.68), bMat);
        wrap.position.y = 1.56;
        root.add(wrap);
      } else {
        // Hardhat / Engineering Vest Accent for Eng. Salem
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.175, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshLambertMaterial({ color: 0xfacc15 }));
        cap.position.y = 1.60;
        root.add(cap);
      }

      this.campGroup.add(root);
      this.campResidents.push({
        ...sp,
        root,
        beaconDot,
        unlocked: sp.id === 'camp_mahgoub',
        bobPhase: idx * 1.7
      });
    });

    this.scene.add(this.campGroup);
    this._syncCampResidentsVisibility();
  }

  findNearbyCampResident(pos) {
    let best = null;
    let bestD = 3.2;
    for (let i = 0; i < this.campResidents.length; i++) {
      const r = this.campResidents[i];
      if (!r.unlocked || !r.root.visible) continue;
      const d = Math.hypot(pos.x - r.x, pos.z - r.z);
      if (d < bestD) {
        bestD = d;
        let lbl = `التحدث مع ${r.name}`;
        if (r.id === 'camp_salma') lbl = 'د. سلمى — علاج مجاني وأسرار إذاعة 104 FM';
        else if (r.id === 'camp_salem') lbl = 'المهندس سالم — إصلاح الدرع وذخيرة مجانية';
        else if (r.id === 'camp_mahgoub') lbl = 'العم محجوب — جبنة الحوش وأخبار الخرطوم';
        best = { resident: r, label: lbl };
      }
    }
    return best;
  }

  interactWithResident(resident, isNight, weatherMode) {
    if (!resident) return;
    this.audio.play('radio_beep', { volume: 0.45 });

    if (resident.id === 'camp_salma') {
      const ready = this._campAidCd.salma <= 0;
      if (ready) {
        this._campAidCd.salma = 45;
        this.cb.onCampHeal?.();
      }
      const line = this.tvTowerDiscovered
        ? 'د. سلمى: تأكّدت من أجهزة المختبر.. إشارة 104 FM فعلاً تنبعث من صدع المقرن نفسه! الأختام الكوشية الخمسة في بُعد شق الزمن [T] هي مفتاح النهاية السرية.'
        : (this.decisions.radar_signal === 'civilians'
          ? 'د. سلمى: قرارك بإنذار الأحياء أنقذ عشرات الأسر الليلة! عالجت جروحك وجهزت لك إسعافاً.. راقب تردد 104 FM في سيارتك، فيه سر كبير.'
          : (isNight
            ? 'د. سلمى: الليل ثقيل الليلة.. عالجت جروحك بالكامل. لو ذهبت لبرج الإذاعة بالمهندسين ستكشف حقيقة تردد 104 FM!'
            : 'د. سلمى: أهلاً بعودتك للحوش! صحتك الآن 100%. تفقّد إذاعة «صوت المقرن 104 FM» في الراديو وأنت تقود في الشوارع.'));
      this.cb.showSub?.('د. سلمى — حوش حي النصر', line, 6200, false);
    } else if (resident.id === 'camp_salem') {
      const ready = this._campAidCd.salem <= 0;
      if (ready) {
        this._campAidCd.salem = 50;
        this.cb.onCampAmmo?.();
      }
      const line = this.decisions.soba_power === 'homes'
        ? 'المهندس سالم: تحويلك لكهرباء سوبا نحو حي النصر والمستشفى خفّض القطوعات بشكل كبير! رمّمت درعك وعبّأت لك ذخيرة إضافية.'
        : (this.decisions.soba_power === 'rift'
          ? 'المهندس سالم: طاقة سوبا كلها متجهة الآن لبوابة المقرن.. شق الزمن عندك صار أقوى بكثير! خُذ هذه الذخيرة والدرع.'
          : (weatherMode === 'haboob'
            ? 'المهندس سالم: عاصفة الهبوب شديدة برّة.. استرح في الحوش شوية. رمّمت درعك وجهزت لك طلقات إضافية!'
            : 'المهندس سالم: حبابك يا بطل! رمّمت درعك ووضعت لك ذخيرة إضافية في جعبتك. جرب منظور القيادة الداخلي [P] في البوكس والـ GT!'));
      this.cb.showSub?.('المهندس سالم — ورشة الحوش', line, 6000, false);
    } else {
      const ready = this._campAidCd.mahgoub <= 0;
      if (ready) {
        this._campAidCd.mahgoub = 45;
        this.cb.onCampJabana?.();
      }
      const news = isNight
        ? 'العم محجوب: اشرب فنجان الجبنة دا يشد حيلك! الناس بتحكي الليلة عن «حافلة هايس شبحية» ماشة بدون سائق في كبري المنشية، ومقلّدين بينادوا الناس في الظلام!'
        : (this.salemInCamp && this.salmaInCamp
          ? 'العم محجوب: الحوش نوّر بوجود سالم ود. سلمى! اشرب جبنتك.. أخبار وسط الخرطوم تقول إن السوق العربي ومول الواحة مفتوحين ومستقرين نهاراً.'
          : 'العم محجوب: حبابك يا ولدي في بيتك بحي النصر مربع 26! الجبنة جاهزة على الكانون.. لما تنقذ سالم ود. سلمى حيسكنوا معانا هنا في الحوش ويساعدوك كل يوم.');
      this.cb.showSub?.('العم محجوب — كانون الحوش', news, 6200, false);
    }
  }

  // ==================== 2. MYSTERIOUS «صوت المقرن 104 FM» EPISODE BROADCASTER ====================
  playNext104Episode(forceFinal = false) {
    if (this.radio104Stage >= RADIO_104_EPISODES.length) return false;
    const idx = forceFinal ? (RADIO_104_EPISODES.length - 1) : this.radio104Stage;
    const ep = RADIO_104_EPISODES[idx];
    this.radio104Stage = Math.max(this.radio104Stage + 1, idx + 1);

    this.audio.play('radio_beep', { volume: 0.6 });
    this.cb.showSub?.(ep.speaker, ep.text, 7200, true);
    if (this.radio104Stage >= RADIO_104_EPISODES.length) {
      this.tvTowerDiscovered = true;
      this.cb.addCash?.(350, 'كشفت سر إذاعة «صوت المقرن 104 FM»!');
      this.cb.addXp?.(240);
    }
    return true;
  }

  // ==================== 3. 3 PIVOTAL MORAL/STRATEGIC DECISIONS MODAL ====================
  openDecisionModal(decisionId) {
    const def = STORY_DECISIONS[decisionId];
    if (!def || this.decisions[decisionId]) return false;

    this.activeDecision = def;
    this.decisionOpen = true;
    this.focusOptIdx = 0;

    const modal = document.getElementById('decision-modal');
    if (!modal) return false;
    document.getElementById('dec-badge').textContent = def.badge;
    document.getElementById('dec-title').textContent = def.title;
    document.getElementById('dec-desc').textContent = def.desc;

    this._renderDecisionOptions();
    modal.style.display = 'flex';
    this.audio.play('radio_beep', { volume: 0.7 });
    this.cb.onModalToggle?.(true);
    return true;
  }

  _renderDecisionOptions() {
    const list = document.getElementById('dec-options');
    if (!list || !this.activeDecision) return;
    list.innerHTML = '';
    this.activeDecision.options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dec-opt-btn' + (idx === this.focusOptIdx ? ' pad-focus' : '');
      btn.innerHTML = `<div class="dec-opt-title">${idx + 1}. ${opt.label}</div><div class="dec-opt-eff">${opt.effect}</div>`;
      btn.onclick = () => this.chooseDecisionOption(opt.key);
      list.appendChild(btn);
    });
  }

  handleGamepadInDecision(pad) {
    if (!this.decisionOpen || !this.activeDecision || !pad) return;
    const n = this.activeDecision.options.length;
    if (pad.dpadDown || pad.dpadRight) {
      this.focusOptIdx = (this.focusOptIdx + 1) % n;
      this.audio.playClick();
      this._renderDecisionOptions();
    } else if (pad.dpadUp || pad.dpadLeft) {
      this.focusOptIdx = (this.focusOptIdx + n - 1) % n;
      this.audio.playClick();
      this._renderDecisionOptions();
    } else if (pad.confirm) {
      const chosen = this.activeDecision.options[this.focusOptIdx];
      if (chosen) this.chooseDecisionOption(chosen.key);
    }
  }

  chooseDecisionOption(optionKey) {
    if (!this.activeDecision) return;
    const def = this.activeDecision;
    const opt = def.options.find((o) => o.key === optionKey);
    if (!opt) return;

    this.decisions[def.id] = opt.key;
    this.decisionOpen = false;
    this.activeDecision = null;
    const modal = document.getElementById('decision-modal');
    if (modal) modal.style.display = 'none';

    this.audio.play('mission_complete', { volume: 0.85 });
    this.cb.onDecisionEffect?.(def.id, opt);
    this.cb.onModalToggle?.(false);
    this.cb.showToast?.(`تم تسجيل قرارك: ${opt.label}`, '#fde047');
  }

  getEndingSummaryText(sigilsCollected = 0) {
    const path = resolveEndingPath(this.decisions, sigilsCollected);
    if (path === 'kush_secret') return 'المسار النشط: النهاية الكوشية السرية (3/3)';
    if (path === 'sacrifice') return 'المسار النشط: نهاية التضحية البطولية (2/3)';
    return 'المسار النشط: نهاية الفجر الحقيقي (1/3)';
  }

  // ==================== 4. FRAME UPDATE (ANIMATIONS, AMBIENT CAMP BANTER & 104 FM INTERCEPTS) ====================
  update(dt, elapsed, focusPos, { isNight, weatherMode, activeVehicle, horrorAtmo }) {
    // Decrement camp aid cooldowns
    if (this._campAidCd.mahgoub > 0) this._campAidCd.mahgoub -= dt;
    if (this._campAidCd.salem > 0) this._campAidCd.salem -= dt;
    if (this._campAidCd.salma > 0) this._campAidCd.salma -= dt;
    if (this._campChatterCd > 0) this._campChatterCd -= dt;

    // 1. Animate Safe House Courtyard Campfire & Survivors (only when within 95m for mobile 60 FPS!)
    const shPos = this.safeHouse.getCourtyardPos();
    const dHome = Math.hypot(focusPos.x - shPos.x, focusPos.z - shPos.z);
    const nearCamp = dHome < 95;
    this.campGroup.visible = nearCamp;

    if (nearCamp) {
      if (this.campfireEmber) {
        const sc = 0.88 + Math.sin(elapsed * 11.5) * 0.16;
        this.campfireEmber.scale.set(1, sc, 1);
      }
      if (this.campfireGlow) {
        this.campfireGlow.scale.setScalar((isNight ? 5.2 : 3.2) + Math.sin(elapsed * 9.2) * 0.45);
      }

      for (let i = 0; i < this.campResidents.length; i++) {
        const r = this.campResidents[i];
        if (!r.unlocked) continue;
        r.root.position.y = 0.12 + Math.sin(elapsed * 2.2 + r.bobPhase) * 0.025;
        if (r.beaconDot) r.beaconDot.rotation.y = elapsed * 2.4;
        // Turn gently to face player when player walks inside the courtyard!
        if (dHome < 16) {
          r.root.rotation.y = Math.atan2(focusPos.x - r.x, focusPos.z - r.z);
        }
      }

      // Ambient Safe House Living Banter when walking home!
      const insideYard = this.safeHouse.isInsideSafeZone(focusPos.x, focusPos.z);
      if (insideYard && !this._wasInSafeHouse && this._campChatterCd <= 0) {
        this._campChatterCd = 55;
        if (this.salemInCamp && this.salmaInCamp) {
          this.cb.showSub?.(
            'حوش حي النصر مربع 26',
            isNight
              ? 'العم محجوب: «اقفل البوابة يا ولدي وتعال جنب الكانون.. سالم ود. سلمى منتظرينك!»'
              : 'د. سلمى: «أهلاً بعودتك! تقدر تتكلم معي أو مع سالم في الحوش للعلاج المجاني والذخيرة.»',
            4800,
            false
          );
        } else {
          this.cb.showSub?.('العم محجوب — حوش المنزل', '«الجبنة على الكانون يا بطل! تعال قرب مني لو داير أخبار الخرطوم.»', 4400, false);
        }
      }
      this._wasInSafeHouse = insideYard;
    }

    // 2. Auto-discover 104 FM Twist when visiting Omdurman Radio & TV Tower (-334, -48)!
    if (!this.tvTowerDiscovered && Math.hypot(focusPos.x - (-334), focusPos.z - (-48)) < 36) {
      this.tvTowerDiscovered = true;
      this.playNext104Episode(true);
    }

    // 3. Organic Nighttime 104 FM Radio Intercepts while driving or exploring!
    if (isNight && this.radio104Stage < 5 && !this.decisionOpen) {
      this._radioTimer -= dt * (activeVehicle ? 1.4 : 0.75);
      if (this._radioTimer <= 0) {
        this._radioTimer = 75 + Math.random() * 35;
        this.playNext104Episode(false);
      }
    }

    // 4. Soba Power 'homes' decision noticeably stabilizes the city grid (extends blackout cooldown!)
    if (this.decisions.soba_power === 'homes' && horrorAtmo && horrorAtmo.blackout && !horrorAtmo.blackout.active) {
      if (horrorAtmo.blackout.cooldown < 180) horrorAtmo.blackout.cooldown = 210;
    }
  }
}
