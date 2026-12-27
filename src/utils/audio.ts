// Web Audio API + Bundled WAV Sound Effects Engine (SFX ONLY — strictly NO music)
// Preloads local realistic, loudness-normalized WAV assets from ./assets/sfx/*.wav
// with loud procedural fallbacks if offline/blocked. Routed through DynamicsCompressor + masterGain (1.2).

type SfxKey =
  | 'click'
  | 'paper'
  | 'coins'
  | 'hammer'
  | 'cannon'
  | 'steam_whistle'
  | 'crowd'
  | 'gavel'
  | 'save';

const SFX_FILES: Record<SfxKey, string> = {
  click: './assets/sfx/click.wav',
  paper: './assets/sfx/paper.wav',
  coins: './assets/sfx/coins.wav',
  hammer: './assets/sfx/hammer.wav',
  cannon: './assets/sfx/cannon.wav',
  steam_whistle: './assets/sfx/steam_whistle.wav',
  crowd: './assets/sfx/crowd.wav',
  gavel: './assets/sfx/gavel.wav',
  save: './assets/sfx/save.wav',
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private buffers = new Map<SfxKey, AudioBuffer>();
  private loadingStarted = false;
  private unlocked = false;
  private platformMuted = false;
  private lastPlayed = new Map<string, number>();
  private unlockListenersBound = false;
  public muted = false;
  public volume = 0.85;

  constructor() {
    if (typeof window !== 'undefined') {
      this.bindUnlockListeners();
    }
  }

  private bindUnlockListeners() {
    if (this.unlockListenersBound) return;
    this.unlockListenersBound = true;
    const unlock = () => {
      this.unlocked = true;
      const ctx = this.ensureGraph();
      if (ctx) {
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
        this.preloadAll();
      }
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      window.removeEventListener('touchstart', unlock);
      window.removeEventListener('click', unlock);
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    window.addEventListener('click', unlock, { passive: true });
  }

  setPlatformMuted(muted: boolean) {
    this.platformMuted = muted;
  }

  isMuted(): boolean {
    return this.muted || this.platformMuted || this.volume <= 0;
  }

  private ensureGraph(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      const ctx = new AudioCtx();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-16, ctx.currentTime);
      comp.knee.setValueAtTime(12, ctx.currentTime);
      comp.ratio.setValueAtTime(4, ctx.currentTime);
      comp.attack.setValueAtTime(0.003, ctx.currentTime);
      comp.release.setValueAtTime(0.14, ctx.currentTime);

      const master = ctx.createGain();
      master.gain.setValueAtTime(1.2, ctx.currentTime);

      comp.connect(master);
      master.connect(ctx.destination);

      this.ctx = ctx;
      this.compressor = comp;
      this.masterGain = master;
    }
    return this.ctx;
  }

  private getDest(): AudioNode | null {
    const ctx = this.ensureGraph();
    if (!ctx || !this.compressor) return null;
    return this.compressor;
  }

  private preloadAll() {
    if (this.loadingStarted || typeof fetch === 'undefined') return;
    const ctx = this.ensureGraph();
    if (!ctx) return;
    this.loadingStarted = true;
    (Object.entries(SFX_FILES) as Array<[SfxKey, string]>).forEach(([key, url]) => {
      fetch(url)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((ab) => (ab ? ctx.decodeAudioData(ab) : null))
        .then((decoded) => {
          if (decoded) this.buffers.set(key, decoded);
        })
        .catch(() => {
          // Fallback procedural synthesis handles playback cleanly if WAV cannot load
        });
    });
  }

  private canPlay(key: string, cooldownMs: number): boolean {
    if (!this.unlocked || this.isMuted()) return false;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prev = this.lastPlayed.get(key) ?? 0;
    if (now - prev < cooldownMs) return false;
    this.lastPlayed.set(key, now);
    return true;
  }

  private getCtx(): AudioContext | null {
    if (!this.unlocked || this.isMuted()) return null;
    const ctx = this.ensureGraph();
    if (!ctx) return null;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (this.masterGain) {
      this.masterGain.gain.setValueAtTime(1.2, ctx.currentTime);
    }
    this.preloadAll();
    return ctx;
  }

  private playBuffer(
    key: SfxKey,
    gainScale = 1.0,
    rate = 1.0,
    jitterRate = 0.04,
    maxDuration?: number
  ): boolean {
    const ctx = this.getCtx();
    const dest = this.getDest();
    if (!ctx || !dest) return false;
    const buffer = this.buffers.get(key);
    if (!buffer) return false;

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const jitter = jitterRate > 0 ? 1 + (Math.random() * 2 - 1) * jitterRate : 1;
    src.playbackRate.setValueAtTime(Math.max(0.45, Math.min(2.2, rate * jitter)), ctx.currentTime);

    const g = ctx.createGain();
    g.gain.setValueAtTime(Math.min(1.6, Math.max(0.01, this.volume * gainScale)), ctx.currentTime);

    src.connect(g);
    g.connect(dest);
    if (maxDuration && maxDuration > 0 && maxDuration < buffer.duration) {
      src.start(ctx.currentTime, 0, maxDuration);
    } else {
      src.start(ctx.currentTime);
    }
    return true;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const sampleCount = Math.floor(ctx.sampleRate * 0.9);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private playFilteredNoise(
    duration: number,
    filterType: BiquadFilterType,
    startFreq: number,
    endFreq: number,
    gainValue: number,
    q = 1.2,
    delay = 0
  ) {
    const ctx = this.getCtx();
    const dest = this.getDest();
    if (!ctx || !dest) return;
    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(Math.max(40, startFreq), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    filter.Q.setValueAtTime(q, now);

    const gain = ctx.createGain();
    const peak = Math.max(0.002, this.volume * gainValue);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + Math.min(0.012, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(now);
    src.stop(now + duration + 0.03);
  }

  private playImpactTone(
    startFreq: number,
    endFreq: number,
    duration: number,
    gainValue: number,
    type: OscillatorType = 'triangle',
    delay = 0
  ) {
    const ctx = this.getCtx();
    const dest = this.getDest();
    if (!ctx || !dest) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, startFreq), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq), now + duration);

    const gain = ctx.createGain();
    const peak = Math.max(0.002, this.volume * gainValue);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + Math.min(0.006, duration * 0.15));
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  /** Call directly inside a user gesture handler if needed */
  unlockFromGesture() {
    this.unlocked = true;
    const ctx = this.ensureGraph();
    if (ctx) {
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      this.preloadAll();
    }
  }

  // ---- UI & Panel Controls ----
  playClick() {
    if (!this.canPlay('click', 40)) return;
    if (this.playBuffer('click', 0.95, 1.0, 0.05)) return;
    this.playFilteredNoise(0.055, 'bandpass', 1800, 900, 0.45, 2.2);
    this.playImpactTone(280, 140, 0.04, 0.35, 'triangle');
  }

  playTab() {
    if (!this.canPlay('tab', 55)) return;
    if (this.playBuffer('paper', 0.80, 1.38, 0.05, 0.14)) return;
    this.playFilteredNoise(0.08, 'bandpass', 2400, 1300, 0.40, 1.6);
  }

  playPanelToggle(open: boolean) {
    if (!this.canPlay('panel', 75)) return;
    if (this.playBuffer('paper', 0.85, open ? 1.05 : 0.84, 0.04, 0.22)) return;
    if (open) {
      this.playFilteredNoise(0.14, 'bandpass', 900, 2600, 0.45, 1.4);
      this.playImpactTone(150, 88, 0.08, 0.28, 'triangle', 0.02);
    } else {
      this.playFilteredNoise(0.12, 'bandpass', 2200, 750, 0.42, 1.4);
    }
  }

  // ---- Economy & Saving ----
  playCoin() {
    if (!this.canPlay('coin', 95)) return;
    if (this.playBuffer('coins', 1.05, 1.0, 0.04)) return;
    this.playFilteredNoise(0.05, 'highpass', 3600, 2800, 0.32, 1.0);
    this.playImpactTone(2890, 2840, 0.12, 0.26, 'sine');
    this.playImpactTone(3470, 3410, 0.12, 0.24, 'sine', 0.06);
  }

  playSave() {
    if (!this.canPlay('save', 160)) return;
    if (this.playBuffer('save', 1.0, 1.0, 0.02)) return;
    this.playImpactTone(210, 85, 0.11, 0.48, 'triangle');
    this.playFilteredNoise(0.09, 'bandpass', 1400, 650, 0.42, 1.4);
  }

  // ---- Politics & Diplomacy ----
  playGavel() {
    if (!this.canPlay('gavel', 130)) return;
    if (this.playBuffer('gavel', 1.08, 1.0, 0.03)) return;
    this.playImpactTone(260, 85, 0.11, 0.55, 'triangle');
    this.playFilteredNoise(0.07, 'bandpass', 720, 380, 0.48, 2.2);
    this.playImpactTone(275, 92, 0.08, 0.38, 'triangle', 0.14);
  }

  playWaxSeal() {
    if (!this.canPlay('seal', 120)) return;
    if (this.playBuffer('save', 0.92, 0.92, 0.03)) return;
    this.playImpactTone(185, 72, 0.10, 0.48, 'sine');
    this.playFilteredNoise(0.10, 'bandpass', 950, 420, 0.36, 1.3);
  }

  playQuill() {
    if (!this.canPlay('quill', 85)) return;
    if (this.playBuffer('paper', 0.72, 1.45, 0.06, 0.12)) return;
    this.playFilteredNoise(0.09, 'highpass', 2500, 3600, 0.32, 1.5);
  }

  // ---- Construction & Steam ----
  playHammer() {
    if (!this.canPlay('hammer', 95)) return;
    if (this.playBuffer('hammer', 1.05, 1.0, 0.05)) return;
    this.playImpactTone(210, 74, 0.11, 0.52, 'triangle');
    this.playFilteredNoise(0.08, 'bandpass', 1100, 420, 0.46, 1.6);
  }

  playSteamHiss() {
    if (!this.canPlay('steam', 200)) return;
    if (this.playBuffer('steam_whistle', 1.02, 1.0, 0.04)) return;
    this.playFilteredNoise(0.38, 'bandpass', 2800, 1200, 0.48, 1.2);
  }

  playEventNotice() {
    if (!this.canPlay('event', 260)) return;
    if (this.playBuffer('gavel', 0.90, 1.12, 0.02)) return;
    this.playImpactTone(240, 110, 0.09, 0.42, 'triangle');
    this.playFilteredNoise(0.08, 'bandpass', 1600, 820, 0.34, 1.8);
  }

  playTelegraph() {
    if (!this.canPlay('telegraph', 150)) return;
    if (this.playBuffer('click', 0.95, 1.35, 0.03)) return;
    this.playFilteredNoise(0.035, 'bandpass', 2400, 2100, 0.42, 3.0);
  }

  playCameraZoom() {
    if (!this.canPlay('zoom', 130)) return;
    if (this.playBuffer('paper', 0.58, 0.78, 0.04, 0.14)) return;
    this.playFilteredNoise(0.11, 'bandpass', 620, 1400, 0.28, 1.2);
  }

  playCityGate() {
    if (!this.canPlay('gate', 220)) return;
    if (this.playBuffer('hammer', 0.95, 0.72, 0.03)) return;
    this.playImpactTone(115, 48, 0.24, 0.55, 'sawtooth');
    this.playFilteredNoise(0.24, 'lowpass', 580, 180, 0.45, 1.1);
  }

  // ---- Military & War ----
  playCannon() {
    if (!this.canPlay('cannon', 280)) return;
    if (this.playBuffer('cannon', 1.18, 1.0, 0.05)) return;
    this.playImpactTone(125, 32, 0.42, 0.65, 'sine');
    this.playFilteredNoise(0.55, 'lowpass', 950, 110, 0.68, 0.9);
  }

  playMusketVolley() {
    if (!this.canPlay('volley', 280)) return;
    if (this.playBuffer('cannon', 0.85, 1.95, 0.08, 0.28)) return;
    this.playFilteredNoise(0.08, 'highpass', 1400, 600, 0.48, 1.0, 0);
    this.playFilteredNoise(0.09, 'highpass', 1600, 700, 0.44, 1.1, 0.05);
    this.playFilteredNoise(0.11, 'bandpass', 1200, 500, 0.46, 0.9, 0.11);
  }

  playBattleClash() {
    if (!this.canPlay('clash', 220)) return;
    if (this.playBuffer('hammer', 1.0, 1.28, 0.06)) return;
    this.playFilteredNoise(0.12, 'highpass', 2400, 1200, 0.46, 2.0);
    this.playImpactTone(170, 68, 0.12, 0.42, 'triangle', 0.02);
  }

  playMarchDrum() {
    if (!this.canPlay('drum', 200)) return;
    if (this.playBuffer('gavel', 0.95, 0.65, 0.03)) return;
    this.playImpactTone(125, 58, 0.11, 0.55, 'triangle');
    this.playImpactTone(120, 55, 0.09, 0.42, 'triangle', 0.13);
  }

  playBattleOrder() {
    if (!this.canPlay('order', 180)) return;
    this.playMarchDrum();
  }

  playAchievement() {
    if (!this.canPlay('achieve', 350)) return;
    if (this.playBuffer('coins', 1.12, 1.08, 0.02)) return;
    this.playCoin();
  }

  playError() {
    if (!this.canPlay('error', 110)) return;
    if (this.playBuffer('gavel', 0.78, 0.58, 0.02, 0.15)) return;
    this.playImpactTone(145, 78, 0.11, 0.45, 'sawtooth');
  }

  playSpeedChange(speed: number) {
    if (!this.canPlay('speed', 70)) return;
    const rate = 0.85 + Math.min(5, Math.max(1, speed)) * 0.11;
    if (this.playBuffer('click', 0.82, rate, 0.02)) return;
    this.playFilteredNoise(0.038, 'bandpass', 1500 + speed * 250, 900, 0.36, 2.8);
  }

  playPauseToggle(nowPaused: boolean) {
    if (!this.canPlay('pause', 95)) return;
    if (this.playBuffer('click', 0.92, nowPaused ? 0.74 : 1.18, 0.02)) return;
    this.playImpactTone(nowPaused ? 220 : 140, nowPaused ? 120 : 210, 0.075, 0.35, 'triangle');
  }

  playHarborBell() {
    if (!this.canPlay('harbor', 360)) return;
    if (this.playBuffer('coins', 0.95, 0.56, 0.03)) return;
    this.playImpactTone(880, 865, 0.28, 0.36, 'sine');
  }

  playShipHorn() {
    if (!this.canPlay('shiphorn', 550)) return;
    if (this.playBuffer('steam_whistle', 1.12, 0.54, 0.03)) return;
    this.playFilteredNoise(0.55, 'lowpass', 480, 260, 0.58, 1.5);
  }

  // ---- Industry & Building SFX ----
  playHammerBuild() {
    if (!this.canPlay('b_hammer', 150)) return;
    if (this.playBuffer('hammer', 1.12, 1.0, 0.05)) return;
    this.playHammer();
  }

  playPickaxeMine() {
    if (!this.canPlay('b_pick', 150)) return;
    if (this.playBuffer('hammer', 1.0, 1.42, 0.06)) return;
    this.playFilteredNoise(0.07, 'highpass', 2400, 1200, 0.45, 2.2);
  }

  playIronStrike() {
    if (!this.canPlay('b_iron', 150)) return;
    if (this.playBuffer('hammer', 1.08, 1.24, 0.04)) return;
    this.playImpactTone(980, 920, 0.16, 0.38, 'triangle');
  }

  playSulfurBlast() {
    if (!this.canPlay('b_blast', 240)) return;
    if (this.playBuffer('cannon', 0.92, 1.18, 0.05)) return;
    this.playImpactTone(95, 34, 0.3, 0.55, 'sine');
    this.playFilteredNoise(0.32, 'lowpass', 1000, 140, 0.58, 0.9);
  }

  playGoldMine() {
    if (!this.canPlay('b_gold', 160)) return;
    if (this.playBuffer('coins', 1.08, 1.12, 0.04)) return;
    this.playCoin();
  }

  playDrillOil() {
    if (!this.canPlay('b_oil', 180)) return;
    if (this.playBuffer('steam_whistle', 1.0, 0.72, 0.04)) return;
    this.playFilteredNoise(0.28, 'bandpass', 480, 260, 0.45, 2.2);
  }

  playForgeAnvil() {
    if (!this.canPlay('b_forge', 170)) return;
    if (this.playBuffer('hammer', 1.12, 1.15, 0.04)) return;
    this.playImpactTone(1120, 1080, 0.16, 0.36, 'triangle');
  }

  playTimberSaw() {
    if (!this.canPlay('b_saw', 170)) return;
    if (this.playBuffer('paper', 0.95, 0.62, 0.04)) return;
    this.playFilteredNoise(0.18, 'bandpass', 950, 1750, 0.42, 1.8);
  }

  playFarmHarvest() {
    if (!this.canPlay('b_farm', 170)) return;
    if (this.playBuffer('paper', 0.92, 0.85, 0.05)) return;
    this.playFilteredNoise(0.20, 'bandpass', 1600, 820, 0.40, 1.2);
  }

  playTextileLoom() {
    if (!this.canPlay('b_loom', 160)) return;
    if (this.playBuffer('click', 0.92, 1.15, 0.04)) return;
    this.playFilteredNoise(0.06, 'bandpass', 1700, 900, 0.36, 2.2);
  }

  playPaperPress() {
    if (!this.canPlay('b_press', 160)) return;
    if (this.playBuffer('paper', 0.96, 1.05, 0.04)) return;
    this.playFilteredNoise(0.12, 'bandpass', 2200, 1100, 0.42, 1.4);
  }

  playArtilleryFoundry() {
    if (!this.canPlay('b_artillery', 240)) return;
    if (this.playBuffer('cannon', 0.96, 0.92, 0.04)) return;
    this.playCannon();
  }

  playBarracksBoot() {
    if (!this.canPlay('b_boot', 160)) return;
    if (this.playBuffer('gavel', 0.92, 0.72, 0.04)) return;
    this.playImpactTone(115, 50, 0.09, 0.45, 'triangle');
  }

  playClockTick(speed: number) {
    // Strictly rate-limited so high speeds never buzz
    const minCooldown = speed >= 4 ? 750 : speed >= 3 ? 520 : 340;
    if (!this.canPlay('clock', minCooldown)) return;
    if (this.playBuffer('click', 0.42, 1.55, 0.02, 0.05)) return;
    this.playFilteredNoise(0.022, 'bandpass', 2600, 1800, 0.18, 3.5);
  }

  // ---- Action Aliases ----
  playPaperFlip() {
    if (!this.canPlay('pflip', 75)) return;
    if (this.playBuffer('paper', 0.95, 1.0, 0.05)) return;
    this.playFilteredNoise(0.12, 'bandpass', 2200, 1100, 0.42, 1.3);
  }

  playTaxCoin() {
    this.playCoin();
  }

  playDecreeStamp() {
    if (!this.canPlay('decree', 120)) return;
    if (this.playBuffer('save', 1.05, 0.96, 0.03)) return;
    this.playWaxSeal();
  }

  playLawPassed() {
    if (!this.canPlay('lawpass', 260)) return;
    if (this.playBuffer('gavel', 1.15, 0.98, 0.02)) return;
    this.playGavel();
  }

  playTreatySeal() {
    this.playWaxSeal();
  }

  playDiplomaticFanfare() {
    this.playEventNotice();
  }

  playWarHorn() {
    if (!this.canPlay('warhorn', 360)) return;
    if (this.playBuffer('cannon', 1.12, 0.88, 0.03)) return;
    this.playCannon();
  }

  playTechChime() {
    if (!this.canPlay('techchime', 260)) return;
    if (this.playBuffer('steam_whistle', 0.96, 1.24, 0.02)) return;
    this.playSteamHiss();
  }

  playBuildingSound(typeId: string) {
    switch (typeId) {
      case 'coal_mine':
      case 'lead_mine':
        this.playPickaxeMine();
        break;
      case 'iron_mine':
        this.playIronStrike();
        break;
      case 'sulfur_mine':
        this.playSulfurBlast();
        break;
      case 'gold_mine':
        this.playGoldMine();
        break;
      case 'oil_rig':
        this.playDrillOil();
        break;
      case 'steel_mill':
      case 'tooling_workshop':
      case 'motor_industry':
        this.playForgeAnvil();
        break;
      case 'logging_camp':
      case 'furniture_mill':
        this.playTimberSaw();
        break;
      case 'farm':
        this.playFarmHarvest();
        break;
      case 'textile_mill':
        this.playTextileLoom();
        break;
      case 'paper_mill':
      case 'gov_admin':
      case 'university':
        this.playPaperPress();
        break;
      case 'arms_industry':
        this.playArtilleryFoundry();
        break;
      case 'barracks':
        this.playBarracksBoot();
        break;
      case 'port':
        this.playHarborBell();
        break;
      case 'railway':
        this.playTrainWhistle();
        break;
      default:
        this.playHammerBuild();
        break;
    }
  }

  // ---- City Diorama Environmental SFX (short bursts, NO music) ----
  playTrainWhistle() {
    if (!this.canPlay('train', 480)) return;
    if (this.playBuffer('steam_whistle', 1.15, 0.96, 0.03)) return;
    this.playFilteredNoise(0.45, 'bandpass', 1800, 900, 0.52, 1.3);
  }

  playArtilleryBoom() {
    this.playCannon();
  }

  playVolleyFire() {
    this.playMusketVolley();
  }

  playFireCrackle() {
    if (!this.canPlay('fire', 280)) return;
    if (this.playBuffer('paper', 0.65, 1.5, 0.08, 0.22)) return;
    this.playFilteredNoise(0.2, 'highpass', 2200, 3200, 0.28, 1.0);
  }

  playBugleCall() {
    this.playMarchDrum();
  }

  playClockChime() {
    if (!this.canPlay('chime', 380)) return;
    if (this.playBuffer('click', 0.85, 0.82, 0.02)) return;
    this.playImpactTone(520, 490, 0.16, 0.26, 'sine');
  }

  playUniversityBell() {
    if (!this.canPlay('ubell', 420)) return;
    if (this.playBuffer('gavel', 0.9, 1.08, 0.02)) return;
    this.playImpactTone(720, 700, 0.22, 0.30, 'sine');
  }

  playMarketBustle() {
    if (!this.canPlay('market', 360)) return;
    if (this.playBuffer('crowd', 1.05, 1.0, 0.05)) return;
    this.playFilteredNoise(0.42, 'bandpass', 850, 1450, 0.38, 1.5);
  }

  playCityAmbience(kind: 'port' | 'industry' | 'desert' | 'capital' | 'snow' | 'sakura') {
    if (!this.canPlay(`amb_${kind}`, 900)) return;
    switch (kind) {
      case 'port':
        this.playShipHorn();
        break;
      case 'industry':
        this.playSteamHiss();
        break;
      case 'desert':
        this.playMarketBustle();
        break;
      case 'capital':
        this.playMarketBustle();
        break;
      case 'snow':
      case 'sakura':
        if (!this.playBuffer('paper', 0.50, 0.58, 0.05)) {
          this.playFilteredNoise(0.32, 'bandpass', 620, 1200, 0.24, 1.4);
        }
        break;
    }
  }
}

export const soundFX = new SoundEngine();
