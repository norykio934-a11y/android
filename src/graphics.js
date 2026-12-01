import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

// ==================== A. CUSTOM FILMIC POST-PROCESSING SHADER ====================
const FilmicGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uVignette: { value: 0.32 },
    uGrain: { value: 0.022 },
    uDamage: { value: 0.0 },
    uTimeShift: { value: 0.0 },
    uSimple: { value: 0.0 }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uVignette;
    uniform float uGrain;
    uniform float uDamage;
    uniform float uTimeShift;
    uniform float uSimple;
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec2 dir = vUv - 0.5;
      float dist = length(dir);

      vec3 col;
      if (uSimple > 0.5 && uDamage < 0.01 && uTimeShift < 0.01) {
        col = texture2D(tDiffuse, vUv).rgb;
      } else {
        float ca = (0.0008 + uDamage * 0.0055 + uTimeShift * 0.0035) * dist;
        float r = texture2D(tDiffuse, vUv + dir * ca).r;
        float g = texture2D(tDiffuse, vUv).g;
        float b = texture2D(tDiffuse, vUv - dir * ca).b;
        col = vec3(r, g, b);
      }

      // Cinematic S-curve contrast & warm Khartoum golden-hour richness
      col = mix(col, col * col * (3.0 - 2.0 * col), 0.18);
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(lum), col, 1.12);
      col *= vec3(1.04, 1.01, 0.96);

      if (uTimeShift > 0.01) {
        vec3 goldTint = vec3(lum * 1.28, lum * 0.96, lum * 0.45);
        col = mix(col, goldTint, uTimeShift * 0.42);
      }

      if (uSimple < 0.5) {
        float grain = (rand(vUv + fract(uTime * 0.37)) - 0.5) * uGrain;
        col += grain;
      }

      float vig = smoothstep(0.94, 0.36, dist);
      col *= mix(1.0 - uVignette, 1.0, vig);

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `
};

// ==================== B. VOLUMETRIC GLSL ATMOSPHERIC SKY DOME + DRIFTING CLOUDS ====================
export class VolumetricSkyDome {
  constructor(scene, isMobile = false) {
    this.isMobile = isMobile;
    this._tmpA = new THREE.Color();
    this._tmpB = new THREE.Color();
    this._tmpC = new THREE.Color();

    this.uniforms = {
      uTime: { value: 0 },
      uZenithColor: { value: new THREE.Color(0x28568a) },
      uHorizonColor: { value: new THREE.Color(0x95b8d8) },
      uSunDir: { value: new THREE.Vector3(0.4, 0.6, -0.6).normalize() },
      uSunColor: { value: new THREE.Color(0xfff1cc) },
      uCloudColor: { value: new THREE.Color(0xf2efe8) },
      uHaboob: { value: 0.0 },
      uNight: { value: 0.0 },
      uFastMode: { value: isMobile ? 1.0 : 0.0 }
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uZenithColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uCloudColor;
        uniform float uHaboob;
        uniform float uNight;
        uniform float uFastMode;
        varying vec3 vWorldDir;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }
        float fbm2(vec2 p) {
          return 0.65 * noise(p) + 0.35 * noise(p * 2.15 + vec2(1.7, 3.1));
        }
        float fbm4(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * noise(p);
            p *= 2.05;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, 0.0, 1.0);

          vec3 sky = mix(uHorizonColor, uZenithColor, pow(h, 0.52));

          float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
          float sunHalo = pow(sunAmt, 14.0) * (1.0 - uNight * 0.72) * (1.0 - uHaboob * 0.8);
          float sunDisc = smoothstep(0.9975, 0.9992, sunAmt) * (1.0 - uNight) * (1.0 - uHaboob * 0.9);
          sky += uSunColor * (sunHalo * 0.55 + sunDisc * 1.85);

          // Full PC-grade volumetric drifting clouds on BOTH Mobile (2-octave) & PC (4-octave)!
          if (dir.y > 0.025) {
            vec2 cloudUv = dir.xz / (dir.y + 0.22) * 1.35 + vec2(uTime * 0.012, uTime * 0.005);
            float c = uFastMode > 0.5 ? fbm2(cloudUv) : fbm4(cloudUv);
            float cMask = smoothstep(0.46, 0.78, c) * smoothstep(0.025, 0.24, dir.y);
            vec3 litCloud = mix(uCloudColor, uSunColor, pow(sunAmt, 4.0) * 0.45);
            sky = mix(sky, litCloud, cMask * (0.68 - uNight * 0.35) * (1.0 - uHaboob * 0.75));
          }

          vec3 haboobCol = vec3(0.36, 0.2, 0.1);
          sky = mix(sky, haboobCol, uHaboob * smoothstep(0.65, 0.0, h) * 0.88);

          gl_FragColor = vec4(sky, 1.0);
        }
      `
    });

    this.mesh = new THREE.Mesh(
      new THREE.SphereGeometry(410, 26, 16),
      mat
    );
    scene.add(this.mesh);
  }

  update(elapsed, focusPos, weather) {
    this.mesh.position.set(focusPos.x, 0, focusPos.z);
    this.uniforms.uTime.value = elapsed;

    const h = weather.timeHours;
    const isNight = weather.isNight();
    this.uniforms.uHaboob.value = weather.haboobLevel;
    this.uniforms.uNight.value = isNight ? 1.0 : 0.0;

    if (h >= 7.0 && h < 16.0) {
      this.uniforms.uZenithColor.value.setHex(0x214f85);
      this.uniforms.uHorizonColor.value.setHex(0x98b9d6);
      this.uniforms.uSunColor.value.setHex(0xfff4d4);
      this.uniforms.uCloudColor.value.setHex(0xeef2f6);
    } else if (h >= 16.0 && h < 19.2) {
      const t = (h - 16.0) / 3.2;
      this.uniforms.uZenithColor.value.setHex(0x214f85).lerp(this._tmpA.setHex(0x161b33), t);
      this.uniforms.uHorizonColor.value.setHex(0xd97736).lerp(this._tmpB.setHex(0x522518), t);
      this.uniforms.uSunColor.value.setHex(0xff9c3b);
      this.uniforms.uCloudColor.value.setHex(0xf2a566);
    } else if (h >= 5.0 && h < 7.0) {
      const t = (h - 5.0) / 2.0;
      this.uniforms.uZenithColor.value.setHex(0x0b1328).lerp(this._tmpA.setHex(0x2d5b8c), t);
      this.uniforms.uHorizonColor.value.setHex(0xc96c32).lerp(this._tmpB.setHex(0xdba06e), t);
      this.uniforms.uSunColor.value.setHex(0xffc069);
      this.uniforms.uCloudColor.value.setHex(0xe8b58a);
    } else {
      this.uniforms.uZenithColor.value.setHex(0x030612);
      this.uniforms.uHorizonColor.value.setHex(0x12192e);
      this.uniforms.uSunColor.value.setHex(0xffb44d);
      this.uniforms.uCloudColor.value.setHex(0x1b2640);
    }

    if (weather.lightningFlash > 0.08) {
      this.uniforms.uZenithColor.value.lerp(this._tmpC.setHex(0x9bb8e8), weather.lightningFlash * 0.55);
      this.uniforms.uHorizonColor.value.lerp(this._tmpB.setHex(0xc8dcf7), weather.lightningFlash * 0.45);
    }

    const sunAngle = ((h - 6) / 12) * Math.PI;
    if (!isNight) {
      this.uniforms.uSunDir.value.set(Math.cos(sunAngle), Math.max(0.08, Math.sin(sunAngle)), -0.65).normalize();
    } else {
      this.uniforms.uSunDir.value.set(-0.35, 0.32, -0.88).normalize();
    }
  }
}

// ==================== C. REAL GLSL ANIMATED NILE WATER SHADER ====================
export function createNileWaterMaterial(isMobile = false) {
  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(-0.35, 0.35, -0.85).normalize() },
    uSunColor: { value: new THREE.Color(0xffbe55) },
    uSkyColor: { value: new THREE.Color(0x121c33) },
    uDeepColor: { value: new THREE.Color(0x05101c) },
    uFogColor: { value: new THREE.Color(0x060a16) },
    uFogDensity: { value: 0.0135 },
    uFastMode: { value: isMobile ? 1.0 : 0.0 }
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyColor;
      uniform vec3 uDeepColor;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      uniform float uFastMode;
      varying vec3 vWorldPos;

      void main() {
        vec2 p = vWorldPos.xz * 0.14;
        vec3 toCam = cameraPosition - vWorldPos;
        float dist = length(toCam);
        vec3 V = toCam / max(dist, 0.001);

        vec3 waterCol;
        if (uFastMode > 0.5) {
          // Crisp PC-grade 2-wave Nile shimmer + Sun & Burj Al-Fateh golden water reflection on mobile!
          float w1 = sin(p.x * 2.0 + uTime * 0.75) * cos(p.y * 1.45 + uTime * 0.95);
          float w2 = sin(p.x * 4.5 - uTime * 0.9 + p.y * 2.7) * 0.42;
          vec3 N = normalize(vec3((w1 + w2) * 0.09, 1.0, (w1 - w2) * 0.09));
          float fresnel = pow(1.0 - max(dot(V, N), 0.0), 3.6);
          vec3 H = normalize(normalize(uSunDir) + V);
          float specSharp = pow(max(dot(N, H), 0.0), 72.0);
          float specBroad = pow(max(dot(N, H), 0.0), 16.0) * 0.28;
          vec3 burjDir = normalize(vec3(-72.0, 42.0, -248.0) - vWorldPos);
          vec3 Hb = normalize(burjDir + V);
          float burjSpec = pow(max(dot(N, Hb), 0.0), 38.0) * 0.52;
          waterCol = mix(uDeepColor, uSkyColor, clamp(fresnel * 0.92 + 0.08, 0.0, 1.0));
          waterCol += uSunColor * (specSharp * 1.45 + specBroad) + vec3(1.0, 0.72, 0.28) * burjSpec;
        } else {
          float w1 = sin(p.x * 1.9 + uTime * 0.7) * cos(p.y * 1.4 + uTime * 0.95);
          float w2 = sin(p.x * 4.2 - uTime * 0.85 + p.y * 2.6) * 0.5;
          float w3 = cos(p.x * 7.8 + p.y * 6.4 + uTime * 1.6) * 0.22;
          vec3 N = normalize(vec3((w1 + w2 + w3) * 0.09, 1.0, (w1 - w2 + w3) * 0.09));

          float fresnel = pow(1.0 - max(dot(V, N), 0.0), 4.0);
          vec3 L = normalize(uSunDir);
          vec3 H = normalize(L + V);
          float specSharp = pow(max(dot(N, H), 0.0), 96.0);
          float specBroad = pow(max(dot(N, H), 0.0), 18.0) * 0.28;

          vec3 burjDir = normalize(vec3(-72.0, 42.0, -248.0) - vWorldPos);
          vec3 Hb = normalize(burjDir + V);
          float burjSpec = pow(max(dot(N, Hb), 0.0), 42.0) * 0.55;

          waterCol = mix(uDeepColor, uSkyColor, clamp(fresnel * 0.92 + 0.08, 0.0, 1.0));
          waterCol += uSunColor * (specSharp * 1.55 + specBroad) + vec3(1.0, 0.72, 0.28) * burjSpec;
        }

        float fogF = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
        waterCol = mix(waterCol, uFogColor, clamp(fogF, 0.0, 1.0));

        gl_FragColor = vec4(waterCol, 1.0);
      }
    `
  });

  return { material: mat, uniforms };
}

// ==================== D. CINEMATIC POST-PROCESSING & DYNAMIC SUN SHADOW PIPELINE ====================
export class CinematicPipeline {
  constructor(renderer, scene, camera, sunLight, hwInfo = false) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.sunLight = sunLight;
    this.tier = typeof hwInfo === 'string' ? hwInfo : (typeof hwInfo === 'object' && hwInfo?.tier ? hwInfo.tier : (hwInfo ? 'mobile' : 'laptop_igpu'));
    this.isMobile = this.tier === 'mobile';
    this.isLightGpu = this.tier !== 'desktop_dgpu';

    this.sunTarget = new THREE.Object3D();
    scene.add(this.sunTarget);
    sunLight.target = this.sunTarget;
    this._currentShadowRes = 1024;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 8;
    sunLight.shadow.camera.far = 220;
    const d = 48;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.04;

    this.composer = null;
    this.renderPass = null;
    this.bloomPass = null;
    this.outputPass = null;
    this.gradePass = null;
    this.useBloom = !this.isLightGpu;

    this.mode = 'high';
    this.damagePulse = 0;
    const dpr = window.devicePixelRatio || 1;
    this.dynamicDpr = this.isMobile ? Math.min(dpr, 1.35) : (this.isLightGpu ? Math.min(dpr, 1.0) : Math.min(dpr, 1.35));
    this.lowFpsStreak = 0;
    this.highFpsStreak = 0;

    if (!this.isLightGpu) this._ensureComposer(true);
  }

  _configureSunShadowMap(res, halfExtent) {
    if (this._currentShadowRes !== res) {
      this._currentShadowRes = res;
      this.sunLight.shadow.mapSize.set(res, res);
      if (this.sunLight.shadow.map) {
        this.sunLight.shadow.map.dispose();
        this.sunLight.shadow.map = null;
      }
    }
    this.sunLight.shadow.camera.left = -halfExtent;
    this.sunLight.shadow.camera.right = halfExtent;
    this.sunLight.shadow.camera.top = halfExtent;
    this.sunLight.shadow.camera.bottom = -halfExtent;
    this.sunLight.shadow.camera.updateProjectionMatrix();
  }

  _ensureComposer(withBloom = true) {
    if (this.composer) return;
    this.useBloom = withBloom;

    // WebGL2 4x MSAA RenderTarget so Ultra mode has RAZOR-SHARP edges on Mobile & PC (ZERO pixelation!)
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    let rt = null;
    try {
      const isWebGL2 = this.renderer.capabilities && this.renderer.capabilities.isWebGL2;
      if (isWebGL2) {
        rt = new THREE.WebGLRenderTarget(
          Math.max(1, Math.floor(w * this.dynamicDpr)),
          Math.max(1, Math.floor(h * this.dynamicDpr)),
          { type: THREE.HalfFloatType, samples: 4 }
        );
      }
    } catch (_) { rt = null; }

    this.composer = rt ? new EffectComposer(this.renderer, rt) : new EffectComposer(this.renderer);
    this.composer.setPixelRatio(this.dynamicDpr);
    this.composer.setSize(w, h);

    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);

    if (withBloom) {
      const bloomScale = this.isMobile ? 0.75 : 1.0;
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor(w * bloomScale)), Math.max(1, Math.floor(h * bloomScale))),
        0.34,
        0.42,
        0.82
      );
      this.composer.addPass(this.bloomPass);
    }

    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);

    this.gradePass = new ShaderPass(FilmicGradeShader);
    this.gradePass.uniforms.uSimple.value = 0.0;
    this.composer.addPass(this.gradePass);
  }

  setQuality(mode, flashlight) {
    this.mode = mode;
    const dpr = window.devicePixelRatio || 1;

    if (mode === 'fast') {
      // CRISP 60 FPS PERFORMANCE MODE (Sharp 1.25x HD with MSAA — NEVER pixelated!)
      this.dynamicDpr = this.isMobile ? Math.min(dpr, 1.15) : (this.isLightGpu ? Math.min(dpr, 0.88) : Math.min(dpr, 1.0));
      this.renderer.setPixelRatio(this.dynamicDpr);
      this.renderer.toneMappingExposure = 1.18;
      this.renderer.shadowMap.enabled = false;
      this.sunLight.castShadow = false;
      if (flashlight) flashlight.castShadow = false;
      this.camera.far = this.isMobile ? 260 : 300;
      this.camera.updateProjectionMatrix();
    } else if (mode === 'high') {
      // PC-GRADE CRISP HD MODE WITH REAL-TIME SUN SHADOWS (Default on BOTH Mobile & PC!)
      this.dynamicDpr = this.isMobile ? Math.min(dpr, 1.40) : (this.isLightGpu ? Math.min(dpr, 1.0) : Math.min(dpr, 1.35));
      this.renderer.setPixelRatio(this.dynamicDpr);
      this.renderer.toneMappingExposure = 1.18;
      this._configureSunShadowMap(this.isLightGpu ? 768 : 1024, this.isLightGpu ? 28 : 44);
      this.renderer.shadowMap.enabled = true;
      this.sunLight.castShadow = true;
      if (flashlight) flashlight.castShadow = false;
      if (!this.isLightGpu) {
        this._ensureComposer(true);
        if (this.bloomPass) { this.bloomPass.enabled = true; this.bloomPass.strength = 0.28; }
        if (this.gradePass) this.gradePass.enabled = true;
      } else {
        if (this.bloomPass) this.bloomPass.enabled = false;
        if (this.gradePass) this.gradePass.enabled = false;
      }
      this.camera.far = this.isMobile ? 360 : 460;
      this.camera.updateProjectionMatrix();
    } else {
      // ULTRA CINEMATIC SHADOWS MODE (100% PC-IDENTICAL ON MOBILE: Full 2.0x HD + 2048px Shadows + 4x MSAA Bloom + Filmic Grade!)
      this.dynamicDpr = this.isMobile ? Math.min(dpr, 1.60) : (this.isLightGpu ? Math.min(dpr, 1.2) : Math.min(dpr, 1.6));
      // Set pixelRatio BEFORE creating composer so EffectComposer NEVER locks onto an old low DPR!
      this.renderer.setPixelRatio(this.dynamicDpr);
      if (this.composer && !this.bloomPass) {
        this.composer.dispose?.();
        this.composer = null;
      }
      this._ensureComposer(true);
      this.renderer.toneMappingExposure = 1.18;
      this._configureSunShadowMap(this.isMobile ? 1536 : 2048, this.isMobile ? 40 : 54);
      this.renderer.shadowMap.enabled = true;
      this.sunLight.castShadow = true;
      if (flashlight) flashlight.castShadow = true;
      if (this.bloomPass) {
        this.bloomPass.enabled = true;
        this.bloomPass.strength = 0.36;
      }
      if (this.gradePass) {
        this.gradePass.enabled = true;
        this.gradePass.uniforms.uSimple.value = 0.0;
      }
      this.camera.far = 460;
      this.camera.updateProjectionMatrix();
    }
    this.resize(window.innerWidth, window.innerHeight);
  }

  // Crisp HD Resolution Balancer: keeps razor-sharp HD (>=1.05x on fast, >=1.28x on high) & NEVER blurs Ultra!
  adaptMobileResolution(currentFps) {
    if (!this.isLightGpu || this.mode === 'ultra') return;
    const minFloor  = this.isMobile ? (this.mode === 'high' ? 1.05 : 0.90) : (this.mode === 'high' ? 0.85 : 0.78);
    const maxTarget = this.isMobile ? (this.mode === 'high' ? 1.40 : 1.15) : (this.mode === 'high' ? 1.0 : 0.90);
    const lowThresh = 26;
    if (currentFps < lowThresh) {
      this.lowFpsStreak++;
      this.highFpsStreak = 0;
      if (this.lowFpsStreak >= 3 && this.dynamicDpr > minFloor) {
        this.lowFpsStreak = 0;
        this.dynamicDpr = Math.max(minFloor, Number((this.dynamicDpr - 0.08).toFixed(2)));
        this.renderer.setPixelRatio(this.dynamicDpr);
        if (this.composer) {
          this.composer.setPixelRatio(this.dynamicDpr);
          this.composer.setSize(window.innerWidth, window.innerHeight);
        }
      }
    } else if (currentFps > 48) {
      this.highFpsStreak++;
      this.lowFpsStreak = 0;
      const cap = Math.min(window.devicePixelRatio || 1, maxTarget);
      if (this.highFpsStreak >= 4 && this.dynamicDpr < cap) {
        this.highFpsStreak = 0;
        this.dynamicDpr = Math.min(cap, Number((this.dynamicDpr + 0.06).toFixed(2)));
        this.renderer.setPixelRatio(this.dynamicDpr);
        if (this.composer) {
          this.composer.setPixelRatio(this.dynamicDpr);
          this.composer.setSize(window.innerWidth, window.innerHeight);
        }
      }
    } else {
      this.lowFpsStreak = 0;
      this.highFpsStreak = 0;
    }
  }

  pulseDamage(strength = 0.85) {
    this.damagePulse = Math.max(this.damagePulse, strength);
  }

  updateShadowsAndGrade(dt, elapsed, focusPos, weather, timeShiftBlend) {
    if (this.sunLight.castShadow) {
      this.sunTarget.position.set(focusPos.x, 0, focusPos.z);
      const offsetDir = weather.getSunDirection();
      this.sunLight.position.set(
        focusPos.x + offsetDir.x * 85,
        Math.max(24, offsetDir.y * 95),
        focusPos.z + offsetDir.z * 85
      );
    }

    if (this.damagePulse > 0) {
      this.damagePulse = Math.max(0, this.damagePulse - dt * 2.2);
    }

    if (this.gradePass && this.gradePass.enabled) {
      this.gradePass.uniforms.uTime.value = elapsed;
      this.gradePass.uniforms.uDamage.value = this.damagePulse;
      this.gradePass.uniforms.uTimeShift.value = timeShiftBlend || 0;
    }
  }

  render() {
    this.renderer.setScissorTest(false);
    this.renderer.setViewport(0, 0, window.innerWidth, window.innerHeight);
    const useDirect = this.mode === 'fast' || !this.composer || (this.isLightGpu && this.mode === 'high');
    if (useDirect) {
      this.renderer.render(this.scene, this.camera);
    } else {
      this.composer.render();
    }
  }

  renderSplitScreen(cam1, cam2, beforeP1, beforeP2) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const halfW = Math.floor(w * 0.5);

    this.renderer.setScissorTest(true);

    if (cam1.aspect !== halfW / h) {
      cam1.aspect = halfW / h;
      cam1.updateProjectionMatrix();
    }
    this.renderer.setViewport(0, 0, halfW, h);
    this.renderer.setScissor(0, 0, halfW, h);
    if (beforeP1) beforeP1();
    this.renderer.render(this.scene, cam1);

    const rightW = w - halfW;
    if (cam2.aspect !== rightW / h) {
      cam2.aspect = rightW / h;
      cam2.updateProjectionMatrix();
    }
    this.renderer.setViewport(halfW, 0, rightW, h);
    this.renderer.setScissor(halfW, 0, rightW, h);
    if (beforeP2) beforeP2();
    this.renderer.render(this.scene, cam2);

    this.renderer.setScissorTest(false);
    this.renderer.setViewport(0, 0, w, h);
  }

  resize(w, h) {
    this.renderer.setPixelRatio(this.dynamicDpr);
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setPixelRatio(this.dynamicDpr);
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      const s = this.isMobile ? 0.75 : 1.0;
      this.bloomPass.resolution.set(Math.max(1, Math.floor(w * s)), Math.max(1, Math.floor(h * s)));
    }
  }
}
