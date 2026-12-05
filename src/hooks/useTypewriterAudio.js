import { useEffect, useSyncExternalStore } from "react";
import TypewriterAudioEngine from "../audio/TypewriterAudioEngine";

// one engine for the whole app, independent from React rendering
export const audioEngine = new TypewriterAudioEngine();

let gestureHooked = false;

function hookGestures() {
  if (gestureHooked || typeof window === "undefined") return;
  gestureHooked = true;

  const events = ["pointerdown", "keydown", "touchend"];

  const unlock = () => {
    audioEngine.unlock().then(() => {
      if (audioEngine.ready) events.forEach(e => window.removeEventListener(e, unlock, true));
    });
  };

  events.forEach(e => window.addEventListener(e, unlock, true));
}

export default function useTypewriterAudio(enabled = true) {
  const settings = useSyncExternalStore(
    audioEngine.subscribe,
    audioEngine.getSnapshot
  );

  useEffect(() => {
    hookGestures();
  }, []);

  useEffect(() => {
    audioEngine.setEnabled(enabled);
  }, [enabled]);

  return { engine: audioEngine, settings };
}
