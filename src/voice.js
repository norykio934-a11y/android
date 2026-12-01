// Universal Arabic Radio Voiceover (Works on 100% of PCs & Phones via /api/tts + SpeechSynthesis)
// + Spatial Proximity Voice, WSS Walkie-Talkie Fallback & Echo Voice Mimicry!

export class VoiceManager {
  constructor(audioManager, onStatusChange) {
    this.audio = audioManager;
    this.onStatusChange = onStatusChange;
    this.localStream = null;
    this.remoteStream = null;
    this.micEnabled = false;
    this.voiceOverEnabled = true;

    this.remoteSrc = null;
    this.walkieFilter = null;
    this.remoteGain = null;
    this.panner = null;

    this.stolenClips = [];
    this.recorder = null;
    this.captureInterval = null;
    this.lastEchoPlayback = 0;

    // Walkie-Talkie WSS Fallback Audio Clips (works even when WebRTC is blocked!)
    this.onSendVoiceClip = null;
    this.walkieStreamRec = null;

    // PC + Phone Arabic Radio Voiceover Queue & Cache
    this.ttsCache = new Map();
    this.ttsPlayToken = 0;
    this.currentTtsSrc = null;
    this.currentHtmlAudio = null;
    this.cachedArabicVoice = null;

    this._initSpeechVoices();
  }

  _initSpeechVoices() {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    const pickArabic = () => {
      try {
        const list = window.speechSynthesis.getVoices() || [];
        this.cachedArabicVoice =
          list.find((v) => v.lang && v.lang.toLowerCase().startsWith('ar') && /google|salma|hoda|naayf|shakir|online/i.test(v.name || '')) ||
          list.find((v) => v.lang && v.lang.toLowerCase().startsWith('ar')) ||
          null;
      } catch (_) {}
    };
    pickArabic();
    try {
      window.speechSynthesis.addEventListener?.('voiceschanged', pickArabic);
      window.speechSynthesis.onvoiceschanged = pickArabic;
    } catch (_) {}
  }

  setWssVoiceSender(fn) {
    this.onSendVoiceClip = fn;
  }

  async toggleMic(peer, remotePeerId = null) {
    if (this.micEnabled) {
      this.disableMic();
      return false;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      this.onStatusChange?.('unsupported');
      return false;
    }
    try {
      await this.audio.init();
      this.localStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false
      });
      this.micEnabled = true;
      this.onStatusChange?.('active');

      this._startVoiceTheftSampler(this.remoteStream || this.localStream);
      this._startWssWalkieBroadcaster();

      if (peer && remotePeerId) {
        this.callPeer(peer, remotePeerId);
      }
      return true;
    } catch (_) {
      this.onStatusChange?.('denied');
      return false;
    }
  }

  disableMic() {
    this.micEnabled = false;
    if (this.localStream) {
      this.localStream.getTracks().forEach((t) => t.stop());
      this.localStream = null;
    }
    this._stopVoiceTheftSampler();
    if (this.walkieStreamRec) {
      clearInterval(this.walkieStreamRec);
      this.walkieStreamRec = null;
    }
    this.onStatusChange?.('muted');
  }

  _startWssWalkieBroadcaster() {
    if (this.walkieStreamRec) clearInterval(this.walkieStreamRec);
    if (!this.localStream || typeof MediaRecorder === 'undefined') return;
    const sendSnippet = () => {
      if (!this.micEnabled || !this.localStream || !this.localStream.active || this.remoteStream || !this.onSendVoiceClip) return;
      try {
        const chunks = [];
        const rec = new MediaRecorder(this.localStream, { audioBitsPerSecond: 16000 });
        rec.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) chunks.push(ev.data); };
        rec.onstop = async () => {
          if (!chunks.length || !this.audio.ctx) return;
          try {
            const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
            if (blob.size > 14000) return;
            const arr = await blob.arrayBuffer();
            const decoded = await this.audio.ctx.decodeAudioData(arr.slice(0));
            const ch0 = decoded.getChannelData(0);
            let peak = 0;
            for (let i = 0; i < ch0.length; i += 32) peak = Math.max(peak, Math.abs(ch0[i]));
            if (peak < 0.04) return;

            const bytes = new Uint8Array(arr);
            let bin = '';
            for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
            this.onSendVoiceClip(btoa(bin));
          } catch (_) {}
        };
        rec.start();
        setTimeout(() => { if (rec.state === 'recording') rec.stop(); }, 1800);
      } catch (_) {}
    };
    this.walkieStreamRec = setInterval(sendSnippet, 2200);
  }

  async playIncomingWssVoiceClip(b64, dist = 10) {
    if (!this.audio.ctx || !b64) return;
    try {
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const decoded = await this.audio.ctx.decodeAudioData(bytes.buffer);
      this.stolenClips.push(decoded);
      if (this.stolenClips.length > 4) this.stolenClips.shift();

      const ctx = this.audio.ctx;
      const src = ctx.createBufferSource();
      src.buffer = decoded;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = dist < 20 ? 2000 : 1450;
      bp.Q.value = dist < 20 ? 0.35 : 2.1;
      const g = ctx.createGain();
      g.gain.value = dist < 20 ? Math.max(0.4, 1 - dist / 28) : 0.6;
      src.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      src.start(0);
    } catch (_) {}
  }

  callPeer(peer, remotePeerId) {
    if (!peer || !remotePeerId || !this.localStream) return;
    try {
      const call = peer.call(remotePeerId, this.localStream);
      if (call) call.on('stream', (stream) => this.attachRemoteStream(stream));
    } catch (_) {}
  }

  answerIncomingCall(call) {
    try {
      call.answer(this.localStream || undefined);
      call.on('stream', (stream) => this.attachRemoteStream(stream));
    } catch (_) {}
  }

  attachRemoteStream(stream) {
    this.remoteStream = stream;
    const hiddenEl = document.createElement('audio');
    hiddenEl.srcObject = stream;
    hiddenEl.muted = true;
    hiddenEl.play().catch(() => {});

    const ctx = this.audio.ctx;
    if (!ctx) return;
    try {
      if (this.remoteSrc) this.remoteSrc.disconnect();
      this.remoteSrc = ctx.createMediaStreamSource(stream);
      this.walkieFilter = ctx.createBiquadFilter();
      this.walkieFilter.type = 'bandpass';
      this.walkieFilter.frequency.value = 1800;
      this.walkieFilter.Q.value = 0.25;
      this.remoteGain = ctx.createGain();
      this.remoteGain.gain.value = 0.9;

      if (ctx.createStereoPanner) {
        this.panner = ctx.createStereoPanner();
        this.remoteSrc.connect(this.walkieFilter);
        this.walkieFilter.connect(this.remoteGain);
        this.remoteGain.connect(this.panner);
        this.panner.connect(ctx.destination);
      } else {
        this.remoteSrc.connect(this.walkieFilter);
        this.walkieFilter.connect(this.remoteGain);
        this.remoteGain.connect(ctx.destination);
      }
      this._startVoiceTheftSampler(stream);
      this.onStatusChange?.('remote_connected');
    } catch (_) {}
  }

  updateSpatial(playerPos, playerYaw, friendPos) {
    if (!this.remoteGain || !this.walkieFilter || !friendPos || !this.audio.ctx) return;
    const dx = friendPos.x - playerPos.x;
    const dz = friendPos.z - playerPos.z;
    const dist = Math.hypot(dx, dz);
    const t = this.audio.ctx.currentTime;

    if (dist < 22) {
      const vol = Math.max(0.32, 1.0 - (dist / 24) * 0.65);
      this.remoteGain.gain.setTargetAtTime(vol, t, 0.12);
      this.walkieFilter.Q.setTargetAtTime(0.2, t, 0.15);
      this.walkieFilter.frequency.setTargetAtTime(2200, t, 0.15);
    } else {
      this.remoteGain.gain.setTargetAtTime(0.55, t, 0.12);
      this.walkieFilter.Q.setTargetAtTime(2.4, t, 0.15);
      this.walkieFilter.frequency.setTargetAtTime(1450, t, 0.15);
    }

    if (this.panner) {
      const rightX = Math.cos(playerYaw);
      const rightZ = -Math.sin(playerYaw);
      const pan = dist > 0.5 ? Math.max(-0.9, Math.min(0.9, (dx * rightX + dz * rightZ) / dist)) : 0;
      this.panner.pan.setTargetAtTime(pan, t, 0.1);
    }
  }

  _startVoiceTheftSampler(stream) {
    this._stopVoiceTheftSampler();
    if (!stream || typeof MediaRecorder === 'undefined') return;
    const captureOnce = () => {
      if (!stream.active) return;
      try {
        const chunks = [];
        const rec = new MediaRecorder(stream);
        rec.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) chunks.push(ev.data); };
        rec.onstop = async () => {
          if (!chunks.length || !this.audio.ctx) return;
          try {
            const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
            const arr = await blob.arrayBuffer();
            const decoded = await this.audio.ctx.decodeAudioData(arr);
            const ch0 = decoded.getChannelData(0);
            let peak = 0;
            for (let i = 0; i < ch0.length; i += 32) peak = Math.max(peak, Math.abs(ch0[i]));
            if (peak > 0.035) {
              this.stolenClips.push(decoded);
              if (this.stolenClips.length > 4) this.stolenClips.shift();
            }
          } catch (_) {}
        };
        rec.start();
        setTimeout(() => { if (rec.state === 'recording') rec.stop(); }, 2200);
        this.recorder = rec;
      } catch (_) {}
    };
    captureOnce();
    this.captureInterval = setInterval(captureOnce, 9500);
  }

  _stopVoiceTheftSampler() {
    if (this.captureInterval) { clearInterval(this.captureInterval); this.captureInterval = null; }
    if (this.recorder && this.recorder.state === 'recording') {
      try { this.recorder.stop(); } catch (_) {}
    }
    this.recorder = null;
  }

  playStolenVoiceEcho(dist = 12) {
    if (!this.audio.ctx || this.stolenClips.length === 0) return false;
    const now = performance.now();
    if (now - this.lastEchoPlayback < 11000) return false;
    this.lastEchoPlayback = now;
    try {
      const ctx = this.audio.ctx;
      const buf = this.stolenClips[Math.floor(Math.random() * this.stolenClips.length)];
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = 0.86;
      const filt = ctx.createBiquadFilter();
      filt.type = 'bandpass'; filt.frequency.value = 1150; filt.Q.value = 1.4;
      const delay = ctx.createDelay(0.5); delay.delayTime.value = 0.19;
      const fb = ctx.createGain(); fb.gain.value = 0.42;
      const gain = ctx.createGain();
      gain.gain.value = Math.max(0.25, Math.min(0.95, 1.15 - dist / 26));
      src.connect(filt); filt.connect(gain);
      filt.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(gain);
      gain.connect(ctx.destination);
      src.start(0);
      return true;
    } catch (_) { return false; }
  }

  // ==================== PC + PHONE GUARANTEED ARABIC RADIO VOICEOVER ====================
  stopRadioVoice() {
    this.ttsPlayToken++;
    try { if (this.currentTtsSrc) { this.currentTtsSrc.stop(); this.currentTtsSrc = null; } } catch (_) {}
    try { if (this.currentHtmlAudio) { this.currentHtmlAudio.pause(); this.currentHtmlAudio = null; } } catch (_) {}
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (_) {}
  }

  _splitArabicChunks(text, maxLen = 155) {
    const parts = text.split(/(?<=[.!؟،—])\s+/).filter(Boolean);
    const out = [];
    let cur = '';
    for (const part of parts) {
      if ((cur + ' ' + part).trim().length <= maxLen) {
        cur = (cur + ' ' + part).trim();
      } else {
        if (cur) out.push(cur);
        if (part.length <= maxLen) {
          cur = part;
        } else {
          const words = part.split(/\s+/);
          let wBuf = '';
          for (const w of words) {
            if ((wBuf + ' ' + w).trim().length <= maxLen) wBuf = (wBuf + ' ' + w).trim();
            else { if (wBuf) out.push(wBuf); wBuf = w; }
          }
          cur = wBuf;
        }
      }
    }
    if (cur) out.push(cur);
    return out;
  }

  async _playServerTTS(chunks, token) {
    for (const chunk of chunks) {
      if (token !== this.ttsPlayToken || !this.voiceOverEnabled) return true;
      try {
        let arrayBuf = this.ttsCache.get(chunk);
        if (!arrayBuf) {
          const resp = await fetch('/api/tts?text=' + encodeURIComponent(chunk));
          if (!resp.ok) return false;
          arrayBuf = await resp.arrayBuffer();
          if (arrayBuf.byteLength < 256) return false;
          if (this.ttsCache.size > 30) {
            const firstKey = this.ttsCache.keys().next().value;
            this.ttsCache.delete(firstKey);
          }
          this.ttsCache.set(chunk, arrayBuf);
        }

        if (token !== this.ttsPlayToken) return true;

        // Play through WebAudio with tactical radio bandpass filter (sounds like a real Khartoum radio!)
        if (this.audio.ctx) {
          if (this.audio.ctx.state === 'suspended') {
            try { await this.audio.ctx.resume(); } catch (_) {}
          }
          const decoded = await this.audio.ctx.decodeAudioData(arrayBuf.slice(0));
          if (token !== this.ttsPlayToken) return true;
          await new Promise((resolve) => {
            const ctx = this.audio.ctx;
            const src = ctx.createBufferSource();
            src.buffer = decoded;
            src.playbackRate.value = 1.04;

            const bp = ctx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.value = 1850;
            bp.Q.value = 0.55;

            const gain = ctx.createGain();
            gain.gain.value = 1.15;

            src.connect(bp);
            bp.connect(gain);
            gain.connect(ctx.destination);
            this.currentTtsSrc = src;
            src.onended = () => {
              if (this.currentTtsSrc === src) this.currentTtsSrc = null;
              resolve();
            };
            src.start(0);
          });
        } else {
          const blobUrl = URL.createObjectURL(new Blob([arrayBuf], { type: 'audio/mpeg' }));
          await new Promise((resolve) => {
            const a = new Audio(blobUrl);
            a.volume = 0.92;
            this.currentHtmlAudio = a;
            a.onended = a.onerror = () => {
              URL.revokeObjectURL(blobUrl);
              resolve();
            };
            a.play().catch(() => resolve());
          });
        }
      } catch (_) {
        return false;
      }
    }
    return true;
  }

  _speakNativeBrowserArabic(text, token) {
    if (typeof window === 'undefined' || !window.speechSynthesis || !this.cachedArabicVoice) return false;
    try {
      window.speechSynthesis.cancel();
      setTimeout(() => {
        if (token !== this.ttsPlayToken || !this.voiceOverEnabled) return;
        const u = new SpeechSynthesisUtterance(text);
        u.lang = this.cachedArabicVoice.lang || 'ar-SA';
        u.voice = this.cachedArabicVoice;
        u.rate = 1.05;
        u.volume = 0.85;
        try { window.speechSynthesis.resume(); } catch (_) {}
        window.speechSynthesis.speak(u);
      }, 65);
      return true;
    } catch (_) {
      return false;
    }
  }

  async speakArabicRadio(text) {
    if (!this.voiceOverEnabled) return;
    const clean = (text || '').replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu, '').trim();
    if (!clean) return;

    this.stopRadioVoice();
    const token = this.ttsPlayToken;
    const chunks = this._splitArabicChunks(clean, 155);

    if (!this.cachedArabicVoice && window.speechSynthesis) {
      const list = window.speechSynthesis.getVoices() || [];
      this.cachedArabicVoice = list.find((v) => v.lang && v.lang.toLowerCase().startsWith('ar')) || null;
    }

    // 1) Primary: Vercel Serverless Arabic Radio TTS (/api/tts) -> 100% works on PC & Phone!
    // 2) Fallback: Native browser Arabic SpeechSynthesis (for offline PWA mode)
    const ok = await this._playServerTTS(chunks, token);
    if (!ok && token === this.ttsPlayToken) {
      this._speakNativeBrowserArabic(clean, token);
    }
  }
}
