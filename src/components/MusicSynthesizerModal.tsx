import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Music,
  Play,
  Square,
  Sparkles,
  Volume2,
  RefreshCw,
  Download,
  Send,
  Disc3,
  Sliders,
  AudioLines,
  Minus,
  Plus,
  Shuffle,
  Copy,
  Check,
} from 'lucide-react';
import {
  BUILT_IN_TRACKS,
  LiveMusicPlayer,
  MusicTrackConfig,
  LayerMixState,
  exportTrackToWav,
} from '../utils/musicEngine';

interface MusicSynthesizerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSendToChat?: (text: string) => void;
  triggerHaptic?: (pattern?: number | number[]) => void;
  initialCue?: string;
}

const MOODS = ['cheerful', 'thoughtful', 'empathetic', 'playful', 'curious'];
const GENRES = [
  'lo-fi chill',
  'acoustic piano',
  'afro-kalimba',
  'celtic harp & flute',
  'synthwave',
  'cyberpunk bass',
];

function renderMusicMarkdown(text: string) {
  return text.split('\n').map((line, i) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={i} className="h-1" />;
    if (trimmed.startsWith('### ') || trimmed.startsWith('## ')) {
      return (
        <h4 key={i} className="font-syne font-bold text-xs text-cyan-300 uppercase mt-2 first:mt-0 mb-1">
          {trimmed.replace(/^#{2,3}\s+/, '').replace(/\*\*/g, '')}
        </h4>
      );
    }
    const parts = line.split(/(\*\*[^*]+\*\*)/g).map((seg, idx) =>
      seg.startsWith('**') && seg.endsWith('**') ? (
        <strong key={idx} className="text-white font-semibold">
          {seg.slice(2, -2)}
        </strong>
      ) : (
        <React.Fragment key={idx}>{seg}</React.Fragment>
      )
    );
    return (
      <p key={i} className="text-xs text-[rgba(240,240,250,0.85)] leading-relaxed my-0.5">
        {parts}
      </p>
    );
  });
}

export const MusicSynthesizerModal: React.FC<MusicSynthesizerModalProps> = ({
  isOpen,
  onClose,
  onSendToChat,
  triggerHaptic,
  initialCue,
}) => {
  const [tracks, setTracks] = useState<MusicTrackConfig[]>(BUILT_IN_TRACKS);
  const [activeTrackId, setActiveTrackId] = useState<string>(BUILT_IN_TRACKS[0].id);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.72);
  const [layers, setLayers] = useState<LayerMixState>({
    drums: true,
    bass: true,
    chords: true,
    melody: true,
    ambience: true,
  });

  // AI Composer state
  const [selectedMood, setSelectedMood] = useState('cheerful');
  const [selectedGenre, setSelectedGenre] = useState('lo-fi chill');
  const [customPrompt, setCustomPrompt] = useState('');
  const [isComposing, setIsComposing] = useState(false);
  const [isExportingWav, setIsExportingWav] = useState(false);
  const [compositionText, setCompositionText] = useState<string | null>(null);
  const [grooveFeel, setGrooveFeel] = useState<'chill' | 'tight' | 'dreamy'>('chill');
  const [copiedChords, setCopiedChords] = useState(false);

  const playerRef = useRef<LiveMusicPlayer | null>(null);
  const visualizerCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const activeTrack = tracks.find((t) => t.id === activeTrackId) || tracks[0];

  useEffect(() => {
    if (initialCue) {
      setCustomPrompt(initialCue);
    }
  }, [initialCue]);

  // Clean shutdown when modal unmounts/closes
  useEffect(() => {
    if (!isOpen) {
      playerRef.current?.stop();
      setIsPlaying(false);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    }
    return () => {
      if (!isOpen) return;
      playerRef.current?.stop();
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isOpen]);

  // Real-time spectrum visualizer loop
  useEffect(() => {
    const canvas = visualizerCanvasRef.current;
    if (!isOpen || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const freqData = new Uint8Array(64);

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      ctx.fillStyle = '#09090d';
      ctx.fillRect(0, 0, w, h);

      const hasAudio = isPlaying && playerRef.current?.getFrequencyData(freqData);
      const bars = 32;
      const barWidth = (w - 24) / bars;

      for (let i = 0; i < bars; i++) {
        const val = hasAudio ? freqData[i] / 255 : 0.08 + Math.sin(Date.now() * 0.002 + i * 0.3) * 0.04;
        const barH = Math.max(4, val * (h - 14));
        const x = 12 + i * barWidth;
        const y = h - barH - 6;

        ctx.fillStyle = activeTrack.accentColor || '#ff4d94';
        ctx.globalAlpha = hasAudio ? 0.35 + val * 0.65 : 0.25;
        ctx.beginPath();
        ctx.roundRect(x, y, Math.max(3, barWidth - 3), barH, 3);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      animFrameRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isOpen, isPlaying, activeTrack.accentColor]);

  if (!isOpen) return null;

  const ensurePlayer = () => {
    if (!playerRef.current) {
      playerRef.current = new LiveMusicPlayer();
    }
    return playerRef.current;
  };

  const handleTogglePlay = () => {
    triggerHaptic?.(15);
    const player = ensurePlayer();
    if (isPlaying) {
      player.stop();
      setIsPlaying(false);
    } else {
      player.start(activeTrack, layers, volume);
      setIsPlaying(true);
    }
  };

  const handleSelectTrack = (track: MusicTrackConfig) => {
    triggerHaptic?.(12);
    setActiveTrackId(track.id);
    const nextLayers: LayerMixState = {
      ...layers,
      drums: track.hasDrumsDefault,
    };
    setLayers(nextLayers);

    const player = ensurePlayer();
    if (isPlaying) {
      player.updateTrack(track, nextLayers);
    } else {
      player.start(track, nextLayers, volume);
      setIsPlaying(true);
    }
  };

  const handleToggleLayer = (key: keyof LayerMixState) => {
    triggerHaptic?.(8);
    const next = { ...layers, [key]: !layers[key] };
    setLayers(next);
    playerRef.current?.updateLayers(next);
  };

  const handleChangeVolume = (val: number) => {
    setVolume(val);
    playerRef.current?.setVolume(val);
  };

  const handleAdjustBpm = (delta: number) => {
    triggerHaptic?.(8);
    setTracks((prev) =>
      prev.map((t) => {
        if (t.id !== activeTrackId) return t;
        const updated = { ...t, bpm: Math.max(54, Math.min(148, t.bpm + delta)) };
        if (isPlaying) {
          playerRef.current?.updateTrack(updated, layers);
        }
        return updated;
      })
    );
  };

  const handleComposeAITrack = async (overrideMood?: string, overrideGenre?: string, overridePrompt?: string) => {
    triggerHaptic?.([15, 25]);
    setIsComposing(true);
    setCompositionText(null);
    const moodToUse = overrideMood || selectedMood;
    const genreToUse = overrideGenre || selectedGenre;
    const promptToUse = overridePrompt !== undefined ? overridePrompt : customPrompt.trim();

    try {
      const res = await fetch('/api/music-spark', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mood: moodToUse,
          genre: genreToUse,
          customPrompt: promptToUse ? `${promptToUse} (${grooveFeel} feel)` : `${grooveFeel} feel`,
        }),
      });
      const data = await res.json();
      if (data.text) {
        setCompositionText(data.text);
      }

      if (data.chords && data.melodyScale && data.bassNotes) {
        const aiTrack: MusicTrackConfig = {
          id: `track-ai-${Date.now()}`,
          title: data.title || `AI: ${selectedGenre}`,
          subtitle: `${data.key || 'Custom Key'} • Composed by Gemini 4 Hydrogen`,
          preset: data.enginePreset || 'lofi',
          bpm: data.bpm || 88,
          key: data.key || 'Custom',
          chords: data.chords,
          bassNotes: data.bassNotes,
          melodyScale: data.melodyScale,
          instruments: data.instruments || ['AI Poly Keys', 'Bass', 'Percussion'],
          accentColor: '#38bdf8',
          hasDrumsDefault: data.enginePreset !== 'piano' && data.enginePreset !== 'ambient',
          ambienceType: data.enginePreset === 'lofi' || data.enginePreset === 'cyberpunk' ? 'rain' : 'wind',
        };

        setTracks((prev) => [aiTrack, ...prev.slice(0, 8)]);
        setActiveTrackId(aiTrack.id);
        const nextLayers: LayerMixState = {
          drums: aiTrack.hasDrumsDefault,
          bass: true,
          chords: true,
          melody: true,
          ambience: true,
        };
        setLayers(nextLayers);
        const player = ensurePlayer();
        if (isPlaying) {
          player.updateTrack(aiTrack, nextLayers);
        } else {
          player.start(aiTrack, nextLayers, volume);
          setIsPlaying(true);
        }
      }
    } catch (err: any) {
      setCompositionText(`Error: ${err.message || 'Composition failed'}`);
    } finally {
      setIsComposing(false);
    }
  };

  const handleExportWav = async () => {
    triggerHaptic?.(20);
    setIsExportingWav(true);
    try {
      const wavBlob = await exportTrackToWav(activeTrack, layers, 12);
      const url = URL.createObjectURL(wavBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lily-music-${activeTrack.preset}-${Date.now()}.wav`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (e) {
      console.error('WAV export error:', e);
    } finally {
      setIsExportingWav(false);
    }
  };

  const handleClose = () => {
    playerRef.current?.stop();
    setIsPlaying(false);
    onClose();
  };

  const handleSurpriseMix = () => {
    const randomMood = MOODS[Math.floor(Math.random() * MOODS.length)];
    const randomGenre = GENRES[Math.floor(Math.random() * GENRES.length)];
    setSelectedMood(randomMood);
    setSelectedGenre(randomGenre);
    handleComposeAITrack(randomMood, randomGenre, `Surprise atmospheric ${randomGenre} jam`);
  };

  const handleApplyGroove = (feel: 'chill' | 'tight' | 'dreamy') => {
    triggerHaptic?.(8);
    setGrooveFeel(feel);
    const bpmDelta = feel === 'tight' ? 6 : feel === 'dreamy' ? -6 : 0;
    if (bpmDelta !== 0) handleAdjustBpm(bpmDelta);
  };

  const handleCopyChords = () => {
    triggerHaptic?.(10);
    const sheet = `Track: ${activeTrack.title}\nKey: ${activeTrack.key} | BPM: ${activeTrack.bpm} | Instruments: ${activeTrack.instruments.join(', ')}\nChord Hz Frequencies: ${activeTrack.chords.map((c) => '[' + c.map((f) => Math.round(f)).join(',') + ']').join(' -> ')}`;
    navigator.clipboard.writeText(sheet);
    setCopiedChords(true);
    setTimeout(() => setCopiedChords(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-2xl bg-[#16161a] border border-[rgba(240,240,250,0.12)] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[rgba(240,240,250,0.12)] bg-[#0c0c0e]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#ff4d94]/20 border border-[#ff4d94]/40 flex items-center justify-center text-[#ff4d94]">
              <Music className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-syne font-bold text-base text-[#f0f0f2] flex items-center gap-2">
                MUSIC & SOUNDSCAPES
                <span className="font-space text-[10px] tracking-wider text-cyan-300 px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30">
                  MULTI-GENRE STUDIO
                </span>
              </h3>
              <p className="text-xs text-[rgba(240,240,250,0.6)] font-inter">
                Play Lo-Fi, Piano, Kalimba, Celtic Harp, Synthwave, or AI-composed tracks
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 rounded-lg hover:bg-[rgba(240,240,250,0.08)] text-[rgba(240,240,250,0.6)] hover:text-[#f0f0f2] transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 custom-scrollbar">
          {/* Active Music Deck & Spectrum Visualizer */}
          <div className="p-4 rounded-2xl bg-[#0c0c0e] border border-[rgba(240,240,250,0.14)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 ${
                    isPlaying
                      ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                      : 'bg-white/5 text-white/60 border-white/10'
                  }`}
                >
                  <Disc3 className={`w-5 h-5 ${isPlaying ? 'animate-spin' : ''}`} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-bold text-[#f0f0f2] font-inter truncate">
                      {activeTrack.title}
                    </p>
                    <span className="text-[10px] font-space px-1.5 py-0.5 rounded bg-white/10 text-cyan-300 shrink-0">
                      {activeTrack.key}
                    </span>
                  </div>
                  <p className="text-[11px] text-[rgba(240,240,250,0.55)] font-inter truncate">
                    {activeTrack.subtitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleExportWav}
                  disabled={isExportingWav}
                  title="Download 12s .WAV audio clip"
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-white/80 font-space transition cursor-pointer disabled:opacity-50"
                >
                  {isExportingWav ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-cyan-400" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>{isExportingWav ? 'WAV...' : '.WAV'}</span>
                </button>
                <button
                  onClick={handleTogglePlay}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-syne font-bold transition cursor-pointer ${
                    isPlaying
                      ? 'bg-red-500/20 text-red-300 border border-red-500/40 hover:bg-red-500/30'
                      : 'bg-[#ff4d94] hover:bg-[#ff3385] text-[#0c0c0e] shadow-md shadow-[#ff4d94]/25'
                  }`}
                >
                  {isPlaying ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                  <span>{isPlaying ? 'Stop' : 'Play Music'}</span>
                </button>
              </div>
            </div>

            {/* Live Frequency Spectrum */}
            <canvas
              ref={visualizerCanvasRef}
              width={560}
              height={58}
              className="w-full h-14 rounded-xl border border-white/5"
            />

            {/* Layer Stem Mixer, Tempo & Volume */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-1">
                <span className="text-[10px] font-space text-white/40 uppercase mr-1 flex items-center gap-1">
                  <Sliders className="w-3 h-3" /> Stems:
                </span>
                {(
                  [
                    { k: 'drums', label: 'Drums' },
                    { k: 'bass', label: 'Bass' },
                    { k: 'chords', label: 'Chords' },
                    { k: 'melody', label: 'Melody' },
                    { k: 'ambience', label: 'Rain/Air' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.k}
                    type="button"
                    onClick={() => handleToggleLayer(item.k)}
                    className={`px-2 py-0.5 rounded text-[10px] font-space transition cursor-pointer ${
                      layers[item.k]
                        ? 'bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 font-semibold'
                        : 'bg-white/5 border border-white/10 text-white/40 line-through'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1 bg-white/5 px-1.5 py-0.5 rounded-lg border border-white/10">
                  <button
                    type="button"
                    onClick={() => handleAdjustBpm(-4)}
                    className="p-0.5 text-white/60 hover:text-white cursor-pointer"
                    title="Decrease tempo"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="text-[10px] font-space text-white/80 min-w-[46px] text-center">
                    {activeTrack.bpm} BPM
                  </span>
                  <button
                    type="button"
                    onClick={() => handleAdjustBpm(4)}
                    className="p-0.5 text-white/60 hover:text-white cursor-pointer"
                    title="Increase tempo"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 text-white/55" />
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={volume}
                    onChange={(e) => handleChangeVolume(parseFloat(e.target.value))}
                    className="w-16 sm:w-20 accent-[#ff4d94] cursor-pointer"
                    aria-label="Music volume"
                  />
                </div>
              </div>
            </div>

            {/* Groove / Energy Feel & Chord Sheet Copy */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/5">
              <div className="flex items-center gap-1">
                <span className="text-[10px] font-space text-white/40 uppercase mr-1">Groove:</span>
                {(['chill', 'tight', 'dreamy'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => handleApplyGroove(g)}
                    className={`px-2 py-0.5 rounded text-[10px] font-space capitalize transition cursor-pointer ${
                      grooveFeel === g
                        ? 'bg-[#ff4d94]/25 border border-[#ff4d94]/50 text-[#ff4d94] font-bold'
                        : 'bg-white/5 border border-white/10 text-white/55 hover:text-white'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleCopyChords}
                className="flex items-center gap-1 px-2 py-0.5 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-space text-white/75 cursor-pointer"
              >
                {copiedChords ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedChords ? 'Copied Sheet' : 'Copy Chord Sheet'}</span>
              </button>
            </div>
          </div>

          {/* Music Station / Track Library */}
          <div>
            <label className="flex items-center gap-1.5 font-space text-[10px] text-[rgba(240,240,250,0.55)] uppercase tracking-wider mb-2">
              <AudioLines className="w-3.5 h-3.5 text-cyan-400" />
              Switch Music Style & Instruments (Instant Live Mix)
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {tracks.map((track) => {
                const isSelected = track.id === activeTrackId;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => handleSelectTrack(track)}
                    className={`p-2.5 rounded-xl border text-left transition flex items-center justify-between gap-2 cursor-pointer ${
                      isSelected
                        ? 'bg-white/10 border-cyan-400/60 shadow-md'
                        : 'bg-[#0c0c0e] border-white/10 hover:border-white/25 hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: track.accentColor }}
                        />
                        <p className="text-xs font-bold text-[#f0f0f2] truncate">{track.title}</p>
                      </div>
                      <p className="text-[10px] text-white/50 truncate mt-0.5">{track.subtitle}</p>
                    </div>
                    <span className="text-[10px] font-space px-1.5 py-0.5 rounded bg-black/50 text-white/70 shrink-0">
                      {isSelected && isPlaying ? 'PLAYING' : `${track.bpm} BPM`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* AI Custom Music Composer */}
          <div className="p-3.5 rounded-xl bg-[#0c0c0e] border border-[rgba(240,240,250,0.1)] space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-space text-[10px] text-[#ff4d94] uppercase tracking-wider font-bold">
                Compose Original Song with Gemini 4 Hydrogen
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block font-space text-[10px] text-white/45 uppercase mb-1">Mood</label>
                <div className="flex flex-wrap gap-1">
                  {MOODS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setSelectedMood(m)}
                      className={`px-2 py-1 rounded text-[11px] capitalize transition cursor-pointer ${
                        selectedMood === m
                          ? 'bg-[#ff4d94] text-[#0c0c0e] font-bold'
                          : 'bg-white/5 text-white/65 hover:text-white'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-space text-[10px] text-white/45 uppercase mb-1">Genre / Instruments</label>
                <div className="flex flex-wrap gap-1">
                  {GENRES.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setSelectedGenre(g)}
                      className={`px-2 py-1 rounded text-[11px] capitalize transition cursor-pointer ${
                        selectedGenre === g
                          ? 'bg-cyan-400 text-[#0c0c0e] font-bold'
                          : 'bg-white/5 text-white/65 hover:text-white'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <input
              type="text"
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder="Optional scene vibe (e.g. Late-night Tokyo café in heavy rain, warm vinyl)..."
              className="w-full px-3 py-2 rounded-lg bg-[#16161a] border border-white/10 text-xs text-white placeholder-white/35 focus:outline-none focus:border-cyan-400"
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSurpriseMix}
                disabled={isComposing}
                className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-syne font-bold text-white disabled:opacity-50 transition cursor-pointer shrink-0"
                title="Randomize Mood & Genre and compose immediately"
              >
                <Shuffle className="w-4 h-4 text-cyan-300" />
                <span className="hidden sm:inline">Surprise</span>
              </button>
              <button
                onClick={() => handleComposeAITrack()}
                disabled={isComposing}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#ff4d94] to-cyan-500 hover:brightness-110 text-[#0c0c0e] font-syne font-extrabold text-xs uppercase tracking-wider disabled:opacity-50 transition cursor-pointer"
              >
                {isComposing ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Composing & Loading Playable Track...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Compose & Play New AI Track</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Composition Blueprint & Send to Chat */}
          {(compositionText || onSendToChat) && (
            <div className="p-3.5 rounded-xl bg-[#0c0c0e] border border-[rgba(240,240,250,0.12)] space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-space text-[10px] text-[#ff4d94] uppercase tracking-wider font-bold">
                  {compositionText ? 'AI Composition Blueprint' : `Now Selected: ${activeTrack.title}`}
                </span>
                {onSendToChat && (
                  <button
                    onClick={() => {
                      triggerHaptic?.(15);
                      const summary = compositionText
                        ? `Music Composition ("${activeTrack.title}", ${activeTrack.bpm} BPM, ${activeTrack.key}):\n\n${compositionText}`
                        : `Music Session: "${activeTrack.title}" (${activeTrack.subtitle}, ${activeTrack.bpm} BPM, ${activeTrack.key}). Suggest a visual scene or lyrics to pair with this track!`;
                      onSendToChat(summary);
                      handleClose();
                    }}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#ff4d94] hover:bg-[#ff3385] text-[#0c0c0e] font-syne text-xs font-bold transition cursor-pointer"
                  >
                    <Send className="w-3 h-3" />
                    <span>Send to Chat</span>
                  </button>
                )}
              </div>
              {compositionText && (
                <div className="max-h-44 overflow-y-auto pr-1 custom-scrollbar">
                  {renderMusicMarkdown(compositionText)}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
