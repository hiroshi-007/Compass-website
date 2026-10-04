import * as THREE from 'three';

// ---------------------------------------------------------------------------
// Night sky with a physically-motivated aurora.
//
// The aurora is NOT geometry. Real aurora is light emitted by a thin shell of
// atmosphere 100–300 km up, seen in perspective. So:
//
//   1. A small offscreen pass paints an "emission field" for that shell —
//      broad glowing arcs, drifting patches, slow domain-warped flow.
//   2. The sky shader marches each view ray up through the shell, sampling the
//      field at every altitude and colouring by height (pink fringe at the
//      base, green core, violet/red at the top).
//
// Because the field is looked at through altitude, rays converge overhead,
// edges are soft, and there are no ribbons, planes or clipped tops.
// ---------------------------------------------------------------------------

const FIELD_W = 512;
const FIELD_H = 384;

// world extents the field covers, in km (viewer at the origin, aurora to the north = -z)
const FIELD_X_KM = 3200; // -1600 .. +1600
const FIELD_N_KM = 2400; // -800 .. +1600 north

const NOISE_2D = /* glsl */ `
  float h12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float n2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(h12(i), h12(i + vec2(1.0, 0.0)), u.x),
               mix(h12(i + vec2(0.0, 1.0)), h12(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float f2(vec2 p) {
    float a = 0.5;
    float s = 0.0;
    mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
    for (int i = 0; i < 4; i++) { s += a * n2(p); p = m * p; a *= 0.5; }
    return s / 0.9375;
  }
`;

// ---- pass 1: emission field ------------------------------------------------

const PASS_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FIELD_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  ${NOISE_2D}

  // one broad arc: crisp-ish on its equatorward (near) edge, long soft fade poleward
  float arc(vec2 q, float centre, float wNear, float wFar) {
    float d = q.y - centre;
    float w = mix(wNear, wFar, smoothstep(-0.06, 0.10, d));
    return exp(-pow(abs(d) / w, 1.55));
  }

  void main() {
    // field space: q in units of 250 km. x east, y north.
    vec2 q = vec2((vUv.x - 0.5) * ${FIELD_X_KM.toFixed(1)}, -800.0 + vUv.y * ${FIELD_N_KM.toFixed(1)}) / 250.0;
    float t = uTime;

    // slow, large-scale flow: the whole system warps and drifts like smoke
    vec2 w = vec2(f2(q * 0.42 + vec2(0.0, t * 0.010)), f2(q * 0.42 + vec2(5.2, -t * 0.008)));
    vec2 qq = q + (w - 0.5) * 3.0;
    // a second, faster ripple layered on top for internal motion
    vec2 w2 = vec2(f2(qq * 1.1 + vec2(t * 0.020, 2.0)), f2(qq * 1.1 + vec2(-1.0, t * 0.017)));
    qq += (w2 - 0.5) * 0.55;

    // ---- arcs (widths chosen so each spans several altitude samples: soft, not sheet-like)
    float c1 = 2.55 + 0.55 * sin(qq.x * 0.50 + 0.4) + 0.22 * sin(qq.x * 1.25 - 1.1);
    float c2 = 3.75 + 0.60 * sin(qq.x * 0.36 + 2.1) + 0.18 * sin(qq.x * 0.95 + 0.3);
    float c3 = 1.55 + 0.35 * sin(qq.x * 0.62 - 0.7);

    float a1 = arc(qq, c1, 0.34, 0.85);
    float a2 = arc(qq, c2, 0.42, 1.05) * 0.62;
    float a3 = arc(qq, c3, 0.30, 0.70) * 0.38;

    // brightness pulses along each arc so it is bright in places and fades out in others
    float p1 = smoothstep(0.22, 0.80, f2(vec2(qq.x * 0.55 + 3.0, t * 0.020 + 1.3)));
    float p2 = smoothstep(0.30, 0.85, f2(vec2(qq.x * 0.48 - 4.0, t * 0.017 + 7.1)));
    float p3 = smoothstep(0.35, 0.90, f2(vec2(qq.x * 0.70 + 9.0, t * 0.023 + 3.3)));

    // gentle ray texture (subtle on purpose: fine rays are added per-pixel in the sky pass)
    float ray = 0.50 + 0.50 * f2(vec2(qq.x * 3.4, qq.y * 0.7 + t * 0.03));

    float arcs = (a1 * (0.10 + 1.15 * p1) + a2 * (0.08 + 1.0 * p2) + a3 * (0.06 + 0.9 * p3)) * ray;

    // ---- diffuse, cloud-like glow between/around the arcs
    float env = exp(-pow((qq.y - 2.3) / 1.9, 2.0));
    float diff = smoothstep(0.36, 0.85, f2(qq * vec2(0.9, 1.15) + vec2(t * 0.012, 11.0))) * env;

    // colour driver: how much of the pink/violet upper fringe this place gets
    float hue = smoothstep(0.22, 0.62, f2(qq * 0.5 + vec2(19.0, 4.0)));

    // fade the field out at its borders so nothing ever cuts off
    vec2 e = smoothstep(0.0, 0.06, vUv) * (1.0 - smoothstep(0.94, 1.0, vUv));
    float edge = e.x * e.y;

    gl_FragColor = vec4(arcs * edge, diff * edge, hue, 1.0);
  }
`;

// ---- pass 2: sky dome ------------------------------------------------------

const SKY_VERT = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAG = /* glsl */ `
  precision highp float;
  varying vec3 vDir;
  uniform float uTime;
  uniform float uPx;             // angular size of one pixel, radians
  uniform float uAuroraGain;
  uniform vec3 uMoonDir;
  uniform sampler2D uField;
  ${NOISE_2D}

  vec3 L(vec3 c) { return pow(c, vec3(2.2)); }

  float h13(vec3 p3) {
    p3 = fract(p3 * 0.1031);
    p3 += dot(p3, p3.zyx + 31.32);
    return fract((p3.x + p3.y) * p3.z);
  }
  float n3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(h13(i), h13(i + vec3(1, 0, 0)), f.x), mix(h13(i + vec3(0, 1, 0)), h13(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(h13(i + vec3(0, 0, 1)), h13(i + vec3(1, 0, 1)), f.x), mix(h13(i + vec3(0, 1, 1)), h13(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
  float f3(vec3 p) {
    float a = 0.5;
    float s = 0.0;
    for (int i = 0; i < 3; i++) { s += a * n3(p); p = p * 2.07 + 1.7; a *= 0.5; }
    return s / 0.875;
  }

  // ---------------------------------------------------------------- stars
  vec3 stars(vec3 dir) {
    vec3 sum = vec3(0.0);
    float scales[3] = float[3](70.0, 170.0, 380.0);
    float dens[3]   = float[3](0.05, 0.07, 0.10);
    float gain[3]   = float[3](3.2, 1.5, 0.55);
    for (int k = 0; k < 3; k++) {
      float scale = scales[k];
      vec3 p = dir * scale;
      vec3 id = floor(p);
      vec3 f = fract(p) - 0.5;
      float r = h13(id);
      if (r < 1.0 - dens[k]) continue;
      vec3 jit = (vec3(h13(id + 1.7), h13(id + 5.3), h13(id + 9.1)) - 0.5) * 0.44;
      float d = length(f - jit);
      float pxCell = uPx * scale;
      float sigma = max(pxCell * 0.5, 0.004);
      float mag = pow(h13(id + 3.3), 5.0);
      float bright = (0.10 + mag * 1.5) * gain[k];
      float tw = 1.0 + (k < 2 ? 0.22 * sin(uTime * (1.5 + r * 5.0) + r * 60.0) : 0.0);
      float I = bright * tw * exp(-d * d / (2.0 * sigma * sigma));
      float t = h13(id + 7.7);
      vec3 tint = mix(vec3(1.0, 0.82, 0.66), vec3(0.72, 0.84, 1.0), t);
      sum += tint * I;
    }
    return sum;
  }

  // ------------------------------------------------------------ milky way
  vec3 milkyWay(vec3 dir) {
    vec3 pole = normalize(vec3(0.42, 0.78, -0.46));
    float lat = dot(dir, pole);
    float band = exp(-pow(lat / 0.20, 2.0));
    float core = exp(-pow(lat / 0.07, 2.0));
    float dust = f3(dir * 6.5);
    float fine = f3(dir * 19.0 + 3.0);
    float lanes = 1.0 - 0.7 * smoothstep(0.52, 0.72, f3(dir * 9.0 + 11.0)) * band;
    float m = band * (0.30 + 0.95 * dust) * lanes + core * 0.35 * fine;
    return mix(vec3(0.50, 0.58, 0.80), vec3(0.85, 0.78, 0.66), core) * m;
  }

  // ---------------------------------------------------------------- aurora
  vec3 auroraColor(float fi, float hue) {
    vec3 green  = vec3(0.16, 1.00, 0.42);
    vec3 teal   = vec3(0.10, 0.80, 0.72);
    vec3 pink   = vec3(0.95, 0.22, 0.58);
    vec3 violet = vec3(0.52, 0.22, 0.95);
    vec3 c = mix(green, teal, smoothstep(0.40, 0.85, fi) * 0.6);
    c = mix(pink, c, smoothstep(0.02, 0.20, fi));                        // rosy lower fringe
    c = mix(c, mix(violet, pink, hue), smoothstep(0.60, 1.0, fi) * (0.35 + 0.65 * hue)); // upper fringe
    return c;
  }

  vec3 aurora(vec3 rd) {
    if (rd.y < 0.012) return vec3(0.0);
    float H0 = 100.0;
    float H1 = 270.0;
    float jitter = h12(gl_FragCoord.xy) - 0.5;   // trades banding for fine grain
    vec3 col = vec3(0.0);
    float mid = 0.0;
    for (int i = 0; i < AURORA_STEPS; i++) {
      float fi = (float(i) + 0.5 + jitter) / float(AURORA_STEPS);
      float h = mix(H0, H1, fi);
      vec2 p = rd.xz * (h / rd.y);                       // where this ray meets the shell at height h
      vec2 uv = vec2(p.x / ${FIELD_X_KM.toFixed(1)} + 0.5, (-p.y + 800.0) / ${FIELD_N_KM.toFixed(1)});
      if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) continue;
      vec3 fld = texture2D(uField, uv).rgb;

      // emission profile with altitude: sharp-ish lower edge, long soft decay upward
      float prof = smoothstep(0.0, 0.12, fi) * pow(1.0 - fi, 1.25);
      float I = (fld.r * 1.25 + fld.g * 0.28) * prof;

      // very fine rays: per-pixel, keyed to ground position so they converge overhead like real ones
      float ray = 0.50 + 0.50 * n2(vec2(p.x * 0.085 + fi * 1.5, p.y * 0.010 + uTime * 0.04));
      I *= ray;

      col += auroraColor(fi, fld.b) * I;
    }
    col *= 2.3 / float(AURORA_STEPS);
    // fade toward the horizon where the shell is seen edge-on and compresses to nothing
    col *= smoothstep(0.012, 0.10, rd.y);
    return col;
  }

  // ------------------------------------------------------------------ moon
  vec3 moon(vec3 dir) {
    float rM = 0.030;
    vec3 tX = normalize(cross(vec3(0.0, 1.0, 0.0), uMoonDir));
    vec3 tY = cross(uMoonDir, tX);
    vec2 uv = vec2(dot(dir, tX), dot(dir, tY)) / rM;
    float ang = acos(clamp(dot(dir, uMoonDir), -1.0, 1.0));
    vec3 c = vec3(0.0);

    float rr = length(uv);
    float aa = max(uPx / rM, 0.02);
    float disc = (1.0 - smoothstep(1.0 - aa, 1.0 + aa, rr)) * step(0.0, dot(dir, uMoonDir));
    if (disc > 0.0) {
      vec3 n = vec3(uv, sqrt(max(0.0, 1.0 - rr * rr)));
      vec3 Ld = normalize(vec3(0.80, 0.25, 0.55));
      float lit = smoothstep(-0.12, 0.30, dot(n, Ld));
      float maria = smoothstep(0.46, 0.62, f2(uv * 1.7 + 4.0));
      float mottling = f2(uv * 6.0 + 9.0);
      // craters: bright rims via cellular distance
      vec2 cp = uv * 7.0;
      vec2 ci = floor(cp);
      float cd = 1.0;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec2 g = ci + vec2(float(x), float(y));
        vec2 o = vec2(h12(g), h12(g + 7.3));
        cd = min(cd, length(cp - g - o));
      }
      float crater = smoothstep(0.28, 0.20, cd) * 0.06 - smoothstep(0.20, 0.10, cd) * 0.05;
      float albedo = 0.88 - 0.30 * maria - 0.10 * mottling + crater;
      float limb = pow(n.z, 0.28);
      vec3 surf = vec3(1.0, 0.975, 0.92) * albedo * limb;
      c = surf * (lit * 1.9 + 0.035) * disc;      // small floor = earthshine on the dark side
    }
    // atmospheric glow around the moon
    float g = exp(-ang * 30.0) * 0.55 + exp(-ang * 7.5) * 0.14 + exp(-ang * 2.2) * 0.035;
    c += vec3(0.60, 0.74, 1.0) * g;
    return c;
  }

  // ---------------------------------------------------------------- cirrus
  float cirrus(vec3 dir) {
    if (dir.y < 0.03) return 0.0;
    vec2 p = dir.xz / (dir.y + 0.20);
    p = p * vec2(1.0, 2.8) + vec2(uTime * 0.004, 0.0);
    float n = f2(p * 1.25 + f2(p * 0.6) * 1.5);
    return smoothstep(0.55, 0.82, n) * smoothstep(0.03, 0.22, dir.y);
  }

  void main() {
    vec3 dir = normalize(vDir);
    float h = dir.y;

    // ---- base sky: deep indigo overhead, cold teal glow at the horizon
    vec3 horizonC = L(vec3(0.070, 0.130, 0.190));
    vec3 lowC     = L(vec3(0.035, 0.080, 0.140));
    vec3 midC     = L(vec3(0.026, 0.055, 0.112));
    vec3 zenC     = L(vec3(0.009, 0.018, 0.044));
    vec3 col = mix(horizonC, lowC, smoothstep(0.0, 0.14, h));
    col = mix(col, midC, smoothstep(0.10, 0.45, h));
    col = mix(col, zenC, smoothstep(0.35, 0.95, h));

    // airglow band and moon scatter
    col += L(vec3(0.05, 0.15, 0.10)) * 0.55 * exp(-pow((h - 0.10) / 0.10, 2.0));
    float mc = max(dot(dir, uMoonDir), 0.0);
    col += L(vec3(0.20, 0.28, 0.42)) * (pow(mc, 30.0) * 0.30 + pow(mc, 5.0) * 0.07);

    // ---- aurora (additive: it is emitted light)
    vec3 au = aurora(dir) * uAuroraGain;
    float auLum = dot(au, vec3(0.3, 0.6, 0.1));

    // ---- stars and galaxy, dimmed by anything bright in front of them
    float vis = smoothstep(0.01, 0.20, h);
    vis *= 1.0 - clamp(pow(mc, 6.0) * 1.4, 0.0, 0.92);
    vis *= 1.0 - clamp(auLum * 4.0, 0.0, 0.85);
    float cl = cirrus(dir);
    vis *= 1.0 - cl * 0.7;
    col += (stars(dir) * 0.85 + milkyWay(dir) * 0.09) * vis;

    col += au;

    // ---- thin high cloud, lit by the moon and tinted by the aurora beneath it
    vec3 cloudCol = L(vec3(0.20, 0.26, 0.36)) * (0.35 + 2.4 * pow(mc, 8.0)) + au * 0.35;
    col = mix(col, col + cloudCol, cl * 0.30);

    col += moon(dir);

    // ---- horizon: everything melts into the same haze colour the terrain fog uses
    col = mix(horizonC, col, smoothstep(-0.03, 0.05, h));

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb += (h12(gl_FragCoord.xy + fract(uTime) * 91.0) - 0.5) / 255.0;
  }
`;

// The fog colour terrain/props fade to. Must equal the sky's horizon colour.
export const HORIZON_SRGB = new THREE.Color().setRGB(0.07, 0.13, 0.19, THREE.SRGBColorSpace);

export function makeSky({ tier = 'mid', moonDir }) {
  const steps = { low: 14, mid: 20, high: 26 }[tier] || 20;
  const fieldEvery = tier === 'low' ? 3 : 2; // repaint the field every Nth frame; it moves slowly

  const fieldRT = new THREE.WebGLRenderTarget(
    tier === 'low' ? 384 : FIELD_W,
    tier === 'low' ? 288 : FIELD_H,
    {
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      generateMipmaps: false
    }
  );

  const fieldMat = new THREE.ShaderMaterial({
    vertexShader: PASS_VERT,
    fragmentShader: FIELD_FRAG,
    uniforms: { uTime: { value: 0 } },
    depthTest: false,
    depthWrite: false
  });
  const fieldScene = new THREE.Scene();
  const fieldCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), fieldMat);
  quad.frustumCulled = false;
  fieldScene.add(quad);

  const skyMat = new THREE.ShaderMaterial({
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    defines: { AURORA_STEPS: steps },
    uniforms: {
      uTime: { value: 0 },
      uPx: { value: 0.001 },
      uAuroraGain: { value: 0.55 },
      uMoonDir: { value: moonDir.clone().normalize() },
      uField: { value: fieldRT.texture }
    },
    side: THREE.BackSide,
    depthWrite: false,
    fog: false
  });

  const mesh = new THREE.Mesh(new THREE.SphereGeometry(380, 48, 24), skyMat);
  mesh.name = 'sky';
  mesh.frustumCulled = false;
  // Draw after opaque scene geometry so the GPU can skip every pixel the
  // mountains and snow already cover — the sky shader only runs where sky is.
  mesh.renderOrder = 100;

  const size = new THREE.Vector2();
  let frame = 0;

  return {
    mesh,
    update(renderer, camera, elapsed) {
      mesh.position.copy(camera.position);

      renderer.getDrawingBufferSize(size);
      skyMat.uniforms.uPx.value = (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)) / Math.max(size.y, 1);
      skyMat.uniforms.uTime.value = elapsed;

      if (frame % fieldEvery === 0) {
        fieldMat.uniforms.uTime.value = elapsed;
        const prev = renderer.getRenderTarget();
        renderer.setRenderTarget(fieldRT);
        renderer.render(fieldScene, fieldCam);
        renderer.setRenderTarget(prev);
      }
      frame++;
    },
    dispose() {
      fieldRT.dispose();
      fieldMat.dispose();
      skyMat.dispose();
      mesh.geometry.dispose();
      quad.geometry.dispose();
    }
  };
}
