import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";
import * as THREE from "three";
import { createStudio, configureRenderer } from "../three/studio";
import { loadModel, buildAssembly } from "../three/model";
import { applyMachine, preloadMachine } from "../three/materials/finishes";
import { buildDecor } from "../three/decor";
import { useSettings } from "../store/settings";

const LAMP_PRESETS = {
  candlelight: "#ffb35c",
  warm: "#ffcf8a",
  neutral: "#fff1dc",
  moonlight: "#cfdcff"
};
const COARSE = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
const CARRIAGE_PX = 84;
const STAGE_HEIGHT = 150;

const CAMERA_HEIGHT = 60;
const CAMERA_TILT = 22;
const FORESHORTEN = Math.cos(Math.atan2(CAMERA_TILT, CAMERA_HEIGHT));

const REST_GAP = 6;
const CARET_OFFSET_X = 4;
const MAX_PRESS = 8;
const WINDUP_PX = 2.5;
const WINDUP_TIME = 0.024;
const CONTACT_TIME = 0.064;
const REBOUND_TIME = 0.17;
const LEVER_RISE = 1.6;
const DECOR_FRAME_MS = 28;

function strikeCurve(t, from) {
  if (t < 0) return from;

  const carry = from * Math.max(0, 1 - t / 0.04);

  if (t < WINDUP_TIME) {
    const u = t / WINDUP_TIME;
    return carry - WINDUP_PX * (1 - (1 - u) * (1 - u));
  }

  if (t < CONTACT_TIME) {
    const u = (t - WINDUP_TIME) / (CONTACT_TIME - WINDUP_TIME);
    return carry + -WINDUP_PX + (MAX_PRESS + WINDUP_PX) * u * u;
  }

  if (t < REBOUND_TIME) {
    const u = (t - CONTACT_TIME) / (REBOUND_TIME - CONTACT_TIME);
    const ease = 1 - Math.pow(1 - u, 3);
    return MAX_PRESS * (1 - ease) - 0.9 * Math.sin(u * Math.PI);
  }

  return 0;
}

export default function Capsule({
  marker,
  struckNode,
  at,
  strike,
  machine,
  lamp,
  returning,
  onGrab,
  onDrag,
  onRelease
}) {
  const host = useRef(null);
  const handle = useRef(null);
  const api = useRef(null);
  const latest = useRef({});
  const reduced = useReducedMotion();
  const ambientMotion = useSettings(s => s.ambience.ambientMotion);
  const lively = !reduced && ambientMotion;

  latest.current = { marker, struckNode, returning, reduced, machine, lamp, lively };
  const grabbing = useRef(false);

  useEffect(() => {
    const element = host.current;
    if (!element) return;

    const surface = element.parentElement;

    let disposed = false;
    let frame = 0;
    let observer;
    let built = null;
    let decor = null;
    let lastRender = 0;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "low-power"
      });
    } catch {
      // No WebGL: writing keeps working with the DOM caret only.
      element.parentElement?.classList.add("no-webgl");
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, COARSE ? 2.5 : 3));
    renderer.setClearColor(0x000000, 0);
    configureRenderer(renderer);
    element.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const studio = createStudio(renderer);
    scene.environment = studio.environment;
    scene.environmentIntensity = studio.environmentIntensity;
    const { key, fill, rim } = studio.lights;
    scene.add(key, fill, rim);

    const lampLight = new THREE.PointLight(0xffcf8a, 0, 0, 1.6);

    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 500);
    camera.up.set(0, 0, -1);

    const motion = {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      press: 0,
      hitAt: -1,
      hitFrom: 0,
      holdX: null,
      holdUntil: 0,
      holdStart: 0,
      lastX: null,
      awake: 0,
      last: 0,
      ready: false
    };

    function goal() {
      const node = latest.current.marker?.current;
      if (!node || !built) return null;

      const box = surface.getBoundingClientRect();
      const rect = node.getBoundingClientRect();

      const width = element.clientWidth;
      const head = rect.left - box.left - CARET_OFFSET_X;

      return {
        x: Math.min(Math.max(head, built.limitPx), width - built.limitPx),
        y: rect.top - box.top + rect.height + REST_GAP + built.headPx
      };
    }

    function layout() {
      if (disposed || !api.current?.source) return;

      const width = element.clientWidth;
      if (!width) return;

      if (built) scene.remove(built.root);

      built = buildAssembly(api.current.source, {
        widthPx: width,
        carriagePx: CARRIAGE_PX,
        foreshorten: FORESHORTEN
      });
      applyMachine(built, latest.current.machine);
      redecorate();
      built.lampAnchor.add(lampLight);
      applyLamp();
      scene.add(built.root);

      renderer.setSize(width, STAGE_HEIGHT, false);
      renderer.domElement.style.width = `${width}px`;
      renderer.domElement.style.height = `${STAGE_HEIGHT}px`;

      const halfHeight = (STAGE_HEIGHT * built.worldPerPx) / 2;
      camera.left = -built.visibleWidth / 2;
      camera.right = built.visibleWidth / 2;
      camera.top = halfHeight;
      camera.bottom = -halfHeight;

      const center = built.railCenter;
      camera.position.set(center.x, CAMERA_HEIGHT, center.z + CAMERA_TILT);
      camera.lookAt(center.x, 0, center.z);
      camera.updateProjectionMatrix();

      const target = goal();
      if (target && !motion.ready) {
        motion.x = target.x;
        motion.y = target.y;
        motion.ready = true;
      }

      wake();
    }

    function redecorate() {
      decor?.dispose();
      decor = built ? buildDecor(built, latest.current.machine) : null;
      decor?.update(performance.now() / 1000, { vx: motion.vx, press: motion.press });
    }

    // Ribbons flutter and the artwork shimmers only while ambient motion is allowed and the page is visible.
    function decorLive() {
      if (!built || !latest.current.lively || document.hidden) return false;
      return Boolean(decor?.animated || built.shell?.material?.userData?.tri?.artOn.value);
    }

    function applyLamp() {
      const settings = latest.current.lamp;
      const on = Boolean(settings?.on);
      const viewport = surface.parentElement;

      lampLight.color.set(LAMP_PRESETS[settings?.preset] ?? settings?.color ?? LAMP_PRESETS.warm);
      lampLight.intensity = on ? 6 * (settings?.brightness ?? 0.7) : 0;
      lampLight.distance = built ? (settings?.reach ?? 0.6) * 260 * built.worldPerPx : 0;

      key.intensity = on ? 0.25 : studio.base.key;
      fill.intensity = on ? 0.08 : studio.base.fill;
      rim.intensity = on ? 0.18 : studio.base.rim;
      scene.environmentIntensity = on ? 0.24 : studio.base.environment;

      viewport?.classList.toggle("lamp-on", on);
    }

    function place() {
      if (!built) return;

      const width = element.clientWidth;
      const worldX = built.railCenter.x + (motion.x - width / 2) * built.worldPerPx;

      built.carriage.position.x =
        built.carriageBaseX + worldX - built.carriageCenter;
      element.style.transform = `translateY(${motion.y - STAGE_HEIGHT / 2}px)`;

      const viewport = surface.parentElement;
      if (viewport && latest.current.lamp?.on) {
        viewport.style.setProperty("--lamp-x", `${motion.x}px`);
        viewport.style.setProperty("--lamp-y", `${motion.y - built.headPx}px`);
      }

      const grip = handle.current;
      if (grip) {
        const top = motion.y - built.headPx - 8;
        grip.style.width = `${CARRIAGE_PX + 8}px`;
        grip.style.height = `${built.headPx + 8 + 22}px`;
        grip.style.transform =
          `translate(${motion.x - (CARRIAGE_PX + 8) / 2}px, ${top}px)`;
      }

      const travel = built.worldPerPx / FORESHORTEN;
      built.levers.forEach((lever, i) => {
        const base = built.leverBase[i];
        lever.position.set(
          base.x,
          base.y + motion.press * built.worldPerPx * LEVER_RISE,
          base.z - motion.press * travel
        );
      });
    }

    function spring(value, velocity, target, stiffness, damping, h) {
      const accel = stiffness * (target - value) - damping * velocity;
      const nextVelocity = velocity + accel * h;
      return [value + nextVelocity * h, nextVelocity];
    }

    function tick(now) {
      frame = 0;
      if (disposed) return;

      const dt = Math.min((now - (motion.last || now)) / 1000, 0.032);
      motion.last = now;

      const target = goal();
      const snap = latest.current.reduced;

      if (target) {
        if (now < motion.holdUntil && motion.holdX !== null) {
          motion.lastX = motion.holdX;
          target.x = motion.holdX;
        } else {
          motion.holdX = null;
          motion.lastX = target.x;
        }
      }

      const fast = latest.current.returning;
      const kx = fast ? 1800 : 900;
      const cx = fast ? 70 : 52;

      const steps = Math.max(1, Math.round(dt / 0.004));
      const h = dt / steps;

      for (let i = 0; i < steps; i++) {
        if (target) {
          if (snap) {
            motion.x = target.x;
            motion.y = target.y;
            motion.vx = motion.vy = 0;
          } else {
            [motion.x, motion.vx] = spring(motion.x, motion.vx, target.x, kx, cx, h);
            [motion.y, motion.vy] = spring(motion.y, motion.vy, target.y, 800, 50, h);
          }
        }

      }

      motion.press = snap || motion.hitAt < 0
        ? 0
        : strikeCurve((now - motion.hitAt) / 1000, motion.hitFrom);

      place();

      const live = decorLive();
      if (live) {
        const time = now / 1000;
        const tri = built.shell?.material?.userData?.tri;
        if (tri) tri.artTime.value = time;
        decor?.update(time, { vx: motion.vx, press: motion.press, dt });
      }

      const active =
        now < motion.awake ||
        now - motion.hitAt < REBOUND_TIME * 1000 + 40 ||
        (target && (
          Math.abs(target.x - motion.x) > 0.05 ||
          Math.abs(target.y - motion.y) > 0.05 ||
          Math.abs(motion.vx) > 0.05 ||
          Math.abs(motion.vy) > 0.05
        ));

      // While only the ribbons are moving, render at a gentler rate to save battery.
      if (active || !live || now - lastRender >= DECOR_FRAME_MS) {
        renderer.render(scene, camera);
        lastRender = now;
      }

      if (active || live) {
        frame = requestAnimationFrame(tick);
      } else {
        motion.last = 0;
      }
    }

    const onVisibility = () => wake();
    document.addEventListener("visibilitychange", onVisibility);

    function wake() {
      motion.awake = performance.now() + 800;
      if (!frame && !disposed) frame = requestAnimationFrame(tick);
    }

    api.current = {
      source: null,
      wake,
      remachine() {
        if (!built) return;
        preloadMachine(latest.current.machine).then(() => {
          if (disposed || !built) return;
          applyMachine(built, latest.current.machine);
          redecorate();
          wake();
        });
      },
      relamp() {
        applyLamp();
        wake();
      },
      hit() {
        if (latest.current.reduced) return;
        const now = performance.now();

        const struck = latest.current.struckNode?.();
        const surfaceBox = surface.getBoundingClientRect();
        const width = element.clientWidth;

        if (struck) {
          const rect = struck.getBoundingClientRect();
          const center = rect.left - surfaceBox.left + rect.width / 2;
          motion.holdX = Math.min(Math.max(center, built.limitPx), width - built.limitPx);
          motion.holdStart = now;
        } else if (motion.holdX === null) {
          motion.holdX = motion.lastX ?? motion.x;
          motion.holdStart = now;
        }

        motion.hitFrom = motion.press;
        motion.hitAt = now;
        motion.holdUntil = Math.min(
          now + CONTACT_TIME * 1000,
          motion.holdStart + 120
        );
        wake();
      }
    };

    Promise.all([
      loadModel(),
      preloadMachine(latest.current.machine)
    ]).then(([gltf]) => {
      if (disposed) return;

      api.current.source = gltf.scene.children[0];
      layout();

      observer = new ResizeObserver(layout);
      observer.observe(surface);
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", onVisibility);
      decor?.dispose();
      observer?.disconnect();
      studio.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      api.current = null;
    };
  }, []);

  const machineKey = JSON.stringify(machine ?? {});
  const lampKey = JSON.stringify(lamp ?? {});

  useEffect(() => {
    api.current?.remachine();
  }, [machineKey]);

  useEffect(() => {
    api.current?.relamp();
  }, [lampKey]);

  useEffect(() => {
    api.current?.wake();
  }, [returning, at, lively]);

  useEffect(() => {
    if (strike) api.current?.hit();
  }, [strike]);

  function grab(event) {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    grabbing.current = true;
    event.currentTarget.classList.add("grabbing");
    onGrab?.(event.clientX, event.clientY);
  }

  function drag(event) {
    if (grabbing.current) onDrag?.(event.clientX, event.clientY);
  }

  function release(event) {
    if (!grabbing.current) return;
    grabbing.current = false;
    event.currentTarget.classList.remove("grabbing");
    onRelease?.();
  }

  return (
    <div className="mechanism">
      <div className="rail-stage" ref={host} aria-hidden="true" />
      <div
        className="carriage-grip"
        ref={handle}
        onPointerDown={grab}
        onPointerMove={drag}
        onPointerUp={release}
        onPointerCancel={release}
      />
    </div>
  );
}
