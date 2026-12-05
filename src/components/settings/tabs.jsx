import { useState } from "react";
import { VolumeX, Sparkles, CloudRain, Waves, Bird, Droplets, Wind, Flame, Moon } from "lucide-react";
import {
  useSettings, resolveLook, PAPERS, INKS, RIBBONS, TYPEFACES, THEMES, LAMP_PRESETS, SOUNDSCAPES
} from "../../store/settings";
import SoundSettings from "../SoundSettings";
import { themeEntry } from "../environments";
import ThemeMini from "../environments/ThemeMini";
import { RadioGroup, Segmented, SwatchRow, CustomColor, Slider, Toggle, Field, useFeedback } from "./controls";
import { hapticsSupported, getHaptics, setHaptics } from "./haptics";

const entries = (table, extra = () => ({})) =>
  Object.entries(table).map(([value, item]) => ({ value, label: item.label, ...extra(item) }));

const px = v => `${v}px`;
const fixed2 = v => Number(v).toFixed(2);

export function PaperTab() {
  const paper = useSettings(s => s.paper);
  const setPaper = useSettings(s => s.setPaper);
  const faces = entries(TYPEFACES, t => ({ style: { fontFamily: t.family } }));
  const stocks = entries(PAPERS, p => ({ color: p.color }));

  return (
    <>
      <Field label="Stock">
        <RadioGroup
          label="Paper stock"
          value={paper.custom ? null : paper.stock}
          onChange={stock => setPaper({ stock, custom: null })}
          options={stocks}
          className="chip-grid"
          buttonClass="chip"
        >
          {(option, selected) => (
            <>
              <span className="chip-sheet" style={{ background: option.color }} />
              <span className="chip-name">{option.label}</span>
            </>
          )}
        </RadioGroup>
        <CustomColor
          label="Paper colour"
          value={paper.custom ?? PAPERS[paper.stock]?.color}
          active={Boolean(paper.custom)}
          onChange={custom => setPaper({ custom })}
        />
      </Field>

      <Field label="Sheet">
        <Toggle label="Curvature" hint="Soft shading where the sheet bends" checked={paper.curvature} onChange={curvature => setPaper({ curvature })} />
        <Slider label="Margins" min={18} max={72} step={2} value={paper.margin} format={px} onChange={margin => setPaper({ margin })} />
        <Slider label="Type size" min={12} max={30} step={1} value={paper.fontSize} format={px} onChange={fontSize => setPaper({ fontSize })} />
        <Slider label="Line spacing" min={1.4} max={2.2} step={0.05} value={paper.lineSpacing} format={fixed2} onChange={lineSpacing => setPaper({ lineSpacing })} />
      </Field>

      <Field label="Typeface">
        <RadioGroup
          label="Typeface"
          value={paper.typeface}
          onChange={typeface => setPaper({ typeface })}
          options={faces}
          className="ctl-segmented"
          buttonClass="ctl-segment"
          pill
          style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}
        >
          {option => <span>{option.label}</span>}
        </RadioGroup>
      </Field>

    </>
  );
}

const SPECIMEN_LINES = ["The quick brown fox", "jumps over the lazy dog", "ABCDEFG abcdefg 0123456789"];

function Specimen() {
  const state = useSettings(s => s);
  const look = resolveLook(state);
  const size = Math.min(state.paper.fontSize, 22);
  const darkness = state.ink.darkness;

  return (
    <div
      className="specimen"
      aria-label={`Ink preview: ${TYPEFACES[state.paper.typeface]?.label ?? ""}, ${INKS[state.ink.tone]?.label ?? ""}`}
      style={{
        "--paper-color": look.paperColor,
        "--ink-color": look.inkColor,
        "--type-face": look.typeFamily,
        "--type-size": `${size}px`,
        "--type-leading": `${Math.round(size * state.paper.lineSpacing)}px`,
        "--ink-distress": look.ribbon.distress,
        "--ink-weight": state.ink.weight ?? 0
      }}
    >
      <div className="ink-layer">
        {SPECIMEN_LINES.map((line, row) => (
          <div key={line} className="specimen-line">
            {[...line].map((char, i) => {
              const n = row * 40 + i;
              const pressure = 0.7 + hashUnit(n) * 0.3;
              return (
                <span key={i} style={{ opacity: Math.min(1, pressure * look.ribbon.density * darkness) }}>
                  {char === " " ? "\u00a0" : char}
                </span>
              );
            })}
          </div>
        ))}
      </div>
      <div className="specimen-name">{TYPEFACES[state.paper.typeface]?.label}</div>
    </div>
  );
}

function hashUnit(n) {
  let h = (n * 374761393 + 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

export function InkTab() {
  const ink = useSettings(s => s.ink);
  const setInk = useSettings(s => s.setInk);
  const tones = entries(INKS, i => ({ name: i.label, color: i.color }));

  return (
    <>
      <Field label="Specimen">
        <Specimen />
      </Field>

      <Field label="Tone" note={ink.custom ? ink.custom.toUpperCase() : INKS[ink.tone]?.label}>
        <SwatchRow
          label="Ink tone"
          options={tones}
          value={ink.custom ? null : ink.tone}
          onChange={tone => setInk({ tone, custom: null })}
          custom={{ value: ink.custom ?? INKS[ink.tone]?.color, active: Boolean(ink.custom), onChange: custom => setInk({ custom }) }}
        />
      </Field>

      <Field label="Ribbon">
        <Slider label="Weight" min={0} max={1} step={0.05} value={ink.weight ?? 0} format={fixed2} onChange={weight => setInk({ weight })} />
        <Slider label="Darkness" min={0.6} max={1} step={0.02} value={ink.darkness} format={fixed2} onChange={darkness => setInk({ darkness })} />
        <Segmented label="Ribbon" options={entries(RIBBONS)} value={ink.ribbon} onChange={ribbon => setInk({ ribbon })} />
      </Field>
    </>
  );
}

const SOUND_ICONS = {
  off: VolumeX,
  scene: Sparkles,
  rain: CloudRain,
  ocean: Waves,
  forest: Bird,
  stream: Droplets,
  wind: Wind,
  fire: Flame,
  crickets: Moon
};

export function AmbienceTab() {
  const ambience = useSettings(s => s.ambience);
  const lamp = useSettings(s => s.lamp);
  const { setAmbience, setLamp } = useSettings.getState();
  const themes = entries(THEMES);
  const sounds = entries(SOUNDSCAPES);
  const matched = SOUNDSCAPES[themeEntry(ambience.theme).sound]?.label;

  return (
    <>
      <Field label="Environment">
        <RadioGroup
          label="Environment"
          value={ambience.theme}
          onChange={theme => setAmbience({ theme })}
          options={themes}
          className="env-grid"
          buttonClass="env-card"
        >
          {(option, selected) => (
            <>
              <ThemeMini theme={option.value} />
              <span className="tile-label">
                {option.label}
              </span>
            </>
          )}
        </RadioGroup>
      </Field>

      <Field
        label="Soundscape"
        note={ambience.soundscape === "scene" ? `${matched ?? "Nothing"} for ${THEMES[ambience.theme]?.label ?? "this scene"}.` : undefined}
      >
        <RadioGroup
          label="Soundscape"
          value={ambience.soundscape}
          onChange={soundscape => setAmbience({ soundscape })}
          options={sounds}
          className="chip-grid"
          buttonClass="chip sound-chip"
        >
          {option => {
            const Icon = SOUND_ICONS[option.value];
            return (
              <>
                <span className="chip-icon"><Icon size={18} strokeWidth={2} aria-hidden="true" /></span>
                <span className="chip-name">{option.label}</span>
              </>
            );
          }}
        </RadioGroup>
        {ambience.soundscape !== "off" && (
          <Slider label="Volume" min={0.05} max={1} step={0.05} value={ambience.soundVolume} format={fixed2} onChange={soundVolume => setAmbience({ soundVolume })} />
        )}
      </Field>

      <Field label="Light">
        <Toggle label="Night writing" hint="A lamp follows the carriage" checked={ambience.night} onChange={night => setAmbience({ night })} />
        {ambience.night && (
          <>
            <Segmented label="Lamp preset" options={entries(LAMP_PRESETS)} value={lamp.preset} onChange={preset => setLamp({ preset })} />
            <Slider label="Brightness" min={0.2} max={1} step={0.05} value={lamp.brightness} format={fixed2} onChange={brightness => setLamp({ brightness })} />
            <Slider label="Reach" min={0.2} max={1} step={0.05} value={lamp.reach} format={fixed2} onChange={reach => setLamp({ reach })} />
            <Slider label="Spread" min={0.2} max={1} step={0.05} value={lamp.spread} format={fixed2} onChange={spread => setLamp({ spread })} />
          </>
        )}
      </Field>

      <Field label="Motion">
        <Toggle label="Ambient motion" hint="Drifting light, swaying leaves" checked={ambience.ambientMotion} onChange={ambientMotion => setAmbience({ ambientMotion })} />
      </Field>
    </>
  );
}

export function SoundTab({ engine, audioSettings, sound, setSound }) {
  const feedback = useFeedback();
  const [haptics, setHapticsState] = useState(getHaptics);

  return (
    <>
      <SoundSettings engine={engine} settings={audioSettings} sound={sound} setSound={setSound} />
      {hapticsSupported && (
        <Field label="Touch">
          <Toggle
            label="Haptics"
            checked={haptics}
            onChange={on => {
              setHaptics(on);
              setHapticsState(on);
              if (on) navigator.vibrate(4);
              else feedback("ui");
            }}
          />
        </Field>
      )}
    </>
  );
}
