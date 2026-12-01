import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

// Universal Draco-Compressed .GLB + Mixamo Skeletal Animation + .HDR Environment Loader!
// Drop real 3D models into public/models/ and enable them in public/models/models.json for instant AAA visuals!

export class ModelLibrary {
  constructor() {
    this.gltfLoader = new GLTFLoader();
    this.dracoLoader = new DRACOLoader();
    // Standard Google/Three.js Draco WASM decoder (automatically decodes compressed .glb files!)
    this.dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    this.gltfLoader.setDRACOLoader(this.dracoLoader);

    this.rgbeLoader = new RGBELoader();
    this.cache = new Map();
    this.manifest = null;
    this.loadedCustomSlots = [];
  }

  async loadManifest() {
    try {
      const resp = await fetch('/models/models.json');
      if (resp.ok) this.manifest = await resp.json();
    } catch (_) {
      this.manifest = {};
    }
    return this.manifest;
  }

  async loadGLTF(url) {
    if (this.cache.has(url)) {
      const cached = this.cache.get(url);
      return {
        scene: SkeletonUtils.clone(cached.scene),
        animations: cached.animations || []
      };
    }
    return new Promise((resolve, reject) => {
      this.gltfLoader.load(
        url,
        (gltf) => {
          const root = gltf.scene || new THREE.Group();
          root.traverse((obj) => {
            if (obj.isMesh) {
              obj.castShadow = true;
              obj.receiveShadow = true;
            }
          });
          this.cache.set(url, { scene: root, animations: gltf.animations || [] });
          resolve({
            scene: SkeletonUtils.clone(root),
            animations: gltf.animations || []
          });
        },
        undefined,
        (err) => reject(err)
      );
    });
  }

  // Normalize any dropped-in .GLB model to a desired target height/length and rest its feet on y=0!
  fitModelToSize(root, targetHeight, alignBottom = true, rotY = 0) {
    const wrapper = new THREE.Group();
    root.rotation.y = rotY;
    wrapper.add(root);

    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.y, 0.001);
    const scale = targetHeight / maxDim;
    root.scale.multiplyScalar(scale);

    const box2 = new THREE.Box3().setFromObject(root);
    const c2 = new THREE.Vector3();
    box2.getCenter(c2);
    root.position.x -= c2.x;
    root.position.z -= c2.z;
    if (alignBottom) root.position.y -= box2.min.y;
    else root.position.y -= c2.y;

    return wrapper;
  }

  // Optional Photorealistic HDRI Environment Sky (.hdr from Poly Haven)
  async applyOptionalHDRI(renderer, scene, url) {
    if (!url) return false;
    return new Promise((resolve) => {
      this.rgbeLoader.load(
        url,
        (hdrTex) => {
          hdrTex.mapping = THREE.EquirectangularReflectionMapping;
          const pmrem = new THREE.PMREMGenerator(renderer);
          const envRT = pmrem.fromEquirectangular(hdrTex);
          scene.environment = envRT.texture;
          hdrTex.dispose();
          pmrem.dispose();
          this.loadedCustomSlots.push('HDRI');
          resolve(true);
        },
        undefined,
        () => resolve(false)
      );
    });
  }

  // Loads bundled kush_relic.glb + any user-dropped custom Draco/Mixamo .GLB slots seamlessly!
  async loadAllConfiguredAssets({ renderer, scene, timeShift, glowGoldTex, vehicles, weapons, playerAvatar, monsters, coop }) {
    const cfg = await this.loadManifest();

    // 1. Always load bundled Kushite Relic .GLB
    await this.spawnKushiteRelics(scene, timeShift, glowGoldTex);

    if (!cfg || !cfg.slots) return this.loadedCustomSlots;

    // 2. Optional HDRI Sky Environment
    if (cfg.slots.sky_hdr) {
      await this.applyOptionalHDRI(renderer, scene, cfg.slots.sky_hdr);
    }

    // 3. Optional Custom Vehicle Models (Hilux / Raksha)
    if (cfg.slots.hilux && vehicles?.applyCustomModel) {
      try {
        const gltf = await this.loadGLTF(cfg.slots.hilux);
        vehicles.applyCustomModel('hilux', gltf.scene, this);
        this.loadedCustomSlots.push('Hilux GLB');
      } catch (_) {}
    }
    if (cfg.slots.raksha && vehicles?.applyCustomModel) {
      try {
        const gltf = await this.loadGLTF(cfg.slots.raksha);
        vehicles.applyCustomModel('raksha', gltf.scene, this);
        this.loadedCustomSlots.push('Raksha GLB');
      } catch (_) {}
    }

    // 4. Optional Custom First-Person Weapon Models (AKM / Shotgun / Sniper)
    if (weapons?.applyCustomWeaponModel) {
      for (const wKey of ['akm', 'shotgun', 'sniper']) {
        if (cfg.slots[wKey]) {
          try {
            const gltf = await this.loadGLTF(cfg.slots[wKey]);
            weapons.applyCustomWeaponModel(wKey, gltf.scene, this);
            this.loadedCustomSlots.push(`${wKey.toUpperCase()} GLB`);
          } catch (_) {}
        }
      }
    }

    // 5. Optional Mixamo Skeletal Survivor Model (for 3rd-Person Player + Online Co-op Teammate!)
    if (cfg.slots.survivor) {
      try {
        const gltf = await this.loadGLTF(cfg.slots.survivor);
        if (playerAvatar?.applyMixamoModel) {
          playerAvatar.applyMixamoModel(gltf.scene, gltf.animations, this);
        }
        if (coop?.setCustomFriendAsset) {
          const gltf2 = await this.loadGLTF(cfg.slots.survivor);
          coop.setCustomFriendAsset(gltf2.scene, gltf2.animations, this);
        }
        this.loadedCustomSlots.push('Survivor Mixamo');
      } catch (_) {}
    }

    // 6. Optional Mixamo Skeletal Monster & Boss Models
    if (cfg.slots.monster && monsters?.registerCustomModel) {
      try {
        await this.loadGLTF(cfg.slots.monster);
        monsters.registerCustomModel('monster', cfg.slots.monster, this);
        this.loadedCustomSlots.push('Monster Mixamo');
      } catch (_) {}
    }
    if (cfg.slots.boss && monsters?.registerCustomModel) {
      try {
        await this.loadGLTF(cfg.slots.boss);
        monsters.registerCustomModel('boss', cfg.slots.boss, this);
        this.loadedCustomSlots.push('Boss Mixamo');
      } catch (_) {}
    }

    return this.loadedCustomSlots;
  }

  async spawnKushiteRelics(scene, timeShift, glowGoldTex) {
    try {
      const { scene: baseModel } = await this.loadGLTF('/models/kush_relic.glb');

      const museumRelic = baseModel.clone(true);
      museumRelic.scale.setScalar(1.35);
      museumRelic.position.set(36, 1.45, -165.5);
      scene.add(museumRelic);

      const secretSpots = [
        new THREE.Vector3(-4.5, 0.35, -30),
        new THREE.Vector3(34.0, 0.35, -84),
        new THREE.Vector3(-135.0, 0.35, -142)
      ];
      secretSpots.forEach((pos, idx) => {
        const g = new THREE.Group();
        g.position.copy(pos);
        const clone = baseModel.clone(true);
        clone.scale.setScalar(0.85);
        g.add(clone);
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({
          map: glowGoldTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
        }));
        halo.scale.set(3.8, 3.8, 1);
        halo.position.y = 1.1;
        g.add(halo);
        scene.add(g);
        timeShift.registerSecretRelic(g, pos, idx);
      });

      return museumRelic;
    } catch (_) {
      return null;
    }
  }
}
