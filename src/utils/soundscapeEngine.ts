import { LilyMood } from '../types';

export interface SoundscapePreset {
  id: LilyMood;
  name: string;
  tagline: string;
  rootFrequencies: number[];
  filterType: BiquadFilterType;
  filterCutoff: number;
  filterQ: number;
  noiseGain: number;
  droneGain: number;
  lfoRate: number;
  lfoDepth: number;
  detuneSpread: number;
}

export const SOUNDSCAPE_PRESETS: Record<LilyMood, SoundscapePreset> = {
  cheerful: {
    id: 'cheerful',
    name: 'Rose Quartz Harmony',
    tagline: 'Warm uplifting major pad with sunlit harmonics',
    rootFrequencies: [220.0, 277.18, 329.63, 440.0], // A3, C#4, E4, A4 (A Major)
    filterType: 'lowpass',
    filterCutoff: 580,
    filterQ: 1.2,
    noiseGain: 0.025,
    droneGain: 0.13,
    lfoRate: 0.14,
    lfoDepth: 60,
    detuneSpread: 4,
  },
  thoughtful: {
    id: 'thoughtful',
    name: 'Deep Theta Reflection',
    tagline: 'Introspective binaural drone for calm focus',
    rootFrequencies: [146.83, 220.0, 293.66, 329.63], // D3, A3, D4, E4 (Dsus2)
    filterType: 'lowpass',
    filterCutoff: 380,
    filterQ: 1.8,
    noiseGain: 0.035,
    droneGain: 0.14,
    lfoRate: 0.08,
    lfoDepth: 45,
    detuneSpread: 3.5, // Binaural theta beat
  },
  empathetic: {
    id: 'empathetic',
    name: 'Gentle Heart Resonance',
    tagline: 'Tender velvety drone tuned for emotional warmth',
    rootFrequencies: [174.61, 261.63, 329.63, 392.0], // F3, C4, E4, G4 (Fmaj7)
    filterType: 'lowpass',
    filterCutoff: 460,
    filterQ: 1.4,
    noiseGain: 0.03,
    droneGain: 0.13,
    lfoRate: 0.1,
    lfoDepth: 55,
    detuneSpread: 5,
  },
  playful: {
    id: 'playful',
    name: 'Golden Shimmer',
    tagline: 'Bubbly, light harmonic ambient sheen',
    rootFrequencies: [196.0, 246.94, 293.66, 392.0], // G3, B3, D4, G4 (G Major)
    filterType: 'bandpass',
    filterCutoff: 650,
    filterQ: 1.0,
    noiseGain: 0.02,
    droneGain: 0.12,
    lfoRate: 0.22,
    lfoDepth: 80,
    detuneSpread: 6,
  },
  curious: {
    id: 'curious',
    name: 'Cosmic Wonder',
    tagline: 'Atmospheric cyan space drone with slow sweeps',
    rootFrequencies: [130.81, 196.0, 293.66, 392.0, 493.88], // C3, G3, D4, G4, B4 (Cmaj9)
    filterType: 'lowpass',
    filterCutoff: 520,
    filterQ: 2.2,
    noiseGain: 0.04,
    droneGain: 0.14,
    lfoRate: 0.06,
    lfoDepth: 90,
    detuneSpread: 7,
  },
};

/**
 * Generates an organic pink noise audio buffer for soft ambient cushion
 */
function createPinkNoiseBuffer(ctx: AudioContext, durationSeconds = 5): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const bufferSize = sampleRate * durationSeconds;
  const buffer = ctx.createBuffer(2, bufferSize, sampleRate);

  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;

    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      // Paul Kellet's filter method for pink noise (-3dB/octave)
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      b6 = white * 0.115926;
      data[i] = (pink * 0.08); // Scale down
    }
  }

  return buffer;
}

export class MoodSoundscapeEngine {
  private ctx: AudioContext | null = null;
  private isRunning = false;
  private currentMood: LilyMood = 'cheerful';
  private targetVolume = 0.14; // Default gentle ambient volume (0-1)
  private isMuted = false;
  private isDucked = false;

  // Audio Nodes
  private masterGain: GainNode | null = null;
  private duckGain: GainNode | null = null;
  private mainFilter: BiquadFilterNode | null = null;
  private noiseGainNode: GainNode | null = null;
  private noiseSource: AudioBufferSourceNode | null = null;
  private droneGainNode: GainNode | null = null;
  private oscillators: { osc: OscillatorNode; gain: GainNode }[] = [];
  private lfo: OscillatorNode | null = null;
  private lfoGain: GainNode | null = null;

  constructor(initialMood: LilyMood = 'cheerful') {
    this.currentMood = initialMood;
  }

  public async start(): Promise<void> {
    if (this.isRunning && this.ctx) {
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      return;
    }

    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContextClass) return;

      this.ctx = new AudioContextClass();
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }

      this.setupGraph();
      this.isRunning = true;
      this.applyPreset(this.currentMood, true);
    } catch (err) {
      console.warn('Could not initialize MoodSoundscapeEngine:', err);
    }
  }

  private setupGraph(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    // Master Gain (controls user volume & mute)
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.targetVolume, now);

    // Ducking Gain (automatically softens soundscape when speaking)
    this.duckGain = this.ctx.createGain();
    this.duckGain.gain.setValueAtTime(1.0, now);

    // Dynamic Filter
    this.mainFilter = this.ctx.createBiquadFilter();
    this.mainFilter.type = 'lowpass';
    this.mainFilter.frequency.setValueAtTime(450, now);
    this.mainFilter.Q.setValueAtTime(1.2, now);

    // LFO for filter "breathing"
    this.lfo = this.ctx.createOscillator();
    this.lfo.type = 'sine';
    this.lfo.frequency.setValueAtTime(0.1, now);

    this.lfoGain = this.ctx.createGain();
    this.lfoGain.gain.setValueAtTime(50, now);

    this.lfo.connect(this.lfoGain);
    this.lfoGain.connect(this.mainFilter.frequency);
    this.lfo.start();

    // Noise Generator (Soft ambient texture bed)
    const noiseBuffer = createPinkNoiseBuffer(this.ctx, 6);
    this.noiseSource = this.ctx.createBufferSource();
    this.noiseSource.buffer = noiseBuffer;
    this.noiseSource.loop = true;

    this.noiseGainNode = this.ctx.createGain();
    this.noiseGainNode.gain.setValueAtTime(0.025, now);

    this.noiseSource.connect(this.noiseGainNode);
    this.noiseGainNode.connect(this.mainFilter);
    this.noiseSource.start();

    // Drone Oscillators Group
    this.droneGainNode = this.ctx.createGain();
    this.droneGainNode.gain.setValueAtTime(0.12, now);

    // Create 5 polyphonic drone voices (sine / soft triangle)
    this.oscillators = [];
    const waveforms: OscillatorType[] = ['sine', 'triangle', 'sine', 'sine', 'triangle'];

    for (let i = 0; i < 5; i++) {
      const osc = this.ctx.createOscillator();
      const voiceGain = this.ctx.createGain();

      osc.type = waveforms[i % waveforms.length];
      osc.frequency.setValueAtTime(220, now);
      voiceGain.gain.setValueAtTime(0.2, now);

      osc.connect(voiceGain);
      voiceGain.connect(this.droneGainNode);
      osc.start();

      this.oscillators.push({ osc, gain: voiceGain });
    }

    this.droneGainNode.connect(this.mainFilter);

    // Final routing: Filter -> Duck -> Master -> AudioContext Destination
    this.mainFilter.connect(this.duckGain);
    this.duckGain.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);
  }

  public setMood(mood: LilyMood): void {
    this.currentMood = mood;
    if (this.isRunning && this.ctx) {
      this.applyPreset(mood, false);
    }
  }

  private applyPreset(mood: LilyMood, immediate = false): void {
    if (!this.ctx || !this.mainFilter || !this.lfo || !this.lfoGain) return;

    const preset = SOUNDSCAPE_PRESETS[mood] || SOUNDSCAPE_PRESETS.cheerful;
    const now = this.ctx.currentTime;
    const rampTime = immediate ? 0.05 : 1.6;

    // Filter transition
    this.mainFilter.type = preset.filterType;
    this.mainFilter.frequency.setTargetAtTime(preset.filterCutoff, now, rampTime * 0.4);
    this.mainFilter.Q.setTargetAtTime(preset.filterQ, now, rampTime * 0.4);

    // LFO modulation transition
    this.lfo.frequency.setTargetAtTime(preset.lfoRate, now, rampTime * 0.5);
    this.lfoGain.gain.setTargetAtTime(preset.lfoDepth, now, rampTime * 0.5);

    // Texture noise level
    if (this.noiseGainNode) {
      this.noiseGainNode.gain.setTargetAtTime(preset.noiseGain, now, rampTime * 0.3);
    }

    // Drone oscillators chord tuning & detuning
    if (this.droneGainNode) {
      this.droneGainNode.gain.setTargetAtTime(preset.droneGain, now, rampTime * 0.3);
    }

    this.oscillators.forEach((voice, index) => {
      const targetFreq = preset.rootFrequencies[index % preset.rootFrequencies.length] || 220;
      const detuneCents = (index - 2) * preset.detuneSpread;

      voice.osc.frequency.setTargetAtTime(targetFreq, now, rampTime * 0.5);
      voice.osc.detune.setTargetAtTime(detuneCents, now, rampTime * 0.5);

      // Balance upper harmonics to be softer than the root drone
      const voiceVol = index === 0 ? 0.28 : index === 1 ? 0.22 : 0.16;
      voice.gain.gain.setTargetAtTime(voiceVol, now, rampTime * 0.3);
    });
  }

  /**
   * Duck soundscape volume slightly while speaking so voices remain 100% crisp
   */
  public duck(shouldDuck: boolean): void {
    if (!this.ctx || !this.duckGain) return;
    this.isDucked = shouldDuck;
    const now = this.ctx.currentTime;

    // When ducked, drop to 30% of normal level quickly (0.2s), restore softly (0.7s)
    const target = shouldDuck ? 0.32 : 1.0;
    const timeConstant = shouldDuck ? 0.18 : 0.65;
    this.duckGain.gain.setTargetAtTime(target, now, timeConstant);
  }

  public setVolume(volume: number): void {
    this.targetVolume = Math.max(0, Math.min(0.6, volume));
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    if (!this.isMuted) {
      this.masterGain.gain.setTargetAtTime(this.targetVolume, now, 0.15);
    }
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const target = muted ? 0 : this.targetVolume;
    this.masterGain.gain.setTargetAtTime(target, now, 0.15);
  }

  public getVolume(): number {
    return this.targetVolume;
  }

  public getIsMuted(): boolean {
    return this.isMuted;
  }

  public getCurrentMood(): LilyMood {
    return this.currentMood;
  }

  public async resume(): Promise<void> {
    if (this.ctx && this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
  }

  public stop(): void {
    if (!this.isRunning) return;
    this.isRunning = false;

    try {
      this.oscillators.forEach((v) => {
        try {
          v.osc.stop();
          v.osc.disconnect();
        } catch (e) {}
      });
      this.oscillators = [];

      if (this.noiseSource) {
        try {
          this.noiseSource.stop();
          this.noiseSource.disconnect();
        } catch (e) {}
        this.noiseSource = null;
      }

      if (this.lfo) {
        try {
          this.lfo.stop();
          this.lfo.disconnect();
        } catch (e) {}
        this.lfo = null;
      }

      if (this.ctx && this.ctx.state !== 'closed') {
        this.ctx.close();
      }
      this.ctx = null;
    } catch (err) {
      console.warn('Error stopping soundscape engine:', err);
    }
  }
}
