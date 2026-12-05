import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export const MODEL_URL = `${import.meta.env.BASE_URL}typewriter-assets/typewriter-reference-design.glb`;

let modelPromise = null;

export function loadModel() {
  if (!modelPromise) {
    modelPromise = new GLTFLoader()
      .loadAsync(MODEL_URL)
      .catch(error => {
        modelPromise = null;
        throw error;
      });
  }
  return modelPromise;
}

export function bounds(object) {
  return new THREE.Box3().setFromObject(object);
}

/**
 * Clone the supplied assembly and adapt it to a viewport without touching
 * the carriage geometry: the rail pipe is stretched in X and the end collars
 * are translated outward so the rail spans `widthPx`.
 */
export function buildAssembly(source, { widthPx, carriagePx, foreshorten = 1 }) {
  const root = source.clone(true);
  root.position.set(0, 0, 0);
  root.rotation.set(0, 0, 0);
  root.scale.setScalar(1);
  root.updateMatrixWorld(true);

  const carriage = root.children.find(child => child.children.length > 0);
  const levers = carriage.children.filter(child =>
    /^Lever/i.test(child.name) && !/socket/i.test(child.name)
  );
  const leverBase = levers.map(lever => lever.position.clone());
  const shell = carriage.children.find(child => /shell/i.test(child.name));

  const carriageBaseX = carriage.position.x;
  const parts = root.children.filter(child => child !== carriage);

  const carriageBox = bounds(carriage);
  const carriageWidth = carriageBox.max.x - carriageBox.min.x;
  const carriageCenter = (carriageBox.min.x + carriageBox.max.x) / 2;

  const railBox = new THREE.Box3();
  parts.forEach(part => railBox.union(bounds(part)));

  const railCenter = new THREE.Vector3();
  railBox.getCenter(railCenter);

  const worldPerPx = carriageWidth / carriagePx;
  const visibleWidth = worldPerPx * widthPx;
  const halfRail = (railBox.max.x - railBox.min.x) / 2;

  const pipe = parts.find(part => {
    const box = bounds(part);
    return box.max.x - box.min.x > halfRail;
  });
  const collars = parts.filter(part => part !== pipe);

  const collarBox = collars[0] ? bounds(collars[0]) : null;
  const collarPx = collarBox ? (collarBox.max.x - collarBox.min.x) / worldPerPx : 0;
  const extra = Math.max(0, visibleWidth / 2 - halfRail);

  parts.forEach(part => {
    const box = bounds(part);
    const length = box.max.x - box.min.x;
    const center = (box.min.x + box.max.x) / 2;

    if (part === pipe) {
      const scale = (length + extra * 2) / length;
      part.scale.x = scale;
      part.position.x += center * (1 - scale);
    } else {
      part.position.x += center < railCenter.x ? -extra : extra;
    }
  });

  root.updateMatrixWorld(true);

  const leverBox = new THREE.Box3();
  levers.forEach(lever => leverBox.union(bounds(lever)));
  const headPx = ((railCenter.z - leverBox.min.z) / worldPerPx) * foreshorten;

  const lampAnchor = new THREE.Object3D();
  lampAnchor.position.set(carriageCenter - carriageBaseX, carriageBox.max.y + 0.35, leverBox.min.z - 0.15);
  carriage.add(lampAnchor);

  return {
    root,
    carriage,
    levers,
    leverBase,
    shell,
    pipe,
    collars,
    lampAnchor,
    headPx,
    limitPx: collarPx + carriagePx / 2 + 2,
    carriageCenter,
    carriageBaseX,
    railCenter,
    worldPerPx,
    visibleWidth
  };
}
