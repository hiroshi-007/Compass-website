import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { cinematicState, getCameraTransform } from '../../camera/scrollTimeline.js';
import { getDeviceTier } from '../../utils/deviceTier.js';
import compassIconUrl from '../../assets/compass-icon-transparent.png';
import { makePenguin, updatePenguin } from './penguin.js';
import { makeLandscape, GROUND_Y } from './environment/landscape.js';
import { makeSky, HORIZON_SRGB } from './environment/sky.js';
import { makeSnowfall } from './environment/snowfall.js';
import { makeSnowmobile, updateSnowmobile } from './snowmobile.js';

// Direction from the scene toward the moon (low, off to the left, behind the
// mountains): it rim-lights the penguin and rakes across the snow.
const MOON_DIR = new THREE.Vector3(-0.455, 0.242, -0.857);

// Frame-rate independent smoothing.
function damp(current, target, lambda, dt) {
  return THREE.MathUtils.damp(current, target, lambda, dt);
}
function dampVec3(vec, target, lambda, dt) {
  vec.x = damp(vec.x, target.x, lambda, dt);
  vec.y = damp(vec.y, target.y, lambda, dt);
  vec.z = damp(vec.z, target.z, lambda, dt);
}

// ---------- compass: rebuilt to match the real Compass app icon ----------

function makeCompass() {
  const root = new THREE.Group();
  root.name = 'compass-rig';

  const outerBezel = new THREE.MeshStandardMaterial({ color: 0xd7dade, roughness: 0.32, metalness: 0.85 });
  const innerBezel = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.38, metalness: 0.8 });
  const casingEdge = new THREE.MeshStandardMaterial({ color: 0x4c4f53, roughness: 0.45, metalness: 0.7 });
  const tickMat = new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.5, metalness: 0.4 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xeaf1f5,
    roughness: 0.06,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.32,
    depthWrite: false
  });
  const arrowMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.3, metalness: 0.55 });
  const pivotMat = new THREE.MeshStandardMaterial({ color: 0x3c3e42, roughness: 0.25, metalness: 0.6 });
  const backMat = new THREE.MeshStandardMaterial({ color: 0x101114, roughness: 0.4, metalness: 0.3 });
  backMat.name = 'compass-back-plate';

  const QUADRANTS = [
    { start: Math.PI / 2, color: 0xe0573c },
    { start: 0, color: 0x69c24d },
    { start: -Math.PI / 2, color: 0xf0e07d },
    { start: Math.PI, color: 0x3f7fd1 }
  ];

  const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.085, 48), casingEdge);
  casing.castShadow = true;
  root.add(casing);

  const bezelOuter = new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.018, 14, 48), outerBezel);
  bezelOuter.rotation.x = Math.PI / 2;
  bezelOuter.position.y = 0.045;
  root.add(bezelOuter);

  const bezelInner = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.009, 10, 48), innerBezel);
  bezelInner.rotation.x = Math.PI / 2;
  bezelInner.position.y = 0.05;
  root.add(bezelInner);

  QUADRANTS.forEach((q) => {
    const slice = new THREE.Mesh(
      new THREE.CircleGeometry(0.298, 32, q.start, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: q.color, roughness: 0.5, metalness: 0.1 })
    );
    slice.rotation.x = -Math.PI / 2;
    slice.position.y = 0.051;
    root.add(slice);
  });

  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.312, 0.312, 0.012, 48), glassMat);
  glass.position.y = 0.058;
  root.add(glass);

  const back = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.006, 48), backMat);
  back.name = 'compass-back-mesh';
  back.position.y = -0.048;
  back.rotation.z = Math.PI;
  root.add(back);

  [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((a) => {
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.014, 0.036), tickMat);
    tick.position.set(Math.cos(a) * 0.295, 0.064, Math.sin(a) * 0.295);
    tick.rotation.y = -a;
    root.add(tick);
  });

  const needle = new THREE.Group();
  needle.position.y = 0.066;

  function makeHead() {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.045);
    shape.lineTo(0.1, 0);
    shape.lineTo(0, -0.045);
    shape.lineTo(0, 0.045);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.018, bevelEnabled: false });
    geo.translate(0, 0, -0.009);
    const mesh = new THREE.Mesh(geo, arrowMat);
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  }

  const headPos = makeHead();
  headPos.position.x = 0.02;
  needle.add(headPos);

  const headNeg = makeHead();
  headNeg.rotation.y = Math.PI;
  headNeg.position.x = -0.02;
  needle.add(headNeg);

  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.016, 0.028), arrowMat);
  needle.add(shaft);

  const pivot = new THREE.Mesh(new THREE.SphereGeometry(0.028, 16, 12), pivotMat);
  pivot.position.y = 0.012;
  needle.add(pivot);

  root.add(needle);

  root.userData = { needle, glass, backMesh: back };
  return root;
}


// ---------- main component ----------

export default function NativeCinematic({ onError }) {
  const hostRef = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;

    let renderer;
    let animationFrame = 0;
    try {
      const tier = getDeviceTier();
      const scene = new THREE.Scene();
      // Haze colour == the sky's horizon colour, so terrain dissolves into the
      // sky with no visible horizon line, floor edge or dome.
      scene.fog = new THREE.FogExp2(HORIZON_SRGB, 0.0052);

      const camera = new THREE.PerspectiveCamera(42, 1, 0.05, 420);
      camera.position.set(0, 2.2, 14);

      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'low-power',
        failIfMajorPerformanceCaveat: false
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.85;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      // The shadow-casting geometry (penguin, snowmobile, compass, goggles -
      // dozens of individual meshes) only moves subtly frame to frame, so
      // recomputing the 2048x2048 depth pass every single tick is wasted
      // cost. Updating every other frame is visually identical but roughly
      // halves that part of the frame budget.
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = true;
      renderer.setSize(host.clientWidth || window.innerWidth, host.clientHeight || window.innerHeight, false);
      renderer.domElement.style.position = 'absolute';
      renderer.domElement.style.inset = '0';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
      host.appendChild(renderer.domElement);

      // ---- light: moon, aurora glow, and a bounded camera-side fill for the subject
      const ambient = new THREE.AmbientLight(0x9baed0, 0.30);
      scene.add(ambient);

      const moonLight = new THREE.DirectionalLight(0xc7d7f4, 3.2);
      moonLight.position.copy(MOON_DIR).multiplyScalar(22);
      moonLight.castShadow = true;
      moonLight.shadow.mapSize.set(2048, 2048);
      moonLight.shadow.camera.near = 1;
      moonLight.shadow.camera.far = 50;
      moonLight.shadow.camera.left = -7;
      moonLight.shadow.camera.right = 7;
      moonLight.shadow.camera.top = 7;
      moonLight.shadow.camera.bottom = -7;
      moonLight.shadow.bias = -0.0004;
      moonLight.shadow.normalBias = 0.03;
      moonLight.shadow.radius = 3;
      scene.add(moonLight);

      // cool skylight from the camera side so slopes facing us still read as snow
      const skyFill = new THREE.DirectionalLight(0x91b7ec, 0.72);
      skyFill.position.set(3, 8, 20);
      scene.add(skyFill);

      // decay 0 + cut-off: constant strength that fades out ~24 m away, so it
      // lights the penguin and compass but never flattens the distant mountains
      const fill = new THREE.PointLight(0xb9cff4, 2.1, 24, 0);
      fill.position.set(6, 1.7, 12);
      scene.add(fill);

      const rim = new THREE.PointLight(0x9fb6c8, 1.5, 10, 2);
      rim.position.set(-2, 1, -2);
      scene.add(rim);

      const auroraLight = new THREE.HemisphereLight(0x4fb8c8, 0x0a0d12, 0.22);
      scene.add(auroraLight);

      // Dedicated camera-side key keeps the supplied textured penguin legible
      // in the dark without flattening the distant landscape.
      const characterKey = new THREE.SpotLight(0xe4edff, 6.4, 18, Math.PI / 5.2, 0.6, 1.1);
      characterKey.position.set(0.5, 5.2, 8.2);
      characterKey.target.position.set(0, 1.05, 0);
      scene.add(characterKey);
      scene.add(characterKey.target);

      // A close, broad fill brings out the supplied penguin texture (including
      // the warm belly/beak) without washing out the darker night landscape.
      const penguinDetailFill = new THREE.PointLight(0xbfd4ef, 3.0, 7.5, 1.6);
      penguinDetailFill.position.set(0.15, 1.15, 4.4);
      scene.add(penguinDetailFill);

      // ---- world
      const sky = makeSky({ tier, moonDir: MOON_DIR });
      scene.add(sky.mesh);

      const landscape = makeLandscape({ tier });
      landscape.setMoonDir(MOON_DIR);
      scene.add(landscape.group);

      const snow = makeSnowfall(tier);
      scene.add(snow.group);

      const penguin = makePenguin();
      const penguinBaseY = GROUND_Y - 0.01;
      penguin.position.y = penguinBaseY;
      scene.add(penguin);

      const snowmobile = makeSnowmobile();
      snowmobile.position.set(-2.35, GROUND_Y + 0.02, -1.55);
      snowmobile.userData.baseY = snowmobile.position.y;
      snowmobile.rotation.y = -0.34;
      scene.add(snowmobile);

      const compass = makeCompass();
      compass.position.set(0.85, 0.95, 0);
      compass.traverse((obj) => {
        if (obj.isMesh) obj.castShadow = true;
      });
      scene.add(compass);

      const textureLoader = new THREE.TextureLoader();
      textureLoader.load(compassIconUrl, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        compass.userData.backMesh.material.map = tex;
        compass.userData.backMesh.material.needsUpdate = true;
      });

      const clock = new THREE.Clock();
      const lookTarget = new THREE.Vector3(0, 1, 0);
      const auroraColorNight = new THREE.Color(0x4fd8b0);
      const auroraColorWarm = new THREE.Color(0xe8c579);
      const fillCool = new THREE.Color(0xb4c8ee);
      const fillWarm = new THREE.Color(0xf4d99a);

      // This scene is expensive (ray-marched aurora, procedural snow shaders,
      // shadow maps, dozens of draw calls) and the hero is pinned for 550vh
      // of scroll, so without a guard it keeps rendering a full frame every
      // tick forever - including the entire rest of the page, long after the
      // canvas has scrolled off-screen. That fights the browser for frame
      // budget on every scroll anywhere on the site, which is the main
      // source of scroll stutter. Pause all work (including the extra sky
      // render-target pass) whenever the canvas isn't visible or the tab
      // isn't active, and resume cleanly - the delta clamp below already
      // handles the time jump on resume, so nothing jumps or snaps back in.
      let isVisible = true;
      const visibilityObserver = new IntersectionObserver(
        (entries) => {
          isVisible = entries.some((entry) => entry.isIntersecting);
        },
        { threshold: 0 }
      );
      visibilityObserver.observe(host);
      let shadowFrameCount = 0;

      const resize = () => {
        const width = host.clientWidth || window.innerWidth;
        const height = host.clientHeight || window.innerHeight;
        camera.aspect = width / Math.max(height, 1);
        camera.updateProjectionMatrix();
        renderer.setSize(width, height, false);
      };
      resize();
      window.addEventListener('resize', resize);

      const frame = () => {
        animationFrame = window.requestAnimationFrame(frame);
        if (!isVisible || document.hidden) return;

        const delta = Math.min(clock.getDelta(), 0.05);
        const elapsed = clock.elapsedTime;
        const p = THREE.MathUtils.clamp(cinematicState.progress, 0, 1);
        const transform = getCameraTransform(p);

        dampVec3(camera.position, transform.position, 18.0, delta);
        dampVec3(lookTarget, transform.lookAt, 18.0, delta);
        camera.lookAt(lookTarget);
        camera.fov = damp(camera.fov, transform.fov, 18, delta);
        camera.updateProjectionMatrix();

        updatePenguin(penguin, p, elapsed, delta, penguinBaseY, camera);
        updateSnowmobile(snowmobile, elapsed, delta);

        const compassReveal = THREE.MathUtils.smoothstep(p, 0.4, 0.5);
        compass.scale.setScalar(Math.max(0.001, compassReveal));
        compass.rotation.y = THREE.MathUtils.smoothstep(p, 0.42, 0.7) * Math.PI * 0.6 + elapsed * 0.04;
        compass.userData.needle.rotation.y = Math.sin(elapsed * 0.4) * 0.1 + p * 0.6;
        compass.userData.glass.material.opacity = 0.32 - THREE.MathUtils.smoothstep(p, 0.85, 1) * 0.2;

        snow.update(elapsed, delta);
        landscape.update(elapsed);

        // the scene warms as the compass is discovered
        const warmth = THREE.MathUtils.smoothstep(p, 0.5, 1);
        ambient.intensity = THREE.MathUtils.lerp(0.30, 0.48, warmth);
        fill.intensity = THREE.MathUtils.lerp(2.1, 2.8, THREE.MathUtils.smoothstep(p, 0, 0.6));
        fill.color.lerpColors(fillCool, fillWarm, warmth);
        rim.intensity = THREE.MathUtils.lerp(0.7, 1.4, THREE.MathUtils.smoothstep(p, 0.3, 1));
        auroraLight.color.lerpColors(auroraColorNight, auroraColorWarm, warmth * 0.6);
        auroraLight.intensity = THREE.MathUtils.lerp(0.22, 0.12, warmth);

        sky.update(renderer, camera, elapsed);
        shadowFrameCount++;
        renderer.shadowMap.needsUpdate = shadowFrameCount % 2 === 0;
        renderer.render(scene, camera);
      };
      frame();

      return () => {
        window.cancelAnimationFrame(animationFrame);
        visibilityObserver.disconnect();
        window.removeEventListener('resize', resize);
        sky.dispose();
        snow.dispose();
        scene.traverse((obj) => {
          if (obj.geometry) obj.geometry.dispose();
          if (obj.material) {
            const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
            materials.forEach((m) => {
              if (m.map) m.map.dispose();
              m.dispose();
            });
          }
        });
        renderer.dispose();
        renderer.domElement.remove();
      };
    } catch (error) {
      console.error('[Compass 3D] Native renderer failed:', error);
      setFailed(true);
      onError?.(error);
      return undefined;
    }
  }, [onError]);

  return (
    <div ref={hostRef} className="native-cinematic" aria-hidden={failed ? undefined : 'true'}>
      {failed && (
        <div className="hero-3d-fallback" role="status">
          <div className="hero-3d-fallback-penguin" aria-hidden="true">🐧</div>
          <strong>Compass</strong>
          <span>The 3D preview could not start, so the site is using its lightweight view.</span>
        </div>
      )}
    </div>
  );
}
