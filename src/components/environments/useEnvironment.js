import { useEffect, useState } from "react";
import { useSettings } from "../../store/settings";
import { themeEntry } from "./index";

/** Class names for the phone screen root plus the theme's decor component. */
export default function useEnvironment() {
  const theme = useSettings(s => s.ambience.theme);
  const night = useSettings(s => s.ambience.night);
  const motion = useSettings(s => s.ambience.ambientMotion);
  const [hidden, setHidden] = useState(() => typeof document !== "undefined" && document.hidden);

  useEffect(() => {
    const onChange = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);

  const { className, Decor } = themeEntry(theme);
  const classes = [className, night && "night", !motion && "motion-off", hidden && "is-paused"];
  return { className: classes.filter(Boolean).join(" "), Decor };
}
