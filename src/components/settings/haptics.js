const KEY = "paper-haptics";

export const hapticsSupported = typeof navigator !== "undefined" && "vibrate" in navigator;

export function getHaptics() {
  try {
    return localStorage.getItem(KEY) === "on";
  } catch {
    return false;
  }
}

export function setHaptics(on) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* storage unavailable */
  }
}

export function buzz() {
  if (hapticsSupported && getHaptics()) navigator.vibrate(4);
}
