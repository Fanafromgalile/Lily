export type MusicEnginePreset =
  | 'lofi'
  | 'synthwave'
  | 'piano'
  | 'cyberpunk'
  | 'kalimba'
  | 'celtic'
  | 'ambient';

export interface MusicTrackConfig {
  id: string;
  title: string;
  subtitle: string;
  preset: MusicEnginePreset;
  bpm: number;
  key: string;
  chords: number[][];
  bassNotes: number[];
  melodyScale: number[];
  instruments: string[];
  accentColor: string;
  hasDrumsDefault: boolean;
  ambienceType: 'rain' | 'vinyl' | 'wind' | 'none';
}

export interface LayerMixState {
  drums: boolean;
  bass: boolean;
  chords: boolean;
  melody: boolean;
  ambience: boolean;
}

export const BUILT_IN_TRACKS: MusicTrackConfig[] = [
  {
    id: 'track-lofi',
    title: 'Midnight Rain & Rhodes',
    subtitle: 'Warm Jazz 7th EP Chords • Boom-Bap Kit • Rain',
    preset: 'lofi',
    bpm: 78,
    key: 'F Major 7',
    chords: [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [146.83, 174.61, 220.0, 261.63], // Dm7
      [130.81, 164.81, 196.0, 246.94], // Cmaj7
    ],
    bassNotes: [87.31, 82.41, 73.42, 65.41],
    melodyScale: [349.23, 392.0, 440.0, 523.25, 587.33, 659.25],
    instruments: ['Warm Rhodes EP', 'Brush Boom-Bap', 'Tape Sub Bass', 'Night Rain'],
    accentColor: '#fb923c',
    hasDrumsDefault: true,
    ambienceType: 'rain',
  },
  {
    id: 'track-piano',
    title: 'Glass Horizon',
    subtitle: 'Expressive Acoustic Felt Piano Arpeggios',
    preset: 'piano',
    bpm: 66,
    key: 'C Major / Am',
    chords: [
      [220.0, 261.63, 329.63, 392.0],  // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [130.81, 164.81, 196.0, 246.94], // Cmaj7
      [196.0, 246.94, 293.66, 392.0],  // G6
    ],
    bassNotes: [110.0, 87.31, 65.41, 98.0],
    melodyScale: [440.0, 493.88, 523.25, 587.33, 659.25, 783.99, 880.0],
    instruments: ['Acoustic Felt Piano', 'Soft Hammer Strings', 'Warm Pedals'],
    accentColor: '#a78bfa',
    hasDrumsDefault: false,
    ambienceType: 'vinyl',
  },
  {
    id: 'track-kalimba',
    title: 'Savanna Dawn',
    subtitle: 'Wooden Kalimba & Marimba • Acoustic Shakers',
    preset: 'kalimba',
    bpm: 96,
    key: 'G Major Pentatonic',
    chords: [
      [196.0, 246.94, 293.66, 392.0],  // G
      [164.81, 196.0, 246.94, 329.63], // Em
      [130.81, 164.81, 196.0, 293.66], // Cadd9
      [146.83, 220.0, 293.66, 369.99], // D
    ],
    bassNotes: [98.0, 82.41, 65.41, 73.42],
    melodyScale: [392.0, 440.0, 493.88, 587.33, 659.25, 783.99],
    instruments: ['Wooden Kalimba', 'Marimba Chords', 'Bamboo Shakers', 'Warm Log Drum'],
    accentColor: '#34d399',
    hasDrumsDefault: true,
    ambienceType: 'wind',
  },
  {
    id: 'track-celtic',
    title: 'Misty Highlands',
    subtitle: 'Plucked Concert Harp • Breathy Flute • Cello Drone',
    preset: 'celtic',
    bpm: 88,
    key: 'D Dorian',
    chords: [
      [146.83, 220.0, 261.63, 329.63], // Dm9
      [196.0, 246.94, 293.66, 349.23], // G7
      [174.61, 220.0, 261.63, 349.23], // F6
      [130.81, 196.0, 246.94, 293.66], // Cmaj7
    ],
    bassNotes: [73.42, 98.0, 87.31, 65.41],
    melodyScale: [293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25, 587.33],
    instruments: ['Concert Harp', 'Wooden Flute', 'Low Cello Drone', 'Soft Frame Drum'],
    accentColor: '#38bdf8',
    hasDrumsDefault: true,
    ambienceType: 'wind',
  },
  {
    id: 'track-synthwave',
    title: 'Neon Drive 1984',
    subtitle: 'Driving 80s Arp Bass • Gated Snare • Retro Lead',
    preset: 'synthwave',
    bpm: 106,
    key: 'A Minor',
    chords: [
      [220.0, 261.63, 329.63], // Am
      [174.61, 220.0, 261.63], // F
      [130.81, 164.81, 196.0], // C
      [196.0, 246.94, 293.66], // G
    ],
    bassNotes: [110.0, 87.31, 65.41, 98.0],
    melodyScale: [440.0, 493.88, 523.25, 587.33, 659.25, 783.99],
    instruments: ['Sawtooth Arp Bass', 'Analog Brass Pad', 'Gated Reverb Snare', '80s Lead'],
    accentColor: '#ff4d94',
    hasDrumsDefault: true,
    ambienceType: 'none',
  },
  {
    id: 'track-cyberpunk',
    title: 'Neon Sector 7',
    subtitle: 'Phrygian Sub Groove • Industrial Hats • FM Plucks',
    preset: 'cyberpunk',
    bpm: 118,
    key: 'E Phrygian',
    chords: [
      [164.81, 246.94, 329.63], // E5
      [174.61, 261.63, 349.23], // F5
      [196.0, 293.66, 392.0],  // G5
      [146.83, 220.0, 293.66], // D5
    ],
    bassNotes: [82.41, 87.31, 98.0, 73.42],
    melodyScale: [329.63, 349.23, 392.0, 440.0, 493.88, 523.25, 659.25],
    instruments: ['808 Sub Bass', 'FM Metallic Pluck', 'Crisp Trap Hats', 'Acid Texture'],
    accentColor: '#06b6d4',
    hasDrumsDefault: true,
    ambienceType: 'rain',
  },
];

function createNoiseBuffer(ctx: BaseAudioContext, seconds = 3): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const len = Math.floor(sampleRate * seconds);
  const buffer = ctx.createBuffer(1, len, sampleRate);
  const data = buffer.getChannelData(0);
  let lastOut = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    // Soft brown/pinkish noise tail
    lastOut = (lastOut + 0.04 * white) / 1.04;
    data[i] = lastOut * 2.2 + white * 0.12;
  }
  return buffer;
}

// Deterministic melodic step motif so songs feel composed, not random noise
const MELODY_MOTIF_STEPS: Record<MusicEnginePreset, number[]> = {
  lofi: [0, -1, 2, -1, 4, 3, -1, 1, 2, -1, 5, -1, 4, 2, 1, -1],
  piano: [0, 2, 4, 5, 4, 2, 1, -1, 2, 4, 5, 6, 4, 2, 0, -1],
  kalimba: [0, 2, 4, 2, 5, -1, 3, 2, 0, 1, 3, 4, 2, 1, 0, -1],
  celtic: [0, 1, 3, 4, 5, 4, 3, 1, 2, -1, 4, 5, 6, 4, 2, 0],
  synthwave: [0, -1, 4, 2, 3, -1, 5, 4, 2, -1, 4, 3, 1, 2, 4, -1],
  cyberpunk: [0, 0, -1, 1, 3, -1, 2, 1, 0, -1, 4, 3, 1, -1, 2, 0],
  ambient: [0, -1, -1, 2, -1, -1, 4, -1, -1, 3, -1, -1, 1, -1, 5, -1],
};

function scheduleStepOnContext(
  ctx: BaseAudioContext,
  destination: AudioNode,
  noiseBuffer: AudioBuffer,
  track: MusicTrackConfig,
  layers: LayerMixState,
  stepIndex: number,
  when: number,
  stepSec: number
) {
  const chordIndex = Math.floor(stepIndex / 8) % track.chords.length;
  const chord = track.chords[chordIndex] || track.chords[0];
  const bassFreq = track.bassNotes[chordIndex % track.bassNotes.length] || 82.41;
  const stepInBar = stepIndex % 16;
  const stepInHalf = stepIndex % 8;

  // 1. DRUMS & PERCUSSION
  if (layers.drums) {
    const kickHits =
      track.preset === 'synthwave'
        ? stepInBar % 4 === 0
        : track.preset === 'cyberpunk'
        ? stepInBar === 0 || stepInBar === 3 || stepInBar === 8 || stepInBar === 11
        : track.preset === 'kalimba'
        ? stepInBar === 0 || stepInBar === 6 || stepInBar === 10
        : track.preset === 'celtic'
        ? stepInBar === 0 || stepInBar === 6 || stepInBar === 8 || stepInBar === 12
        : stepInBar === 0 || stepInBar === 7 || stepInBar === 10; // lo-fi boom bap

    if (kickHits) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const startFreq = track.preset === 'cyberpunk' ? 140 : track.preset === 'kalimba' ? 95 : 115;
      osc.frequency.setValueAtTime(startFreq, when);
      osc.frequency.exponentialRampToValueAtTime(38, when + 0.14);

      const peak = track.preset === 'celtic' ? 0.22 : 0.38;
      g.gain.setValueAtTime(0.001, when);
      g.gain.linearRampToValueAtTime(peak, when + 0.006);
      g.gain.exponentialRampToValueAtTime(0.001, when + 0.24);
      osc.connect(g);
      g.connect(destination);
      osc.start(when);
      osc.stop(when + 0.26);
    }

    // Snare / Clap on backbeats (4 & 12)
    if (
      (track.preset === 'lofi' ||
        track.preset === 'synthwave' ||
        track.preset === 'cyberpunk') &&
      (stepInBar === 4 || stepInBar === 12)
    ) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(track.preset === 'lofi' ? 1400 : 2200, when);
      filter.Q.setValueAtTime(0.9, when);

      const g = ctx.createGain();
      const tail = track.preset === 'synthwave' ? 0.26 : 0.15;
      g.gain.setValueAtTime(track.preset === 'lofi' ? 0.14 : 0.22, when);
      g.gain.exponentialRampToValueAtTime(0.001, when + tail);
      src.connect(filter);
      filter.connect(g);
      g.connect(destination);
      src.start(when, Math.random() * 1.2, tail + 0.02);
    }

    // Hi-hats / Shakers
    const hatHit =
      track.preset === 'cyberpunk'
        ? true
        : track.preset === 'kalimba' || track.preset === 'lofi'
        ? stepInBar % 2 === 0
        : track.preset === 'synthwave'
        ? stepInBar % 2 === 1
        : false;

    if (hatHit) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(track.preset === 'kalimba' ? 4200 : 6800, when);

      const g = ctx.createGain();
      const accent = stepInBar % 4 === 2 ? 0.075 : 0.04;
      g.gain.setValueAtTime(accent, when);
      g.gain.exponentialRampToValueAtTime(0.001, when + (track.preset === 'kalimba' ? 0.07 : 0.045));
      src.connect(hp);
      hp.connect(g);
      g.connect(destination);
      src.start(when, Math.random() * 1.5, 0.08);
    }
  }

  // 2. BASSLINE
  if (layers.bass) {
    const playBass =
      track.preset === 'synthwave' || track.preset === 'cyberpunk'
        ? stepInBar % 2 === 0
        : stepInHalf === 0 || (track.preset === 'lofi' && stepInHalf === 5);

    if (playBass) {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type =
        track.preset === 'synthwave' || track.preset === 'cyberpunk' ? 'sawtooth' : 'triangle';
      const octaveShift = track.preset === 'synthwave' && stepInBar % 4 === 2 ? 2 : 1;
      osc.frequency.setValueAtTime(bassFreq * octaveShift, when);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(
        track.preset === 'cyberpunk' ? 420 : track.preset === 'synthwave' ? 620 : 280,
        when
      );

      const dur = stepInBar % 2 === 0 && (track.preset === 'synthwave' || track.preset === 'cyberpunk') ? stepSec * 1.4 : stepSec * 4.5;
      g.gain.setValueAtTime(0.001, when);
      g.gain.linearRampToValueAtTime(0.24, when + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, when + dur);

      osc.connect(filter);
      filter.connect(g);
      g.connect(destination);
      osc.start(when);
      osc.stop(when + dur + 0.02);
    }
  }

  // 3. CHORDS & HARMONIC INSTRUMENTS (Rhodes, Felt Piano, Harp, Analog Pad)
  if (layers.chords) {
    if (track.preset === 'piano' || track.preset === 'celtic') {
      // Flowing broken arpeggio across the chord notes on every 2nd step
      if (stepInBar % 2 === 0) {
        const noteFreq = chord[(stepInBar / 2) % chord.length];
        playInstrumentNote(ctx, destination, track.preset, noteFreq, when, stepSec * 4.5, 0.14);
      }
      // Subtle low cello drone on bar start for celtic
      if (track.preset === 'celtic' && stepInBar === 0) {
        const drone = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const dg = ctx.createGain();
        drone.type = 'sawtooth';
        drone.frequency.setValueAtTime(bassFreq * 2, when);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(340, when);
        dg.gain.setValueAtTime(0.001, when);
        dg.gain.linearRampToValueAtTime(0.075, when + 0.4);
        dg.gain.exponentialRampToValueAtTime(0.001, when + stepSec * 15.5);
        drone.connect(lp);
        lp.connect(dg);
        dg.connect(destination);
        drone.start(when);
        drone.stop(when + stepSec * 16);
      }
    } else if (stepInHalf === 0) {
      // Sustained block chords (Rhodes, Marimba, Retro Brass Pad)
      const dur = track.preset === 'kalimba' ? stepSec * 3.5 : stepSec * 7.2;
      chord.forEach((f, idx) => {
        playInstrumentNote(
          ctx,
          destination,
          track.preset,
          f,
          when + idx * 0.018,
          dur,
          0.085
        );
      });
    }
  }

  // 4. MELODY LEAD
  if (layers.melody) {
    const motif = MELODY_MOTIF_STEPS[track.preset] || MELODY_MOTIF_STEPS.lofi;
    const scaleIdx = motif[stepInBar % motif.length];
    if (scaleIdx >= 0) {
      const noteFreq = track.melodyScale[scaleIdx % track.melodyScale.length] || 440;
      const dur =
        track.preset === 'celtic' || track.preset === 'lofi'
          ? stepSec * 2.8
          : track.preset === 'kalimba'
          ? stepSec * 1.9
          : stepSec * 2.2;
      playLeadVoice(ctx, destination, track.preset, noteFreq, when, dur);
    }
  }
}

function playInstrumentNote(
  ctx: BaseAudioContext,
  destination: AudioNode,
  preset: MusicEnginePreset,
  freq: number,
  when: number,
  dur: number,
  gainAmount: number
) {
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const g = ctx.createGain();

  if (preset === 'lofi') {
    // Rhodes warm tine + bell harmonic
    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, when);
    osc2.frequency.setValueAtTime(freq * 2, when);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, when);
  } else if (preset === 'piano') {
    // Felt acoustic hammer overtone
    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, when);
    osc2.frequency.setValueAtTime(freq * 2, when);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, when);
    filter.frequency.exponentialRampToValueAtTime(520, when + dur);
  } else if (preset === 'kalimba') {
    // Hollow wooden resonant marimba/kalimba
    osc1.type = 'sine';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, when);
    osc2.frequency.setValueAtTime(freq * 3.98, when);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, when);
  } else if (preset === 'celtic') {
    // Plucked harp string
    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, when);
    osc2.frequency.setValueAtTime(freq * 2, when);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, when);
    filter.frequency.exponentialRampToValueAtTime(650, when + dur);
  } else {
    // Analog synth pad / cyberpunk pad
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, when);
    osc2.frequency.setValueAtTime(freq, when);
    osc1.detune.setValueAtTime(-7, when);
    osc2.detune.setValueAtTime(7, when);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(preset === 'synthwave' ? 1450 : 950, when);
  }

  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(preset === 'kalimba' ? 0.18 : 0.35, when);

  const attack = preset === 'synthwave' || preset === 'ambient' ? 0.08 : 0.012;
  g.gain.setValueAtTime(0.001, when);
  g.gain.linearRampToValueAtTime(gainAmount, when + attack);
  g.gain.exponentialRampToValueAtTime(0.001, when + dur);

  osc1.connect(filter);
  osc2.connect(g2);
  g2.connect(filter);
  filter.connect(g);
  g.connect(destination);

  osc1.start(when);
  osc2.start(when);
  osc1.stop(when + dur + 0.03);
  osc2.stop(when + dur + 0.03);
}

function playLeadVoice(
  ctx: BaseAudioContext,
  destination: AudioNode,
  preset: MusicEnginePreset,
  freq: number,
  when: number,
  dur: number
) {
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const g = ctx.createGain();

  if (preset === 'celtic') {
    // Flute tone with gentle LFO vibrato
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, when);
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(5.2, when);
    lfoGain.gain.setValueAtTime(5, when);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    lfo.start(when);
    lfo.stop(when + dur + 0.03);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1900, when);
  } else if (preset === 'kalimba') {
    // Crisp high kalimba tine pluck
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, when);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3200, when);
  } else if (preset === 'cyberpunk') {
    // FM-style sharp pluck
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, when);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2600, when);
    filter.frequency.exponentialRampToValueAtTime(360, when + dur);
  } else if (preset === 'synthwave') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, when);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, when);
  } else {
    // Piano / Rhodes gentle melody bell
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, when);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1700, when);
  }

  g.gain.setValueAtTime(0.001, when);
  g.gain.linearRampToValueAtTime(preset === 'celtic' ? 0.13 : 0.11, when + (preset === 'celtic' ? 0.06 : 0.01));
  g.gain.exponentialRampToValueAtTime(0.001, when + dur);

  osc.connect(filter);
  filter.connect(g);
  g.connect(destination);
  osc.start(when);
  osc.stop(when + dur + 0.04);
}

export class LiveMusicPlayer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private ambienceSource: AudioBufferSourceNode | null = null;
  private ambienceGain: GainNode | null = null;

  private isPlaying = false;
  private timerId: number | null = null;
  private stepIndex = 0;
  private nextNoteTime = 0;
  private volume = 0.72;

  private currentTrack: MusicTrackConfig = BUILT_IN_TRACKS[0];
  private layers: LayerMixState = {
    drums: true,
    bass: true,
    chords: true,
    melody: true,
    ambience: true,
  };

  public start(track: MusicTrackConfig, layers: LayerMixState, volume = 0.72) {
    this.currentTrack = track;
    this.layers = { ...layers };
    this.volume = volume;

    if (!this.ctx || this.ctx.state === 'closed') {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;

      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
      this.noiseBuffer = createNoiseBuffer(this.ctx, 4);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    this.setupAmbience();

    if (!this.isPlaying) {
      this.isPlaying = true;
      this.stepIndex = 0;
      this.nextNoteTime = this.ctx.currentTime + 0.04;
      this.scheduler();
    }
  }

  private setupAmbience() {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    if (this.ambienceSource) {
      try {
        this.ambienceSource.stop();
      } catch {}
      this.ambienceSource.disconnect();
      this.ambienceSource = null;
    }

    if (!this.layers.ambience || this.currentTrack.ambienceType === 'none') return;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = this.currentTrack.ambienceType === 'rain' ? 'bandpass' : 'lowpass';
    filter.frequency.setValueAtTime(
      this.currentTrack.ambienceType === 'rain' ? 1400 : this.currentTrack.ambienceType === 'wind' ? 620 : 900,
      this.ctx.currentTime
    );

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(
      this.currentTrack.ambienceType === 'rain' ? 0.065 : 0.035,
      this.ctx.currentTime
    );

    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start();
    this.ambienceSource = src;
    this.ambienceGain = g;
  }

  public updateTrack(track: MusicTrackConfig, layers?: LayerMixState) {
    this.currentTrack = track;
    if (layers) {
      this.layers = { ...layers };
    }
    if (this.isPlaying) {
      this.setupAmbience();
    }
  }

  public updateLayers(layers: LayerMixState) {
    const ambChanged = this.layers.ambience !== layers.ambience;
    this.layers = { ...layers };
    if (this.isPlaying && ambChanged) {
      this.setupAmbience();
    }
  }

  public setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
  }

  private scheduler = () => {
    if (!this.isPlaying || !this.ctx || !this.masterGain || !this.noiseBuffer) return;

    const lookAheadSec = 0.14;
    const stepSec = 60 / this.currentTrack.bpm / 4; // 16th note steps

    while (this.nextNoteTime < this.ctx.currentTime + lookAheadSec) {
      scheduleStepOnContext(
        this.ctx,
        this.masterGain,
        this.noiseBuffer,
        this.currentTrack,
        this.layers,
        this.stepIndex,
        this.nextNoteTime,
        stepSec
      );
      this.nextNoteTime += stepSec;
      this.stepIndex++;
    }

    this.timerId = window.setTimeout(this.scheduler, 35);
  };

  public getFrequencyData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser || !this.isPlaying) return false;
    this.analyser.getByteFrequencyData(target);
    return true;
  }

  public stop() {
    this.isPlaying = false;
    if (this.timerId !== null) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
    if (this.ambienceSource) {
      try {
        this.ambienceSource.stop();
      } catch {}
      this.ambienceSource = null;
    }
    if (this.ctx && this.ctx.state !== 'closed') {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this.analyser = null;
  }
}

function encodeWavFromBuffer(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const numSamples = buffer.length;
  const dataBytes = numSamples * numChannels * 2;
  const wav = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(wav);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeStr(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataBytes, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([wav], { type: 'audio/wav' });
}

export async function exportTrackToWav(
  track: MusicTrackConfig,
  layers: LayerMixState,
  durationSeconds = 12
): Promise<Blob> {
  const sampleRate = 44100;
  const offline = new OfflineAudioContext(1, sampleRate * durationSeconds, sampleRate);
  const master = offline.createGain();
  master.gain.setValueAtTime(0.8, 0);
  master.connect(offline.destination);

  const noise = createNoiseBuffer(offline, 3);
  const stepSec = 60 / track.bpm / 4;
  const totalSteps = Math.floor((durationSeconds - 0.5) / stepSec);

  for (let s = 0; s < totalSteps; s++) {
    scheduleStepOnContext(offline, master, noise, track, layers, s, s * stepSec, stepSec);
  }

  const rendered = await offline.startRendering();
  return encodeWavFromBuffer(rendered);
}
