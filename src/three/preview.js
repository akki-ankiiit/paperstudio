import * as THREE from "three";
import { createStudio, configureRenderer } from "./studio";
import { loadModel, buildAssembly } from "./model";
import { applyMachine, preloadMachine } from "./materials/finishes";
import { buildDecor } from "./decor";

let shared = null;
const cache = new Map();

function context() {
  if (shared) return shared;

  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true
  });
  renderer.setClearColor(0x000000, 0);
  configureRenderer(renderer);

  const scene = new THREE.Scene();
  const studio = createStudio(renderer);
  scene.environment = studio.environment;
  scene.environmentIntensity = studio.environmentIntensity;
  const { key, fill, rim } = studio.lights;
  scene.add(key, fill, rim);

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 500);
  camera.up.set(0, 0, -1);

  shared = { renderer, scene, camera, queue: Promise.resolve() };
  return shared;
}

/**
 * Render a still of the supplied carriage on a short length of rail.
 * view: "front" (as seen while writing) or "studio" (higher 3/4 angle).
 */
export function renderCarriageThumbnail({
  finish = "ceramic",
  color,
  rail = "steel",
  art = "none",
  artColor,
  ribbon = "none",
  ribbonColor,
  railTies = false,
  width = 240,
  height = 120,
  view = "studio",
  carriagePx,
  at,
  dpr: density,
  fresh = false
} = {}) {
  const key = [finish, color, rail, art, artColor, ribbon, ribbonColor, railTies, width, height, view, carriagePx, at, density].join("|");
  if (!fresh && cache.has(key)) return cache.get(key);

  const job = (async () => {
    const [gltf] = await Promise.all([loadModel(), preloadMachine({ finish, rail })]);
    const ctx = context();

    ctx.queue = ctx.queue.then(() => {
      const { renderer, scene, camera } = ctx;
      const dpr = density ?? Math.min(window.devicePixelRatio || 1, 2);
      const built = buildAssembly(gltf.scene.children[0], { widthPx: width, carriagePx: carriagePx ?? width * 0.42 });
      applyMachine(built, { finish, color, rail, art, artColor });

      // `at` parks the carriage at that x (in px of the image); otherwise it sits in the middle.
      const worldX = built.railCenter.x + ((at ?? width / 2) - width / 2) * built.worldPerPx;
      built.carriage.position.x = built.carriageBaseX + worldX - built.carriageCenter;
      const decor = buildDecor(built, { ribbon, ribbonColor, railTies });
      decor?.update(1.3);
      scene.add(built.root);

      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);

      const half = (height * built.worldPerPx) / 2;
      camera.left = -built.visibleWidth / 2;
      camera.right = built.visibleWidth / 2;
      camera.top = half;
      camera.bottom = -half;

      const c = built.railCenter;
      const tilt = view === "studio" ? 34 : 22;
      camera.position.set(c.x, 60, c.z + tilt);
      camera.lookAt(c.x, 0, c.z + (view === "studio" ? -0.08 : 0));
      camera.updateProjectionMatrix();

      renderer.render(scene, camera);
      const url = renderer.domElement.toDataURL("image/png");

      scene.remove(built.root);
      decor?.dispose();
      built.root.traverse(node => {
        if (node.isMesh && node.material?.userData?.tri) node.material.dispose();
      });

      return url;
    });

    return ctx.queue;
  })();

  if (fresh) return job;
  job.catch(() => cache.delete(key));
  cache.set(key, job);
  return job;
}
