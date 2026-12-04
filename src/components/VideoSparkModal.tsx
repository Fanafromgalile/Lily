import React, { useState } from 'react';
import {
  X,
  Sparkles,
  Copy,
  Check,
  Video,
  Clapperboard,
  RefreshCw,
  Send,
  Wand2,
  Camera,
  Clock,
  Sliders,
  Download,
  Music,
} from 'lucide-react';

interface VideoSparkModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSendToChat?: (prompt: string) => void;
  onOpenDreamStudio?: (prompt: string, style?: string) => void;
  onOpenMusicStudio?: (cuePrompt: string) => void;
  triggerHaptic?: (pattern?: number | number[]) => void;
}

const PRESET_IDEAS = [
  'A neon-lit cyberpunk Tokyo street in the rain with autonomous hovercrafts',
  'Macro shot of a dewdrop reflecting a miniature galaxy as sunrise breaks',
  'An Android explorer discovering a glowing sakura tree inside an orbital ruin',
  'First-person drone flight sweeping through a crystalline ice canyon in Iceland',
  'Retro-futuristic 80s anime city with synthwave pastel sunsets and monorails',
];

const STYLES = [
  { id: 'cinematic', label: 'Cinematic' },
  { id: 'anime', label: 'Anime' },
  { id: 'cyberpunk', label: 'Cyberpunk' },
  { id: 'surreal', label: 'Surreal' },
  { id: 'documentary', label: 'Documentary' },
  { id: 'scifi', label: 'Sci-Fi' },
];

const ASPECT_RATIOS = ['16:9', '9:16', '1:1'] as const;
const DURATIONS = ['5s', '15s', '30s'] as const;
const MOTIONS = ['Dynamic Sweep', 'Slow Push-In', 'FPV Drone', 'Orbital Pan'];

function renderSparkMarkdown(text: string) {
  return text.split('\n').map((line, i) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={i} className="h-1.5" />;

    if (trimmed.startsWith('### ') || trimmed.startsWith('## ')) {
      const heading = trimmed.replace(/^#{2,3}\s+/, '').replace(/\*\*/g, '');
      return (
        <h4
          key={i}
          className="font-syne font-bold text-xs uppercase tracking-wider text-[#ff4d94] mt-3 first:mt-0 mb-1"
        >
          {heading}
        </h4>
      );
    }

    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    const renderedParts = parts.map((p, idx) => {
      if (p.startsWith('**') && p.endsWith('**')) {
        return (
          <strong key={idx} className="text-[#f0f0f2] font-semibold">
            {p.slice(2, -2)}
          </strong>
        );
      }
      return <React.Fragment key={idx}>{p}</React.Fragment>;
    });

    if (trimmed.startsWith('- ') || trimmed.startsWith('* ') || /^\d+\.\s/.test(trimmed)) {
      return (
        <div key={i} className="flex items-start gap-2 my-0.5 pl-1 text-[rgba(240,240,250,0.85)]">
          <span className="text-cyan-400 font-bold mt-0.5">•</span>
          <span>{renderedParts}</span>
        </div>
      );
    }

    return (
      <p key={i} className="my-1 leading-relaxed text-[rgba(240,240,250,0.88)]">
        {renderedParts}
      </p>
    );
  });
}

export const VideoSparkModal: React.FC<VideoSparkModalProps> = ({
  isOpen,
  onClose,
  onSendToChat,
  onOpenDreamStudio,
  onOpenMusicStudio,
  triggerHaptic,
}) => {
  const [prompt, setPrompt] = useState(PRESET_IDEAS[0]);
  const [style, setStyle] = useState('cinematic');
  const [aspectRatio, setAspectRatio] = useState<(typeof ASPECT_RATIOS)[number]>('16:9');
  const [duration, setDuration] = useState<(typeof DURATIONS)[number]>('5s');
  const [cameraMotion, setCameraMotion] = useState(MOTIONS[0]);
  const [isLoading, setIsLoading] = useState(false);
  const [sparkResult, setSparkResult] = useState<string | null>(null);
  const [productionPrompt, setProductionPrompt] = useState<string>('');
  const [sparkTitle, setSparkTitle] = useState<string>('');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleGenerate = async (customPrompt?: string) => {
    const targetPrompt = customPrompt || prompt;
    if (!targetPrompt.trim()) return;
    triggerHaptic?.(15);

    setIsLoading(true);
    setSparkResult(null);
    setProductionPrompt('');
    setSparkTitle('');

    try {
      const res = await fetch('/api/video-spark', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: targetPrompt,
          style,
          aspectRatio,
          duration,
          cameraMotion,
        }),
      });
      const data = await res.json();
      if (data.text) {
        setSparkResult(data.text);
        setProductionPrompt(data.productionPrompt || targetPrompt);
        setSparkTitle(data.title || 'Directed Concept');
      } else {
        setSparkResult('Failed to generate video spark.');
      }
    } catch (err: any) {
      setSparkResult(`Error: ${err.message || 'Network error'}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    if (!sparkResult) return;
    navigator.clipboard.writeText(sparkResult);
    setCopied(true);
    triggerHaptic?.(10);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAnimateInDreamStudio = () => {
    if (!onOpenDreamStudio) return;
    triggerHaptic?.(20);
    const mappedStyle =
      style === 'anime' || style === 'cyberpunk' || style === 'surreal' ? style : 'cinematic';
    onOpenDreamStudio(productionPrompt || prompt, mappedStyle);
    onClose();
  };

  const handleExportScript = () => {
    if (!sparkResult) return;
    triggerHaptic?.(12);
    const md = `# ${sparkTitle || 'Video Production Blueprint'}\n**Style:** ${style} | **Aspect:** ${aspectRatio} | **Duration:** ${duration} | **Motion:** ${cameraMotion}\n\n${sparkResult}\n`;
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lily-video-script-${Date.now()}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleScoreInMusicStudio = () => {
    if (!onOpenMusicStudio) return;
    triggerHaptic?.(15);
    onOpenMusicStudio(`Score for "${sparkTitle || prompt.slice(0, 60)}" (${style}, ${cameraMotion})`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-2xl bg-[#16161a] border border-[rgba(240,240,250,0.12)] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[rgba(240,240,250,0.12)] bg-[#0c0c0e]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#ff4d94]/20 border border-[#ff4d94]/40 flex items-center justify-center text-[#ff4d94]">
              <Video className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-syne font-bold text-base text-[#f0f0f2] flex items-center gap-2">
                VIDEO SPARK
                <span className="font-space text-[10px] tracking-wider text-[#ff4d94] px-2 py-0.5 rounded bg-[#ff4d94]/10 border border-[#ff4d94]/20">
                  HYDROGEN 4 DIRECTOR
                </span>
              </h3>
              <p className="text-xs text-[rgba(240,240,250,0.6)] font-inter">
                Direct shot plans, camera choreography & ready-to-render video prompts
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-[rgba(240,240,250,0.08)] text-[rgba(240,240,250,0.6)] hover:text-[#f0f0f2] transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 custom-scrollbar">
          <div>
            <label className="block font-space text-[11px] text-[rgba(240,240,250,0.6)] uppercase tracking-wider mb-1.5">
              Video Concept or Scene Prompt
            </label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={3}
              placeholder="Describe the scene, action, mood, or subject..."
              className="w-full bg-[#0c0c0e] border border-[rgba(240,240,250,0.12)] rounded-xl p-3 text-sm text-[#f0f0f2] focus:outline-none focus:border-[#ff4d94] resize-none transition"
            />
          </div>

          {/* Quick presets */}
          <div>
            <span className="block font-space text-[10px] text-[rgba(240,240,250,0.5)] uppercase tracking-wider mb-1.5">
              Quick Scene Sparks
            </span>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_IDEAS.slice(0, 3).map((idea, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setPrompt(idea);
                    handleGenerate(idea);
                  }}
                  className="px-2.5 py-1 rounded-md bg-[rgba(240,240,250,0.06)] hover:bg-[#ff4d94]/15 hover:border-[#ff4d94]/30 border border-[rgba(240,240,250,0.1)] text-xs text-[rgba(240,240,250,0.7)] hover:text-[#f0f0f2] transition text-left cursor-pointer"
                >
                  {idea.slice(0, 40)}...
                </button>
              ))}
            </div>
          </div>

          {/* Director Controls Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-[#0c0c0e] border border-[rgba(240,240,250,0.08)]">
            {/* Visual Style */}
            <div>
              <label className="flex items-center gap-1.5 font-space text-[10px] text-[rgba(240,240,250,0.55)] uppercase tracking-wider mb-1.5">
                <Sliders className="w-3 h-3 text-[#ff4d94]" />
                Visual Style
              </label>
              <div className="flex flex-wrap gap-1.5">
                {STYLES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic?.(8);
                      setStyle(s.id);
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition cursor-pointer ${
                      style === s.id
                        ? 'bg-[#ff4d94] text-[#0c0c0e] font-bold'
                        : 'bg-white/5 text-white/65 hover:text-white border border-white/10'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Aspect Ratio & Duration */}
            <div className="space-y-2.5">
              <div>
                <label className="flex items-center gap-1.5 font-space text-[10px] text-[rgba(240,240,250,0.55)] uppercase tracking-wider mb-1">
                  <Camera className="w-3 h-3 text-cyan-400" />
                  Framing & Camera Motion
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {ASPECT_RATIOS.map((ar) => (
                    <button
                      key={ar}
                      type="button"
                      onClick={() => setAspectRatio(ar)}
                      className={`px-2 py-0.5 rounded text-[11px] font-space transition cursor-pointer ${
                        aspectRatio === ar
                          ? 'bg-cyan-400 text-[#0c0c0e] font-bold'
                          : 'bg-white/5 text-white/65 border border-white/10'
                      }`}
                    >
                      {ar}
                    </button>
                  ))}
                  {DURATIONS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDuration(d)}
                      className={`px-2 py-0.5 rounded text-[11px] font-space flex items-center gap-1 transition cursor-pointer ${
                        duration === d
                          ? 'bg-purple-500 text-white font-bold'
                          : 'bg-white/5 text-white/65 border border-white/10'
                      }`}
                    >
                      <Clock className="w-2.5 h-2.5" />
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {MOTIONS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setCameraMotion(m)}
                    className={`px-2 py-0.5 rounded text-[10px] font-inter transition cursor-pointer ${
                      cameraMotion === m
                        ? 'bg-white/20 text-white font-semibold border border-white/30'
                        : 'bg-white/5 text-white/50 hover:text-white'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Generate Button */}
          <button
            onClick={() => handleGenerate()}
            disabled={isLoading || !prompt.trim()}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#ff4d94] hover:bg-[#ff3385] text-[#0c0c0e] font-syne font-extrabold text-sm uppercase tracking-wider disabled:opacity-50 active:scale-[0.99] transition cursor-pointer shadow-lg shadow-[#ff4d94]/20"
          >
            {isLoading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Directing Shot Plan...</span>
              </>
            ) : (
              <>
                <Clapperboard className="w-4 h-4" />
                <span>Spark Video Production Blueprint</span>
              </>
            )}
          </button>

          {/* Result view */}
          {sparkResult && (
            <div className="p-4 rounded-xl bg-[#0c0c0e] border border-[rgba(240,240,250,0.15)] space-y-3 animate-fade-in">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[rgba(240,240,250,0.1)]">
                <div>
                  <span className="font-space text-[11px] text-[#ff4d94] uppercase tracking-wider font-bold block">
                    {sparkTitle || "Director's Blueprint"}
                  </span>
                  <span className="text-[10px] text-white/45 font-space">
                    {style.toUpperCase()} • {aspectRatio} • {duration} • {cameraMotion}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={handleCopy}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-[rgba(240,240,250,0.08)] hover:bg-[rgba(240,240,250,0.15)] text-xs text-[#f0f0f2] transition cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    onClick={handleExportScript}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-[rgba(240,240,250,0.08)] hover:bg-[rgba(240,240,250,0.15)] text-xs text-cyan-200 transition cursor-pointer"
                    title="Export script as Markdown (.md)"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>.MD</span>
                  </button>
                  {onOpenMusicStudio && (
                    <button
                      onClick={handleScoreInMusicStudio}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-purple-500/25 hover:bg-purple-500/40 border border-purple-400/40 text-purple-200 font-syne text-xs font-bold transition cursor-pointer"
                      title="Compose matching soundtrack in Music Studio"
                    >
                      <Music className="w-3.5 h-3.5" />
                      <span>Score Music</span>
                    </button>
                  )}
                  {onOpenDreamStudio && (
                    <button
                      onClick={handleAnimateInDreamStudio}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-cyan-400 hover:bg-cyan-300 text-[#0c0c0e] font-syne text-xs font-bold transition cursor-pointer"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>Animate in Dream Studio</span>
                    </button>
                  )}
                  {onSendToChat && (
                    <button
                      onClick={() => {
                        triggerHaptic?.(15);
                        onSendToChat(`Video Director Script (${style}, ${aspectRatio}, ${duration}):\n\n${sparkResult}`);
                        onClose();
                      }}
                      className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#ff4d94] hover:bg-[#ff3385] text-[#0c0c0e] font-syne text-xs font-bold transition cursor-pointer"
                    >
                      <Send className="w-3 h-3" />
                      <span>Send to Chat</span>
                    </button>
                  )}
                </div>
              </div>
              <div className="font-inter text-xs max-h-64 overflow-y-auto pr-1 custom-scrollbar">
                {renderSparkMarkdown(sparkResult)}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
