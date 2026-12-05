import { lazy, Suspense, useState, useRef, useEffect, useLayoutEffect } from "react";
import { motion, AnimatePresence, useAnimate, useReducedMotion } from "motion/react";

import {
  Volume2,
  VolumeX,
  Archive,
  Share,
  FileText,
  Droplet,
  Cog,
  Lightbulb
} from "lucide-react";

import Typewriter from "./Typewriter";
import DockToggleIcon from "./DockToggleIcon";
const SettingsSheet = lazy(() => import("./settings/SettingsSheet"));
import { buzz } from "./settings/haptics";
import useEnvironment from "./environments/useEnvironment";
import "../styles/environments.css";
import "../styles/bottom-nav.css";
import "../styles/device.css";
import "../styles/header-bar.css";
import useLiquidGlass from "../hooks/useLiquidGlass";
const Box = lazy(() => import("./library/Box"));
const Keepsake = lazy(() => import("./export/Keepsake"));
import useTypewriterAudio from "../hooks/useTypewriterAudio";
import useSoundscape from "../hooks/useSoundscape";
import { useNotes, titleOf } from "../store/notes";
import { useSettings, resolveLook } from "../store/settings";
import { countGraphemes } from "../export/renderPaper";

const QUICK = [
  { id: "paper", label: "Paper", Icon: FileText },
  { id: "ink", label: "Ink", Icon: Droplet },
  { id: "machine", label: "Machine", Icon: Cog },
  { id: "ambience", label: "Lamp", Icon: Lightbulb },
  { id: "sound", label: "Sound", Icon: Volume2 }
];

const spring = { type: "spring", stiffness: 420, damping: 32, mass: 0.9 };
const press = { type: "spring", stiffness: 600, damping: 30 };

function GlassButton({ className = "", children, ...rest }) {
  return (
    <motion.button
      className={`glass glass-button ${className}`}
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.9 }}
      transition={press}
      {...rest}
    >
      {children}
    </motion.button>
  );
}

export default function Phone(props) {
  const { text, sound, setSound, editorRef, ready = true } = props;

  const limit = useSettings(s => s.editor.limit);
  const paperColor = useSettings(s => resolveLook(s).paperColor);
  const { className: environment, Decor } = useEnvironment();

  const note = useNotes(s => s.notes.find(n => n.id === s.activeId));
  const status = useNotes(s => s.status);
  const saveError = useNotes(s => s.error);
  const count = countGraphemes(text);

  const [settings, setSettings] = useState(false);
  const [tab, setTab] = useState("machine");
  const settingsReturn = useRef(null);
  const [box, setBox] = useState(false);
  const [dockHidden, setDockHidden] = useState(false);
  const [keepsake, setKeepsake] = useState(false);
  const [swap, setSwap] = useState(false);
  const swapTimer = useRef(0);
  const [loadKey, setLoadKey] = useState(0);
  const returnRef = useRef(null);
  const dockRef = useRef(null);
  useLiquidGlass(dockRef, { thickness: 15, distance: 8 });
  const [sheetScope, animateSheet] = useAnimate();
  const reduced = useReducedMotion();
  const { engine, settings: audioSettings } = useTypewriterAudio(sound);
  useSoundscape(sound);

  useEffect(() => {
    const warm = () => {
      import("./settings/SettingsSheet");
      import("./library/Box");
      import("./export/Keepsake");
    };
    const id = setTimeout(warm, 400);
    return () => clearTimeout(id);
  }, []);

  const activeDock = settings ? tab : "";

  useLayoutEffect(() => {
    const dock = dockRef.current;
    if (!dock) return undefined;
    const place = () => {
      const el = dock.querySelector("button.active");
      if (!el) {
        dock.style.setProperty("--pill-o", "0");
        return;
      }
      const pill = dock.querySelector(".bottom-nav-pill");
      const wasHidden = dock.style.getPropertyValue("--pill-o") !== "1";
      if (wasHidden && pill) pill.style.transition = "opacity 200ms ease-out";
      dock.style.setProperty("--pill-x", `${el.offsetLeft}px`);
      dock.style.setProperty("--pill-w", `${el.offsetWidth}px`);
      dock.style.setProperty("--pill-o", "1");
      if (wasHidden && pill) {
        pill.getBoundingClientRect();
        pill.style.transition = "";
      }
    };
    place();
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(place) : null;
    observer?.observe(dock);
    window.addEventListener("resize", place);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", place);
    };
  }, [activeDock, dockHidden]);

  function feedback(kind = "ui") {
    engine.ui(kind);
    buzz();
  }

  // Moving between sheets cross-fades in place; opening from nothing slides up.
  function markSwap(from) {
    clearTimeout(swapTimer.current);
    setSwap(from);
    if (from) swapTimer.current = setTimeout(() => setSwap(false), 400);
  }

  function openSettings(event, which = tab) {
    feedback("ui");
    settingsReturn.current = event?.currentTarget ?? null;
    markSwap(keepsake);
    setBox(false);
    setKeepsake(false);
    setTab(which);
    setSettings(true);
  }

  function closeSettings() {
    feedback("ui");
    markSwap(false);
    setSettings(false);
  }

  function closeKeepsake() {
    markSwap(false);
    setKeepsake(false);
  }

  function onQuick(event, id) {
    if (settings && tab === id) {
      closeSettings();
      return;
    }
    openSettings(event, id);
  }

  function toggleKeepsake() {
    engine.ui("ui");
    if (keepsake) {
      closeKeepsake();
      return;
    }
    markSwap(settings);
    setBox(false);
    setSettings(false);
    setKeepsake(true);
  }

  function openBox() {
    engine.ui("ui");
    setBox(true);
  }

  function onSheet() {
    engine.paper("paperLoad");
    setLoadKey(k => k + 1);
  }

  useEffect(() => {
    if (!loadKey || !sheetScope.current) return;
    const el = sheetScope.current;
    if (reduced) {
      animateSheet(el, { opacity: [0.5, 1] }, { duration: 0.2 });
      return;
    }
    animateSheet(el, { y: 40, opacity: 0.4 }, { duration: 0 });
    animateSheet(el, { y: 0, opacity: 1 }, { duration: 0.32, delay: 0.12, ease: "easeOut" });
  }, [loadKey, reduced, animateSheet, sheetScope]);

  return (
    <motion.div
      className="app-shell"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >

      <div className={`app-screen ${environment}${box ? " box-open" : ""}`} style={{ "--screen-bg": paperColor }}>
        <header className="app-header">
          <div className="app-title">
            <h2 title={note ? titleOf(note) : undefined}>{note ? titleOf(note) : "New note"}</h2>
            <p className="app-meta">
              <span
                className={`saved-indicator ${status}`}
                role="status"
                aria-live="polite"
                title={status === "error" ? saveError ?? "Not saved" : undefined}
              >
                {status === "saving" && "Saving"}
                {status === "saved" && "Saved"}
                {status === "error" && "Couldn’t save"}
                {status === "idle" && "Ready"}
              </span>
              <span className="meta-sep" aria-hidden="true">·</span>
              <span className={`counter${count >= limit ? " over" : ""}`} aria-label={`${count} of ${limit} characters`}>
                {count.toLocaleString("en-US")} of {limit.toLocaleString("en-US")}
              </span>
            </p>
          </div>

          <div className="header-actions">
            <GlassButton
              aria-label={sound ? "Mute sounds" : "Enable sounds"}
              aria-pressed={sound}
              onClick={() => setSound(!sound)}
            >
              {sound ? <Volume2 size={17} strokeWidth={2.2} /> : <VolumeX size={17} strokeWidth={2.2} />}
            </GlassButton>

            <GlassButton
              aria-label="Open the box"
              aria-haspopup="dialog"
              onClick={openBox}
            >
              <Archive size={17} strokeWidth={2.2} />
            </GlassButton>

            <GlassButton
              aria-label="Share"
              aria-haspopup="dialog"
              onClick={toggleKeepsake}
            >
              <Share size={17} strokeWidth={2.2} />
            </GlassButton>
          </div>
        </header>

        <div className="writing-wrap" ref={sheetScope} inert={!ready || undefined}>
          <Typewriter
            text={text}
            setText={props.setText}
            sound={sound}
            editorRef={editorRef}
          />
          {Decor && <Decor />}
        </div>

        <nav className={`bottom-nav${dockHidden ? " is-hidden" : ""}`} aria-label="Shortcuts">
          <div className="bottom-nav-primary" ref={dockRef}>
            <span className="bottom-nav-pill" aria-hidden="true" />
            {QUICK.map(({ id, label, Icon }) => {
              const active = settings && tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  className={active ? "active" : ""}
                  aria-label={label}
                  aria-haspopup="dialog"
                  aria-pressed={active}
                  onClick={event => onQuick(event, id)}
                >
                  <span className="nav-symbol" aria-hidden="true">
                    <Icon size={17} />
                  </span>
                </button>
              );
            })}
            <button
              type="button"
              className="dock-toggle"
              aria-label={dockHidden ? "Show toolbar" : "Hide toolbar"}
              aria-expanded={!dockHidden}
              onClick={() => setDockHidden(h => !h)}
            >
              <span className="nav-symbol" aria-hidden="true">
                <DockToggleIcon open={!dockHidden} />
              </span>
            </button>
          </div>
        </nav>

        <Suspense fallback={null}>
          <AnimatePresence>
            {box && (
              <Box
                key="box"
                onClose={() => setBox(false)}
                onSheet={onSheet}
                returnRef={returnRef}
                editorRef={editorRef}
              />
            )}
          </AnimatePresence>

          <AnimatePresence>
            {keepsake && note && (
              <Keepsake key="keepsake" note={note} swap={swap} onClose={closeKeepsake} />
            )}
          </AnimatePresence>

          <SettingsSheet
            open={settings}
            swap={swap}
            tab={tab}
            onTab={setTab}
            onClose={closeSettings}
            feedback={feedback}
            returnRef={settingsReturn}
            sound={{ engine, audioSettings, sound, setSound }}
          />
        </Suspense>
      </div>
    </motion.div>
  );
}
