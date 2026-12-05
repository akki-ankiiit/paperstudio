import {
  lazy,
  Suspense,
  memo,
  useState,
  useRef,
  useEffect,
  useLayoutEffect
} from "react";

import { motion, useReducedMotion } from "motion/react";
const Capsule = lazy(() => import("./Capsule"));
import useTypewriterAudio from "../hooks/useTypewriterAudio";
import { useSettings, resolveLook } from "../store/settings";

const segmenter = typeof Intl !== "undefined" && Intl.Segmenter
  ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
  : null;

/** Split into grapheme clusters, keeping each cluster's UTF-16 offset. */
function graphemes(text) {
  if (segmenter) {
    return Array.from(segmenter.segment(text), s => ({ char: s.segment, at: s.index }));
  }
  const out = [];
  let at = 0;
  for (const char of text) {
    out.push({ char, at });
    at += char.length;
  }
  return out;
}

function hash(n, salt) {
  let h = (n * 374761393 + salt * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}



function InkFilter() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <filter id="typewriter-ink" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".05 .08" numOctaves="2" seed="7" result="edge" />
        <feDisplacementMap in="SourceGraphic" in2="edge" scale="1.4" xChannelSelector="R" yChannelSelector="G" result="rough" />
        <feTurbulence type="fractalNoise" baseFrequency=".6" numOctaves="2" seed="3" result="grain" />
        <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.5 0 0 0 .38" result="speck" />
        <feComposite in="rough" in2="speck" operator="in" />
      </filter>
    </svg>
  );
}

const HEADER_H = 60;
const PAPER_TOP = 29 + HEADER_H;

const InkChar = memo(function InkChar({ char, fresh, opacity, bleed, dx, dy, rot, scale }) {
  return (
    <span
      className={fresh ? "ink-character fresh" : "ink-character"}
      style={{
        opacity,
        top: `${((dy - .5) * 1.9).toFixed(2)}px`,
        left: `${((dx - .5) * .9).toFixed(2)}px`,
        transform: `rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(3)})`,
        textShadow: `.2px .25px ${bleed.toFixed(2)}px currentColor`
      }}
    >
      {char}
    </span>
  );
});

export default function Typewriter({
  text,
  setText,
  sound,
  editorRef
}) {
  const settings = useSettings();
  const look = resolveLook(settings);
  const { fontSize, lineSpacing, margin, curvature } = settings.paper;
  const limit = settings.editor.limit;
  const LH = Math.round(fontSize * lineSpacing);
  const anchor = Math.round(LH * 2.2 + PAPER_TOP);
  const [review, setReview] = useState(0);
  const [caret, setCaret] = useState(text.length);
  const [strike, setStrike] = useState(0);
  const [fresh, setFresh] = useState(null);
  const [returning, setReturning] = useState(false);
  const [point, setPoint] = useState({ x: 0, y: 0 });

  const viewport = useRef(null);
  const marker = useRef(null);
  const sheet = useRef(null);
  const layer = useRef(null);
  const struckIndex = useRef(-1);
  const drag = useRef(null);
  const lastPoint = useRef(null);
  const returnTimer = useRef(null);

  const reduced = useReducedMotion();
  const { engine } = useTypewriterAudio(sound);
  const typed = useRef(false);
  const manualReturn = useRef(false);
  const composing = useRef(false);
  const bellLine = useRef(-1);

  const safeCaret = Math.min(caret, text.length);

  useLayoutEffect(() => {
    function measure() {
      if (!marker.current || !sheet.current) return;

      const m = marker.current.getBoundingClientRect();
      const s = sheet.current.getBoundingClientRect();

      setPoint({
        x: m.left - s.left,
        y: m.top - s.top
      });
    }

    measure();

    const observer = new ResizeObserver(measure);
    if (viewport.current) observer.observe(viewport.current);

    document.fonts.ready.then(measure);

    return () => observer.disconnect();
  }, [text, safeCaret, fontSize, LH, margin, look.typeFamily]);

  useEffect(() => {
    const previous = lastPoint.current;
    const wasTyped = typed.current;
    typed.current = false;

    if (previous && point.y > previous.y + 10) {
      setReturning(true);

      // manual Enter already played its carriage sound in handleChange;
      // automatic word wrap plays it here, in step with the movement
      if (wasTyped) {
        if (manualReturn.current) manualReturn.current = false;
        else engine.carriageReturn();
      }

      clearTimeout(returnTimer.current);
      returnTimer.current = setTimeout(
        () => setReturning(false), 280
      );
    }

    // margin bell: once per line, when the writing position nears the right margin
    if (wasTyped && sheet.current && layer.current) {
      const charWidth = fontSize * .6;
      const limit = layer.current.offsetLeft + layer.current.clientWidth - charWidth * 6;
      const line = Math.round(point.y / LH);

      if (point.x >= limit && bellLine.current !== line &&
          previous && point.x > previous.x) {
        bellLine.current = line;
        setTimeout(() => engine.bell(), 90);
      }
    }

    lastPoint.current = point;
  }, [point, engine, LH, fontSize]);

  useEffect(() => {
    return () => clearTimeout(returnTimer.current);
  }, []);

  function handleChange(event) {
    const next = event.target.value;
    const type = event.nativeEvent.inputType || "";

    setText(next);
    setCaret(event.target.selectionStart);
    setReview(0);

    const inserted =
      type.startsWith("insert") && !type.includes("LineBreak") &&
      type !== "insertCompositionText" && !composing.current;

    if (inserted) strikeAt(event.target.selectionStart);
    else setFresh(null);

    typed.current = true;
    if (!type.includes("LineBreak")) manualReturn.current = false;

    const data = event.nativeEvent.data;
    const isPaste =
      type === "insertFromPaste" || type === "insertFromDrop" ||
      type === "insertReplacementText" || (data && data.length > 1 && !composing.current);

    if (type.includes("delete")) {
      engine.backspace();
    } else if (type.includes("LineBreak") || data === "\n") {
      manualReturn.current = true;
      engine.carriageReturn();
    } else if (isPaste) {
      engine.paste();
    } else if (composing.current) {
      // IME: a single sound per composition, not per candidate update
    } else if (data === " ") {
      engine.space();
    } else {
      engine.keystroke();
    }
  }

  function strikeAt(offset) {
    const before = graphemes(editorRef.current?.value.slice(0, offset) ?? "");
    const last = before[before.length - 1];
    struckIndex.current = before.length - 1;
    if (!last || last.char === " " || last.char === "\n") {
      setFresh(null);
    } else {
      setFresh({ index: last.at, id: Date.now() });
    }
    setStrike(v => v + 1);
  }

  function struckNode() {
    const index = struckIndex.current;
    if (index < 0) return null;
    const node = layer.current?.childNodes[index];
    if (!node) return null;
    if (node.nodeType === 1) return node;
    const range = document.createRange();
    range.selectNode(node);
    return range;
  }

  function collectStops() {
    const root = layer.current;
    const origin = sheet.current?.getBoundingClientRect();
    if (!root || !origin) return null;

    const lines = new Map();
    const range = document.createRange();
    let line = 0;
    let index = 0;
    let lastBreak = false;

    function add(at, x, row) {
      if (!lines.has(row)) lines.set(row, []);
      lines.get(row).push({ index: at, x, line: row });
    }

    root.childNodes.forEach(node => {
      if (node === marker.current) return;

      range.selectNode(node);
      const rect = range.getBoundingClientRect();

      if (rect.height > 0) {
        line = Math.max(
          0,
          Math.floor((rect.top + rect.height / 2 - origin.top - PAPER_TOP) / LH)
        );
      }

      add(index, rect.left - origin.left, line);

      if (node.nodeName === "BR") {
        lastBreak = true;
        line += 1;
      } else {
        lastBreak = false;
        add(index + 1, rect.right - origin.left, line);
      }

      index += 1;
    });

    if (!lines.size || lastBreak) add(index, 21, line);

    return { lines, maxLine: Math.max(...lines.keys()) };
  }

  function grabCarriage(clientX, clientY) {
    const stops = collectStops();
    const node = marker.current;
    const origin = sheet.current?.getBoundingClientRect();
    if (!stops || !node || !origin) return;

    const rect = node.getBoundingClientRect();

    drag.current = {
      ...stops,
      startY: clientY,
      startLine: Math.max(
        0,
        Math.floor((rect.top + rect.height / 2 - origin.top - PAPER_TOP) / LH)
      ),
      grabX: clientX - rect.left,
      last: safeCaret
    };
  }

  function dragCarriage(clientX, clientY) {
    const d = drag.current;
    const origin = sheet.current?.getBoundingClientRect();
    if (!d || !origin) return;

    const line = Math.min(
      d.maxLine,
      Math.max(0, d.startLine + Math.round((clientY - d.startY) / LH))
    );

    const x = clientX - d.grabX - origin.left;
    let best = null;

    (d.lines.get(line) || []).forEach(stop => {
      if (!best || Math.abs(stop.x - x) < Math.abs(best.x - x)) best = stop;
    });

    if (!best || best.index === d.last) return;

    d.last = best.index;
    editorRef.current?.setSelectionRange(best.index, best.index);
    setCaret(best.index);
  }

  function releaseCarriage() {
    drag.current = null;
    editorRef.current?.focus({ preventScroll: true });
  }

  const glyphs = graphemes(text);
  const split = glyphs.findIndex(g => g.at >= safeCaret);
  const caretGlyph = split === -1 ? glyphs.length : split;
  const ribbon = look.ribbon;

  function renderInk(from, to) {
    return glyphs.slice(from, to).map(({ char, at }) => {
      if (char === "\n") return <br key={at} />;
      if (char === " ") return " ";

      const code = char.codePointAt(0);
      const pressure = hash(at, code);
      // Uneven strikes: most keys land evenly, some hit light, a few hit heavy.
      const strike = hash(at, 8);
      const force = strike < .2 ? .42 + strike * 2.2 : strike > .86 ? 1.15 : .9 + hash(at, 9) * .12;
      const opacity = Math.min(1, (.6 + pressure * .4) * force * ribbon.density * settings.ink.darkness);
      const bleed = (.3 + hash(at, 2) * .55) * ribbon.bleed * (strike > .86 ? 2.6 : 1);
      const isFresh = fresh?.index === at;

      return (
        <InkChar
          key={isFresh ? `${at}-${fresh.id}` : at}
          char={char}
          fresh={isFresh}
          opacity={opacity}
          bleed={bleed}
          dx={hash(at, 5)}
          dy={hash(at, 4)}
          rot={(hash(at, 6) - .5) * 4.2}
          scale={.95 + hash(at, 7) * .1}
        />
      );
    });
  }

  function handleWheel(event) {
    const max = Math.max(0, point.y - anchor);
    setReview(value => Math.min(max, Math.max(0, value - event.deltaY)));
  }

  return (
    <div
      className="writing-viewport"
      ref={viewport}
      style={{
        "--paper-color": look.paperColor,
        "--ink-color": look.inkColor,
        "--type-face": look.typeFamily,
        "--type-size": `${fontSize}px`,
        "--type-leading": `${LH}px`,
        "--paper-margin": `${margin}px`,
        "--ink-distress": ribbon.distress,
        "--ink-weight": settings.ink.weight ?? 0,
        "--lamp-reach": settings.lamp.reach,
        "--lamp-spread": settings.lamp.spread,
        "--lamp-brightness": settings.lamp.brightness
      }}
    >
      <div
        className={`paper-mask${curvature ? " curved" : ""}`}
        onClick={() => editorRef.current?.focus()}
        onWheel={handleWheel}
      >
        <motion.div
          className="paper-sheet"
          ref={sheet}
          animate={{ y: -Math.max(0, point.y - anchor) + review }}
          transition={
            reduced
              ? { duration: 0 }
              : { type: "spring", stiffness: 220, damping: 30 }
          }
        >
          <InkFilter />
          <div className="paper-fibers" />

          <div className="paper-tooth" />

          <div className="ink-layer" aria-hidden="true" ref={layer} dir="auto">
            {renderInk(0, caretGlyph)}
            <span className="caret-marker" ref={marker} />
            {renderInk(caretGlyph, glyphs.length)}
          </div>

          {!text && (
            <div className="empty-paper">
              Every story begins
              <br />
              with a word...
            </div>
          )}

          <textarea
            ref={editorRef}
            className="native-editor"
            aria-label="Write on your typewriter"
            value={text}
            maxLength={limit}
            dir="auto"
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            autoComplete="off"
            onChange={handleChange}
            onFocus={() => engine.unlock()}
            onCompositionStart={() => {
              composing.current = true;
            }}
            onCompositionEnd={event => {
              composing.current = false;
              engine.keystroke();
              strikeAt(event.target.selectionStart);
            }}
            onSelect={e => setCaret(e.target.selectionStart)}
          />
        </motion.div>
      </div>

      <Suspense fallback={null}>
        <Capsule
          marker={marker}
          struckNode={struckNode}
          onGrab={grabCarriage}
          onDrag={dragCarriage}
          onRelease={releaseCarriage}
          at={`${point.x}:${point.y}`}
          strike={strike}
          machine={settings.machine}
          lamp={look.lamp}
          returning={returning}
        />
      </Suspense>

      <div className="lamp-mask" aria-hidden="true" />
      <div className="paper-bottom-shadow" />
    </div>
  );
}
