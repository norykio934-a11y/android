import * as THREE from 'three';

const MORNING_BG  = new THREE.Color(0x527aa3);
const MORNING_FOG = new THREE.Color(0x7898b8);
const DAY_BG      = new THREE.Color(0x6c96c2);
const DAY_FOG     = new THREE.Color(0x95b2cc);
const SUNSET_BG   = new THREE.Color(0x8a4524);
const SUNSET_FOG  = new THREE.Color(0xb06234);
const NIGHT_BG    = new THREE.Color(0x040712);
const NIGHT_FOG   = new THREE.Color(0x060a16);
const HABOOB_BG   = new THREE.Color(0x3b2010);
const HABOOB_FOG  = new THREE.Color(0x593118);
const STORM_BG    = new THREE.Color(0x111a2b);
const STORM_FOG   = new THREE.Color(0x1c293f);
const RAGE_FOG    = new THREE.Color(0x28080a);
const FLASH_BG    = new THREE.Color(0xa6c4f2);

export class WeatherSystem {
  constructor(scene, hemiLight, dirLight, audio, onWeatherChange, isMobile = false) {
    this.isMobile = isMobile;
    this._tmpBg = new THREE.Color();
    this._tmpFog = new THREE.Color();
    this._tmpSunDir = new THREE.Vector3();
    this.scene = scene;
    this.hemiLight = hemiLight;
    this.dirLight = dirLight;
    this.audio = audio;
    this.onWeatherChange = onWeatherChange;

    // Real 24-Hour Khartoum Day/Night Clock (Starts at 15:30 Golden Afternoon!)
    this.timeHours = 15.5;
    this.hoursPerRealMinute = 1.65;
    this.timeFrozenAtNight = false;

    this.mode = 'clear'; // 'clear' | 'haboob' | 'storm' | 'apocalypse'
    this.autoWeather = false;
    this.autoWeatherTimer = 110.0;

    this.haboobLevel = 0;
    this.rainLevel = 0;
    this.wetness = 0; // 0..1 dynamic Khartoum road/puddle wetness!
    this.windStrength = 0;

    this.lightningFlash = 0;
    this.lightningPhase = 0;
    this.nextBoltTimer = 8.0;
    this.thunderDelay = -1;
    this.thunderVolume = 0.85;

    // Lightning flash boosts dirLight & hemiLight directly (zero extra shader lights!)
    this.boltLight = { intensity: 0 };

    // Dedicated root group for all weather meshes so MobilePerformanceEngine never freezes/merges them
    this.weatherRoot = new THREE.Group();
    this.weatherRoot.name = 'KhartoumWeatherRoot';
    scene.add(this.weatherRoot);

    // --- 1. Swirling Haboob Sandstorm Dust Field ---
    const sandCount = isMobile ? 220 : 680;
    const sandPos = new Float32Array(sandCount * 3);
    for (let i = 0; i < sandCount; i++) {
      sandPos[i * 3]     = (Math.random() - 0.5) * 46;
      sandPos[i * 3 + 1] = 0.2 + Math.random() * 11;
      sandPos[i * 3 + 2] = (Math.random() - 0.5) * 46;
    }
    this.sandGeo = new THREE.BufferGeometry();
    this.sandGeo.setAttribute('position', new THREE.BufferAttribute(sandPos, 3));
    this.sandMat = new THREE.PointsMaterial({ color: 0xd99652, size: 0.25, transparent: true, opacity: 0.0, depthWrite: false });
    this.sandPoints = new THREE.Points(this.sandGeo, this.sandMat);
    this.sandPoints.frustumCulled = false;
    this.weatherRoot.add(this.sandPoints);

    // --- 2. Real 3D Falling Rain Streaks (Single Draw Call LineSegments!) ---
    this.rainCount = isMobile ? 260 : 680;
    const rainPos = new Float32Array(this.rainCount * 6);
    this.rainDrops = [];
    for (let i = 0; i < this.rainCount; i++) {
      const rx = (Math.random() - 0.5) * 44;
      const ry = 0.5 + Math.random() * 20;
      const rz = (Math.random() - 0.5) * 44;
      const spd = 24 + Math.random() * 10;
      const len = 0.72 + Math.random() * 0.48;
      this.rainDrops.push({ x: rx, y: ry, z: rz, spd, len });
      const idx = i * 6;
      rainPos[idx] = rx; rainPos[idx + 1] = ry; rainPos[idx + 2] = rz;
      rainPos[idx + 3] = rx; rainPos[idx + 4] = ry - len; rainPos[idx + 5] = rz;
    }
    this.rainGeo = new THREE.BufferGeometry();
    this.rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    this.rainMat = new THREE.LineBasicMaterial({
      color: 0xc8e4ff,
      transparent: true,
      opacity: 0.0,
      depthWrite: false
    });
    this.rainLines = new THREE.LineSegments(this.rainGeo, this.rainMat);
    this.rainLines.visible = false;
    this.rainLines.frustumCulled = false;
    this.weatherRoot.add(this.rainLines);

    // --- 3. Pooled Asphalt Rain Splash Ripple Rings ---
    this.splashGroup = new THREE.Group();
    this.splashGroup.visible = false;
    this.weatherRoot.add(this.splashGroup);
    this.splashes = [];
    const splashCount = isMobile ? 14 : 26;
    const splashGeo = new THREE.RingGeometry(0.08, 0.14, 12);
    splashGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < splashCount; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xdbeafe,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(splashGeo, mat);
      mesh.position.set(0, 0.06, 0);
      this.splashGroup.add(mesh);
      this.splashes.push({
        mesh,
        mat,
        life: Math.random() * 0.45,
        maxLife: 0.36 + Math.random() * 0.18
      });
    }

    // --- 4. Multi-Branch Volumetric 3D Lightning Bolt ---
    this.boltGroup = new THREE.Group();
    this.boltGroup.visible = false;
    this.boltMat = new THREE.LineBasicMaterial({ color: 0xf0f8ff, transparent: true, opacity: 0 });
    this.boltGlowMat = new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0, blending: THREE.AdditiveBlending });

    const trunkPts = [
      new THREE.Vector3(0, 128, 0),
      new THREE.Vector3(7, 98, 4),
      new THREE.Vector3(-8, 72, -3),
      new THREE.Vector3(5, 44, 5),
      new THREE.Vector3(-4, 18, 2),
      new THREE.Vector3(2, 0, 0)
    ];
    const branch1Pts = [
      new THREE.Vector3(-8, 72, -3),
      new THREE.Vector3(-22, 52, 8),
      new THREE.Vector3(-31, 30, 14)
    ];
    const branch2Pts = [
      new THREE.Vector3(5, 44, 5),
      new THREE.Vector3(19, 26, -7),
      new THREE.Vector3(25, 11, -12)
    ];
    this.boltLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(trunkPts), this.boltMat);
    const b1 = new THREE.Line(new THREE.BufferGeometry().setFromPoints(branch1Pts), this.boltGlowMat);
    const b2 = new THREE.Line(new THREE.BufferGeometry().setFromPoints(branch2Pts), this.boltGlowMat);
    this.boltGroup.add(this.boltLine, b1, b2);
    this.weatherRoot.add(this.boltGroup);

    // Optional Atmospheric Screen Lens Element
    this._lensEl = document.getElementById('weather-lens-fx');
    this._lastLensTick = 0;
  }

  getSunDirection() {
    if (!this.isNight()) {
      const sunAngle = ((this.timeHours - 6) / 12) * Math.PI;
      return this._tmpSunDir.set(Math.cos(sunAngle), Math.max(0.14, Math.sin(sunAngle)), -0.62).normalize();
    }
    return this._tmpSunDir.set(-0.35, 0.34, -0.88).normalize();
  }

  isNight() {
    return this.timeHours >= 19.0 || this.timeHours < 5.75;
  }

  isRaining() {
    return this.mode === 'storm' || this.mode === 'apocalypse' || this.rainLevel > 0.15;
  }

  getFormattedClock() {
    const h = Math.floor(this.timeHours) % 24;
    const m = Math.floor((this.timeHours - Math.floor(this.timeHours)) * 60);
    const pad = (n) => (n < 10 ? '0' + n : String(n));
    const phase = h >= 6 && h < 12 ? 'صباحاً' : (h >= 12 && h < 17 ? 'عصراً' : (h >= 17 && h < 19 ? 'غروب' : 'ليلاً'));
    return `${pad(h)}:${pad(m)} ${phase}`;
  }

  setTime(hours) {
    this.timeHours = ((hours % 24) + 24) % 24;
  }

  setAutoWeather(enabled) {
    this.autoWeather = !!enabled;
    if (this.autoWeather) this.autoWeatherTimer = 75 + Math.random() * 45;
  }

  setMode(newMode, announce = true) {
    if (this.mode === newMode) return;
    this.mode = newMode;
    if (newMode === 'storm' || newMode === 'apocalypse') this.nextBoltTimer = 1.4;
    if (announce && this.onWeatherChange) this.onWeatherChange(newMode);
  }

  triggerLightning(positionHint = null) {
    this.lightningFlash = 1.0;
    this.lightningPhase = 0;
    const strikeDist = 45 + Math.random() * 85;
    // Authentic speed-of-sound thunder delay (closer bolts rumble louder & sooner!)
    this.thunderDelay = 0.25 + (strikeDist / 130) * 1.15;
    this.thunderVolume = THREE.MathUtils.clamp(1.0 - (strikeDist - 40) / 145, 0.45, 0.98);
    if (positionHint) {
      const ang = Math.random() * Math.PI * 2;
      this.boltGroup.position.set(
        positionHint.x + Math.cos(ang) * strikeDist,
        0,
        positionHint.z + Math.sin(ang) * strikeDist
      );
      this.boltGroup.rotation.y = Math.random() * Math.PI * 2;
    }
  }

  _computeSkyForHour(h) {
    const bg = this._tmpBg;
    const fog = this._tmpFog;
    let hemiInt = 1.05;
    let dirInt = 1.35;
    const sunAngle = ((h - 6) / 12) * Math.PI;

    if (h >= 6 && h < 9) {
      const t = (h - 6) / 3;
      bg.lerpColors(SUNSET_BG, MORNING_BG, t);
      fog.lerpColors(SUNSET_FOG, MORNING_FOG, t);
      hemiInt = THREE.MathUtils.lerp(1.4, 2.0, t);
      dirInt = THREE.MathUtils.lerp(1.8, 2.5, t);
    } else if (h >= 9 && h < 16.5) {
      const t = Math.min(1, (h - 9) / 2);
      bg.lerpColors(MORNING_BG, DAY_BG, t);
      fog.lerpColors(MORNING_FOG, DAY_FOG, t);
      hemiInt = 2.15;
      dirInt = 2.65;
    } else if (h >= 16.5 && h < 18.75) {
      const t = (h - 16.5) / 2.25;
      bg.lerpColors(DAY_BG, SUNSET_BG, t);
      fog.lerpColors(DAY_FOG, SUNSET_FOG, t);
      hemiInt = THREE.MathUtils.lerp(2.15, 1.35, t);
      dirInt = THREE.MathUtils.lerp(2.65, 1.9, t);
    } else if (h >= 18.75 && h < 20.0) {
      const t = (h - 18.75) / 1.25;
      bg.lerpColors(SUNSET_BG, NIGHT_BG, t);
      fog.lerpColors(SUNSET_FOG, NIGHT_FOG, t);
      hemiInt = THREE.MathUtils.lerp(1.35, 1.0, t);
      dirInt = THREE.MathUtils.lerp(1.9, 1.25, t);
    } else if (h >= 4.75 && h < 6.0) {
      const t = (h - 4.75) / 1.25;
      bg.lerpColors(NIGHT_BG, SUNSET_BG, t);
      fog.lerpColors(NIGHT_FOG, SUNSET_FOG, t);
      hemiInt = THREE.MathUtils.lerp(1.0, 1.4, t);
      dirInt = THREE.MathUtils.lerp(1.25, 1.8, t);
    } else {
      bg.copy(NIGHT_BG);
      fog.copy(NIGHT_FOG);
      hemiInt = 1.0;
      dirInt = 1.25;
    }
    return { bg, fog, hemiInt, dirInt, sunAngle };
  }

  update(dt, elapsed, focusPos, active = true, { sheltered = false } = {}) {
    if (!active) {
      this.audio.setHaboobVolume(0);
      if (this.audio.setRainVolume) this.audio.setRainVolume(0, false);
      return;
    }

    // Advance 24h Khartoum clock smoothly
    if (!this.timeFrozenAtNight) {
      this.timeHours = (this.timeHours + (this.hoursPerRealMinute / 60) * dt) % 24;
    }

    // Optional Dynamic Khartoum Weather Auto-Cycle
    if (this.autoWeather && this.mode !== 'apocalypse') {
      this.autoWeatherTimer -= dt;
      if (this.autoWeatherTimer <= 0) {
        const pool = ['clear', 'clear', 'haboob', 'storm'];
        const next = pool[Math.floor(Math.random() * pool.length)];
        this.autoWeatherTimer = 85 + Math.random() * 55;
        if (next !== this.mode) this.setMode(next, true);
      }
    }

    const sky = this._computeSkyForHour(this.timeHours);
    const nightNow = this.isNight();

    if (!nightNow) {
      this.dirLight.position.set(Math.cos(sky.sunAngle) * 120, Math.max(18, Math.sin(sky.sunAngle) * 110), -110);
      this.dirLight.color.setHex(this.timeHours > 16.5 ? 0xffa44d : 0xfff3d8);
    } else {
      this.dirLight.position.set(-72, 85, -248);
      this.dirLight.color.setHex(0xffb857);
    }

    // Smoothly transition Haboob, Rain, Wetness & Wind levels
    const targetHaboob = (this.mode === 'haboob') ? 1.0 : (this.mode === 'apocalypse' ? 0.52 : 0.0);
    const targetRain = (this.mode === 'storm') ? 1.0 : (this.mode === 'apocalypse' ? 0.85 : 0.0);
    this.haboobLevel = THREE.MathUtils.lerp(this.haboobLevel, targetHaboob, dt * 0.65);
    this.rainLevel = THREE.MathUtils.lerp(this.rainLevel, targetRain, dt * 0.72);
    this.windStrength = Math.max(this.haboobLevel * 1.15, this.rainLevel * 0.75);

    if (this.rainLevel > 0.15) {
      this.wetness = Math.min(1.0, this.wetness + 0.16 * this.rainLevel * dt);
    } else {
      this.wetness = Math.max(0.0, this.wetness - 0.045 * dt);
    }

    // Spatial/Sheltered Weather Audio (muffles softly inside car cockpit or Safe House!)
    this.audio.setHaboobVolume(this.haboobLevel * (sheltered ? 0.45 : 1.0));
    if (this.audio.setRainVolume) {
      this.audio.setRainVolume(this.rainLevel, sheltered);
    }

    // Lightning & Delayed Thunder
    if (this.mode === 'storm' || this.mode === 'apocalypse' || this.mode === 'haboob') {
      this.nextBoltTimer -= dt;
      if (this.nextBoltTimer <= 0) {
        this.triggerLightning(focusPos);
        this.nextBoltTimer = this.mode === 'apocalypse'
          ? (3.6 + Math.random() * 4.0)
          : (this.mode === 'storm' ? (5.2 + Math.random() * 5.8) : (13.0 + Math.random() * 9.0));
      }
    }

    if (this.thunderDelay > 0) {
      this.thunderDelay -= dt;
      if (this.thunderDelay <= 0) {
        this.audio.play('thunder', { volume: this.mode === 'haboob' ? 0.5 : this.thunderVolume, pitchVar: 0.09 });
      }
    }

    // Realistic Double-Strike Lightning Flash Envelope
    let flicker = 0;
    if (this.lightningFlash > 0) {
      this.lightningPhase += dt;
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 2.4);
      const doublePulse = (this.lightningPhase > 0.09 && this.lightningPhase < 0.17) ? 0.25 : 1.0;
      flicker = this.lightningFlash * doublePulse;
    }

    const baseBg = sky.bg.lerp(HABOOB_BG, this.haboobLevel);
    const baseFog = sky.fog.lerp(HABOOB_FOG, this.haboobLevel);
    if (this.rainLevel > 0.02) {
      baseBg.lerp(STORM_BG, this.rainLevel * (nightNow ? 0.45 : 0.72));
      baseFog.lerp(STORM_FOG, this.rainLevel * (nightNow ? 0.45 : 0.75));
    }
    if (this.mode === 'apocalypse') baseFog.lerp(RAGE_FOG, 0.55);
    if (flicker > 0.04) {
      baseBg.lerp(FLASH_BG, flicker * 0.62);
      baseFog.lerp(FLASH_BG, flicker * 0.36);
    }

    this.scene.background.copy(baseBg);
    this.scene.fog.color.copy(baseFog);
    const baseDensity = nightNow ? 0.0132 : 0.0052;
    const targetDensity = baseDensity + this.haboobLevel * 0.032 + this.rainLevel * 0.0075;
    this.scene.fog.density = THREE.MathUtils.lerp(this.scene.fog.density, targetDensity, dt * 1.4);

    this.boltLight.intensity = flicker * 5.2;
    this.boltGroup.visible = flicker > 0.05;
    if (this.boltGroup.visible) {
      this.boltMat.opacity = Math.min(1, flicker * 1.1);
      this.boltGlowMat.opacity = Math.min(0.85, flicker * 0.85);
    }

    const stormDim = this.rainLevel * (nightNow ? 0.12 : 0.45);
    this.hemiLight.intensity = Math.max(0.45, sky.hemiInt - stormDim - this.haboobLevel * 0.22 + flicker * 2.8);
    this.dirLight.intensity = Math.max(0.35, sky.dirInt - stormDim * 1.4 - this.haboobLevel * 0.45 + flicker * 3.1);

    // Update Swirling Haboob Dust Field
    this.sandMat.opacity = this.haboobLevel * 0.76;
    this.sandPoints.visible = this.haboobLevel > 0.03;
    if (this.sandPoints.visible && focusPos) {
      this.sandPoints.position.set(focusPos.x, 0, focusPos.z);
      const arr = this.sandGeo.attributes.position.array;
      const windSpeed = 25 * this.haboobLevel;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += windSpeed * dt;
        arr[i + 1] += Math.sin(elapsed * 4 + i) * 0.65 * dt;
        arr[i + 2] += windSpeed * 0.38 * dt;
        if (arr[i] > 23) arr[i] = -23;
        if (arr[i + 2] > 23) arr[i + 2] = -23;
        if (arr[i + 1] < 0.2 || arr[i + 1] > 11) arr[i + 1] = 0.5 + Math.random() * 9;
      }
      this.sandGeo.attributes.position.needsUpdate = true;
    }

    // Update 3D Falling Rain Streaks + Asphalt Splash Ripples
    const showRain = this.rainLevel > 0.04 && !!focusPos;
    this.rainLines.visible = showRain;
    this.splashGroup.visible = showRain;
    if (showRain) {
      this.rainMat.opacity = Math.min(0.58, this.rainLevel * 0.55);
      this.rainLines.position.set(focusPos.x, 0, focusPos.z);
      const rArr = this.rainGeo.attributes.position.array;
      const windX = (5.2 + Math.sin(elapsed * 1.3) * 2.6) * this.rainLevel;
      const windZ = (2.1 + Math.cos(elapsed * 0.9) * 1.4) * this.rainLevel;

      for (let i = 0; i < this.rainCount; i++) {
        const d = this.rainDrops[i];
        d.x += windX * dt;
        d.y -= d.spd * dt;
        d.z += windZ * dt;
        if (d.y < 0.1) {
          d.y = 17 + Math.random() * 5;
          d.x = (Math.random() - 0.5) * 44;
          d.z = (Math.random() - 0.5) * 44;
        }
        if (d.x > 22) d.x -= 44;
        else if (d.x < -22) d.x += 44;
        if (d.z > 22) d.z -= 44;
        else if (d.z < -22) d.z += 44;

        const idx = i * 6;
        const slantX = windX * 0.032;
        const slantZ = windZ * 0.032;
        rArr[idx]     = d.x;
        rArr[idx + 1] = d.y;
        rArr[idx + 2] = d.z;
        rArr[idx + 3] = d.x + slantX;
        rArr[idx + 4] = d.y - d.len;
        rArr[idx + 5] = d.z + slantZ;
      }
      this.rainGeo.attributes.position.needsUpdate = true;

      // Animate Asphalt Ground Splash Rings around Player
      for (let i = 0; i < this.splashes.length; i++) {
        const sp = this.splashes[i];
        sp.life -= dt;
        if (sp.life <= 0) {
          sp.life = sp.maxLife;
          sp.mesh.position.set(
            focusPos.x + (Math.random() - 0.5) * 24,
            0.06,
            focusPos.z + (Math.random() - 0.5) * 24
          );
          sp.mesh.scale.setScalar(0.35);
        }
        const prog = 1 - sp.life / sp.maxLife;
        sp.mesh.scale.setScalar(0.35 + prog * 1.9);
        sp.mat.opacity = (1 - prog) * 0.42 * this.rainLevel;
      }
    }

    // Subtle Atmospheric Lens Edge Vignette (throttled to ~10 Hz!)
    if (this._lensEl && elapsed - this._lastLensTick > 0.1) {
      this._lastLensTick = elapsed;
      if (flicker > 0.25) {
        this._lensEl.style.opacity = String(Math.min(0.42, flicker * 0.38));
        this._lensEl.style.background = 'radial-gradient(circle, rgba(224,242,254,0.18) 20%, rgba(186,230,253,0.48) 100%)';
      } else if (this.rainLevel > 0.1 && !sheltered) {
        this._lensEl.style.opacity = String((this.rainLevel * 0.48).toFixed(2));
        this._lensEl.style.background = 'radial-gradient(circle, transparent 58%, rgba(56,189,248,0.28) 100%)';
      } else if (this.haboobLevel > 0.1 && !sheltered) {
        this._lensEl.style.opacity = String((this.haboobLevel * 0.62).toFixed(2));
        this._lensEl.style.background = 'radial-gradient(circle, transparent 44%, rgba(180,95,30,0.52) 100%)';
      } else {
        this._lensEl.style.opacity = '0';
      }
    }
  }
}
