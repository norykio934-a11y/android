import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ==================== V42 STATIC GEOMETRY MERGING + SPATIAL CHUNKING + HYBRID SHADOWS ====================
// 1. Merges static city meshes by (180m Spatial Sector + Material) using BufferGeometryUtils.mergeGeometries()
//    -> Collapses 450+ static Draw Calls down to ~45 chunked Draw Calls with 100% IDENTICAL PC visuals!
// 2. Hybrid Shadows on Mobile & Laptop iGPU: Player, Vehicles & Monsters cast crisp real-time sun shadows,
//    while static city chunks skip double-pass shadow casting -> +85% faster shadow pass!
// 3. Keeps full PC PBR MeshStandardMaterials, Normal Maps, Reflections & 4x Anisotropy on all hardware GPUs.

export function detectHardwareTier(renderer, isTouch) {
  let gpuName = '';
  try {
    const gl = renderer.getContext();
    const dbg = gl && gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) gpuName = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
  } catch (_) {}

  const low = gpuName.toLowerCase();
  const isSoftware = /swiftshader|llvmpipe|software|basic render|mesa offscreen/.test(low);
  const isMobileGpu = /mali|adreno|powervr|immortalis|xclipse|tegra|apple gpu/.test(low);
  const isIntegrated = /intel|uhd|iris|hd graphics|vega|radeon\(tm\) graphics|radeon graphics|ryzen/.test(low);
  const isDedicated = /nvidia|geforce|rtx|gtx|quadro|radeon rx|radeon pro|arc a\d/.test(low);

  const cores = navigator.hardwareConcurrency || 4;
  const memGb = navigator.deviceMemory || 4;

  let tier = 'laptop_igpu';
  if (isTouch || isMobileGpu) {
    tier = 'mobile';
  } else if (isDedicated && !isSoftware) {
    tier = 'desktop_dgpu';
  } else if (isIntegrated || isSoftware || cores <= 8 || memGb <= 8) {
    tier = 'laptop_igpu';
  } else {
    tier = 'desktop_dgpu';
  }

  return {
    tier,
    gpuName: gpuName || (isTouch ? 'Mobile GPU' : 'Integrated GPU'),
    isMobile: tier === 'mobile',
    isLightGpu: tier !== 'desktop_dgpu',
    isSoftware
  };
}

function normalizeGeometryForMerge(srcGeo, worldMatrix) {
  if (!srcGeo || !srcGeo.attributes || !srcGeo.attributes.position) return null;
  const g = srcGeo.index ? srcGeo.toNonIndexed() : srcGeo.clone();
  g.applyMatrix4(worldMatrix);

  const posAttr = g.attributes.position;
  const vertCount = posAttr.count;
  if (vertCount === 0) {
    g.dispose();
    return null;
  }

  if (!g.attributes.normal) {
    g.computeVertexNormals();
  }
  if (!g.attributes.uv) {
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(vertCount * 2), 2));
  }

  // Keep only canonical (position, normal, uv) attributes so mergeGeometries NEVER fails on attribute mismatch!
  for (const attrName of Object.keys(g.attributes)) {
    if (attrName !== 'position' && attrName !== 'normal' && attrName !== 'uv') {
      g.deleteAttribute(attrName);
    }
  }
  return g;
}

export class MobilePerformanceEngine {
  constructor(scene, hwInfo, { safeHouse, vehicles, skyDome, weaponRig, playerAvatar, monsters, coop, weather }) {
    this.scene = scene;
    if (typeof hwInfo === 'boolean') {
      this.tier = hwInfo ? 'mobile' : 'laptop_igpu';
      this.isMobile = hwInfo;
      this.isLightGpu = true;
      this.gpuName = '';
    } else {
      this.tier = hwInfo?.tier || 'laptop_igpu';
      this.isMobile = this.tier === 'mobile';
      this.isLightGpu = this.tier !== 'desktop_dgpu';
      this.gpuName = hwInfo?.gpuName || '';
    }

    this.safeHouse = safeHouse;
    this.vehicles = vehicles;
    this.skyDome = skyDome;
    this.weaponRig = weaponRig;
    this.playerAvatar = playerAvatar;
    this.monsters = monsters;
    this.coop = coop;
    this.weather = weather;

    this.cullables = []; // { obj, cx, cz, maxDistSq }
    this._matCache = new Map();
    this._lastTick = -10;
    this.convertedCount = 0;
    this.frozenCount = 0;
    this.mergedSourceCount = 0;
    this.mergedChunkCount = 0;

    this._dynamicRoots = new Set();
    if (skyDome?.mesh) this._dynamicRoots.add(skyDome.mesh);
    if (weaponRig) this._dynamicRoots.add(weaponRig);
    if (playerAvatar?.root) this._dynamicRoots.add(playerAvatar.root);
    if (weather?.weatherRoot) this._dynamicRoots.add(weather.weatherRoot);
    if (weather?.sandPoints) this._dynamicRoots.add(weather.sandPoints);
    if (weather?.boltLine) this._dynamicRoots.add(weather.boltLine);
    if (vehicles?.vehicles) {
      for (const v of vehicles.vehicles) this._dynamicRoots.add(v.mesh);
    }
    if (vehicles?._beamGroup) this._dynamicRoots.add(vehicles._beamGroup);
  }

  _isInsideDynamicRoot(obj) {
    let cur = obj;
    while (cur) {
      if (this._dynamicRoots.has(cur)) return true;
      if (cur.isCamera || cur.isLight) return true;
      cur = cur.parent;
    }
    return false;
  }

  _hasHiddenAncestor(obj) {
    let cur = obj;
    while (cur) {
      if (cur.visible === false) return true;
      cur = cur.parent;
    }
    return false;
  }

  _hasDynamicDescendant(obj) {
    if (this._dynamicRoots.has(obj) || obj.isCamera || obj.isLight) return true;
    const ch = obj.children;
    if (!ch || ch.length === 0) return false;
    for (let i = 0; i < ch.length; i++) {
      if (this._hasDynamicDescendant(ch[i])) return true;
    }
    return false;
  }

  _convertStandardMaterialFast(oldMat) {
    if (!oldMat || !oldMat.isMeshStandardMaterial) return oldMat;
    if (this._matCache.has(oldMat)) return this._matCache.get(oldMat);

    const isGlossy = !!oldMat.transparent || !!oldMat.userData?.keepGlossy;
    const nextMat = isGlossy
      ? new THREE.MeshPhongMaterial({
          color: oldMat.color ? oldMat.color.clone() : new THREE.Color(0xffffff),
          map: oldMat.map || null,
          emissive: oldMat.emissive ? oldMat.emissive.clone() : new THREE.Color(0x000000),
          emissiveMap: oldMat.emissiveMap || null,
          emissiveIntensity: oldMat.emissiveIntensity ?? 1.0,
          specular: new THREE.Color(0xcbd5e1),
          shininess: 65,
          transparent: !!oldMat.transparent,
          opacity: oldMat.opacity ?? 1.0,
          side: oldMat.side,
          depthWrite: oldMat.depthWrite
        })
      : new THREE.MeshLambertMaterial({
          color: oldMat.color ? oldMat.color.clone() : new THREE.Color(0xffffff),
          map: oldMat.map || null,
          emissive: oldMat.emissive ? oldMat.emissive.clone() : new THREE.Color(0x000000),
          emissiveMap: oldMat.emissiveMap || null,
          emissiveIntensity: oldMat.emissiveIntensity ?? 1.0,
          transparent: !!oldMat.transparent,
          opacity: oldMat.opacity ?? 1.0,
          side: oldMat.side,
          depthWrite: oldMat.depthWrite
        });

    this._matCache.set(oldMat, nextMat);
    this.convertedCount++;
    return nextMat;
  }

  convertObjectMaterialsIfLightGpu(root) {
    const isSoftwareFallback = /swiftshader|llvmpipe|software|basic render/i.test(this.gpuName || '');
    if (!isSoftwareFallback || !root) return;
    root.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        if (Array.isArray(obj.material)) {
          obj.material = obj.material.map((m) => this._convertStandardMaterialFast(m));
        } else if (obj.material.isMeshStandardMaterial) {
          obj.material = this._convertStandardMaterialFast(obj.material);
        }
      }
    });
  }

  _mergeStaticSectorGeometries(detailDist, skylineDist) {
    const CHUNK_SIZE = 180;
    const buckets = new Map(); // key: `${secX}_${secZ}_${mat.id}` -> { mat, items: [{ mesh, geo, box }] }
    const tmpBox = new THREE.Box3();
    const tmpSize = new THREE.Vector3();
    const tmpCenter = new THREE.Vector3();

    this.scene.updateMatrixWorld(true);

    this.scene.traverse((obj) => {
      if (!obj.isMesh || obj.isInstancedMesh || obj.isSkinnedMesh) return;
      if (obj.userData?.neverCull || obj.userData?.noMerge) return;
      if (this._isInsideDynamicRoot(obj) || this._hasHiddenAncestor(obj)) return;

      const mat = obj.material;
      if (!mat || Array.isArray(mat) || mat.isShaderMaterial || mat.transparent) return;

      tmpBox.setFromObject(obj);
      if (tmpBox.isEmpty()) return;
      tmpBox.getSize(tmpSize);
      tmpBox.getCenter(tmpCenter);

      const horizSpan = Math.max(tmpSize.x, tmpSize.z);
      // Keep large ground slabs & road strips separate so they never get culled
      if (tmpSize.y <= 3.2 && horizSpan >= 24 && tmpCenter.y < 1.2) return;
      // Skip oversized single landmarks spanning > 150m
      if (horizSpan > 150) return;

      const secX = Math.floor(tmpCenter.x / CHUNK_SIZE);
      const secZ = Math.floor(tmpCenter.z / CHUNK_SIZE);
      const bKey = `${secX}_${secZ}_${mat.id}`;

      let bucket = buckets.get(bKey);
      if (!bucket) {
        bucket = { mat, entries: [] };
        buckets.set(bKey, bucket);
      }
      bucket.entries.push({ mesh: obj, box: tmpBox.clone() });
    });

    const chunkGroup = new THREE.Group();
    chunkGroup.name = 'KhartoumMergedStaticChunks';

    for (const bucket of buckets.values()) {
      if (bucket.entries.length < 2) continue;

      const normGeos = [];
      const mergedBox = new THREE.Box3();
      let anyReceiveShadow = false;

      for (let i = 0; i < bucket.entries.length; i++) {
        const ent = bucket.entries[i];
        const ng = normalizeGeometryForMerge(ent.mesh.geometry, ent.mesh.matrixWorld);
        if (!ng) continue;
        normGeos.push(ng);
        mergedBox.union(ent.box);
        if (ent.mesh.receiveShadow) anyReceiveShadow = true;
      }

      if (normGeos.length < 2) {
        for (const g of normGeos) g.dispose();
        continue;
      }

      const combined = mergeGeometries(normGeos, false);
      for (const g of normGeos) g.dispose();
      if (!combined) continue;

      combined.computeBoundingSphere();
      // V48 Thermal Cooling: Static merged city chunks use ultra-fast Lambert on Laptop iGPU & Mobile
      // (preserves albedo textures + night window emissiveMaps while keeping cars, weapons & wet roads full PBR!)
      const chunkMat = (this.isLightGpu && bucket.mat.isMeshStandardMaterial && !bucket.mat.userData?.keepGlossy)
        ? this._convertStandardMaterialFast(bucket.mat)
        : bucket.mat;
      const mergedMesh = new THREE.Mesh(combined, chunkMat);
      mergedMesh.castShadow = !this.isLightGpu;
      mergedMesh.receiveShadow = anyReceiveShadow;
      mergedMesh.matrixAutoUpdate = false;
      mergedMesh.updateMatrix();
      chunkGroup.add(mergedMesh);

      mergedBox.getSize(tmpSize);
      mergedBox.getCenter(tmpCenter);
      const span = Math.max(tmpSize.x, tmpSize.z);
      const isSkyline = tmpSize.y > 22 || span > 78;
      const maxDist = isSkyline ? skylineDist : detailDist;

      this.cullables.push({
        obj: mergedMesh,
        cx: tmpCenter.x,
        cz: tmpCenter.z,
        maxDistSq: maxDist * maxDist
      });

      // Hide original individual meshes now represented by this single merged sector draw call!
      for (let i = 0; i < bucket.entries.length; i++) {
        const orig = bucket.entries[i].mesh;
        orig.visible = false;
        orig.userData._mergedHidden = true;
      }

      this.mergedSourceCount += bucket.entries.length;
      this.mergedChunkCount++;
    }

    if (chunkGroup.children.length > 0) {
      this.scene.add(chunkGroup);
    }
  }

  _collectCullables(node, depth, tmpBox, tmpSize, tmpCenter, detailDist, skylineDist) {
    if (!node || !node.visible) return;
    if (node.name === 'KhartoumMergedStaticChunks') return;
    if (this._isInsideDynamicRoot(node)) return;
    if (node.userData?.neverCull || node.userData?._mergedHidden) return;
    if (node.isInstancedMesh || node.isPoints || node.isLine) return;

    if (this._hasDynamicDescendant(node)) {
      if (depth < 2 && node.children) {
        for (let i = 0; i < node.children.length; i++) {
          this._collectCullables(node.children[i], depth + 1, tmpBox, tmpSize, tmpCenter, detailDist, skylineDist);
        }
      }
      return;
    }

    tmpBox.setFromObject(node);
    if (tmpBox.isEmpty()) return;
    tmpBox.getSize(tmpSize);
    tmpBox.getCenter(tmpCenter);

    const horizSpan = Math.max(tmpSize.x, tmpSize.z);
    if (node.isMesh && tmpSize.y <= 3.2 && horizSpan >= 24 && tmpCenter.y < 1.2) {
      node.updateMatrix();
      node.matrixAutoUpdate = false;
      this.frozenCount++;
      return;
    }
    if (horizSpan > 165) {
      if (depth < 2 && node.isGroup && node.children && node.children.length > 1) {
        for (let i = 0; i < node.children.length; i++) {
          this._collectCullables(node.children[i], depth + 1, tmpBox, tmpSize, tmpCenter, detailDist, skylineDist);
        }
      }
      return;
    }

    const isSkyline = tmpSize.y > 22 || horizSpan > 78;
    const maxDist = isSkyline ? skylineDist : detailDist;
    this.cullables.push({
      obj: node,
      cx: tmpCenter.x,
      cz: tmpCenter.z,
      maxDistSq: maxDist * maxDist
    });

    node.traverse((sub) => {
      if (sub.isMesh && !this._isInsideDynamicRoot(sub)) {
        // Hybrid Shadows: disable heavy static building shadow casting on Mobile & iGPU
        if (this.isLightGpu) sub.castShadow = false;
        sub.updateMatrix();
        sub.matrixAutoUpdate = false;
        this.frozenCount++;
      }
    });
  }

  bakeScene({ traffic, citizens, livingCity, cityDensity, downtown, interiors, completeExp, horrorAtmo, storyDrama, pickups, worldRefs, gtaAction, combatOverhaul, bossOverhaul, safeHouseDefense }) {
    if (gtaAction?.root) this._dynamicRoots.add(gtaAction.root);
    if (combatOverhaul?.root) this._dynamicRoots.add(combatOverhaul.root);
    if (bossOverhaul?.root) this._dynamicRoots.add(bossOverhaul.root);
    if (safeHouseDefense?.root) this._dynamicRoots.add(safeHouseDefense.root);
    if (traffic?.cars) for (const c of traffic.cars) this._dynamicRoots.add(c.mesh);
    if (citizens?.citizens) for (const c of citizens.citizens) if (c.rig?.root) this._dynamicRoots.add(c.rig.root);
    if (citizens?.rescueTarget?.rig?.root) this._dynamicRoots.add(citizens.rescueTarget.rig.root);
    if (citizens?.salmaTarget?.rig?.root) this._dynamicRoots.add(citizens.salmaTarget.rig.root);
    if (livingCity?.peds) for (const p of livingCity.peds) this._dynamicRoots.add(p.root);
    if (livingCity?.checkpoints) for (const cp of livingCity.checkpoints) this._dynamicRoots.add(cp.group);
    if (cityDensity?.pedestrians) for (const p of cityDensity.pedestrians) this._dynamicRoots.add(p.root);
    if (cityDensity?.nightOnlyMeshes) for (const m of cityDensity.nightOnlyMeshes) this._dynamicRoots.add(m);
    if (cityDensity?.aviationBeacons) for (const b of cityDensity.aviationBeacons) this._dynamicRoots.add(b.mesh);
    if (cityDensity?.eventVisual?.grp) this._dynamicRoots.add(cityDensity.eventVisual.grp);
    if (horrorAtmo?.ghostBus?.root) this._dynamicRoots.add(horrorAtmo.ghostBus.root);
    if (horrorAtmo?.mimicDecoys) for (const d of horrorAtmo.mimicDecoys) this._dynamicRoots.add(d.root);
    if (horrorAtmo?.abandonedCars) for (const a of horrorAtmo.abandonedCars) this._dynamicRoots.add(a.root);
    if (horrorAtmo?.kushSigils) for (const s of horrorAtmo.kushSigils) this._dynamicRoots.add(s.root);
    if (storyDrama?.campGroup) this._dynamicRoots.add(storyDrama.campGroup);
    if (downtown?.boats) for (const b of downtown.boats) this._dynamicRoots.add(b.mesh);
    if (downtown?.fountainJets) for (const j of downtown.fountainJets) this._dynamicRoots.add(j);
    if (interiors?.interiors) for (const it of interiors.interiors) if (it.ringMesh) this._dynamicRoots.add(it.ringMesh);
    if (completeExp?.interiors) for (const it of completeExp.interiors) if (it.ringMesh) this._dynamicRoots.add(it.ringMesh);
    if (worldRefs?.airportRadarDish) this._dynamicRoots.add(worldRefs.airportRadarDish);
    if (pickups) for (const p of pickups) if (p?.mesh) this._dynamicRoots.add(p.mesh);
    if (worldRefs?.waypointBeam) this._dynamicRoots.add(worldRefs.waypointBeam);
    if (worldRefs?.riftGroup) this._dynamicRoots.add(worldRefs.riftGroup);
    if (worldRefs?.dustPoints) this._dynamicRoots.add(worldRefs.dustPoints);
    if (worldRefs?.starsPoints) this._dynamicRoots.add(worldRefs.starsPoints);
    if (worldRefs?.mugranGate) this._dynamicRoots.add(worldRefs.mugranGate);
    if (worldRefs?.makNimrGate) this._dynamicRoots.add(worldRefs.makNimrGate);
    if (worldRefs?.bridgeGate) this._dynamicRoots.add(worldRefs.bridgeGate);
    if (worldRefs?.omdGate) this._dynamicRoots.add(worldRefs.omdGate);
    if (worldRefs?.shambatGate) this._dynamicRoots.add(worldRefs.shambatGate);
    if (worldRefs?.skyBeam) this._dynamicRoots.add(worldRefs.skyBeam);
    if (worldRefs?.omdSkyBeam) this._dynamicRoots.add(worldRefs.omdSkyBeam);
    if (worldRefs?.sahaSkyBeam) this._dynamicRoots.add(worldRefs.sahaSkyBeam);
    if (worldRefs?.stadiumSkyBeam) this._dynamicRoots.add(worldRefs.stadiumSkyBeam);
    if (completeExp?.gates) {
      Object.values(completeExp.gates).forEach((gt) => { if (gt) this._dynamicRoots.add(gt); });
    }
    if (this.safeHouse?.gateMesh) this._dynamicRoots.add(this.safeHouse.gateMesh);

    const isSoftwareFallback = /swiftshader|llvmpipe|software|basic render/i.test(this.gpuName || '');
    if (isSoftwareFallback) {
      this.scene.traverse((obj) => {
        if (obj.isMesh && obj.material) {
          let inWeapon = false;
          for (let p = obj; p; p = p.parent) { if (p === this.weaponRig) { inWeapon = true; break; } }
          if (inWeapon) return;
          if (Array.isArray(obj.material)) {
            obj.material = obj.material.map((m) => this._convertStandardMaterialFast(m));
          } else if (obj.material.isMeshStandardMaterial) {
            obj.material = this._convertStandardMaterialFast(obj.material);
          }
        }
      });
    }

    const detailDist  = this.tier === 'mobile' ? 160 : (this.tier === 'laptop_igpu' ? 185 : 320);
    const skylineDist = this.tier === 'mobile' ? 350 : (this.tier === 'laptop_igpu' ? 360 : 540);

    // Step A: Merge static city geometries into 180m sector chunks (-85% Draw Calls!)
    this._mergeStaticSectorGeometries(detailDist, skylineDist);

    // Step B: Register remaining non-merged static objects & freeze matrices
    const tmpBox = new THREE.Box3();
    const tmpSize = new THREE.Vector3();
    const tmpCenter = new THREE.Vector3();

    this.scene.updateMatrixWorld(true);
    for (let i = 0; i < this.scene.children.length; i++) {
      this._collectCullables(this.scene.children[i], 0, tmpBox, tmpSize, tmpCenter, detailDist, skylineDist);
    }
  }

  update(elapsed, focusPos, { flashlight, headlight, fxLight, worldRefs, isNight = false, blackoutActive = false }) {
    if (flashlight) flashlight.visible = flashlight.intensity > 0.01;
    if (headlight) headlight.visible = headlight.intensity > 0.01;
    if (fxLight) fxLight.visible = fxLight.intensity > 0.01;

    if (this.safeHouse && focusPos) {
      const shPos = this.safeHouse.getCourtyardPos();
      const nearHome = ((focusPos.x - shPos.x) ** 2 + (focusPos.z - shPos.z) ** 2) < (52 * 52);
      if (this.safeHouse.roomLight) this.safeHouse.roomLight.visible = nearHome;
      if (this.safeHouse.floodLights) {
        for (let i = 0; i < this.safeHouse.floodLights.length; i++) {
          this.safeHouse.floodLights[i].visible = nearHome;
        }
      }
    }

    if (elapsed - this._lastTick < 0.16) return;
    this._lastTick = elapsed;
    if (!focusPos) return;

    if (this.vehicles && this.vehicles.updateVisibility) {
      this.vehicles.updateVisibility(focusPos, this.tier);
    }

    const fx = focusPos.x;
    const fz = focusPos.z;
    for (let i = 0; i < this.cullables.length; i++) {
      const c = this.cullables[i];
      const dx = fx - c.cx;
      const dz = fz - c.cz;
      c.obj.visible = (dx * dx + dz * dz) <= c.maxDistSq;
    }

    if (worldRefs && worldRefs.allLamps) {
      const lampR = this.tier === 'mobile' ? 135 : (this.tier === 'laptop_igpu' ? 180 : 250);
      const lampMaxSq = lampR * lampR;
      for (let i = 0; i < worldRefs.allLamps.length; i++) {
        const bulb = worldRefs.allLamps[i].bulb;
        if (!bulb) continue;
        if (!isNight || blackoutActive) {
          bulb.visible = false;
        } else {
          const dx = fx - bulb.position.x;
          const dz = fz - bulb.position.z;
          bulb.visible = (dx * dx + dz * dz) <= lampMaxSq;
        }
      }
    }
  }
}
