// Synthesized WebAudio: no audio files, everything is oscillators and noise.

let ctx = null, muted = false, ambientNodes = null;

export function setMuted(m) { muted = m; if (m) stopAmbient(); }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur, type = "sine", vol = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensure(); if (!ac) return;
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator(), gain = ac.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noise(dur, vol = 0.1, freq = 1200, delay = 0) {
  if (muted) return;
  const ac = ensure(); if (!ac) return;
  const t = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buf;
  const filter = ac.createBiquadFilter(); filter.type = "bandpass"; filter.frequency.value = freq;
  const gain = ac.createGain(); gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t);
}

export const sfx = {
  card: () => { noise(0.14, 0.08, 2400); tone(520, 0.12, "triangle", 0.05, 760); },
  hit: () => { noise(0.12, 0.16, 500); tone(140, 0.16, "square", 0.07, 70); },
  block: () => { tone(300, 0.14, "triangle", 0.1, 210); noise(0.08, 0.05, 900); },
  hurt: () => { tone(220, 0.25, "sawtooth", 0.08, 110); },
  coin: () => { tone(1180, 0.09, "square", 0.05); tone(1560, 0.14, "square", 0.05, null, 0.07); },
  potion: () => { tone(420, 0.3, "sine", 0.09, 840); },
  select: () => tone(660, 0.07, "triangle", 0.05),
  error: () => tone(160, 0.16, "square", 0.06, 130),
  turn: () => { noise(0.2, 0.05, 700); tone(392, 0.16, "triangle", 0.06); },
  victory: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, "triangle", 0.1, null, i * 0.13)),
  defeat: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.42, "triangle", 0.1, null, i * 0.18)),
  relic: () => [784, 988, 1318].forEach((f, i) => tone(f, 0.3, "sine", 0.09, null, i * 0.1)),
};

export function startAmbient() {
  if (muted || ambientNodes) return;
  const ac = ensure(); if (!ac) return;
  const gain = ac.createGain(); gain.gain.value = 0.028; gain.connect(ac.destination);
  const oscs = [110, 164.8, 220].map((f, i) => {
    const o = ac.createOscillator(); o.type = "sine"; o.frequency.value = f;
    const lfo = ac.createOscillator(); lfo.frequency.value = 0.07 + i * 0.045;
    const lfoGain = ac.createGain(); lfoGain.gain.value = 0.012;
    lfo.connect(lfoGain).connect(gain.gain);
    o.connect(gain); o.start(); lfo.start();
    return [o, lfo];
  });
  ambientNodes = { gain, oscs };
}

export function stopAmbient() {
  if (!ambientNodes) return;
  for (const [o, lfo] of ambientNodes.oscs) { try { o.stop(); lfo.stop(); } catch { /* already stopped */ } }
  ambientNodes = null;
}
