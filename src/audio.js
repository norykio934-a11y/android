// Studio WebAudio Engine V24: Multi-Layer 5-Speed Realistic Car Engines (V8/Diesel/Turbo GT/2-Stroke Raksha),
// Dynamic Tire Drift Screech, High-Speed Wind Rush, Car Ignition/Door Thud, Master Compressor & Punchy Weapons!

const SOUND_FILES = {
  akm: '/audio/akm.wav',
  shotgun: '/audio/shotgun.wav',
  sniper: '/audio/sniper.wav',
  reload: '/audio/reload.wav',
  explosion: '/audio/explosion.wav',
  growl: '/audio/growl.wav',
  boss_roar: '/audio/boss_roar.wav',
  hit: '/audio/hit.wav',
  headshot: '/audio/headshot.wav',
  cash: '/audio/cash.wav',
  step: '/audio/step.wav',
  hurt: '/audio/hurt.wav',
  dash: '/audio/dash.wav',
  ambient: '/audio/ambient.wav',
  engine: '/audio/engine.wav',
  horn: '/audio/horn.wav',
  crash: '/audio/crash.wav',
  thunder: '/audio/thunder.wav',
  haboob: '/audio/haboob.wav',
  timeshift: '/audio/timeshift.wav',
  perk_drink: '/audio/perk_drink.wav',
  siren: '/audio/siren.wav',
  radio_beep: '/audio/radio_beep.wav',
  wave_horn: '/audio/wave_horn.wav',
  gate_metal: '/audio/gate_metal.wav',
  sleep_chime: '/audio/sleep_chime.wav',
  mission_complete: '/audio/mission_complete.wav',
  citizen_panic: '/audio/citizen_panic.wav'
};

function makeDistortionCurve(amount = 28) {
  const n = 256;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
  }
  return curve;
}

export class AudioManager {
  constructor(isMobile = false) {
    this.isMobile = !!isMobile;
    this._loadingKeys = new Set();
    this.ctx = null;
    this.buffers = new Map();
    this.master = null;
    this.compressor = null;
    this.noiseBuffer = null;

    this.ambientSrc = null;
    this.engineSrc = null;
    this.engineGain = null;
    this.haboobSrc = null;
    this.haboobGain = null;
    this.rainGain = null;
    this.rainFilter = null;

    // Multi-Layer Realistic Vehicle Synth Nodes
    this.vSynth = null;
    this.prevGear = 1;
    this.prevThrottle = 0;
    this.lastBovTime = 0;

    this.loadingPromise = null;
    this.lastStepTime = 0;

    // V32 Start Screen Psychological Horror Soundtrack State
    this.menuMusic = null;
    this.menuMusicMuted = false;

    // V34 Proximity Radio Static Loop
    this.staticGain = null;
    this.staticBp = null;
  }

  async init() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 5;
      this.compressor.attack.value = 0.004;
      this.compressor.release.value = 0.16;

      this.master = this.ctx.createGain();
      this.master.gain.value = 0.9;
      this.master.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);

      this._createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      try { await this.ctx.resume(); } catch (_) {}
    }
    if (!this.loadingPromise) {
      this.loadingPromise = this._preloadAll();
    }
    if (this.isMobile) {
      this._startLoops();
      return;
    }
    await this.loadingPromise;
    this._startLoops();
  }

  _createNoiseBuffer() {
    if (!this.ctx || this.noiseBuffer) return;
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buf;
  }

  async _loadOne(key) {
    const url = SOUND_FILES[key];
    if (!url || !this.ctx || this.buffers.has(key) || this._loadingKeys.has(key)) return;
    this._loadingKeys.add(key);
    try {
      const resp = await fetch(url);
      if (!resp.ok) return;
      const arr = await resp.arrayBuffer();
      const buf = await this.ctx.decodeAudioData(arr);
      this.buffers.set(key, buf);
    } catch (_) {}
  }

  async _preloadAll() {
    if (this.isMobile) {
      const coreKeys = ['akm', 'hit', 'step', 'horn', 'radio_beep', 'hurt', 'cash'];
      for (const k of coreKeys) {
        await this._loadOne(k);
        await new Promise((r) => setTimeout(r, 90));
      }
      return;
    }
    await Promise.all(Object.keys(SOUND_FILES).map((k) => this._loadOne(k)));
  }

  _startLoops() {
    if (!this.ctx) return;

    // Night Ambience
    if (!this.ambientSrc && this.buffers.has('ambient')) {
      try {
        const src = this.ctx.createBufferSource();
        src.buffer = this.buffers.get('ambient');
        src.loop = true;
        const g = this.ctx.createGain();
        g.gain.value = 0.24;
        src.connect(g);
        g.connect(this.master);
        src.start(0);
        this.ambientSrc = src;
      } catch (_) {}
    }

    // WAV Engine Layer (subtle realistic mechanical texture blended with synthesized multi-cylinder exhaust!)
    if (!this.engineSrc && this.buffers.has('engine')) {
      try {
        const src = this.ctx.createBufferSource();
        src.buffer = this.buffers.get('engine');
        src.loop = true;
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 950;
        const g = this.ctx.createGain();
        g.gain.value = 0.0001;
        src.connect(lp);
        lp.connect(g);
        g.connect(this.master);
        src.start(0);
        this.engineSrc = src;
        this.engineGain = g;
      } catch (_) {}
    }

    // Multi-Cylinder Realistic Vehicle Exhaust, Turbo Whine, Tire Screech & Wind Rush Synth!
    if (!this.vSynth && this.noiseBuffer) {
      try {
        const ctx = this.ctx;

        // 1) Engine Exhaust Bus: Sub + Main Cylinder Saw + Harmonic Growl -> Soft Saturation -> Dynamic Lowpass
        const engOut = ctx.createGain();
        engOut.gain.value = 0.0001;

        const engFilter = ctx.createBiquadFilter();
        engFilter.type = 'lowpass';
        engFilter.frequency.value = 260;
        engFilter.Q.value = 2.4;

        const shaper = ctx.createWaveShaper();
        shaper.curve = makeDistortionCurve(24);
        shaper.oversample = '2x';

        const oscSub = ctx.createOscillator();
        oscSub.type = 'triangle';
        oscSub.frequency.value = 42;
        const subGain = ctx.createGain();
        subGain.gain.value = 0.55;

        const oscMain = ctx.createOscillator();
        oscMain.type = 'sawtooth';
        oscMain.frequency.value = 84;
        const mainGain = ctx.createGain();
        mainGain.gain.value = 0.34;

        const oscHarm = ctx.createOscillator();
        oscHarm.type = 'sawtooth';
        oscHarm.frequency.value = 126;
        const harmGain = ctx.createGain();
        harmGain.gain.value = 0.16;

        // Turbocharger Whine Oscillator (for GT & Turbo Hilux)
        const oscTurbo = ctx.createOscillator();
        oscTurbo.type = 'sine';
        oscTurbo.frequency.value = 1400;
        const turboGain = ctx.createGain();
        turboGain.gain.value = 0.0001;

        oscSub.connect(subGain); subGain.connect(shaper);
        oscMain.connect(mainGain); mainGain.connect(shaper);
        oscHarm.connect(harmGain); harmGain.connect(shaper);
        shaper.connect(engFilter);
        engFilter.connect(engOut);
        engOut.connect(this.master);

        oscTurbo.connect(turboGain);
        turboGain.connect(this.master);

        oscSub.start(0);
        oscMain.start(0);
        oscHarm.start(0);
        oscTurbo.start(0);

        // 2) Tire Screech / Drift Squeal Loop (Bandpass Resonant Noise!)
        const screechSrc = ctx.createBufferSource();
        screechSrc.buffer = this.noiseBuffer;
        screechSrc.loop = true;
        const screechBp = ctx.createBiquadFilter();
        screechBp.type = 'bandpass';
        screechBp.frequency.value = 1350;
        screechBp.Q.value = 7.5;
        const screechGain = ctx.createGain();
        screechGain.gain.value = 0.0001;
        screechSrc.connect(screechBp);
        screechBp.connect(screechGain);
        screechGain.connect(this.master);
        screechSrc.start(0);

        // 3) High-Speed Wind Rush Loop
        const windSrc = ctx.createBufferSource();
        windSrc.buffer = this.noiseBuffer;
        windSrc.loop = true;
        const windLp = ctx.createBiquadFilter();
        windLp.type = 'bandpass';
        windLp.frequency.value = 320;
        windLp.Q.value = 0.9;
        const windGain = ctx.createGain();
        windGain.gain.value = 0.0001;
        windSrc.connect(windLp);
        windLp.connect(windGain);
        windGain.connect(this.master);
        windSrc.start(0);

        this.vSynth = {
          oscSub, oscMain, oscHarm, oscTurbo,
          engFilter, engOut, turboGain,
          screechBp, screechGain, windLp, windGain
        };
      } catch (_) {}
    }

    // V34 Silent-Hill Style Proximity Radio Static Loop (muted until a monster/mimic is within 36m!)
    if (!this.staticGain && this.noiseBuffer) {
      try {
        const sSrc = this.ctx.createBufferSource();
        sSrc.buffer = this.noiseBuffer;
        sSrc.loop = true;
        const sBp = this.ctx.createBiquadFilter();
        sBp.type = 'bandpass';
        sBp.frequency.value = 1850;
        sBp.Q.value = 2.8;
        const sGain = this.ctx.createGain();
        sGain.gain.value = 0.0001;
        sSrc.connect(sBp);
        sBp.connect(sGain);
        sGain.connect(this.master);
        sSrc.start(0);
        this.staticBp = sBp;
        this.staticGain = sGain;
      } catch (_) {}
    }

    // Haboob Dust Storm Roar Loop
    if (!this.haboobSrc && this.buffers.has('haboob')) {
      try {
        const src = this.ctx.createBufferSource();
        src.buffer = this.buffers.get('haboob');
        src.loop = true;
        const g = this.ctx.createGain();
        g.gain.value = 0.0001;
        src.connect(g);
        g.connect(this.master);
        src.start(0);
        this.haboobSrc = src;
        this.haboobGain = g;
      } catch (_) {}
    }

    // Procedural Filtered Rain Patter Loop (zero extra WAV download, silky rain ambience!)
    if (!this.rainGain && this.ctx) {
      try {
        const sr = this.ctx.sampleRate;
        const len = sr * 2;
        const nBuf = this.ctx.createBuffer(1, len, sr);
        const ch = nBuf.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          b0 = 0.997 * b0 + w * 0.029;
          b1 = 0.985 * b1 + w * 0.032;
          b2 = 0.950 * b2 + w * 0.048;
          ch[i] = (b0 + b1 + b2 + w * 0.18) * 0.55;
        }
        const rSrc = this.ctx.createBufferSource();
        rSrc.buffer = nBuf;
        rSrc.loop = true;
        const rLp = this.ctx.createBiquadFilter();
        rLp.type = 'bandpass';
        rLp.frequency.value = 1850;
        rLp.Q.value = 0.55;
        const rGain = this.ctx.createGain();
        rGain.gain.value = 0.0001;
        rSrc.connect(rLp);
        rLp.connect(rGain);
        rGain.connect(this.master);
        rSrc.start(0);
        this.rainFilter = rLp;
        this.rainGain = rGain;
      } catch (_) {}
    }
  }

  // Authentic Car Door Slam + Starter Crank + Engine Ignition Fire-Up!
  playCarEnter(kind = 'hilux') {
    if (!this.ctx || !this.master) return;
    try {
      const t = this.ctx.currentTime;
      // 1. Solid metallic car door thud
      const doorOsc = this.ctx.createOscillator();
      const doorG = this.ctx.createGain();
      doorOsc.type = 'sine';
      doorOsc.frequency.setValueAtTime(145, t);
      doorOsc.frequency.exponentialRampToValueAtTime(38, t + 0.11);
      doorG.gain.setValueAtTime(0.45, t);
      doorG.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      doorOsc.connect(doorG); doorG.connect(this.master);
      doorOsc.start(t); doorOsc.stop(t + 0.14);

      // 2. Engine starter crank & flare-up roar
      const startOsc = this.ctx.createOscillator();
      const startG = this.ctx.createGain();
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = kind === 'gt' ? 900 : 520;
      startOsc.type = 'sawtooth';
      const baseHz = kind === 'gt' ? 92 : (kind === 'cruiser' ? 54 : (kind === 'raksha' ? 118 : 66));
      startOsc.frequency.setValueAtTime(baseHz * 0.65, t + 0.12);
      startOsc.frequency.linearRampToValueAtTime(baseHz * 1.9, t + 0.34);
      startOsc.frequency.exponentialRampToValueAtTime(baseHz, t + 0.62);
      startG.gain.setValueAtTime(0.001, t + 0.11);
      startG.gain.linearRampToValueAtTime(0.24, t + 0.28);
      startG.gain.exponentialRampToValueAtTime(0.001, t + 0.66);
      startOsc.connect(lp); lp.connect(startG); startG.connect(this.master);
      startOsc.start(t + 0.11); startOsc.stop(t + 0.68);
    } catch (_) {}
  }

  playDoorOpen() {
    if (!this.ctx || !this.master) return;
    try {
      const t = this.ctx.currentTime;
      // Metallic handle latch unclick
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(1150, t);
      o.frequency.exponentialRampToValueAtTime(340, t + 0.045);
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      o.connect(g); g.connect(this.master);
      o.start(t); o.stop(t + 0.06);
      // Soft hinge metallic swing
      const h = this.ctx.createOscillator();
      const hg = this.ctx.createGain();
      h.type = 'sine';
      h.frequency.setValueAtTime(220, t + 0.05);
      h.frequency.linearRampToValueAtTime(165, t + 0.16);
      hg.gain.setValueAtTime(0.09, t + 0.05);
      hg.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      h.connect(hg); hg.connect(this.master);
      h.start(t + 0.05); h.stop(t + 0.19);
    } catch (_) {}
  }

  playDoorClose() {
    if (!this.ctx || !this.master) return;
    try {
      const t = this.ctx.currentTime;
      // Heavy solid automotive door slam thud
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(138, t);
      o.frequency.exponentialRampToValueAtTime(36, t + 0.12);
      g.gain.setValueAtTime(0.46, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      o.connect(g); g.connect(this.master);
      o.start(t); o.stop(t + 0.15);
      // Crisp lock latch click
      const c = this.ctx.createOscillator();
      const cg = this.ctx.createGain();
      c.type = 'square';
      c.frequency.setValueAtTime(920, t + 0.02);
      c.frequency.exponentialRampToValueAtTime(280, t + 0.05);
      cg.gain.setValueAtTime(0.08, t + 0.02);
      cg.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      c.connect(cg); cg.connect(this.master);
      c.start(t + 0.02); c.stop(t + 0.06);
    } catch (_) {}
  }

  playCarExit() {
    if (!this.ctx || !this.master) return;
    try {
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(120, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.09);
      g.gain.setValueAtTime(0.32, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      o.connect(g); g.connect(this.master);
      o.start(t); o.stop(t + 0.11);
    } catch (_) {}
  }

  // Turbo Blow-Off Valve ("Pshhh!") + Exhaust Pop on High-RPM Upshift
  _playTurboFlutter(isGT = false) {
    if (!this.ctx || !this.noiseBuffer || !this.master) return;
    const now = this.ctx.currentTime;
    if (now - this.lastBovTime < 0.65) return;
    this.lastBovTime = now;
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(isGT ? 3200 : 2400, now);
      bp.frequency.exponentialRampToValueAtTime(1100, now + 0.18);
      bp.Q.value = 3.2;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(isGT ? 0.16 : 0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      src.connect(bp); bp.connect(g); g.connect(this.master);
      src.start(now); src.stop(now + 0.22);
    } catch (_) {}
  }

  // Rich Realistic 5-Speed Vehicle Audio Update (Backward-compatible with old 3-arg call too!)
  setEngineState(active, speedRatio = 0, kindOrRaksha = false, throttle = 0, driftRatio = 0, hasTurbo = false) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const kind = typeof kindOrRaksha === 'string' ? kindOrRaksha : (kindOrRaksha ? 'raksha' : 'hilux');
    const spd = Math.max(0, Math.min(1.25, speedRatio));
    const thr = Math.max(0, Math.min(1, throttle));

    // 5-Speed Automatic Gearbox RPM curve!
    let gear = 1;
    let gearRpm = 0.15;
    if (kind === 'raksha') {
      gear = spd < 0.45 ? 1 : 2;
      gearRpm = 0.2 + (spd / 1.0) * 0.8;
    } else {
      const edges = [0, 0.20, 0.40, 0.62, 0.84, 1.3];
      for (let gIdx = 1; gIdx <= 5; gIdx++) {
        if (spd <= edges[gIdx]) {
          gear = gIdx;
          const span = Math.max(0.05, edges[gIdx] - edges[gIdx - 1]);
          const local = (spd - edges[gIdx - 1]) / span;
          gearRpm = (gIdx === 1 ? 0.14 : 0.36) + local * (gIdx === 1 ? 0.86 : 0.64);
          break;
        }
      }
    }
    const rpm = Math.min(1.08, gearRpm + thr * 0.12);

    // Trigger turbo blow-off valve on upshift or sudden throttle lift at high speed!
    if (active && (kind === 'gt' || hasTurbo)) {
      if (gear > this.prevGear && spd > 0.22) this._playTurboFlutter(kind === 'gt');
      else if (this.prevThrottle > 0.6 && thr < 0.1 && spd > 0.45) this._playTurboFlutter(kind === 'gt');
    }
    this.prevGear = gear;
    this.prevThrottle = thr;

    // 1. Blended Studio WAV Texture Layer
    if (this.engineGain && this.engineSrc) {
      const wavGain = active ? (0.14 + rpm * 0.14 + thr * 0.06) : 0.0001;
      const baseP = kind === 'raksha' ? 1.52 : (kind === 'gt' ? 1.08 : (kind === 'cruiser' ? 0.72 : 0.86));
      const wavRate = baseP + rpm * (kind === 'gt' ? 1.15 : 0.82);
      this.engineGain.gain.setTargetAtTime(wavGain, t, 0.06);
      this.engineSrc.playbackRate.setTargetAtTime(wavRate, t, 0.06);
    }

    // 2. Multi-Cylinder Synthesized Exhaust + Turbo + Tire Drift Screech + Wind Rush
    if (this.vSynth) {
      const s = this.vSynth;
      const profile = kind === 'gt'
        ? { f0: 56, fSpan: 138, harm: 1.5, filtMin: 340, filtSpan: 1750, vol: 0.26, turbo: true }
        : (kind === 'cruiser'
          ? { f0: 34, fSpan: 76,  harm: 1.5, filtMin: 210, filtSpan: 920,  vol: 0.28, turbo: hasTurbo }
          : (kind === 'raksha'
            ? { f0: 76, fSpan: 145, harm: 2.0, filtMin: 520, filtSpan: 1400, vol: 0.19, turbo: false }
            : { f0: 42, fSpan: 92,  harm: 1.48,filtMin: 260, filtSpan: 1120, vol: 0.25, turbo: hasTurbo }));

      const freq = profile.f0 + rpm * profile.fSpan;
      s.oscSub.frequency.setTargetAtTime(freq * 0.5, t, 0.05);
      s.oscMain.frequency.setTargetAtTime(freq, t, 0.05);
      s.oscHarm.frequency.setTargetAtTime(freq * profile.harm, t, 0.05);

      const cutoff = profile.filtMin + rpm * profile.filtSpan + thr * 480;
      s.engFilter.frequency.setTargetAtTime(cutoff, t, 0.06);
      s.engOut.gain.setTargetAtTime(active ? (profile.vol * (0.55 + thr * 0.35 + rpm * 0.25)) : 0.0001, t, 0.06);

      // Turbocharger spool whine
      const wantTurbo = active && profile.turbo && rpm > 0.38;
      s.oscTurbo.frequency.setTargetAtTime(1250 + rpm * 2200, t, 0.08);
      s.turboGain.gain.setTargetAtTime(wantTurbo ? ((rpm - 0.35) * (kind === 'gt' ? 0.048 : 0.025)) : 0.0001, t, 0.08);

      // Tire Drift Screech
      const dr = active ? Math.max(0, Math.min(1, driftRatio)) : 0;
      s.screechBp.frequency.setTargetAtTime(1180 + dr * 520 + spd * 240, t, 0.05);
      s.screechGain.gain.setTargetAtTime(dr > 0.08 ? (dr * 0.22) : 0.0001, t, 0.05);

      // High-Speed Aerodynamic Wind Rush
      const windLvl = active && spd > 0.45 ? ((spd - 0.45) * 0.16) : 0.0001;
      s.windLp.frequency.setTargetAtTime(280 + spd * 620, t, 0.1);
      s.windGain.gain.setTargetAtTime(windLvl, t, 0.12);
    }
  }

  setHaboobVolume(intensity) {
    if (!this.ctx || !this.haboobGain) return;
    const target = Math.max(0.0001, Math.min(0.65, intensity * 0.58));
    this.haboobGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.25);
  }

  setRainVolume(intensity, muffled = false) {
    if (!this.ctx || !this.rainGain) return;
    const t = this.ctx.currentTime;
    const vol = Math.max(0.0001, Math.min(0.36, intensity * (muffled ? 0.14 : 0.30)));
    this.rainGain.gain.setTargetAtTime(vol, t, 0.25);
    if (this.rainFilter) {
      this.rainFilter.frequency.setTargetAtTime(muffled ? 720 : 1950, t, 0.25);
    }
  }

  // Enhanced Weapon Fire Layer (adds low-end punch + crisp mechanical snap on top of WAV!)
  playWeaponShot(wpnId, volume = 0.92, pitchVar = 0.035, suppressed = false) {
    if (wpnId === 'rpg') {
      this.play('dash', { volume: Math.min(1.0, volume * 1.1), rate: 0.52, pitchVar: 0.05 });
      this.play('shotgun', { volume: volume * 0.55, rate: 0.62, pitchVar });
    } else if (suppressed) {
      const r = wpnId === 'mp5' ? 1.95 : (wpnId === 'deagle' ? 1.35 : (wpnId === 'sniper' ? 1.25 : 1.65));
      this.play('akm', { volume: volume * 0.32, rate: r, pitchVar: 0.04 });
    } else if (wpnId === 'deagle') {
      this.play('sniper', { volume: volume * 0.85, rate: 1.28, pitchVar });
    } else if (wpnId === 'mp5') {
      this.play('akm', { volume: volume * 0.78, rate: 1.38, pitchVar });
    } else if (wpnId === 'pkm') {
      this.play('akm', { volume: Math.min(1.0, volume * 1.05), rate: 0.76, pitchVar });
    } else {
      this.play(wpnId === 'shotgun' || wpnId === 'sniper' ? wpnId : 'akm', { volume, pitchVar });
    }

    if (!this.ctx || !this.master) return;
    try {
      const t = this.ctx.currentTime;
      const punch = this.ctx.createOscillator();
      const pg = this.ctx.createGain();
      punch.type = suppressed ? 'triangle' : 'sine';
      const startHz = suppressed ? 260 : (wpnId === 'rpg' ? 110 : (wpnId === 'sniper' ? 190 : (wpnId === 'deagle' ? 175 : (wpnId === 'shotgun' ? 160 : 130))));
      const dur = suppressed ? 0.055 : (wpnId === 'rpg' ? 0.28 : (wpnId === 'sniper' ? 0.18 : 0.095));
      punch.frequency.setValueAtTime(startHz, t);
      punch.frequency.exponentialRampToValueAtTime(suppressed ? 85 : 32, t + dur);
      pg.gain.setValueAtTime((suppressed ? 0.14 : (wpnId === 'sniper' || wpnId === 'shotgun' || wpnId === 'rpg' ? 0.34 : 0.20)) * volume, t);
      pg.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.015);
      punch.connect(pg); pg.connect(this.master);
      punch.start(t); punch.stop(t + dur + 0.02);
    } catch (_) {}
  }

  playMeleeSlash() {
    this.play('dash', { volume: 0.65, rate: 1.65, pitchVar: 0.08 });
  }

  play(key, { volume = 0.8, pitchVar = 0.04, rate = 1.0 } = {}) {
    if (!this.ctx || !this.master) return;
    const buf = this.buffers.get(key);
    if (!buf) {
      if (this.isMobile && SOUND_FILES[key]) this._loadOne(key);
      return;
    }
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = rate + (Math.random() - 0.5) * pitchVar * 2;
      const g = this.ctx.createGain();
      g.gain.value = Math.max(0.01, Math.min(1.5, volume));
      src.connect(g);
      g.connect(this.master);
      src.start(0);
    } catch (_) {}
  }

  playSpatial(key, dist, maxDist = 42, baseVol = 0.85) {
    if (dist > maxDist) return;
    const atten = Math.max(0.08, 1 - dist / maxDist);
    this.play(key, { volume: baseVol * atten * atten, pitchVar: 0.07 });
  }

  playFootstep(sprinting, crouching) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const interval = sprinting ? 0.29 : (crouching ? 0.58 : 0.43);
    if (now - this.lastStepTime < interval) return;
    this.lastStepTime = now;
    this.play('step', {
      volume: sprinting ? 0.42 : (crouching ? 0.14 : 0.26),
      pitchVar: 0.1,
      rate: sprinting ? 1.15 : 0.95
    });
  }

  // ==================== V32: HAUNTING START SCREEN HORROR SOUNDTRACK ====================
  async startMenuHorrorMusic() {
    if (this.menuMusicMuted || this.menuMusic) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    try {
      if (!this.ctx) {
        this.ctx = new AudioCtx();
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -14;
        this.compressor.knee.value = 18;
        this.compressor.ratio.value = 5;
        this.compressor.attack.value = 0.004;
        this.compressor.release.value = 0.16;
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.9;
        this.master.connect(this.compressor);
        this.compressor.connect(this.ctx.destination);
        this._createNoiseBuffer();
      }
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      if (this.ctx.state !== 'running') return false;

      const ctx = this.ctx;
      const t = ctx.currentTime;

      const bus = ctx.createGain();
      bus.gain.setValueAtTime(0.0001, t);
      bus.gain.linearRampToValueAtTime(0.68, t + 2.2);
      bus.connect(this.master);

      // Haunting Feedback Delay Echo for Ghostly Piano / Music-Box Notes
      const delay = ctx.createDelay(1.2);
      delay.delayTime.value = 0.48;
      const fb = ctx.createGain();
      fb.gain.value = 0.42;
      const dFilt = ctx.createBiquadFilter();
      dFilt.type = 'lowpass';
      dFilt.frequency.value = 1350;
      delay.connect(dFilt);
      dFilt.connect(fb);
      fb.connect(delay);
      dFilt.connect(bus);

      const nodes = [];

      // 1. Deep Ominous Sub-Bass Drone (D1 + detuned beat)
      const droneLp = ctx.createBiquadFilter();
      droneLp.type = 'lowpass';
      droneLp.frequency.value = 155;
      droneLp.Q.value = 2.2;
      const droneGain = ctx.createGain();
      droneGain.gain.value = 0.34;
      droneLp.connect(droneGain);
      droneGain.connect(bus);

      [36.71, 37.18, 73.42].forEach((hz, i) => {
        const o = ctx.createOscillator();
        o.type = i === 2 ? 'sawtooth' : 'triangle';
        o.frequency.value = hz;
        const g = ctx.createGain();
        g.gain.value = i === 2 ? 0.16 : 0.45;
        o.connect(g);
        g.connect(droneLp);
        o.start(t);
        nodes.push(o);
      });

      // 2. Eerie Dissonant Dark Strings Pad (D2, A2, Eb3 minor-second dread + slow breathing LFO)
      const padFilt = ctx.createBiquadFilter();
      padFilt.type = 'lowpass';
      padFilt.frequency.value = 440;
      padFilt.Q.value = 1.6;
      const padGain = ctx.createGain();
      padGain.gain.value = 0.13;
      padFilt.connect(padGain);
      padGain.connect(bus);

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.13;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 210;
      lfo.connect(lfoGain);
      lfoGain.connect(padFilt.frequency);
      lfo.start(t);
      nodes.push(lfo);

      [146.83, 220.0, 311.13, 293.66].forEach((hz, idx) => {
        const o = ctx.createOscillator();
        o.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
        o.frequency.value = hz + (idx - 1.5) * 0.45;
        const g = ctx.createGain();
        g.gain.value = idx === 2 ? 0.22 : 0.30;
        o.connect(g);
        g.connect(padFilt);
        o.start(t);
        nodes.push(o);
      });

      // 3. Midnight Desert Wind Whisper Layer
      if (this.noiseBuffer) {
        const wind = ctx.createBufferSource();
        wind.buffer = this.noiseBuffer;
        wind.loop = true;
        const wBp = ctx.createBiquadFilter();
        wBp.type = 'bandpass';
        wBp.frequency.value = 390;
        wBp.Q.value = 2.6;
        const wGain = ctx.createGain();
        wGain.gain.value = 0.085;
        wind.connect(wBp);
        wBp.connect(wGain);
        wGain.connect(bus);
        wind.start(t);
        nodes.push(wind);
      }

      // 4. Sparse Haunted Music-Box / Detuned Ghost Piano Motif + Slow Dread Heartbeat
      const motif = [587.33, 622.25, 440.0, 0, 554.37, 466.16, 440.0, 0, 587.33, 698.46, 622.25, 0, 349.23, 329.63, 293.66, 0];
      let step = 0;

      const playGhostNote = (freq) => {
        if (!this.menuMusic || !this.ctx) return;
        const now = this.ctx.currentTime;
        const o = this.ctx.createOscillator();
        const o2 = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sine';
        o2.type = 'triangle';
        const detune = (Math.random() - 0.5) * 4.5;
        o.frequency.setValueAtTime(freq + detune, now);
        o2.frequency.setValueAtTime((freq + detune) * 2.002, now);
        const g2 = this.ctx.createGain();
        g2.gain.value = 0.16;

        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.16, now + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 2.6);

        o.connect(g);
        o2.connect(g2); g2.connect(g);
        g.connect(bus);
        g.connect(delay);
        o.start(now); o2.start(now);
        o.stop(now + 2.7); o2.stop(now + 2.7);
      };

      const playHeartbeat = () => {
        if (!this.menuMusic || !this.ctx) return;
        const now = this.ctx.currentTime;
        [0, 0.28].forEach((off, idx) => {
          const o = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          o.type = 'sine';
          o.frequency.setValueAtTime(idx === 0 ? 64 : 52, now + off);
          o.frequency.exponentialRampToValueAtTime(28, now + off + 0.18);
          g.gain.setValueAtTime(idx === 0 ? 0.32 : 0.20, now + off);
          g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.22);
          o.connect(g); g.connect(bus);
          o.start(now + off); o.stop(now + off + 0.24);
        });
      };

      playGhostNote(motif[0]);
      step = 1;
      const noteTimer = setInterval(() => {
        const hz = motif[step % motif.length];
        if (hz > 0) playGhostNote(hz);
        if (step % 4 === 2) playHeartbeat();
        step++;
      }, 1550);

      this.menuMusic = { bus, nodes, noteTimer };
      return true;
    } catch (_) {
      return false;
    }
  }

  stopMenuHorrorMusic() {
    if (!this.menuMusic) return;
    const mm = this.menuMusic;
    this.menuMusic = null;
    try { clearInterval(mm.noteTimer); } catch (_) {}
    try {
      if (this.ctx && mm.bus) {
        const t = this.ctx.currentTime;
        mm.bus.gain.cancelScheduledValues(t);
        mm.bus.gain.setValueAtTime(Math.max(0.0001, mm.bus.gain.value), t);
        mm.bus.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      }
      setTimeout(() => {
        mm.nodes.forEach((n) => { try { n.stop(); n.disconnect(); } catch (_) {} });
        try { mm.bus.disconnect(); } catch (_) {}
      }, 620);
    } catch (_) {}
  }

  async toggleMenuHorrorMusic() {
    if (this.menuMusic) {
      this.menuMusicMuted = true;
      this.stopMenuHorrorMusic();
      return false;
    }
    this.menuMusicMuted = false;
    return await this.startMenuHorrorMusic();
  }

  // ==================== V34: PSYCHOLOGICAL HORROR AUDIO EFFECTS ====================
  setHorrorStatic(level = 0) {
    if (!this.ctx || !this.staticGain || !this.staticBp) return;
    const t = this.ctx.currentTime;
    const lvl = Math.max(0, Math.min(1, level));
    // Slight jittery crackle modulation when close to a threat!
    const jitter = lvl > 0.15 ? (0.72 + Math.random() * 0.56) : 1.0;
    const targetGain = lvl > 0.02 ? (lvl * lvl * 0.19 * jitter) : 0.0001;
    this.staticGain.gain.setTargetAtTime(targetGain, t, 0.06);
    this.staticBp.frequency.setTargetAtTime(1400 + lvl * 1350 + (Math.random() - 0.5) * 320, t, 0.05);
  }

  playBreakerShutoff() {
    if (!this.ctx || !this.master) return;
    try {
      const t = this.ctx.currentTime;
      // Heavy substation breaker clunk
      const clunk = this.ctx.createOscillator();
      const cg = this.ctx.createGain();
      clunk.type = 'sawtooth';
      clunk.frequency.setValueAtTime(130, t);
      clunk.frequency.exponentialRampToValueAtTime(24, t + 0.35);
      cg.gain.setValueAtTime(0.52, t);
      cg.gain.exponentialRampToValueAtTime(0.001, t + 0.40);
      clunk.connect(cg); cg.connect(this.master);
      clunk.start(t); clunk.stop(t + 0.42);

      // Power-grid downward transformer whine dying into silence
      const hum = this.ctx.createOscillator();
      const hg = this.ctx.createGain();
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 420;
      hum.type = 'triangle';
      hum.frequency.setValueAtTime(195, t + 0.05);
      hum.frequency.exponentialRampToValueAtTime(32, t + 1.35);
      hg.gain.setValueAtTime(0.28, t + 0.05);
      hg.gain.exponentialRampToValueAtTime(0.0008, t + 1.45);
      hum.connect(lp); lp.connect(hg); hg.connect(this.master);
      hum.start(t + 0.05); hum.stop(t + 1.48);
    } catch (_) {}
  }

  playPowerRestore() {
    if (!this.ctx || !this.master) return;
    try {
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(48, t);
      o.frequency.exponentialRampToValueAtTime(150, t + 0.65);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.24, t + 0.25);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
      o.connect(g); g.connect(this.master);
      o.start(t); o.stop(t + 0.88);
    } catch (_) {}
  }

  playMimicReveal() {
    if (!this.ctx || !this.master) return;
    try {
      const t = this.ctx.currentTime;
      // Chilling metallic horror sting + sub drop
      const o1 = this.ctx.createOscillator();
      const o2 = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o1.type = 'sawtooth'; o2.type = 'square';
      o1.frequency.setValueAtTime(680, t);
      o1.frequency.exponentialRampToValueAtTime(140, t + 0.55);
      o2.frequency.setValueAtTime(722, t); // Dissonant minor-2nd horror shriek!
      o2.frequency.exponentialRampToValueAtTime(108, t + 0.55);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 950; bp.Q.value = 1.8;
      g.gain.setValueAtTime(0.32, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.62);
      o1.connect(bp); o2.connect(bp); bp.connect(g); g.connect(this.master);
      o1.start(t); o2.start(t); o1.stop(t + 0.65); o2.stop(t + 0.65);

      // Deep chest-thump horror impact
      const sub = this.ctx.createOscillator();
      const sg = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(92, t);
      sub.frequency.exponentialRampToValueAtTime(26, t + 0.38);
      sg.gain.setValueAtTime(0.55, t);
      sg.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      sub.connect(sg); sg.connect(this.master);
      sub.start(t); sub.stop(t + 0.44);
    } catch (_) {}
  }

  playGhostBusWhisper() {
    if (!this.ctx || !this.noiseBuffer || !this.master) return;
    try {
      const t = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(320, t);
      bp.frequency.linearRampToValueAtTime(920, t + 0.6);
      bp.frequency.exponentialRampToValueAtTime(240, t + 1.5);
      bp.Q.value = 5.5;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.5);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.6);
      src.connect(bp); bp.connect(g); g.connect(this.master);
      src.start(t); src.stop(t + 1.65);
    } catch (_) {}
  }

  playClick() {
    if (!this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(1600, t);
      o.frequency.exponentialRampToValueAtTime(420, t + 0.03);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
      o.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + 0.04);
    } catch (_) {}
  }
}
