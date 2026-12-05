import { useLayoutEffect } from "react";

/** Writes --pill-x / --pill-w / --pill-o on `ref` so a pill element can slide under the selected child. */
export default function useSlidingPill(ref, selector, key) {
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const place = () => {
      const el = node.querySelector(selector);
      if (!el) {
        node.style.setProperty("--pill-o", "0");
        return;
      }
      node.style.setProperty("--pill-x", `${el.offsetLeft}px`);
      node.style.setProperty("--pill-w", `${el.offsetWidth}px`);
      node.style.setProperty("--pill-o", "1");
    };
    place();
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(place) : null;
    observer?.observe(node);
    window.addEventListener("resize", place);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", place);
    };
  }, [ref, selector, key]);
}
