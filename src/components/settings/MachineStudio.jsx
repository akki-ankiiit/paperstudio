import { useEffect, useRef, useState } from "react";
import { renderCarriageThumbnail } from "../../three/preview";
import { FINISHES, RAILS, COLORS } from "../../three/materials/finishes";
import { ART, ART_COLORS, artSwatch } from "../../three/materials/art";
import { RIBBON_STYLES, RIBBON_COLORS, WIND } from "../../three/decor";
import { useSettings } from "../../store/settings";
import { RadioGroup, SwatchRow, Field, Toggle, Segmented } from "./controls";

const custom = (options, value, onChange) => ({
  value,
  active: !options.some(o => o.value.toLowerCase() === String(value).toLowerCase()),
  onChange
});

const RIBBON_ICONS = {
  none: <path d="M8 12 H32" strokeDasharray="2 3" />,
  bow: (
    <>
      <path d="M20 12 C12 4 6 6 7 11 C8 16 14 15 20 12 Z M20 12 C28 4 34 6 33 11 C32 16 26 15 20 12 Z" />
      <path d="M19 13 L14 22 M21 13 L26 22" />
    </>
  ),
  gift: (
    <>
      <rect x="6" y="7" width="28" height="12" rx="6" />
      <path d="M20 7 V19 M6 13 H34" />
      <path d="M20 8 C16 3 12 4 13 7 C14 9 17 9 20 8 Z M20 8 C24 3 28 4 27 7 C26 9 23 9 20 8 Z" />
    </>
  ),
  bands: (
    <>
      <rect x="6" y="7" width="28" height="12" rx="6" />
      <path d="M15 7 V19 M27 7 V19" strokeWidth="2.6" />
      <path d="M15 19 L12 23 M27 19 L30 23" />
    </>
  ),
  streamers: (
    <>
      <circle cx="10" cy="8" r="2.2" />
      <path d="M11 9 C18 9 20 14 34 12 M11 10 C17 13 19 18 32 19 M10 11 C13 16 16 20 24 23" />
    </>
  )
};

function useThumbnail(params, enabled = true) {
  const key = JSON.stringify(params);
  const [state, setState] = useState({ url: null, failed: false });

  useEffect(() => {
    if (!enabled) return undefined;
    let live = true;
    renderCarriageThumbnail(JSON.parse(key))
      .then(url => live && setState({ url, failed: false }))
      .catch(() => live && setState(prev => ({ ...prev, failed: true })));
    return () => { live = false; };
  }, [key, enabled]);

  return state;
}

function LivePreview({ machine }) {
  const { url, failed } = useThumbnail({ ...machine, width: 300, height: 120, view: "studio" });
  const [pair, setPair] = useState({ cur: null, prev: null });

  useEffect(() => {
    if (!url) return undefined;
    setPair(p => (p.cur === url ? p : { cur: url, prev: p.cur }));
    const timer = setTimeout(() => setPair(p => ({ ...p, prev: null })), 220);
    return () => clearTimeout(timer);
  }, [url]);

  const finish = FINISHES[machine.finish]?.label ?? machine.finish;
  const rail = RAILS[machine.rail]?.label ?? machine.rail;
  const alt = `Your machine: ${finish} finish, ${rail} rail`;

  return (
    <div className="studio-preview">
      {pair.prev && <img className="studio-img" src={pair.prev} alt="" aria-hidden="true" width="300" height="120" />}
      {pair.cur && <img key={pair.cur} className="studio-img fade-in" src={pair.cur} alt={alt} width="300" height="120" />}
      {!pair.cur && <span className="studio-quiet">{failed ? "Preview unavailable on this device." : ""}</span>}
    </div>
  );
}

function Thumb({ params, width, height }) {
  const box = useRef(null);
  const [seen, setSeen] = useState(typeof IntersectionObserver === "undefined");
  const { url } = useThumbnail({ ...params, width, height }, seen);

  useEffect(() => {
    const node = box.current;
    if (seen || !node) return undefined;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) {
        setSeen(true);
        observer.disconnect();
      }
    }, { rootMargin: "80px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [seen]);

  return (
    <span ref={box} className="thumb" style={{ aspectRatio: `${width} / ${height}` }}>
      {url && <img src={url} alt="" aria-hidden="true" width={width} height={height} />}
    </span>
  );
}

export default function MachineStudio() {
  const machine = useSettings(s => s.machine);
  const setMachine = useSettings(s => s.setMachine);
  const paintable = FINISHES[machine.finish]?.paintable !== false;

  const finishes = Object.entries(FINISHES).map(([value, f]) => ({ value, label: f.label, paintable: f.paintable }));
  const rails = Object.entries(RAILS).map(([value, r]) => ({ value, label: r.label }));
  const colors = COLORS.map(c => ({ value: c.value, name: c.name, color: c.value }));
  const shellColor = paintable ? machine.color : FINISHES[machine.finish]?.color ?? machine.color;
  const arts = Object.entries(ART).map(([value, a]) => ({ value, label: a.label }));
  const artColors = ART_COLORS.map(c => ({ value: c.value, name: c.name, color: c.value }));
  const ribbons = Object.entries(RIBBON_STYLES).map(([value, r]) => ({ value, label: r.label }));
  const ribbonColors = RIBBON_COLORS.map(c => ({ value: c.value, name: c.name, color: c.value }));
  const winds = Object.entries(WIND).map(([value, w]) => ({ value, label: w.label }));

  return (
    <div className="studio-body">
      <LivePreview machine={machine} />

      <Field label="Finish">
        <RadioGroup
          label="Finish"
          value={machine.finish}
          onChange={finish => setMachine({ finish })}
          options={finishes}
          className="tile-grid"
          buttonClass="tile"
        >
          {(option, selected) => (
            <>
              <Thumb
                params={{
                  finish: option.value,
                  color: option.paintable ? machine.color : undefined,
                  rail: machine.rail
                }}
                width={140}
                height={64}
              />
              <span className="tile-label">
                {option.label}
              </span>
            </>
          )}
        </RadioGroup>
      </Field>

      <Field
        label="Colour"
        note={paintable ? null : "This finish carries its own colour."}
      >
        <SwatchRow
          label="Colour"
          options={colors}
          value={machine.color}
          disabled={!paintable}
          onChange={color => setMachine({ color })}
          custom={custom(colors, machine.color, color => setMachine({ color }))}
        />
      </Field>

      <Field label="Artwork" note={machine.art !== "none" ? "Shimmers softly when ambient motion is on." : null}>
        <RadioGroup
          label="Artwork"
          value={machine.art}
          onChange={art => setMachine({ art })}
          options={arts}
          className="art-grid"
          buttonClass="tile art-tile"
        >
          {(option, selected) => (
            <>
              <span className="art-swatch" style={{ backgroundImage: `url(${artSwatch(option.value, shellColor, machine.artColor)})` }} />
              <span className="tile-label">
                {option.label}
              </span>
            </>
          )}
        </RadioGroup>
      </Field>

      <Field label="Art colour" note={machine.art === "none" ? "Choose an artwork to paint it." : ART_COLORS.find(c => c.value === machine.artColor)?.name}>
        <SwatchRow
          label="Art colour"
          options={artColors}
          value={machine.artColor}
          disabled={machine.art === "none"}
          onChange={artColor => setMachine({ artColor })}
          custom={custom(artColors, machine.artColor, artColor => setMachine({ artColor }))}
        />
      </Field>

      <Field label="Ribbon">
        <RadioGroup
          label="Ribbon"
          value={machine.ribbon}
          onChange={ribbon => setMachine({ ribbon })}
          options={ribbons}
          className="chip-grid ribbon-grid"
          buttonClass="chip ribbon-chip"
        >
          {option => (
            <>
              <svg className="ribbon-icon" viewBox="0 0 40 26" aria-hidden="true" style={{ color: machine.ribbonColor }}>
                {RIBBON_ICONS[option.value]}
              </svg>
              <span className="chip-name">{option.label}</span>
            </>
          )}
        </RadioGroup>
      </Field>

      <Field label="Ribbon colour">
        <div className="ribbon-colour">
          <SwatchRow
            label="Ribbon colour"
            options={ribbonColors}
            value={machine.ribbonColor}
            disabled={machine.ribbon === "none" && !machine.railTies}
            onChange={ribbonColor => setMachine({ ribbonColor })}
            custom={custom(ribbonColors, machine.ribbonColor, ribbonColor => setMachine({ ribbonColor }))}
          />
          <p className="ctl-note">{RIBBON_COLORS.find(c => c.value === machine.ribbonColor)?.name}</p>
        </div>
        <Toggle
          label="Rail ribbons"
          hint="Little bows tied at both ends of the rail"
          checked={machine.railTies}
          onChange={railTies => setMachine({ railTies })}
        />
        <Segmented label="Wind" options={winds} value={machine.wind} onChange={wind => setMachine({ wind })} />
      </Field>

      <Field label="Rail">
        <RadioGroup
          label="Rail"
          value={machine.rail}
          onChange={rail => setMachine({ rail })}
          options={rails}
          className="rail-row"
          buttonClass="tile rail-tile"
        >
          {(option, selected) => (
            <>
              <Thumb
                params={{ finish: machine.finish, color: paintable ? machine.color : undefined, rail: option.value, view: "front" }}
                width={120}
                height={44}
              />
              <span className="tile-label">{option.label}</span>
            </>
          )}
        </RadioGroup>
      </Field>
    </div>
  );
}
