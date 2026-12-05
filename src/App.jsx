import { useState, useEffect, useRef } from "react";
import { MotionConfig } from "motion/react";
import Phone from "./components/Phone";
import { useNotes } from "./store/notes";
import useVisualViewport from "./hooks/useVisualViewport";
import "./styles/library.css";

function useStoredState(key, fallback) {
  const [value, setValue] = useState(() => {
    try {
      const stored = localStorage.getItem(key);
      return stored ? JSON.parse(stored) : fallback;
    } catch {
      return fallback;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage can be unavailable in private contexts.
    }
  }, [key, value]);

  return [value, setValue];
}

const setBody = body => useNotes.getState().setBody(body);

export default function App() {
  const editorRef = useRef(null);
  const text = useNotes(s => s.notes.find(n => n.id === s.activeId)?.body ?? "");
  const ready = useNotes(s => s.ready);
  const [sound, setSound] = useStoredState("paper-sound", true);

  useVisualViewport();

  useEffect(() => {
    useNotes.getState().init();
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <Phone
        text={text}
        setText={setBody}
        sound={sound}
        setSound={setSound}
        editorRef={editorRef}
        ready={ready}
      />
    </MotionConfig>
  );
}
