import { createContext, useContext, useEffect, useId, useRef, useState } from "react";
import { Check } from "lucide-react";
import useSlidingPill from "../../hooks/useSlidingPill";

const FeedbackContext = createContext(() => {});
export const FeedbackProvider = FeedbackContext.Provider;
export const useFeedback = () => useContext(FeedbackContext);

function cx(...parts) {
  return parts.filter(Boolean).join(" ");
}

/** Light check on dark swatches, dark check on light ones. */
function checkTone(hex) {
  const n = parseInt(hex.slice(1, 7), 16);
  const lin = c => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const l = 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return l > 0.38 ? "#22201a" : "#ffffff";
}

/**
 * Radio group with roving tabindex and arrow keys. `children(option, selected)`
 * renders the inside of each button.
 */
export function RadioGroup({
  label, value, onChange, options, className, style, disabled, buttonClass, pill, children
}) {
  const feedback = useFeedback();
  const group = useRef(null);
  const index = options.findIndex(o => o.value === value);
  useSlidingPill(group, pill ? ".is-selected" : "[data-none]", value);

  function choose(option, kind) {
    if (disabled || option.value === value) return;
    feedback(kind);
    onChange(option.value);
  }

  function onKeyDown(event, i) {
    const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    let next = null;
    if (event.key in keys) next = (i + keys[event.key] + options.length) % options.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = options.length - 1;
    if (next == null) return;
    event.preventDefault();
    group.current?.querySelectorAll("[role='radio']")[next]?.focus();
    choose(options[next], "ui");
  }

  return (
    <div
      ref={group}
      role="radiogroup"
      aria-label={label}
      aria-disabled={disabled || undefined}
      className={className}
      style={style}
    >
      {pill && <span className="ctl-pill" aria-hidden="true" />}
      {options.map((option, i) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={option.ariaLabel}
            tabIndex={selected || (index < 0 && i === 0) ? 0 : -1}
            className={cx(buttonClass, selected && "is-selected")}
            style={option.style}
            onClick={() => choose(option, "ui")}
            onKeyDown={event => onKeyDown(event, i)}
          >
            {children(option, selected)}
          </button>
        );
      })}
    </div>
  );
}

export function Segmented({ label, options, value, onChange }) {
  return (
    <RadioGroup
      label={label}
      value={value}
      onChange={onChange}
      options={options}
      className="ctl-segmented"
      buttonClass="ctl-segment"
      pill
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {option => <span>{option.label}</span>}
    </RadioGroup>
  );
}

const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

export function normalizeHex(text) {
  const m = HEX.exec(String(text).trim());
  if (!m) return null;
  let h = m[1].toLowerCase();
  if (h.length === 3) h = [...h].map(c => c + c).join("");
  return `#${h}`;
}

/** Any colour: the system picker, or a hex code typed or pasted. `active` marks that this custom colour is in use. */
export function CustomColor({ label = "Custom colour", value, active, onChange, disabled }) {
  const feedback = useFeedback();
  const shown = normalizeHex(value) ?? "#888888";
  const [text, setText] = useState(shown.slice(1));
  const id = useId();

  useEffect(() => setText(shown.slice(1)), [shown]);

  function commit(raw) {
    const hex = normalizeHex(raw);
    if (hex) {
      if (hex !== shown || !active) feedback("ui");
      onChange(hex);
    } else {
      setText(shown.slice(1));
    }
  }

  return (
    <div className={cx("ctl-custom", active && "is-active", disabled && "is-disabled")}>
      <label className="ctl-picker" aria-label={`${label}: pick a colour`}>
        <span className="ctl-picker-dot" style={{ background: shown }}>
          {active && <Check size={14} strokeWidth={3} color={checkTone(shown)} aria-hidden="true" />}
        </span>
        <input
          type="color"
          value={shown}
          disabled={disabled}
          onChange={event => onChange(event.target.value.toLowerCase())}
        />
      </label>
      <label className="ctl-hex" htmlFor={id}>
        <span aria-hidden="true">#</span>
        <input
          id={id}
          type="text"
          inputMode="text"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          maxLength={7}
          disabled={disabled}
          aria-label={`${label}: hex code`}
          placeholder="hex code"
          value={text}
          onChange={event => {
            const next = event.target.value.replace(/[^0-9a-f#]/gi, "");
            setText(next.replace(/^#/, ""));
            const hex = normalizeHex(next);
            if (hex && next.replace(/^#/, "").length === 6) onChange(hex);
          }}
          onBlur={event => commit(event.target.value)}
          onKeyDown={event => {
            if (event.key === "Enter") {
              event.preventDefault();
              commit(event.currentTarget.value);
              event.currentTarget.blur();
            }
          }}
        />
      </label>
    </div>
  );
}

export function SwatchRow({ label, options, value, onChange, disabled, custom }) {
  return (
    <>
      <RadioGroup
        label={label}
        value={value}
        onChange={onChange}
        options={options.map(o => ({ ...o, ariaLabel: o.name }))}
        disabled={disabled}
        className={cx("ctl-swatches", disabled && "is-disabled")}
        buttonClass="ctl-swatch"
      >
        {(option, selected) => (
          <span className="ctl-swatch-fill" style={{ background: option.color }}>
            {selected && <Check size={14} strokeWidth={3} color={checkTone(option.color)} aria-hidden="true" />}
          </span>
        )}
      </RadioGroup>
      {custom && <CustomColor label={label} disabled={disabled} {...custom} />}
    </>
  );
}

export function Toggle({ label, checked, onChange, hint }) {
  const feedback = useFeedback();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className="ctl-row ctl-toggle"
      onClick={() => {
        feedback("ui");
        onChange(!checked);
      }}
    >
      <span className="ctl-label">
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <span className="ctl-switch" data-on={checked} aria-hidden="true">
        <span className="ctl-knob" />
      </span>
    </button>
  );
}

export function Slider({ label, value, min, max, step, onChange, format = String }) {
  const id = useId();
  const fill = ((value - min) / (max - min)) * 100;
  return (
    <div className="ctl-row ctl-slider">
      <label htmlFor={id} className="ctl-label">{label}</label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={format(value)}
        style={{ "--fill": `${fill}%` }}
        onChange={event => onChange(parseFloat(event.target.value))}
      />
      <output htmlFor={id} className="ctl-value">{format(value)}</output>
    </div>
  );
}

export function Row({ label, children, hint }) {
  return (
    <div className="ctl-row">
      <span className="ctl-label">
        {label}
        {hint && <small>{hint}</small>}
      </span>
      {children}
    </div>
  );
}

export function Field({ label, children, note }) {
  return (
    <section className="ctl-field">
      <h3 className="ctl-field-label">{label}</h3>
      {children}
      {note && <p className="ctl-note">{note}</p>}
    </section>
  );
}
