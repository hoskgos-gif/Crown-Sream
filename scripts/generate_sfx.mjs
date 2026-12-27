import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve(process.cwd(), 'public/assets/sfx');
const SAMPLE_RATE = 22050;

fs.mkdirSync(OUT_DIR, { recursive: true });

// Deterministic PRNG for reproducible textured noise
let seed = 18361836;
function rand() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}
function white() {
  return rand() * 2 - 1;
}

class Biquad {
  constructor(type, freq, q = 1.0) {
    this.type = type;
    this.x1 = 0; this.x2 = 0; this.y1 = 0; this.y2 = 0;
    this.set(freq, q);
  }
  set(freq, q = 1.0) {
    const f = Math.max(25, Math.min(SAMPLE_RATE * 0.45, freq));
    const w0 = (2 * Math.PI * f) / SAMPLE_RATE;
    const cosw = Math.cos(w0);
    const alpha = Math.sin(w0) / (2 * Math.max(0.15, q));
    let b0, b1, b2, a0, a1, a2;
    if (this.type === 'lowpass') {
      b0 = (1 - cosw) / 2; b1 = 1 - cosw; b2 = (1 - cosw) / 2;
      a0 = 1 + alpha; a1 = -2 * cosw; a2 = 1 - alpha;
    } else if (this.type === 'highpass') {
      b0 = (1 + cosw) / 2; b1 = -(1 + cosw); b2 = (1 + cosw) / 2;
      a0 = 1 + alpha; a1 = -2 * cosw; a2 = 1 - alpha;
    } else {
      // bandpass
      b0 = alpha; b1 = 0; b2 = -alpha;
      a0 = 1 + alpha; a1 = -2 * cosw; a2 = 1 - alpha;
    }
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0;
    this.a1 = a1 / a0; this.a2 = a2 / a0;
  }
  process(x) {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1; this.x1 = x;
    this.y2 = this.y1; this.y1 = y;
    return y;
  }
}

function makeBuf(seconds) {
  return new Float32Array(Math.floor(seconds * SAMPLE_RATE));
}

function normalizeAndSaturate(buf, drive = 1.6, targetPeak = 0.90) {
  // Remove tiny DC offset
  let mean = 0;
  for (let i = 0; i < buf.length; i++) mean += buf[i];
  mean /= buf.length;
  let maxAbs = 1e-6;
  for (let i = 0; i < buf.length; i++) {
    buf[i] -= mean;
    const a = Math.abs(buf[i]);
    if (a > maxAbs) maxAbs = a;
  }
  // Normalize first, apply gentle tanh saturation for phone-speaker loudness, then peak-limit to targetPeak (-0.9 dBFS)
  let satMax = 1e-6;
  for (let i = 0; i < buf.length; i++) {
    const s = Math.tanh((buf[i] / maxAbs) * drive);
    buf[i] = s;
    const a = Math.abs(s);
    if (a > satMax) satMax = a;
  }
  const scale = targetPeak / satMax;
  // Short 3ms fade-out to avoid trailing click
  const fadeSamples = Math.min(buf.length, Math.floor(SAMPLE_RATE * 0.003));
  for (let i = 0; i < buf.length; i++) {
    let env = 1;
    if (i >= buf.length - fadeSamples) {
      env = (buf.length - 1 - i) / Math.max(1, fadeSamples);
    }
    buf[i] = Math.max(-1, Math.min(1, buf[i] * scale * env));
  }
  return buf;
}

function writeWav(filename, floatSamples) {
  const numSamples = floatSamples.length;
  const dataBytes = numSamples * 2;
  const buffer = Buffer.alloc(44 + dataBytes);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataBytes, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // PCM chunk size
  buffer.writeUInt16LE(1, 20);  // PCM format
  buffer.writeUInt16LE(1, 22);  // Mono
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28); // Byte rate
  buffer.writeUInt16LE(2, 32);  // Block align
  buffer.writeUInt16LE(16, 34); // Bits per sample
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataBytes, 40);
  for (let i = 0; i < numSamples; i++) {
    const s = Math.max(-1, Math.min(1, floatSamples[i]));
    buffer.writeInt16LE(s < 0 ? Math.round(s * 32768) : Math.round(s * 32767), 44 + i * 2);
  }
  const fullPath = path.join(OUT_DIR, filename);
  fs.writeFileSync(fullPath, buffer);
  // Compute RMS dBFS
  let sq = 0;
  for (let i = 0; i < numSamples; i++) sq += floatSamples[i] * floatSamples[i];
  const rmsDb = (20 * Math.log10(Math.sqrt(sq / numSamples) + 1e-6)).toFixed(1);
  console.log(`Generated ${filename}: ${(buffer.length / 1024).toFixed(1)} KB, RMS ${rmsDb} dBFS`);
}

// 1. click.wav — crisp mechanical brass switch / wooden latch click
{
  const buf = makeBuf(0.08);
  const bp1 = new Biquad('bandpass', 1800, 1.8);
  const bp2 = new Biquad('bandpass', 4200, 2.2);
  for (let i = 0; i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    const body = Math.sin(2 * Math.PI * (340 - 150 * Math.min(1, t / 0.02)) * t) * Math.exp(-t * 110);
    const snap1 = bp1.process(white()) * Math.exp(-t * 240);
    const snap2 = t > 0.012 ? bp2.process(white()) * Math.exp(-(t - 0.012) * 320) * 0.75 : 0;
    buf[i] = body * 0.65 + snap1 * 1.1 + snap2 * 0.85;
  }
  writeWav('click.wav', normalizeAndSaturate(buf, 1.8, 0.92));
}

// 2. paper.wav — realistic parchment rustle / page flip
{
  const buf = makeBuf(0.28);
  const bp = new Biquad('bandpass', 2400, 1.3);
  const hp = new Biquad('highpass', 900, 0.7);
  for (let i = 0; i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.sin(Math.PI * Math.min(1, t / 0.25)) ** 1.4;
    const crinkle = 0.55 + 0.45 * Math.sin(t * 95) * Math.cos(t * 47);
    bp.set(1700 + 2200 * (t / 0.28) + 350 * Math.sin(t * 60), 1.4);
    const n = white();
    const grain = rand() > 0.96 ? white() * 2.1 : 0;
    buf[i] = (bp.process(n) * 1.35 + hp.process(grain) * 0.5) * env * crinkle;
  }
  writeWav('paper.wav', normalizeAndSaturate(buf, 1.65, 0.90));
}

// 3. coins.wav — metallic brass sovereign clinks & rattle (inharmonic, non-musical)
{
  const buf = makeBuf(0.45);
  const strikes = [
    { start: 0.0, f: 2890, gain: 1.0 },
    { start: 0.068, f: 3470, gain: 0.88 },
    { start: 0.145, f: 2630, gain: 0.76 },
    { start: 0.225, f: 3910, gain: 0.58 },
  ];
  const hp = new Biquad('highpass', 1800, 0.9);
  for (let i = 0; i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    let sum = 0;
    for (const s of strikes) {
      const dt = t - s.start;
      if (dt < 0) continue;
      // Inharmonic metallic disc partials (not musical chords)
      const metal =
        Math.sin(2 * Math.PI * s.f * dt) * 0.55 +
        Math.sin(2 * Math.PI * (s.f * 1.472) * dt) * 0.35 +
        Math.sin(2 * Math.PI * (s.f * 2.118) * dt) * 0.22 +
        Math.sin(2 * Math.PI * (s.f * 2.831) * dt) * 0.14;
      const clink = hp.process(white()) * Math.exp(-dt * 260) * 0.7;
      sum += (metal * Math.exp(-dt * 19) + clink) * s.gain;
    }
    buf[i] = sum;
  }
  writeWav('coins.wav', normalizeAndSaturate(buf, 1.55, 0.92));
}

// 4. hammer.wav — heavy construction hammer strikes on iron/timber
{
  const buf = makeBuf(0.55);
  const hits = [
    { start: 0.0, gain: 1.0, pitch: 1.0 },
    { start: 0.21, gain: 0.86, pitch: 1.07 },
  ];
  const woodBP = new Biquad('bandpass', 420, 2.1);
  const sparkHP = new Biquad('highpass', 2200, 0.9);
  for (let i = 0; i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    let sum = 0;
    for (const h of hits) {
      const dt = t - h.start;
      if (dt < 0) continue;
      const thud = Math.sin(2 * Math.PI * ((190 - 115 * Math.min(1, dt / 0.045)) * h.pitch) * dt) * Math.exp(-dt * 28);
      const anvilRing =
        (Math.sin(2 * Math.PI * (1180 * h.pitch) * dt) * 0.42 +
          Math.sin(2 * Math.PI * (1793 * h.pitch) * dt) * 0.28 +
          Math.sin(2 * Math.PI * (2611 * h.pitch) * dt) * 0.16) *
        Math.exp(-dt * 14);
      const crack = woodBP.process(white()) * Math.exp(-dt * 85) * 1.15;
      const ping = sparkHP.process(white()) * Math.exp(-dt * 170) * 0.8;
      sum += (thud * 1.1 + anvilRing * 0.68 + crack + ping) * h.gain;
    }
    buf[i] = sum;
  }
  writeWav('hammer.wav', normalizeAndSaturate(buf, 1.9, 0.94));
}

// 5. cannon.wav — thunderous 19th-century artillery cannon boom
{
  const buf = makeBuf(0.95);
  const lpBoom = new Biquad('lowpass', 420, 0.9);
  const bpCrack = new Biquad('bandpass', 1200, 0.7);
  let phase = 0;
  for (let i = 0; i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    const freq = 34 + 135 * Math.exp(-t * 14);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const subPunch = Math.sin(phase) * Math.exp(-t * 4.2) * 1.25;
    lpBoom.set(110 + 980 * Math.exp(-t * 7.5), 0.9);
    const rumble = lpBoom.process(white()) * Math.exp(-t * 3.1) * 1.65;
    const muzzleCrack = bpCrack.process(white()) * Math.exp(-t * 34) * 1.45;
    const debris = (rand() > 0.985 ? white() * 1.5 : white() * 0.25) * Math.exp(-t * 4.5) * 0.35;
    buf[i] = subPunch + rumble + muzzleCrack + debris;
  }
  writeWav('cannon.wav', normalizeAndSaturate(buf, 2.2, 0.95));
}

// 6. steam_whistle.wav — pressurized industrial steam release & iron boiler hiss
{
  const buf = makeBuf(0.70);
  const bpSteam1 = new Biquad('bandpass', 1650, 1.4);
  const bpSteam2 = new Biquad('bandpass', 3600, 1.6);
  const bpValve = new Biquad('bandpass', 620, 2.5);
  for (let i = 0; i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    const attack = Math.min(1, t / 0.035);
    const release = t > 0.42 ? Math.exp(-(t - 0.42) * 12) : 1.0;
    const env = attack * release;
    const clank = bpValve.process(white()) * Math.exp(-t * 45) * 1.15;
    const chuff = 0.72 + 0.28 * Math.sin(2 * Math.PI * 11 * t);
    bpSteam1.set(1250 + 680 * Math.exp(-t * 3.2), 1.5);
    bpSteam2.set(3200 + 1300 * Math.exp(-t * 2.5), 1.2);
    const hiss = (bpSteam1.process(white()) * 1.15 + bpSteam2.process(white()) * 0.85) * env * chuff;
    const valveBody = Math.sin(2 * Math.PI * 168 * t) * Math.exp(-t * 26) * 0.55;
    buf[i] = clank + hiss + valveBody;
  }
  writeWav('steam_whistle.wav', normalizeAndSaturate(buf, 1.85, 0.92));
}

// 7. crowd.wav — bustling bazaar / parliament murmur texture (non-musical)
{
  const buf = makeBuf(0.88);
  const f1 = new Biquad('bandpass', 520, 2.4);
  const f2 = new Biquad('bandpass', 1180, 2.2);
  const f3 = new Biquad('bandpass', 2150, 2.0);
  for (let i = 0; i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.sin(Math.PI * Math.min(1, t / 0.86)) ** 0.75;
    const mod1 = 0.55 + 0.45 * Math.sin(2 * Math.PI * 3.2 * t + 0.4) * Math.cos(2 * Math.PI * 1.1 * t);
    const mod2 = 0.5 + 0.5 * Math.sin(2 * Math.PI * 4.7 * t + 1.8);
    const mod3 = 0.5 + 0.5 * Math.cos(2 * Math.PI * 2.3 * t + 0.9);
    const n1 = white();
    const n2 = white();
    const n3 = white();
    f1.set(460 + 180 * Math.sin(2 * Math.PI * 2.1 * t), 2.5);
    f2.set(1050 + 360 * Math.cos(2 * Math.PI * 3.4 * t), 2.4);
    buf[i] = (f1.process(n1) * mod1 * 1.2 + f2.process(n2) * mod2 * 1.0 + f3.process(n3) * mod3 * 0.65) * env;
  }
  writeWav('crowd.wav', normalizeAndSaturate(buf, 1.75, 0.90));
}

// 8. gavel.wav — authoritative wooden gavel double-knock on oak block
{
  const buf = makeBuf(0.36);
  const knocks = [
    { start: 0.0, gain: 1.0, freq: 270 },
    { start: 0.145, gain: 0.72, freq: 295 },
  ];
  const oakBP = new Biquad('bandpass', 680, 2.8);
  const crackBP = new Biquad('bandpass', 1800, 1.6);
  for (let i = 0; i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    let sum = 0;
    for (const k of knocks) {
      const dt = t - k.start;
      if (dt < 0) continue;
      const body = Math.sin(2 * Math.PI * (k.freq - 95 * Math.min(1, dt / 0.03)) * dt) * Math.exp(-dt * 42);
      const knock = oakBP.process(white()) * Math.exp(-dt * 95) * 1.45;
      const crisp = crackBP.process(white()) * Math.exp(-dt * 210) * 0.9;
      sum += (body * 1.05 + knock + crisp) * k.gain;
    }
    buf[i] = sum;
  }
  writeWav('gavel.wav', normalizeAndSaturate(buf, 1.85, 0.93));
}

// 9. save.wav — crisp wax-seal stamp & brass ledger lock snap
{
  const buf = makeBuf(0.38);
  const sealBP = new Biquad('bandpass', 480, 1.6);
  const claspBP = new Biquad('bandpass', 2400, 2.1);
  const paperBP = new Biquad('bandpass', 1900, 1.2);
  for (let i = 0; i < buf.length; i++) {
    const t = i / SAMPLE_RATE;
    // Firm stamp thud
    const thud = Math.sin(2 * Math.PI * (205 - 90 * Math.min(1, t / 0.04)) * t) * Math.exp(-t * 36);
    const stamp = sealBP.process(white()) * Math.exp(-t * 75) * 1.2;
    // Quick metallic clasp latch
    const dt = t - 0.11;
    const clasp = dt >= 0 ? (claspBP.process(white()) * Math.exp(-dt * 180) + Math.sin(2 * Math.PI * 1640 * dt) * Math.exp(-dt * 48) * 0.45) : 0;
    // Brief parchment settle
    const dt2 = t - 0.15;
    const settle = dt2 >= 0 ? paperBP.process(white()) * Math.exp(-dt2 * 18) * 0.45 : 0;
    buf[i] = thud * 0.95 + stamp + clasp * 0.95 + settle;
  }
  writeWav('save.wav', normalizeAndSaturate(buf, 1.75, 0.92));
}
