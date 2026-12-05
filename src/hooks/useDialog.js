import { useEffect, useRef } from "react";

const FOCUSABLE = [
  "a[href]", "button:not([disabled])", "input:not([disabled])", "select:not([disabled])",
  "textarea:not([disabled])", "[tabindex]:not([tabindex='-1'])"
].join(",");

const stack = [];

/**
 * Accessible modal behaviour for a panel: moves focus in, traps Tab, closes on Escape
 * and hands focus back on unmount (to `returnRef.current` when set, else to the opener).
 */
export default function useDialog(panelRef, { onClose, returnRef, initialFocus } = {}) {
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; });

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return undefined;
    const opener = document.activeElement;
    const token = {};
    stack.push(token);

    const items = () => [...panel.querySelectorAll(FOCUSABLE)].filter(el => el.tabIndex >= 0 && (el.offsetParent !== null || el === document.activeElement));

    const first = (initialFocus && panel.querySelector(initialFocus)) || items()[0] || panel;
    if (first === panel) panel.setAttribute("tabindex", "-1");
    first.focus({ preventScroll: true });

    function onKey(event) {
      if (stack[stack.length - 1] !== token) return;
      if (event.key === "Escape" && !event.defaultPrevented) {
        event.preventDefault();
        event.stopPropagation();
        closeRef.current?.();
        return;
      }
      if (event.key !== "Tab") return;
      const list = items();
      if (!list.length) { event.preventDefault(); return; }
      const head = list[0];
      const tail = list[list.length - 1];
      if (event.shiftKey && (document.activeElement === head || !panel.contains(document.activeElement))) {
        event.preventDefault();
        tail.focus();
      } else if (!event.shiftKey && (document.activeElement === tail || !panel.contains(document.activeElement))) {
        event.preventDefault();
        head.focus();
      }
    }

    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      stack.splice(stack.indexOf(token), 1);
      const target = returnRef?.current ?? opener;
      if (returnRef) returnRef.current = null;
      if (target && typeof target.focus === "function" && document.contains(target)) {
        target.focus({ preventScroll: true });
      }
    };
  }, [panelRef, returnRef, initialFocus]);
}
