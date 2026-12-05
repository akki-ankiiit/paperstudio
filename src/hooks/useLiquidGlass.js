import { useEffect, useId } from "react";
import { buildGlass, writeFilter, removeFilter, supportsRefraction } from "../glass/liquidGlass";

/**
 * Gives `ref`'s element Liquid Glass edge refraction and a fresnel/glare rim.
 * Sets --glass-refract (backdrop-filter value) and --glass-rim (background image).
 * `refract: false` keeps only the rim, for large surfaces on slow devices.
 */
export default function useLiquidGlass(ref, {
  refract = true,
  blur = 12,
  saturate = 1.5,
  thickness = 14,
  factor = 1.5,
  distance = 7,
  rim = 0.5,
  delay = 0
} = {}) {
  const id = `lg-${useId().replace(/:/g, "")}`;

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    let frame = 0;
    let last = "";
    let lastCss = "";

    function build() {
      frame = 0;
      const box = node.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const radius = parseFloat(getComputedStyle(node).borderTopLeftRadius) || 0;
      const key = `${Math.round(box.width)}x${Math.round(box.height)}:${radius}`;
      if (key === last) {
        if (lastCss) node.style.setProperty("--glass-refract", lastCss);
        return;
      }
      last = key;

      const glass = buildGlass({
        width: box.width,
        height: box.height,
        radius,
        thickness,
        factor,
        distance,
        rim,
        dpr: window.devicePixelRatio || 1
      });

      node.style.setProperty("--glass-rim", `url("${glass.rim}") center / 100% 100% no-repeat`);

      if (supportsRefraction && refract) {
        writeFilter(id, glass);
        const css = `blur(${blur}px) url(#${id}) saturate(${saturate}) brightness(1.02)`;
        lastCss = css;
        node.style.setProperty("--glass-refract", css);
      }
    }

    // Wait out the entrance animation, then build in an idle slot so the slide stays smooth.
    let timer = 0;
    let observer = null;
    let settle = 0;
    const schedule = () => {
      if (frame) return;
      // While the element is changing size, fall back to plain blur and rebuild once it settles.
      node.style.removeProperty("--glass-refract");
      clearTimeout(settle);
      settle = setTimeout(() => {
        frame = requestAnimationFrame(build);
      }, last ? 140 : 0);
    };
    const start = () => {
      schedule();
      observer = new ResizeObserver(schedule);
      observer.observe(node);
    };
    timer = setTimeout(() => {
      if (window.requestIdleCallback) requestIdleCallback(start, { timeout: 600 });
      else start();
    }, delay);

    return () => {
      clearTimeout(timer);
      clearTimeout(settle);
      observer?.disconnect();
      if (frame) cancelAnimationFrame(frame);
      node.style.removeProperty("--glass-rim");
      node.style.removeProperty("--glass-refract");
      removeFilter(id);
    };
  }, [ref, id, refract, blur, saturate, thickness, factor, distance, rim, delay]);
}
