import * as THREE from "three";
import { ART, artTexture, artInk } from "./art";

const TEXTURE_ROOT = `${import.meta.env.BASE_URL}assets/textures/materials/`;

/**
 * Carriage shell finishes. The supplied model has no UVs, so every finish
 * samples a seamless detail map (R height, G roughness, B colour/pattern)
 * with object-space triplanar projection. `paintable` finishes take the
 * user's colour; the others carry their own intrinsic colour.
 */
export const FINISHES = {
  ceramic: {
    label: "Ceramic",
    map: "ceramic",
    paintable: true,
    color: "#e7e2d5",
    metalness: 0,
    roughness: 0.42,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    sheen: 0.25,
    scale: 2.4,
    bump: 0.55,
    roughVar: 0.16,
    colorVar: 0.06
  },
  enamel: {
    label: "Enamel",
    map: "enamel",
    paintable: true,
    color: "#b98991",
    metalness: 0,
    roughness: 0.28,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    scale: 1.6,
    bump: 0.3,
    roughVar: 0.06,
    colorVar: 0.03
  },
  graphite: {
    label: "Graphite",
    map: "graphite",
    paintable: true,
    color: "#2b2e2a",
    metalness: 0.12,
    roughness: 0.6,
    clearcoat: 0,
    scale: 3.2,
    bump: 1.1,
    roughVar: 0.22,
    colorVar: 0.05
  },
  terracotta: {
    label: "Terracotta",
    map: "clay",
    paintable: false,
    color: "#8f4a31",
    metalness: 0,
    roughness: 0.88,
    clearcoat: 0,
    scale: 2.6,
    bump: 1.3,
    roughVar: 0.22,
    colorVar: 0.16
  },
  jade: {
    label: "Jade",
    map: "jade",
    paintable: false,
    color: "#4f7d66",
    metalness: 0,
    roughness: 0.3,
    clearcoat: 0.9,
    clearcoatRoughness: 0.05,
    scale: 0.9,
    bump: 0.15,
    roughVar: 0.1,
    colorVar: 0.55
  },
  walnut: {
    label: "Walnut",
    map: "walnut",
    paintable: false,
    color: "#7a5136",
    metalness: 0,
    roughness: 0.5,
    clearcoat: 0.6,
    clearcoatRoughness: 0.18,
    scale: 1.1,
    aniso: 0.45,
    bump: 0.8,
    roughVar: 0.2,
    colorVar: 1.1
  },
  steel: {
    label: "Brushed steel",
    map: "brushed",
    paintable: false,
    color: "#b4b7af",
    metalness: 1,
    roughness: 0.27,
    clearcoat: 0.25,
    clearcoatRoughness: 0.12,
    scale: 1.3,
    aniso: 0.35,
    bump: 0.7,
    roughVar: 0.32,
    colorVar: 0.05
  },
  brass: {
    label: "Antique brass",
    map: "brass",
    paintable: false,
    color: "#b8a066",
    metalness: 1,
    roughness: 0.26,
    clearcoat: 0.2,
    clearcoatRoughness: 0.14,
    scale: 1.3,
    aniso: 0.5,
    bump: 0.6,
    roughVar: 0.28,
    colorVar: 0,
    patina: "#56604a",
    patinaAmount: 0.28
  }
};

export const RAILS = {
  steel: {
    label: "Dark steel",
    map: "brushed",
    color: "#3d413d",
    metalness: 1,
    roughness: 0.28,
    scale: 1.4,
    aniso: 0.25,
    bump: 0.6,
    roughVar: 0.28,
    colorVar: 0.05
  },
  silver: {
    label: "Brushed silver",
    map: "brushed",
    color: "#a8aba3",
    metalness: 1,
    roughness: 0.24,
    scale: 1.4,
    aniso: 0.25,
    bump: 0.5,
    roughVar: 0.25,
    colorVar: 0.04
  },
  graphite: {
    label: "Graphite",
    map: "graphite",
    color: "#232622",
    metalness: 0.2,
    roughness: 0.58,
    scale: 3,
    bump: 0.9,
    roughVar: 0.2,
    colorVar: 0.04
  },
  brass: {
    label: "Brass",
    map: "brass",
    color: "#a28b60",
    metalness: 1,
    roughness: 0.32,
    scale: 1.4,
    aniso: 0.4,
    bump: 0.5,
    roughVar: 0.25,
    colorVar: 0,
    patina: "#56604a",
    patinaAmount: 0.3
  }
};

export const COLORS = [
  { name: "Ivory", value: "#e7e2d5" },
  { name: "Burnt orange", value: "#c8693a" },
  { name: "Terracotta", value: "#a9573c" },
  { name: "Sage", value: "#919d82" },
  { name: "Cobalt", value: "#3e6595" },
  { name: "Graphite", value: "#343a36" },
  { name: "Mustard", value: "#c9a845" },
  { name: "Burgundy", value: "#7e3a3c" },
  { name: "Dusty rose", value: "#c49a9b" },
  { name: "Lavender", value: "#9d97b8" },
  { name: "Deep teal", value: "#2f6264" },
  { name: "Olive", value: "#6f7346" }
];

const loader = new THREE.TextureLoader();
const textures = new Map();

function entry(name) {
  if (!textures.has(name)) {
    let texture;
    const ready = new Promise(resolve => {
      texture = loader.load(`${TEXTURE_ROOT}${name}.png`, resolve, undefined, resolve);
    });
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = THREE.NoColorSpace;
    texture.anisotropy = 4;
    textures.set(name, { texture, ready });
  }
  return textures.get(name);
}

function detailTexture(name) {
  return entry(name).texture;
}

const VERTEX_HEAD = /* glsl */ `
varying vec3 vTriPos;
varying vec3 vTriNormal;
`;

const FRAGMENT_HEAD = /* glsl */ `
uniform sampler2D triMap;
uniform float triScale;
uniform float triAniso;
uniform float triBump;
uniform float triRoughVar;
uniform float triColorVar;
uniform vec3 triPatina;
uniform float triPatinaAmount;
uniform sampler2D artMap;
uniform float artScale;
uniform vec3 artColor;
uniform float artOn;
uniform float artMetal;
uniform float artTime;
varying vec3 vTriPos;
varying vec3 vTriNormal;

float triFade = 1.0;
float artA = 0.0;

// Painted artwork: the same triplanar idea with sharper blending so motifs stay crisp.
float artSample() {
  vec3 n = normalize(vTriNormal);
  vec3 w = pow(abs(n), vec3(10.0));
  w /= (w.x + w.y + w.z + 1e-5);
  vec3 p = vTriPos * artScale;
  float ax = texture2D(artMap, vec2(p.z, p.y)).a;
  float ay = texture2D(artMap, vec2(p.x, p.z)).a;
  float az = texture2D(artMap, vec2(p.x, -p.y)).a;
  return ax * w.x + ay * w.y + az * w.z;
}

vec3 triplanarDetail() {
  // Texels per pixel: when the detail is far smaller than a pixel, its
  // micro-normals average out, so fade relief and pattern into roughness.
  float density = length(fwidth(vTriPos * triScale)) * 512.0;
  triFade = 1.0 - smoothstep(0.6, 2.4, density);

  vec3 n = normalize(vTriNormal);
  vec3 w = pow(abs(n), vec3(6.0));
  w /= (w.x + w.y + w.z + 1e-5);
  vec3 p = vTriPos * triScale;
  vec3 sx = texture2D(triMap, vec2(p.z, p.y)).rgb;
  vec3 sy = texture2D(triMap, vec2(p.x * triAniso, p.z)).rgb;
  vec3 sz = texture2D(triMap, vec2(p.x * triAniso, p.y)).rgb;
  return sx * w.x + sy * w.y + sz * w.z;
}

vec3 triPerturb(vec3 surfPos, vec3 surfNorm, vec2 dHdxy, float faceDir) {
  vec3 sigmaX = dFdx(surfPos);
  vec3 sigmaY = dFdy(surfPos);
  vec3 r1 = cross(sigmaY, surfNorm);
  vec3 r2 = cross(surfNorm, sigmaX);
  float det = dot(sigmaX, r1) * faceDir;
  vec3 grad = sign(det) * (dHdxy.x * r1 + dHdxy.y * r2);
  return normalize(abs(det) * surfNorm - grad);
}
`;

function patch(material, params, art = "none", ink) {
  const pattern = ART[art];
  const tone = artInk(ink);
  const uniforms = {
    artMap: { value: artTexture(art) },
    artScale: { value: pattern?.scale ?? 1 },
    artColor: { value: new THREE.Color(tone.value) },
    artOn: { value: pattern?.scale ? 1 : 0 },
    artMetal: { value: tone.metal },
    artTime: { value: 0 },
    triMap: { value: detailTexture(params.map) },
    triScale: { value: params.scale ?? 1 },
    triAniso: { value: params.aniso ?? 1 },
    triBump: { value: params.bump ?? 0.5 },
    triRoughVar: { value: params.roughVar ?? 0.1 },
    triColorVar: { value: params.colorVar ?? 0.05 },
    triPatina: { value: new THREE.Color(params.patina ?? "#000000") },
    triPatinaAmount: { value: params.patinaAmount ?? 0 }
  };

  material.userData.tri = uniforms;
  material.customProgramCacheKey = () => "triplanar-detail";

  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);

    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${VERTEX_HEAD}`)
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvTriPos = position;\nvTriNormal = normal;"
      );

    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${FRAGMENT_HEAD}`)
      .replace(
        "#include <clipping_planes_fragment>",
        "#include <clipping_planes_fragment>\nvec3 triDetail = triplanarDetail();"
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float patternVar = triColorVar * mix(triColorVar > 0.3 ? 0.8 : 0.25, 1.0, triFade);
        diffuseColor.rgb *= max(0.0, 1.0 + (triDetail.b - 0.5) * 2.0 * patternVar);
        diffuseColor.rgb = mix(diffuseColor.rgb, triPatina, triDetail.b * triPatinaAmount);
        if (artOn > 0.5) {
          artA = artSample();
          // A slow band of light that sweeps across the artwork every few seconds.
          float sweepX = mod(artTime * 0.16, 1.0) * 4.0 - 2.0;
          float sweep = exp(-pow((vTriPos.x + vTriPos.z * 0.6 - sweepX) * 2.6, 2.0));
          diffuseColor.rgb = mix(diffuseColor.rgb, artColor, artA);
          diffuseColor.rgb += artColor * artA * sweep * (0.22 + artMetal * 0.4);
        }`
      )
      .replace(
        "#include <metalnessmap_fragment>",
        `#include <metalnessmap_fragment>
        roughnessFactor = clamp(
          roughnessFactor + (triDetail.g - 0.5) * 2.0 * triRoughVar * triFade
            + (1.0 - triFade) * triBump * 0.035
            + triDetail.b * triPatinaAmount * 0.45,
          0.04, 1.0
        );
        metalnessFactor *= 1.0 - triDetail.b * triPatinaAmount * 0.85;
        metalnessFactor = mix(metalnessFactor, 1.0, artA * artMetal);
        roughnessFactor = mix(roughnessFactor, mix(0.42, 0.2, artMetal), artA);`
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        {
          float h = triDetail.r;
          vec2 dHdxy = vec2(dFdx(h), dFdy(h)) * triBump * 0.22 * triFade
            + vec2(dFdx(artA), dFdy(artA)) * (0.05 + artMetal * 0.07);
          normal = triPerturb(-vViewPosition, normal, dHdxy, faceDirection);
        }`
      );
  };

  material.needsUpdate = true;
  return material;
}

export function createFinishMaterial(params, color, art, ink) {
  const material = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color ?? params.color),
    metalness: params.metalness ?? 0,
    roughness: params.roughness ?? 0.5,
    clearcoat: params.clearcoat ?? 0,
    clearcoatRoughness: params.clearcoatRoughness ?? 0.2,
    sheen: params.sheen ?? 0,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color(0xffffff),
    specularIntensity: 1,
    envMapIntensity: params.metalness >= 0.9 ? 0.85 : 1
  });
  return patch(material, params, art, ink);
}

/** Apply the machine configuration to a built assembly (see model.js). */
export function applyMachine(built, { finish = "ceramic", color, rail = "steel", art = "none", artColor } = {}) {
  const shellParams = FINISHES[finish] ?? FINISHES.ceramic;
  const shellColor = shellParams.paintable && color ? color : shellParams.color;

  if (built.shell) {
    built.shell.material?.dispose?.();
    built.shell.material = createFinishMaterial(shellParams, shellColor, art, artColor);
  }

  const railParams = RAILS[rail] ?? RAILS.steel;
  if (built.pipe) {
    built.pipe.material?.dispose?.();
    built.pipe.material = createFinishMaterial(railParams);
  }

  built.collars?.forEach(collar => {
    collar.material = collar.material.clone();
    collar.material.roughness = 0.34;
    collar.material.metalness = Math.max(collar.material.metalness ?? 0, 0.6);
  });

  const lever = new THREE.MeshPhysicalMaterial({
    color: 0x0b0b0b,
    roughness: 0.42,
    metalness: 0,
    clearcoat: 0.7,
    clearcoatRoughness: 0.18,
    envMapIntensity: 0.45
  });
  built.levers?.forEach(part => {
    part.traverse(node => {
      if (node.isMesh) node.material = lever;
    });
  });
}

/** Resolves once every detail map used by the given machine has loaded. */
export function preloadMachine({ finish = "ceramic", rail = "steel" } = {}) {
  return Promise.all([
    entry((FINISHES[finish] ?? FINISHES.ceramic).map).ready,
    entry((RAILS[rail] ?? RAILS.steel).map).ready
  ]);
}
