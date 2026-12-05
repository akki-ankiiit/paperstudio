import { useRef, useState } from "react";
import { motion, AnimatePresence, useDragControls } from "motion/react";
import useSlidingPill from "../../hooks/useSlidingPill";
import useLiquidGlass from "../../hooks/useLiquidGlass";
import useDialog from "../../hooks/useDialog";
import { FeedbackProvider } from "./controls";
import MachineStudio from "./MachineStudio";
import { PaperTab, InkTab, AmbienceTab, SoundTab } from "./tabs";
import "../../styles/settings.css";
import "../../styles/glass-modal.css";
import "../../styles/night-modal.css";
import "../../styles/centre-weight.css";
import "../../styles/custom-color.css";
import "../../styles/soft-type.css";
import "../../styles/align-fix.css";
import "../../styles/dark-modal.css";
import "../../styles/light-modal.css";

export const TABS = [
  { id: "paper", label: "Paper" },
  { id: "ink", label: "Ink" },
  { id: "machine", label: "Machine" },
  { id: "ambience", label: "Ambience" },
  { id: "sound", label: "Sound" }
];

/** SVG filters that turn a plain border into a brushed ink stroke (see soft-type.css). */
function BrushFilters() {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: "absolute" }}>
      <defs>
        <filter id="ink-brush" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="4" result="warp" />
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="3" xChannelSelector="R" yChannelSelector="G" result="wobble" />
          <feTurbulence type="fractalNoise" baseFrequency="0.85 0.22" numOctaves="2" seed="9" result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0 0  0 0 0 0 0  -6 0 0 0 3.4" result="dry" />
          <feComposite in="wobble" in2="dry" operator="in" />
        </filter>
        <filter id="ink-brush-light" x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="17" result="warp" />
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="7" xChannelSelector="G" yChannelSelector="R" result="wobble" />
          <feTurbulence type="fractalNoise" baseFrequency="0.7 0.3" numOctaves="2" seed="3" result="grain" />
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -7 0 0 0 3.7" result="dry" />
          <feComposite in="wobble" in2="dry" operator="in" />
        </filter>
      </defs>
    </svg>
  );
}

function Dialog({ tab, onTab, onClose, feedback, returnRef, sound, swap }) {
  const panel = useRef(null);
  const tabsRef = useRef(null);
  const [settled, setSettled] = useState(false);
  useLiquidGlass(panel, {
    refract: !matchMedia("(pointer: coarse)").matches,
    thickness: 20,
    distance: 9,
    delay: 500
  });
  const dragControls = useDragControls();
  useDialog(panel, { onClose, returnRef });

  function onTabKey(event, index) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    let next = step == null ? null : (index + step + TABS.length) % TABS.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = TABS.length - 1;
    if (next == null) return;
    event.preventDefault();
    onTab(TABS[next].id);
    document.getElementById(`settings-tab-${TABS[next].id}`)?.focus();
  }

  const current = TABS.find(t => t.id === tab) ?? TABS[0];
  useSlidingPill(tabsRef, "[aria-selected='true']", current.id);

  return (
    <>
      <motion.button
        aria-label="Close customization"
        tabIndex={-1}
        className="settings-backdrop"
        initial={{ opacity: swap ? 1 : 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: swap ? 1 : 0 }}
        transition={{ duration: 0.3 }}
        onClick={onClose}
      />

      <motion.section
        ref={panel}
        className="glass settings-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Customize"
        initial={swap ? { y: 0, opacity: 0 } : { y: "105%", opacity: 1 }}
        animate={{ y: 0, opacity: 1 }}
        exit={swap ? { y: 0, opacity: 0 } : { y: "105%", opacity: 1 }}
        transition={swap ? { duration: 0.18, ease: "easeOut" } : { duration: 0.44, ease: [0.32, 0.72, 0, 1] }}
        style={{ willChange: "transform" }}
        onAnimationComplete={() => setSettled(true)}
        drag="y"
        dragListener={false}
        dragControls={dragControls}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.04, bottom: 0.7 }}
        onDragEnd={(_, info) => {
          if (info.offset.y > 110 || info.velocity.y > 500) onClose();
        }}
      >
        <BrushFilters />
        <div className="sheet-grab" onPointerDown={event => dragControls.start(event)}>
          <div className="sheet-handle" />
        </div>

        <div className="settings-tabs" role="tablist" aria-label="Customization categories" ref={tabsRef}>
          <span className="ctl-pill" aria-hidden="true" />
          {TABS.map((t, i) => (
            <button
              key={t.id}
              id={`settings-tab-${t.id}`}
              type="button"
              role="tab"
              aria-selected={t.id === current.id}
              aria-controls="settings-pane"
              tabIndex={t.id === current.id ? 0 : -1}
              className="settings-tab"
              onClick={() => {
                if (t.id !== current.id) feedback("ui");
                onTab(t.id);
              }}
              onKeyDown={event => onTabKey(event, i)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="settings-body">
          <FeedbackProvider value={feedback}>
            <div
              key={current.id}
              id="settings-pane"
              role="tabpanel"
              aria-labelledby={`settings-tab-${current.id}`}
              className={`pane${current.id === "machine" ? " studio" : ""}`}
            >
              <div className="pane-head">
                <h2>{current.label}</h2>
                <button type="button" className="pane-done" onClick={onClose}>Done</button>
              </div>
              {current.id === "machine" && (settled ? <MachineStudio /> : <div className="studio-wait" aria-hidden="true" />)}
              {current.id === "paper" && <PaperTab />}
              {current.id === "ink" && <InkTab />}
              {current.id === "ambience" && <AmbienceTab />}
              {current.id === "sound" && <SoundTab {...sound} />}
            </div>
          </FeedbackProvider>
        </div>
      </motion.section>
    </>
  );
}

export default function SettingsSheet({ open, ...rest }) {
  return <AnimatePresence>{open && <Dialog key="settings" {...rest} />}</AnimatePresence>;
}
