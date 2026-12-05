// Procedural nature ambience. Everything is synthesised from noise and oscillators,
// so there are no extra assets to download. It plays through the typewriter's
// master bus, which means the header mute and the Master slider apply to it too.

const LOOP_SECONDS = 6;
const FADE_IN = 2.2;
const FADE_OUT = 1.2;
const LEVEL = 0.9;

const rand = (lo, hi) => lo + Math.random() * (hi - lo);
const pick = list => list[Math.floor(Math.random() * list.length)];

function makeNoise(ctx, color) {
  const rate = ctx.sampleRate;
  const length = rate * LOOP_SECONDS;
  const fade = Math.floor(rate * 0.05);
  const buffer = ctx.createBuffer(2, length, rate);

  for (let ch = 0; ch < 2; ch += 1) {
    const raw = new Float32Array(length + fade);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
    for (let i = 0; i < raw.length; i += 1) {
      const white = Math.random() * 2 - 1;
      if (color === "white") {
        raw[i] = white * 0.5;
      } else if (color === "pink") {
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        raw[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
        b6 = white * 0.115926;
      } else {
        last = (last + 0.02 * white) / 1.02;
        raw[i] = last * 3.5;
      }
    }
    // Crossfade the tail into the head so the loop has no seam.
    const data = buffer.getChannelData(ch);
    for (let i = 0; i < length; i += 1) {
      data[i] = i < fade ? raw[i] * (i / fade) + raw[length + i] * (1 - i / fade) : raw[i];
    }
  }
  return buffer;
}

/** A small kit of nodes that each recipe builds on, with one place to tear everything down. */
class Kit {
  constructor(ctx, out, buffers) {
    this.ctx = ctx;
    this.out = out;
    this.buffers = buffers;
    this.sources = [];
    this.timers = new Set();
  }

  noise(color) {
    const node = this.ctx.createBufferSource();
    node.buffer = this.buffers[color];
    node.loop = true;
    node.start(0, Math.random() * LOOP_SECONDS);
    this.sources.push(node);
    return node;
  }

  filter(type, frequency, Q = 0.7) {
    const node = this.ctx.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = Q;
    return node;
  }

  gain(value) {
    const node = this.ctx.createGain();
    node.gain.value = value;
    return node;
  }

  pan(value) {
    if (!this.ctx.createStereoPanner) return this.gain(1);
    const node = this.ctx.createStereoPanner();
    node.pan.value = value;
    return node;
  }

  chain(...nodes) {
    for (let i = 0; i < nodes.length - 1; i += 1) nodes[i].connect(nodes[i + 1]);
    return nodes[nodes.length - 1];
  }

  /** Continuous noise through a chain of filters into the output. */
  bed(color, amount, ...filters) {
    const level = this.gain(amount);
    this.chain(this.noise(color), ...filters, level, this.out);
    return level;
  }

  lfo(rate, depth, param) {
    const osc = this.ctx.createOscillator();
    const amount = this.gain(depth);
    osc.frequency.value = rate;
    osc.connect(amount);
    amount.connect(param);
    osc.start();
    this.sources.push(osc);
    return osc;
  }

  /** Drift a parameter toward a fresh random target every so often. */
  wander(param, lo, hi, every = [1.5, 3.5], glide = 1.2) {
    this.every(every[0] * 1000, every[1] * 1000, () => {
      param.setTargetAtTime(rand(lo, hi), this.ctx.currentTime, glide);
    });
  }

  every(minMs, maxMs, fn) {
    const tick = () => {
      this.timers.delete(id);
      fn();
      id = setTimeout(tick, rand(minMs, maxMs));
      this.timers.add(id);
    };
    let id = setTimeout(tick, rand(0, maxMs));
    this.timers.add(id);
  }

  /** A short filtered burst of noise: raindrops, crackles, splashes. */
  burst({ color = "white", type = "bandpass", frequency, Q = 1, peak, decay, pan = 0, when = 0 }) {
    const ctx = this.ctx;
    const t = ctx.currentTime + when;
    const node = ctx.createBufferSource();
    node.buffer = this.buffers[color];
    const env = this.gain(0);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(peak, t + 0.002);
    env.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    const chain = [node, this.filter(type, frequency, Q), env, this.pan(pan)];
    this.chain(...chain, this.out);
    node.start(t, Math.random() * (LOOP_SECONDS - 1), decay + 0.05);
    node.onended = () => chain.forEach(n => n.disconnect());
  }

  /** A sine note with a pitch glide and a soft envelope: birds and crickets. */
  tone({ from, to = from, at = 0, length, peak, pan = 0, attack = 0.01 }) {
    const ctx = this.ctx;
    const t = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    const env = this.gain(0);
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + length);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(peak, t + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, t + length);
    const chain = [osc, env, this.pan(pan)];
    this.chain(...chain, this.out);
    osc.start(t);
    osc.stop(t + length + 0.05);
    osc.onended = () => chain.forEach(n => n.disconnect());
  }

  stop() {
    this.timers.forEach(clearTimeout);
    this.timers.clear();
    this.sources.forEach(node => {
      try {
        node.stop();
      } catch {
        // already stopped
      }
    });
    this.sources = [];
  }
}

const RECIPES = {
  rain(k) {
    k.bed("pink", 0.32, k.filter("highpass", 500), k.filter("lowpass", 6500));
    k.bed("brown", 0.4, k.filter("lowpass", 900));
    k.every(22, 90, () => {
      k.burst({
        frequency: rand(1800, 6500),
        Q: rand(1.5, 5),
        peak: rand(0.03, 0.16),
        decay: rand(0.012, 0.04),
        pan: rand(-0.85, 0.85)
      });
    });
  },

  ocean(k) {
    [[0.075, -0.35], [0.11, 0.35]].forEach(([rate, pan]) => {
      const tone = k.filter("lowpass", 650);
      const swell = k.gain(0.32);
      k.chain(k.noise("brown"), tone, swell, k.pan(pan), k.out);
      k.lfo(rate, 0.26, swell.gain);
      k.lfo(rate, 420, tone.frequency);
    });
    const foam = k.bed("pink", 0.05, k.filter("highpass", 1800));
    k.lfo(0.075, 0.045, foam.gain);
  },

  wind(k) {
    const band = k.filter("bandpass", 600, 0.9);
    const gust = k.bed("pink", 0.3, band);
    k.wander(band.frequency, 280, 1100);
    k.wander(gust.gain, 0.12, 0.5, [2, 4], 1.6);
    k.bed("brown", 0.28, k.filter("lowpass", 380));
    const whistle = k.filter("bandpass", 1200, 14);
    const howl = k.bed("pink", 0.08, whistle);
    k.wander(whistle.frequency, 850, 1700, [2.5, 5], 2);
    k.wander(howl.gain, 0.02, 0.1, [3, 6], 2);
  },

  forest(k) {
    const breeze = k.filter("bandpass", 700, 0.5);
    const leaves = k.bed("pink", 0.12, breeze);
    k.wander(leaves.gain, 0.07, 0.18, [2, 4], 1.5);
    k.bed("brown", 0.08, k.filter("lowpass", 300));

    const songs = [
      // a run of rising chirps
      (base, peak, pan) => {
        const n = 2 + Math.floor(rand(0, 4));
        for (let i = 0; i < n; i += 1) {
          k.tone({ from: base, to: base * 1.35, at: i * rand(0.1, 0.14), length: 0.07, peak, pan });
        }
      },
      // a quick trill
      (base, peak, pan) => {
        const n = 6 + Math.floor(rand(0, 6));
        for (let i = 0; i < n; i += 1) {
          k.tone({ from: i % 2 ? base * 1.15 : base, at: i * 0.045, length: 0.04, peak: peak * 0.8, pan, attack: 0.005 });
        }
      },
      // a two-note whistle, high then low
      (base, peak, pan) => {
        k.tone({ from: base * 1.1, to: base, length: 0.28, peak, pan, attack: 0.04 });
        k.tone({ from: base * 0.85, to: base * 0.8, at: 0.36, length: 0.3, peak, pan, attack: 0.04 });
      }
    ];

    k.every(1600, 6000, () => {
      const near = Math.random() < 0.4;
      pick(songs)(rand(2300, 4600), near ? rand(0.04, 0.07) : rand(0.012, 0.03), rand(-0.9, 0.9));
    });
  },

  stream(k) {
    k.bed("white", 0.18, k.filter("lowpass", 3200), k.filter("highpass", 260));
    [[420, 1400], [900, 2600], [1500, 3600]].forEach(([lo, hi]) => {
      const band = k.filter("bandpass", (lo + hi) / 2, rand(4, 8));
      k.bed("pink", 0.4, band);
      k.wander(band.frequency, lo, hi, [0.06, 0.18], 0.03);
    });
  },

  fire(k) {
    k.bed("brown", 0.55, k.filter("lowpass", 360));
    const hiss = k.bed("pink", 0.025, k.filter("bandpass", 1300, 0.5));
    k.wander(hiss.gain, 0.01, 0.05, [0.8, 2], 0.5);
    k.every(40, 300, () => {
      const cluster = Math.random() < 0.25 ? 2 + Math.floor(rand(0, 4)) : 1;
      for (let i = 0; i < cluster; i += 1) {
        const pop = Math.random() < 0.12;
        k.burst({
          type: pop ? "bandpass" : "highpass",
          frequency: pop ? rand(250, 600) : rand(1200, 3500),
          Q: pop ? 2 : 0.7,
          peak: pop ? rand(0.2, 0.4) : rand(0.05, 0.28),
          decay: pop ? rand(0.03, 0.06) : rand(0.004, 0.02),
          pan: rand(-0.4, 0.4),
          when: i * rand(0.01, 0.05)
        });
      }
    });
  },

  crickets(k) {
    k.bed("brown", 0.1, k.filter("lowpass", 280));
    [[-0.6, 4400], [0.5, 4800], [0.1, 4100]].forEach(([pan, pitch], n) => {
      k.every(700 + n * 150, 1500 + n * 200, () => {
        if (Math.random() < 0.15) return;
        const pulses = 3 + Math.floor(rand(0, 2));
        const peak = n === 2 ? 0.012 : 0.022;
        for (let i = 0; i < pulses; i += 1) {
          k.tone({ from: pitch, to: pitch * 0.98, at: i * 0.042, length: 0.026, peak, pan, attack: 0.004 });
        }
      });
    });
  }
};

export default class Soundscape {
  constructor(engine) {
    this.engine = engine;
    this.kind = "off";
    this.volume = 0.5;
    this.current = null;
    this.buffers = null;
    this.waiting = false;
  }

  set(kind, volume) {
    this.volume = volume;
    if (kind === this.kind) {
      this.applyVolume();
      return;
    }
    this.kind = kind;
    if (!this.engine.ctx) {
      // Wait for the first gesture to create the audio context.
      if (!this.waiting && kind !== "off") {
        this.waiting = true;
        this.engine.whenContext(() => {
          this.waiting = false;
          this.start();
        });
      }
      return;
    }
    this.start();
  }

  applyVolume() {
    if (!this.current) return;
    const { out } = this.current;
    out.gain.setTargetAtTime(this.volume * LEVEL, out.context.currentTime, 0.15);
  }

  start() {
    this.fadeOut();
    const recipe = RECIPES[this.kind];
    const ctx = this.engine.ctx;
    if (!recipe || !ctx || !this.engine.master) return;

    if (!this.buffers) {
      this.buffers = { white: makeNoise(ctx, "white"), pink: makeNoise(ctx, "pink"), brown: makeNoise(ctx, "brown") };
    }

    const out = ctx.createGain();
    out.gain.value = 0;
    out.gain.setTargetAtTime(this.volume * LEVEL, ctx.currentTime, FADE_IN / 3);
    out.connect(this.engine.master);

    const kit = new Kit(ctx, out, this.buffers);
    recipe(kit);
    this.current = { out, kit };
  }

  fadeOut() {
    const old = this.current;
    if (!old) return;
    this.current = null;
    const { out, kit } = old;
    out.gain.cancelScheduledValues(out.context.currentTime);
    out.gain.setTargetAtTime(0, out.context.currentTime, FADE_OUT / 4);
    kit.timers.forEach(clearTimeout);
    kit.timers.clear();
    setTimeout(() => {
      kit.stop();
      out.disconnect();
    }, FADE_OUT * 1000 + 200);
  }
}
