// Three acoustic profiles of the same machine. Only mixing and tone change,
// never the recordings, so the physical identity stays consistent.

export const profiles = {
  original: {
    label: "Original",
    description: "Balanced metal and paper",
    key: 1, hammer: 1, release: 1, rail: 1, space: 1, backspace: 1,
    carriage: 1, paper: 1, bell: 1,
    tone: 6500, // lowpass (Hz) on the typing channel
    hammerDelay: 0.058,
    pitch: 1
  },
  soft: {
    label: "Soft",
    description: "Dampened, for long sessions",
    key: .72, hammer: .9, release: .7, rail: .6, space: .8, backspace: .75,
    carriage: .75, paper: .9, bell: .8,
    tone: 3400,
    hammerDelay: 0.062,
    pitch: .985
  },
  classic: {
    label: "Classic",
    description: "Brighter, traditional",
    key: 1.15, hammer: .8, release: 1.15, rail: 1.2, space: 1.05, backspace: 1.1,
    carriage: 1.1, paper: 1, bell: 1.1,
    tone: 9500,
    hammerDelay: 0.054,
    pitch: 1.015
  }
};

export const defaultSettings = {
  profile: "original",
  master: .8,
  keys: .85,
  paper: .7,
  bell: .8,
  bellType: "soft",
  carriage: true,
  interface: false,
  haptics: true
};
