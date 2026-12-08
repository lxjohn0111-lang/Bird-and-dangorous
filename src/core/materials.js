// Toon materials with shader hooks: wind sway (plants/trees/grass),
// crow wing flapping (instanced), soft rim light for a polished indie look.
import * as THREE from 'three';

export const U = {
  time: { value: 0 },
  wind: { value: 1 },
};

function makeGradient(steps) {
  const data = new Uint8Array(steps.length * 4);
  steps.forEach((s, i) => { const v = Math.round(s * 255); data.set([v, v, v, 255], i * 4); });
  const t = new THREE.DataTexture(data, steps.length, 1, THREE.RGBAFormat);
  t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = false; t.needsUpdate = true;
  return t;
}
// soft 4-band ramp (linear filtering softens band edges = painterly)
export const GRADIENT = makeGradient([0.42, 0.62, 0.86, 1.0, 1.0]);

const RIM_FRAG = `
  #include <opaque_fragment>
  {
    vec3 vd = normalize(vViewPosition);
    float rim = 1.0 - max(dot(normalize(vNormal), vd), 0.0);
    rim = smoothstep(0.55, 1.0, rim);
    gl_FragColor.rgb += rim * uRim * diffuseColor.rgb;
  }
`;

function addRim(shader, amount) {
  shader.uniforms.uRim = { value: amount };
  shader.fragmentShader = 'uniform float uRim;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', RIM_FRAG);
}

/** Basic toon material with vertex colors. */
export function toon(opts = {}) {
  const m = new THREE.MeshToonMaterial(Object.assign({ vertexColors: true, gradientMap: GRADIENT }, opts.params || {}));
  const rim = opts.rim === undefined ? 0.22 : opts.rim;
  const key = 'toon_' + rim + (opts.wind ? '_w' + opts.wind : '') + (opts.key || '');
  m.onBeforeCompile = (shader) => {
    addRim(shader, rim);
    if (opts.wind) injectWind(shader, opts.wind, opts.windHeight || 1);
    if (opts.extra) opts.extra(shader);
  };
  m.customProgramCacheKey = () => key;
  return m;
}

function injectWind(shader, amount, height) {
  shader.uniforms.uTime = U.time;
  shader.uniforms.uWind = U.wind;
  shader.vertexShader = 'uniform float uTime;\nuniform float uWind;\n' + shader.vertexShader.replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>
    {
      vec4 wpos = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        wpos = instanceMatrix * wpos;
      #endif
      wpos = modelMatrix * wpos;
      float h = max(transformed.y, 0.0) / ${height.toFixed(3)};
      float k = h * h * ${amount.toFixed(3)} * uWind;
      float s1 = sin(uTime * 1.6 + wpos.x * 0.31 + wpos.z * 0.23);
      float s2 = sin(uTime * 2.7 + wpos.x * 0.73 - wpos.z * 0.51) * 0.35;
      transformed.x += (s1 + s2) * k;
      transformed.z += (s1 * 0.6 - s2) * k * 0.7;
    }`
  );
}

/**
 * Crow material: instanced, with per-instance animation attribute
 * aAnim = (flapAngle, fold, peck, glow). Per-vertex: aWing (signed span
 * weight), aHead (head weight).
 */
export function crowMaterial(opts = {}) {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: GRADIENT });
  const key = 'crow' + (opts.key || '');
  m.onBeforeCompile = (shader) => {
    addRim(shader, opts.rim === undefined ? 0.35 : opts.rim);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float aWing;
        attribute float aHead;
        attribute vec4 aAnim;
        varying float vGlow;
        vec3 crowDeform(vec3 p) {
          float side = sign(aWing);
          float wd = abs(aWing);
          if (wd > 0.001) {
            vec3 pivot = vec3(side * 0.13, 0.08, 0.02);
            vec3 q = p - pivot;
            // fold: tuck the span against the body and sweep it back
            float fold = aAnim.y;
            q.x *= mix(1.0, 0.2, fold);
            q.z -= fold * wd * 0.36;
            q.y -= fold * wd * 0.05;
            // flap: rotate around forward (z) axis; outer feathers lag/curl
            float ang = aAnim.x * (1.0 - fold) * side;
            float ang2 = ang + aAnim.x * 0.55 * wd * side * (1.0 - fold);
            float a = mix(ang, ang2, smoothstep(0.35, 1.0, wd));
            float c = cos(a), s = sin(a);
            q.xy = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
            p = q + pivot;
          }
          if (aHead > 0.001) {
            vec3 hp = vec3(0.0, 0.12, 0.2);
            vec3 q = p - hp;
            float a = aAnim.z * 0.9 * aHead;
            float c = cos(a), s = sin(a);
            q.yz = vec2(c * q.y - s * q.z, s * q.y + c * q.z);
            p = q + hp;
          }
          return p;
        }`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        {
          float side = sign(aWing);
          float wd = abs(aWing);
          if (wd > 0.001) {
            float a = aAnim.x * (1.0 - aAnim.y) * side;
            float c = cos(a), s = sin(a);
            objectNormal.xy = vec2(c * objectNormal.x - s * objectNormal.y, s * objectNormal.x + c * objectNormal.y);
          }
        }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        transformed = crowDeform(transformed);
        vGlow = aAnim.w;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGlow;')
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0, 1.0, 1.0), clamp(vGlow, 0.0, 1.0) * 0.85);`);
  };
  m.customProgramCacheKey = () => key;
  return m;
}

export function basic(color, opts = {}) {
  return new THREE.MeshBasicMaterial(Object.assign({ color }, opts));
}

// shared materials
export const MAT = {};
export function initMaterials() {
  MAT.toon = toon();
  MAT.toonDS = toon({ params: { side: THREE.DoubleSide }, key: 'ds' });
  MAT.plant = toon({ wind: 0.06, windHeight: 1.0, params: { side: THREE.DoubleSide }, key: 'plant', rim: 0.18 });
  MAT.tree = toon({ wind: 0.05, windHeight: 6.0, key: 'tree', rim: 0.25 });
  MAT.grass = toon({ wind: 0.22, windHeight: 0.5, params: { side: THREE.DoubleSide }, key: 'grass', rim: 0.1 });
  MAT.crow = crowMaterial();
  MAT.glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  MAT.unlit = new THREE.MeshBasicMaterial({ vertexColors: true, fog: true });
  return MAT;
}
