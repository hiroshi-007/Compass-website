import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import snowmobileUrl from '../../assets/models/snowmobile/Snowmobile.glb';

const damp = (c, t, l, dt) => THREE.MathUtils.damp(c, t, l, dt);

function makeSmoke() {
  const smoke = new THREE.Group();
  smoke.name = 'snowmobile-smoke';

  for (let i = 0; i < 13; i += 1) {
    const material = new THREE.MeshBasicMaterial({
      color: 0x34383d,
      transparent: true,
      opacity: 0.08,
      depthWrite: false
    });
    const size = 0.075 + (i % 4) * 0.026;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(size, 12, 9), material);
    const t = i / 12;
    puff.position.set(
      (Math.sin(i * 1.83) * 0.08) * (0.4 + t),
      0.05 + t * 0.72,
      Math.cos(i * 1.41) * 0.07
    );
    puff.scale.set(1.0, 0.80 + (i % 3) * 0.16, 0.88 + (i % 2) * 0.14);
    puff.userData = {
      phase: i * 0.53,
      baseY: puff.position.y,
      baseX: puff.position.x,
      baseZ: puff.position.z,
      baseScale: 0.76 + (i % 4) * 0.12
    };
    smoke.add(puff);
  }
  return smoke;
}

function addBrokenEngineDetails(root) {
  const cavityMat = new THREE.MeshStandardMaterial({
    color: 0x111316,
    roughness: 0.93,
    metalness: 0.06
  });
  const hotMetal = new THREE.MeshStandardMaterial({
    color: 0x6f7479,
    roughness: 0.42,
    metalness: 0.72
  });
  const warningMat = new THREE.MeshStandardMaterial({
    color: 0x4e2422,
    roughness: 0.56,
    metalness: 0.22
  });

  // The supplied model is centered around the track. These pieces sit just
  // above its rear-middle engine area to make the failure readable at a glance.
  const cavity = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.25, 0.52), cavityMat);
  cavity.position.set(0, 0.83, 0.52);
  cavity.rotation.z = 0.08;
  cavity.name = 'engine-cavity';
  root.add(cavity);

  const brokenPanel = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.055, 0.62), warningMat);
  brokenPanel.position.set(0.08, 1.02, 0.55);
  brokenPanel.rotation.set(-0.18, 0.05, -0.34);
  brokenPanel.name = 'broken-engine-panel';
  root.add(brokenPanel);

  const pipe = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.018, 8, 18, Math.PI * 1.55),
    hotMetal
  );
  pipe.rotation.y = Math.PI / 2;
  pipe.position.set(-0.08, 0.97, 0.66);
  root.add(pipe);

  const smoke = makeSmoke();
  smoke.position.set(0.02, 0.94, 0.64);
  root.add(smoke);
  root.userData.smoke = smoke;

  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
}

function addHeadlight(root) {
  // Verified directly from the GLB's own geometry (not eyeballed): the
  // "SnowmobileLights" primitive - the headlight lens - sits at the
  // POSITIVE-Z end of the mesh, right at the base of the windshield on the
  // pointed hood, and the ski/hood assembly is also on +Z. The wide flat
  // track and seat-back are on -Z. So the front of this model is local +Z,
  // the opposite of what was assumed here before (that earlier assumption is
  // why the beam was firing backward into the seat instead of out of the
  // hood). Place the lamp there and emit both the volumetric beam and the
  // real SpotLight from exactly that same point.
  const source = new THREE.Vector3(0, 0.66, 0.78);
  const direction = new THREE.Vector3(0, 0, 1).normalize();
  const beamLength = 4.2;

  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xfff7cf,
    emissive: 0xffdf86,
    emissiveIntensity: 5.5,
    roughness: 0.14,
    metalness: 0.05
  });
  const mountMat = new THREE.MeshStandardMaterial({
    color: 0x20252a,
    roughness: 0.32,
    metalness: 0.58
  });
  const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.10, 0.035, 20), mountMat);
  mount.rotation.x = Math.PI / 2;
  mount.position.copy(source).add(new THREE.Vector3(0, 0, 0.012));
  mount.name = 'headlight-mount';
  root.add(mount);

  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.083, 20, 14), lampMat);
  lamp.scale.set(1.45, 0.86, 0.5);
  lamp.position.copy(source).add(direction.clone().multiplyScalar(0.018));
  lamp.name = 'headlight-lamp';
  root.add(lamp);

  const makeBeam = (radius, length, color, opacity, name) => {
    // ConeGeometry's apex sits at local +Y, its wide base at local -Y. We
    // want the NARROW apex at the lamp (source) and the WIDE base out at
    // the far end of the beam - a real headlight is a point that spreads
    // out with distance. That means local -Y (base) must point along the
    // forward direction, not +Y (apex) as before - aligning +Y with
    // `direction` was backwards: it put the wide base at the lamp and the
    // narrow point out in the snow, which reads as the light converging
    // INTO the snowmobile rather than shining out of it.
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(radius, length, 40, 1, true), mat);
    const quaternion = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, -1, 0),
      direction
    );
    cone.quaternion.copy(quaternion);
    cone.position.copy(source).add(direction.clone().multiplyScalar(length * 0.5));
    cone.name = name;
    root.add(cone);
    return cone;
  };

  const beam = makeBeam(0.62, beamLength, 0xfff6c7, 0.135, 'headlight-beam');
  const core = makeBeam(0.24, beamLength * 0.95, 0xffffff, 0.095, 'headlight-core');

  // A small bright near-field glow makes the connection between the lamp and
  // the translucent beam unmistakable even against bright snow.
  const nearGlowMat = new THREE.MeshBasicMaterial({
    color: 0xfff8df,
    transparent: true,
    opacity: 0.20,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false
  });
  const nearGlow = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 10), nearGlowMat);
  nearGlow.position.copy(source).add(direction.clone().multiplyScalar(0.035));
  nearGlow.name = 'headlight-near-glow';
  root.add(nearGlow);

  const spotlight = new THREE.SpotLight(0xfff3c5, 42, 15, Math.PI / 8.7, 0.58, 1.65);
  spotlight.position.copy(source);
  spotlight.castShadow = true;
  spotlight.shadow.mapSize.set(512, 512);
  spotlight.shadow.bias = -0.0004;
  spotlight.shadow.normalBias = 0.02;

  const target = new THREE.Object3D();
  target.position.copy(source).add(direction.clone().multiplyScalar(6));
  root.add(target);
  spotlight.target = target;
  root.add(spotlight);

  root.userData.headlight = { mount, lamp, beam, core, nearGlow, spotlight };
}

function loadModel(root) {
  const loader = new GLTFLoader();
  loader.load(
    snowmobileUrl,
    (gltf) => {
      const model = gltf.scene;
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const targetLength = 2.85;
      const scale = targetLength / Math.max(size.z, size.x, 0.0001);

      model.scale.setScalar(scale);
      model.position.x = -center.x * scale;
      model.position.z = -center.z * scale;
      model.position.y = -box.min.y * scale;

      model.traverse((obj) => {
        if (!obj.isMesh) return;
        obj.castShadow = true;
        obj.receiveShadow = true;
        if (obj.material) {
          const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
          materials.forEach((material) => {
            material.needsUpdate = true;
          });
        }
      });

      root.add(model);
      root.userData.model = model;
      addBrokenEngineDetails(root);
      addHeadlight(root);
    },
    undefined,
    (error) => {
      console.error('[Compass 3D] Snowmobile model failed to load:', error);
      // Keep a small dark engine marker + smoke rather than crashing the scene.
      addBrokenEngineDetails(root);
      addHeadlight(root);
    }
  );
}

export function makeSnowmobile() {
  const root = new THREE.Group();
  root.name = 'broken-snowmobile';
  root.userData = {
    state: { bob: 0 },
    smoke: null,
    model: null
  };
  loadModel(root);
  return root;
}

export function updateSnowmobile(snowmobile, elapsed, delta) {
  const state = snowmobile.userData.state;
  state.bob += delta * 1.1;
  const subtle = Math.sin(state.bob) * 0.006;
  snowmobile.position.y = snowmobile.userData.baseY + subtle;

  const smoke = snowmobile.userData.smoke;
  const headlight = snowmobile.userData.headlight;

  if (headlight) {
    const flicker = 0.94 + Math.sin(elapsed * 17.0) * 0.025 + Math.sin(elapsed * 6.7) * 0.015;
    headlight.spotlight.intensity = 42 * flicker;
    headlight.lamp.material.emissiveIntensity = 5.5 * flicker;
    headlight.beam.material.opacity = 0.135 * flicker;
    headlight.core.material.opacity = 0.095 * flicker;
    headlight.nearGlow.material.opacity = 0.20 * flicker;
  }

  if (!smoke) return;

  smoke.children.forEach((puff) => {
    const phase = puff.userData.phase;
    const cycle = (elapsed * 0.34 + phase / (Math.PI * 4.8)) % 1;
    const fade = 1 - cycle;
    const driftX = Math.sin(elapsed * 0.52 + phase) * (0.03 + cycle * 0.08);
    const driftZ = Math.cos(elapsed * 0.40 + phase) * (0.018 + cycle * 0.045);

    puff.position.x = puff.userData.baseX + driftX + cycle * 0.08;
    puff.position.y = puff.userData.baseY + cycle * 0.78;
    puff.position.z = puff.userData.baseZ + driftZ;

    const s = puff.userData.baseScale * (0.76 + cycle * 1.7);
    puff.scale.set(1.0 * s, 0.82 * s, 0.9 * s);
    puff.material.opacity = 0.025 + fade * 0.22;
  });
}
