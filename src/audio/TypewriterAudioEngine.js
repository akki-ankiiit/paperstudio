import { manifest, channelOf, BASE_PATH } from "./soundManifest";
import { profiles, defaultSettings } from "./soundProfiles";

const STORAGE_KEY = "paper-sound-settings-v2";
const MAX_VOICES = 36;
const CHANNELS = ["keys", "carriage", "paper", "bell", "ui"];

// Plays every variant once, in random order, before repeating any - and never
// the same file twice in a row across a refill.
class ShuffleBag {
  constructor(size) {
    this.size = size;
    this.bag = [];
    this.last = -1;
  }

  next() {
    if (this.size === 1) return 0;

    if (!this.bag.length) {
      this.bag = Array.from({ length: this.size }, (_, i) => i);
      for (let i = this.bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]];
      }
      if (this.bag[this.bag.length - 1] === this.last) {
        this.bag.unshift(this.bag.pop());
      }
    }

    this.last = this.bag.pop();
    return this.last;
  }
}

const around = (spread) => 1 + (Math.random() * 2 - 1) * spread;

function loadSettings() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return { ...defaultSettings, ...stored };
  } catch {
    return { ...defaultSettings };
  }
}

function decode(ctx, data) {
  // callback form for older Safari, promise form elsewhere
  return new Promise((resolve, reject) => {
    const result = ctx.decodeAudioData(data, resolve, reject);
    if (result && typeof result.then === "function") result.then(resolve, reject);
  });
}

export default class TypewriterAudioEngine {
  constructor() {
    this.ctx = null;
    this.buffers = new Map();
    this.bags = new Map();
    this.channels = {};
    this.settings = loadSettings();
    this.enabled = true;
    this.voices = 0;
    this.listeners = new Set();
    this.loading = null;
    this.ready = false;
    this.preferOpus = TypewriterAudioEngine.supportsOpus();
    this.snapshot = { ...this.settings };
    this.contextWaiters = new Set();
  }

  // runs once the audio context exists (it is created on the first user gesture)
  whenContext(fn) {
    if (this.ctx) fn(this.ctx);
    else this.contextWaiters.add(fn);
  }

  static supportsOpus() {
    try {
      const a = document.createElement("audio");
      return !!a.canPlayType &&
        a.canPlayType('audio/webm; codecs="opus"') === "probably" &&
        !/^((?!chrome|android).)*safari/i.test(navigator.userAgent);
    } catch {
      return false;
    }
  }

  /* ---------- state ---------- */

  subscribe = (listener) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = () => this.snapshot;

  update(patch) {
    this.settings = { ...this.settings, ...patch };
    this.snapshot = { ...this.settings };

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      // storage may be unavailable
    }

    this.applyGains();
    this.listeners.forEach(l => l());
  }

  setEnabled(on) {
    this.enabled = on;
    this.applyGains();
  }

  get profile() {
    return profiles[this.settings.profile] || profiles.original;
  }

  /* ---------- graph ---------- */

  ensureContext() {
    if (this.ctx) return this.ctx;

    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;

    const ctx = new Ctx({ latencyHint: "interactive" });
    const master = ctx.createGain();
    const compressor = ctx.createDynamicsCompressor();

    compressor.threshold.value = -14;
    compressor.knee.value = 18;
    compressor.ratio.value = 3;
    compressor.attack.value = .002;
    compressor.release.value = .14;

    master.connect(compressor);
    compressor.connect(ctx.destination);

    CHANNELS.forEach(name => {
      const gain = ctx.createGain();
      const tone = ctx.createBiquadFilter();
      tone.type = "lowpass";
      tone.Q.value = .5;
      tone.frequency.value = 20000;
      gain.connect(tone);
      tone.connect(master);
      this.channels[name] = { gain, tone };
    });

    this.master = master;
    this.ctx = ctx;
    this.applyGains(true);
    this.contextWaiters.forEach(fn => fn(ctx));
    this.contextWaiters.clear();

    ctx.onstatechange = () => {
      if (ctx.state !== "running") this.ready = this.ready && ctx.state !== "closed";
    };

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") this.resume();
    });

    return ctx;
  }

  applyGains(immediate = false) {
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const s = this.settings;
    const p = this.profile;
    const set = (param, value) => {
      if (immediate) param.value = value;
      else param.setTargetAtTime(value, now, .025);
    };

    set(this.master.gain, this.enabled ? s.master : 0);
    set(this.channels.keys.gain.gain, s.keys);
    set(this.channels.carriage.gain.gain, s.carriage ? s.keys : 0);
    set(this.channels.paper.gain.gain, s.paper);
    set(this.channels.bell.gain.gain, s.bell);
    set(this.channels.ui.gain.gain, s.interface ? .8 : 0);
    set(this.channels.keys.tone.frequency, p.tone);
    set(this.channels.carriage.tone.frequency, Math.max(p.tone, 4200));
    set(this.channels.bell.tone.frequency, Math.max(p.tone, 5000));
  }

  async resume() {
    if (!this.ctx) return;
    if (this.ctx.state !== "running" && this.ctx.state !== "closed") {
      try {
        await this.ctx.resume();
      } catch {
        // will retry on next gesture
      }
    }
  }

  /* ---------- loading ---------- */

  // must be called from a user gesture the first time
  unlock() {
    const ctx = this.ensureContext();
    if (!ctx) return Promise.resolve();

    this.resume();
    if (!this.loading) this.loading = this.preload(ctx);
    return this.loading;
  }

  async fetchBuffer(ctx, folder, name) {
    const order = this.preferOpus ? ["webm", "wav"] : ["wav"];

    for (const ext of order) {
      try {
        const response = await fetch(`${BASE_PATH}/${folder}/${name}.${ext}`);
        if (!response.ok) continue;
        return await decode(ctx, await response.arrayBuffer());
      } catch {
        // try next format
      }
    }

    return null;
  }

  async preload(ctx) {
    const jobs = [];

    Object.entries(manifest).forEach(([id, { folder, files }]) => {
      this.bags.set(id, new ShuffleBag(files.length));
      this.buffers.set(id, new Array(files.length).fill(null));

      files.forEach((name, i) => {
        jobs.push(
          this.fetchBuffer(ctx, folder, name).then(buffer => {
            this.buffers.get(id)[i] = buffer;
          })
        );
      });
    });

    await Promise.all(jobs);
    this.ready = true;
  }

  /* ---------- voices ---------- */

  voice(id, {
    delay = 0,
    gain = 1,
    pitch = 1,
    pitchSpread = .02,
    gainSpread = .08,
    toneSpread = 0,
    index
  } = {}) {
    const ctx = this.ctx;
    if (!ctx || !this.ready || !this.enabled) return;
    if (ctx.state !== "running") {
      this.resume();
      return;
    }
    if (this.voices >= MAX_VOICES) return;

    const set = this.buffers.get(id);
    if (!set) return;

    let i = index ?? this.bags.get(id).next();
    if (!set[i]) i = set.findIndex(Boolean);
    if (i < 0) return;

    const channel = this.channels[channelOf[id]];
    const source = ctx.createBufferSource();
    const level = ctx.createGain();
    const when = ctx.currentTime + delay;

    source.buffer = set[i];
    source.playbackRate.value = this.profile.pitch * pitch * around(pitchSpread);
    level.gain.value = gain * around(gainSpread);

    source.connect(level);

    if (toneSpread) {
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = this.profile.tone * around(toneSpread);
      filter.Q.value = .5;
      level.connect(filter);
      filter.connect(channel.gain);
    } else {
      level.connect(channel.gain);
    }

    this.voices += 1;
    source.onended = () => {
      this.voices -= 1;
      source.disconnect();
      level.disconnect();
    };
    source.start(when);
  }

  haptic(ms) {
    if (this.settings.haptics && navigator.vibrate) {
      try {
        navigator.vibrate(ms);
      } catch {
        // unsupported
      }
    }
  }

  /* ---------- typing events (timeline in seconds after input) ----------
     0 ms        key mechanism           (immediate response)
     ~58 ms      ink hammer contact      (matches the capsule's strike)
     ~+25 ms     rail tick + release     (capsule advances, mechanism settles)  */

  keystroke() {
    const p = this.profile;
    const contact = p.hammerDelay;

    this.voice("key", { gain: .62 * p.key, toneSpread: .06 });
    this.voice("hammer", { delay: contact, gain: .75 * p.hammer, toneSpread: .06 });
    this.voice("rail", { delay: contact + .022, gain: .5 * p.rail, pitchSpread: .04 });
    this.voice("release", {
      delay: contact + .05,
      gain: .55 * p.release * around(.25)
    });
    this.haptic(4);
  }

  space() {
    const p = this.profile;
    this.voice("space", { gain: .9 * p.space, toneSpread: .05 });
    this.voice("rail", { delay: p.hammerDelay, gain: .4 * p.rail });
    this.haptic(5);
  }

  backspace() {
    const p = this.profile;
    this.voice("backspace", { gain: .85 * p.backspace, toneSpread: .05 });
    this.voice("rail", { delay: .03, gain: .35 * p.rail });
    this.haptic(3);
  }

  // one gentle sound for pasted / dropped text, never one per character
  paste() {
    const p = this.profile;
    this.voice("key", { gain: .5 * p.key });
    this.voice("scroll", { delay: .04, gain: .6 * p.paper });
  }

  carriageReturn() {
    const p = this.profile;
    this.voice("carriage", { gain: .95 * p.carriage, toneSpread: .04 });
    // paper rises one line while the carriage travels
    this.voice("scroll", { delay: .09, gain: .55 * p.paper });
    this.haptic([6, 40, 8]);
  }

  bell() {
    const p = this.profile;
    const id = this.settings.bellType === "normal" ? "bellNormal" : "bellSoft";
    this.voice(id, { gain: .9 * p.bell, pitchSpread: .01 });
  }

  paper(kind = "scroll") {
    this.voice(kind, { gain: .7 });
  }

  ui(kind = "ui") {
    if (!this.settings.interface) return;
    this.voice(kind, { gain: .8, pitchSpread: .015 });
  }

  /* ---------- previews for the settings screen ---------- */

  async preview(name) {
    await this.unlock();
    if (!this.enabled) return;

    switch (name) {
      case "key": this.keystroke(); break;
      case "space": this.space(); break;
      case "backspace": this.backspace(); break;
      case "return": this.carriageReturn(); break;
      case "paper": this.paper("paperLoad"); break;
      case "bell": this.bell(); break;
      case "capsule": this.voice("capsule", { gain: .9 }); break;
      default: break;
    }
  }
}
