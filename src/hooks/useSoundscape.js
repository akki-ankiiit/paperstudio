import { useEffect } from "react";
import Soundscape from "../audio/Soundscape";
import { audioEngine } from "./useTypewriterAudio";
import { useSettings } from "../store/settings";
import { themeEntry } from "../components/environments";

const soundscape = new Soundscape(audioEngine);

/** Keeps the nature ambience in step with the Ambience settings and the sound switch. */
export default function useSoundscape(enabled) {
  const choice = useSettings(s => s.ambience.soundscape);
  const theme = useSettings(s => s.ambience.theme);
  const volume = useSettings(s => s.ambience.soundVolume);

  const kind = !enabled ? "off" : choice === "scene" ? themeEntry(theme).sound : choice;

  useEffect(() => {
    soundscape.set(kind, volume);
  }, [kind, volume]);
}
