// Pure WebAudio In-Vehicle Sudanese Car Radio (Zero extra MP3 download size!)
// Stations: 0 = OFF | 1 = Lo-Fi النيل 102.1 FM | 2 = إيقاع النيلين 105.0 FM | 3 = طوارئ الخرطوم 98.4 FM | 4 = صوت المقرن 104.0 FM (غامض!)

const STATIONS = [
  { id: 0, name: 'الراديو: مغلق',                 short: 'مغلق' },
  { id: 1, name: '102.1 FM • لو-فاي النيل',        short: 'لو-فاي النيل' },
  { id: 2, name: '105.0 FM • إيقاع النيلين',       short: 'إيقاع النيلين' },
  { id: 3, name: '98.4 FM • موجات طوارئ الخرطوم',  short: 'طوارئ 98.4' },
  { id: 4, name: '104.0 FM • صوت المقرن (غامض)',   short: 'صوت المقرن 104' }
];

export class CarRadio {
  constructor(audioManager) {
    this.audio = audioManager;
    this.stationIdx = 1; // Defaults to Lo-Fi Nile when entering a vehicle!
    this.playing = false;
    this.timer = null;
    this.step = 0;
    this.onStationChange = null;
    this.onMysteryPulse = null;
  }

  getStationName() {
    return STATIONS[this.stationIdx]?.name || 'الراديو';
  }

  isMysteryStation() {
    return this.playing && this.stationIdx === 4;
  }

  start() {
    if (this.stationIdx === 0) { this.stop(); return; }
    if (this.playing) return;
    this.playing = true;
    this.step = 0;
    this._scheduleLoop();
  }

  stop() {
    this.playing = false;
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
  }

  nextStation() {
    this.stationIdx = (this.stationIdx + 1) % STATIONS.length;
    this.audio.play('radio_beep', { volume: 0.35 });
    this.stop();
    if (this.stationIdx !== 0) this.start();
    if (this.onStationChange) this.onStationChange(STATIONS[this.stationIdx]);
    return STATIONS[this.stationIdx];
  }

  tuneToMystery104() {
    this.stationIdx = 4;
    this.audio.play('radio_beep', { volume: 0.42 });
    this.stop();
    this.start();
    if (this.onStationChange) this.onStationChange(STATIONS[4]);
    return STATIONS[4];
  }

  _playTone(freq, dur, vol, type = 'triangle', cutoff = 1200) {
    const ctx = this.audio.ctx;
    if (!ctx || ctx.state !== 'running') return;
    try {
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      const f = ctx.createBiquadFilter();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      f.type = 'lowpass';
      f.frequency.setValueAtTime(cutoff, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      o.connect(f); f.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (_) {}
  }

  _playDrum(isKick) {
    const ctx = this.audio.ctx;
    if (!ctx || ctx.state !== 'running') return;
    try {
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      if (isKick) {
        o.frequency.setValueAtTime(118, t);
        o.frequency.exponentialRampToValueAtTime(38, t + 0.14);
        g.gain.setValueAtTime(0.16, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      } else {
        o.frequency.setValueAtTime(240, t);
        o.frequency.exponentialRampToValueAtTime(115, t + 0.09);
        g.gain.setValueAtTime(0.11, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      }
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + 0.17);
    } catch (_) {}
  }

  _scheduleLoop() {
    if (this.timer) clearInterval(this.timer);
    const intervalMs = this.stationIdx === 1 ? 375 : (this.stationIdx === 2 ? 255 : (this.stationIdx === 4 ? 1150 : 900));

    const lofiChords = [
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 392.0],
      [164.81, 196.0, 246.94, 293.66]
    ];
    const sudanMelody = [293.66, 329.63, 392.0, 440.0, 392.0, 329.63, 493.88, 440.0, 587.33, 493.88, 440.0, 392.0];
    const mysteryNotes = [293.66, 311.13, 220.0, 277.18, 293.66, 196.0, 233.08, 220.0];

    this.timer = setInterval(() => {
      if (!this.playing) return;
      const st = this.step++;

      if (this.stationIdx === 1) {
        if (st % 8 === 0) {
          const chord = lofiChords[Math.floor(st / 8) % lofiChords.length];
          chord.forEach((f) => this._playTone(f, 2.4, 0.04, 'triangle', 760));
        }
        if (st % 4 === 0) this._playDrum(true);
        if (st % 4 === 2) this._playDrum(false);
        if (st % 2 === 1) this._playTone(sudanMelody[st % sudanMelody.length] * 1.5, 0.28, 0.018, 'sine', 1400);
      } else if (this.stationIdx === 2) {
        const beat = st % 6;
        if (beat === 0 || beat === 3) this._playDrum(true);
        if (beat === 2 || beat === 5) this._playDrum(false);
        if (beat === 0 || beat === 2 || beat === 4) {
          const note = sudanMelody[Math.floor(st / 2) % sudanMelody.length];
          this._playTone(note, 0.34, 0.048, 'triangle', 1550);
        }
        if (beat === 0) this._playTone(146.83, 0.55, 0.055, 'sine', 420);
      } else if (this.stationIdx === 3) {
        if (st % 4 === 0) this._playTone(110.0, 1.8, 0.04, 'sawtooth', 320);
        if (st % 8 === 3) this._playTone(880.0, 0.14, 0.03, 'sine', 1600);
      } else if (this.stationIdx === 4) {
        // 104.0 FM Voice of Al-Mugran: Eerie analog numbers-station / haunted broadcast synth!
        if (st % 4 === 0) this._playTone(73.42, 3.2, 0.048, 'triangle', 220);
        if (st % 2 === 0) {
          const nf = mysteryNotes[(st / 2) % mysteryNotes.length];
          this._playTone(nf, 1.4, 0.024, 'sine', 950);
        }
        if (st % 9 === 1 && this.onMysteryPulse) this.onMysteryPulse();
      }
    }, intervalMs);
  }
}
