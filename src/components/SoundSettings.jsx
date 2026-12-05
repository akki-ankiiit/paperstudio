import { motion } from "motion/react";
import { Play } from "lucide-react";
import { profiles } from "../audio/soundProfiles";

const press = { type: "spring", stiffness: 600, damping: 30 };
const spring = { type: "spring", stiffness: 420, damping: 32, mass: 0.9 };

function Switch({ label, checked, onChange }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      className="sound-row switch-row"
      onClick={() => onChange(!checked)}
    >
      <span>{label}</span>
      <span className="switch" data-on={checked}>
        <span className="switch-knob" />
      </span>
    </button>
  );
}

function Slider({ label, value, onChange }) {
  return (
    <label className="sound-row slider-row">
      <span>{label}</span>
      <input
        type="range"
        min="0"
        max="1"
        step="0.01"
        value={value}
        style={{ "--fill": `${value * 100}%` }}
        onChange={e => onChange(parseFloat(e.target.value))}
      />
    </label>
  );
}

function Segmented({ name, options, value, onChange }) {
  return (
    <div className="segmented sound-segmented" role="group" style={{
      gridTemplateColumns: `repeat(${options.length}, 1fr)`
    }}>
      {options.map(o => (
        <button
          key={o.value}
          aria-pressed={value === o.value}
          className={value === o.value ? "selected" : ""}
          onClick={() => onChange(o.value)}
        >
          {value === o.value && (
            <motion.span
              layoutId={`${name}-pill`}
              className="segment-pill"
              transition={spring}
            />
          )}
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  );
}

const previews = [
  ["key", "Key"],
  ["space", "Space"],
  ["backspace", "Delete"],
  ["return", "Return"],
  ["paper", "Paper"],
  ["bell", "Bell"]
];

export default function SoundSettings({
  engine, settings, sound, setSound
}) {
  const set = patch => engine.update(patch);

  return (
    <div className="sound-settings">
      <p className="setting-label">Sound &amp; Touch</p>

      <Segmented
        name="profile"
        value={settings.profile}
        onChange={profile => set({ profile })}
        options={Object.entries(profiles).map(([value, p]) => ({
          value, label: p.label
        }))}
      />
      <p className="sound-hint">{profiles[settings.profile].description}</p>

      <div className="sound-group">
        <Switch label="Sound" checked={sound} onChange={setSound} />
        <Slider label="Master" value={settings.master} onChange={master => set({ master })} />
        <Slider label="Keystrokes" value={settings.keys} onChange={keys => set({ keys })} />
        <Slider label="Paper" value={settings.paper} onChange={paper => set({ paper })} />
        <Slider label="Bell" value={settings.bell} onChange={bell => set({ bell })} />

        <div className="sound-row">
          <span>Bell</span>
          <Segmented
            name="bell"
            value={settings.bellType}
            onChange={bellType => set({ bellType })}
            options={[
              { value: "soft", label: "Soft" },
              { value: "normal", label: "Normal" }
            ]}
          />
        </div>

        <Switch label="Carriage return" checked={settings.carriage} onChange={carriage => set({ carriage })} />
        <Switch label="Interface sounds" checked={settings.interface} onChange={v => set({ interface: v })} />
        <Switch label="Haptic feedback" checked={settings.haptics} onChange={haptics => set({ haptics })} />
      </div>

      <div className="preview-grid">
        {previews.map(([id, label]) => (
          <motion.button
            key={id}
            className="preview-button"
            whileTap={{ scale: 0.92 }}
            transition={press}
            onClick={() => engine.preview(id)}
          >
            <Play size={10} fill="currentColor" />
            {label}
          </motion.button>
        ))}
      </div>
    </div>
  );
}
