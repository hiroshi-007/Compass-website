import * as THREE from 'three';
import { MTLLoader } from 'three/examples/jsm/loaders/MTLLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import skipperObjSource from '../../assets/models/skipper/skipper.obj?raw';
import skipperMtlSource from '../../assets/models/skipper/skipper.mtl?raw';
import skipperTextureUrl from '../../assets/models/skipper/skipper.png';

const damp = (c, t, l, dt) => THREE.MathUtils.damp(c, t, l, dt);

function makePilotGoggles() {
  const goggles = new THREE.Group();
  goggles.name = 'pilot-goggles';

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x252a30,
    roughness: 0.28,
    metalness: 0.48
  });
  const lensMat = new THREE.MeshPhysicalMaterial({
    color: 0x9ccad3,
    roughness: 0.08,
    metalness: 0.12,
    transparent: true,
    opacity: 0.60,
    clearcoat: 1,
    clearcoatRoughness: 0.05
  });

  // Skipper model is normalized to ~1.45 scene units tall. Calibrated
  // directly against the model's own geometry (markers placed on the raw
  // mesh and rendered against its texture) rather than eyeballed: the eye
  // line sits at y=1.38, not y=1.195 as before, which is beak height. At
  // the old height the goggles were wrapped around the beak instead of
  // resting above the eyes, which is why they read as floating in the
  // wrong place. This is the eyebrow line - goggles pushed up onto the
  // forehead, sitting just above the eyes rather than covering them.
  // (No strap band across the forehead - just the two lenses and bridge.)

  [-1, 1].forEach((side) => {
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.012, 10, 28), frameMat);
    frame.scale.set(1.18, 0.84, 0.55);
    frame.position.set(side * 0.09, 1.38, 0.30);
    goggles.add(frame);

    const lens = new THREE.Mesh(new THREE.SphereGeometry(0.06, 18, 12), lensMat);
    lens.scale.set(1.16, 0.82, 0.30);
    lens.position.set(side * 0.09, 1.38, 0.303);
    goggles.add(lens);
  });

  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.022, 0.03), frameMat);
  bridge.position.set(0, 1.38, 0.312);
  goggles.add(bridge);

  goggles.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return goggles;
}

function loadSkipperModel() {
  const root = new THREE.Group();
  root.name = 'penguin-rig';

  const texture = new THREE.TextureLoader().load(skipperTextureUrl);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  // The supplied OBJ's UVs were exported with negative V coordinates (v in
  // roughly -0.99..0 instead of 0..1). The default clamp-to-edge wrapping
  // pins every one of those to the texture's bottom edge, which is why the
  // whole body was rendering solid black. Repeat wrapping folds negative
  // coordinates back into 0..1 (-0.99 -> 0.01), which is exactly the shift
  // this texture needs and reveals the real belly/face art underneath.
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;

  // The original MTL references a local image path. Remove that reference and
  // inject the Vite-managed texture URL so the model works from dev and dist.
  const mtlText = skipperMtlSource.replace(/^\s*map_Kd\s+.*$/im, '');
  const materials = new MTLLoader().parse(mtlText);
  materials.preload();
  Object.values(materials.materials).forEach((material) => {
    material.map = texture;
    material.color.set(0xffffff);
    material.needsUpdate = true;
    material.roughness = 0.78;
  });

  const model = new OBJLoader().setMaterials(materials).parse(skipperObjSource);

  // Keep the model's original MTL shading and only inject the Vite-managed
  // texture. This preserves the supplied Skipper artwork without any extra
  // emissive/detail treatment that can wash out the face and belly.
  model.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
    materials.forEach((material) => {
      material.map = texture;
      material.color.set(0xffffff);
      material.side = THREE.FrontSide;
      if ('emissive' in material) material.emissive.set(0x000000);
      if ('emissiveIntensity' in material) material.emissiveIntensity = 0;
      material.needsUpdate = true;
    });
  });

  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const targetHeight = 1.45;
  const scale = targetHeight / Math.max(size.y, 0.0001);

  model.scale.setScalar(scale);
  model.position.x = -center.x * scale;
  model.position.z = -center.z * scale;
  model.position.y = -box.min.y * scale;
  // Do NOT rotate the supplied mesh 180 degrees here. Its textured face is
  // already local +Z; a 180-degree rotation would show its back to the user.
  model.rotation.y = 0;
  root.add(model);

  const goggles = makePilotGoggles();
  root.add(goggles);

  // The supplied model's original flippers are posed inward in skipper.obj.

  root.userData = {
    model,
    goggles,
    state: { walk: 0, bobPhase: 0 }
  };

  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return root;
}

export function makePenguin() {
  return loadSkipperModel();
}

// Keep the supplied Skipper mesh recognizable while adding only small whole-body
// motions; the posed flippers stay tucked close to the torso.
export function updatePenguin(penguin, p, elapsed, delta, baseY, camera) {
  const s = penguin.userData.state;

  const walkTarget = THREE.MathUtils.smoothstep(p, 0.02, 0.22) *
    (1 - THREE.MathUtils.smoothstep(p, 0.26, 0.34));
  s.walk = damp(s.walk, walkTarget, 7, delta);
  s.bobPhase += delta * (1.6 + s.walk * 2.0);

  const stride = Math.sin(s.bobPhase);
  const lost = 1 - THREE.MathUtils.smoothstep(p, 0.10, 0.26);

  const forwardTarget = -THREE.MathUtils.lerp(0, 1.1, THREE.MathUtils.smoothstep(p, 0, 0.3));
  penguin.position.z = damp(penguin.position.z, forwardTarget, 6.5, delta);
  penguin.position.y = baseY + Math.sin(elapsed * 0.9) * 0.012 + Math.abs(stride) * 0.014 * s.walk;

  // The supplied Skipper mesh's textured face is local +Z (verified from the
  // UVs: the white belly/beak island maps to vertices on positive local Z).
  // With no extra 180-degree model rotation, +Z is the actual face direction.
  // Keep that face aimed at the camera instead of letting the cinematic motion
  // turn the penguin's back toward the user.
  let faceTarget = 0;
  if (camera) {
    const dx = camera.position.x - penguin.position.x;
    const dz = camera.position.z - penguin.position.z;
    faceTarget = Math.atan2(dx, dz);
  }
  faceTarget = THREE.MathUtils.clamp(faceTarget, -0.55, 0.55);
  penguin.rotation.y = damp(penguin.rotation.y, faceTarget, 7.5, delta);
  // No cinematic yaw scan: the face remains readable to the user.
  const lookScan = Math.sin(elapsed * 0.72) * 0.08 * lost;

  penguin.rotation.z = damp(penguin.rotation.z, stride * 0.035 * s.walk, 8, delta);
  penguin.rotation.x = damp(penguin.rotation.x, lookScan * 0.12, 5.5, delta);

  // Slight goggle bounce keeps the accessory feeling attached rather than
  // perfectly rigid during the walk cycle.
  if (penguin.userData.goggles) {
    penguin.userData.goggles.rotation.z = damp(
      penguin.userData.goggles.rotation.z,
      stride * 0.025 * s.walk,
      8,
      delta
    );
  }
}
