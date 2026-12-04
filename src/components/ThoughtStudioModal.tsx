import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Sparkles,
  Image as ImageIcon,
  Film,
  Play,
  Pause,
  Download,
  Send,
  RefreshCw,
  Sliders,
  Layers,
  Wand2,
  Check,
  Volume2,
  VolumeX,
  Clock,
  Eye,
  Palette,
  Trash2,
  Maximize2,
  Sun,
} from 'lucide-react';
import { ImaginedItem } from '../types';

interface ThoughtStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSendToChat?: (text: string, media?: ImaginedItem) => void;
  triggerHaptic?: (pattern?: number | number[]) => void;
  initialThought?: string;
  initialType?: 'picture' | 'video';
  initialStyle?: string;
}

const PRESET_THOUGHTS = [
  "A neon-lit cybernetic greenhouse blossoming in rain on Saturn's moon Titan",
  'An antique espresso café inside an old wooden passenger train crossing snowy Alps',
  'Luminous bioluminescent jellyfish undulating through a purple starlit sky above a sleepy harbor',
  'A solitary astronaut discovering a glowing crystal lotus in deep crimson Martian sand',
  "A miniature swirling spiral galaxy floating peacefully in the palm of a child's hand",
  'Retro 80s anime city street at dusk with synthwave pastel clouds and flying cars',
];

const STYLE_OPTIONS = [
  { id: 'cinematic', label: 'Cinematic 35mm', desc: 'Anamorphic lens, volumetric lighting' },
  { id: 'anime', label: 'Studio Anime', desc: 'Makoto Shinkai skies, painterly glow' },
  { id: 'cyberpunk', label: 'Cyberpunk Neon', desc: 'Rain-slicked neon, dark synth' },
  { id: 'surreal', label: 'Surreal Dream', desc: 'Ethereal physics, floating worlds' },
  { id: 'watercolor', label: 'Watercolor', desc: 'Organic wash textures, soft light' },
  { id: '3d', label: 'Minimalist 3D', desc: 'Smooth clay render, studio lighting' },
];

const ASPECT_RATIOS = [
  { id: '1:1', label: '1:1 Square', desc: 'Social' },
  { id: '16:9', label: '16:9 Cinema', desc: 'Wide' },
  { id: '9:16', label: '9:16 Story', desc: 'Mobile' },
];

export const ThoughtStudioModal: React.FC<ThoughtStudioModalProps> = ({
  isOpen,
  onClose,
  onSendToChat,
  triggerHaptic,
  initialThought = '',
  initialType = 'picture',
  initialStyle,
}) => {
  const [activeTab, setActiveTab] = useState<'create' | 'gallery'>('create');
  const [mediaType, setMediaType] = useState<'picture' | 'video'>(initialType);
  const [thought, setThought] = useState(initialThought || PRESET_THOUGHTS[0]);
  const [style, setStyle] = useState(initialStyle || 'cinematic');
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [duration, setDuration] = useState<'5s' | '10s'>('5s');

  const [isExpanding, setIsExpanding] = useState(false);
  const [expandedConcept, setExpandedConcept] = useState<any | null>(null);

  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStep, setGenerationStep] = useState(0);
  const [createdItem, setCreatedItem] = useState<ImaginedItem | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [gallery, setGallery] = useState<ImaginedItem[]>([]);
  const [isPlayingVideo, setIsPlayingVideo] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [isExportingVideo, setIsExportingVideo] = useState(false);
  const [copied, setCopied] = useState(false);
  const [lightingModifier, setLightingModifier] = useState<string>('');
  const [zoomedImageUrl, setZoomedImageUrl] = useState<{ url: string; title: string } | null>(null);
  const [posterLoadedTick, setPosterLoadedTick] = useState(0);
  const [imgLoadError, setImgLoadError] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const posterImageRef = useRef<HTMLImageElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioTimerRef = useRef<number | null>(null);
  const lastInitialThoughtRef = useRef<string>('');

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setImgLoadError(false);

    if (initialThought && initialThought !== lastInitialThoughtRef.current) {
      setThought(initialThought);
      setExpandedConcept(null);
      setCreatedItem(null);
      setActiveTab('create');
      lastInitialThoughtRef.current = initialThought;
    } else if (!initialThought) {
      lastInitialThoughtRef.current = '';
      setActiveTab('create');
    }

    if (initialType) {
      setMediaType(initialType);
    }
    if (initialStyle) {
      setStyle(initialStyle);
    }
  }, [isOpen, initialThought, initialType, initialStyle]);

  // Load gallery when modal opens
  useEffect(() => {
    if (isOpen) {
      fetch('/api/imagine/gallery')
        .then((res) => res.json())
        .then((data) => {
          if (data.items && Array.isArray(data.items)) {
            setGallery(data.items);
          }
        })
        .catch(() => {});
    } else {
      setIsPlayingVideo(false);
    }
  }, [isOpen]);

  // Preload poster artwork into an HTMLImageElement for animated canvas compositing
  useEffect(() => {
    setImgLoadError(false);
    const src = createdItem?.posterUrl || (createdItem?.type === 'video' ? createdItem?.mediaUrl : '');
    if (!src || src.startsWith('data:video')) {
      posterImageRef.current = null;
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      posterImageRef.current = img;
      setPosterLoadedTick((t) => t + 1);
    };
    img.onerror = () => {
      if (cancelled) return;
      posterImageRef.current = null;
      setPosterLoadedTick((t) => t + 1);
    };
    img.src = src;
    return () => {
      cancelled = true;
    };
  }, [createdItem]);

  // Ambient soundtrack preview when unmuted during video playback
  useEffect(() => {
    const stopAudio = () => {
      if (audioTimerRef.current !== null) {
        clearInterval(audioTimerRef.current);
        audioTimerRef.current = null;
      }
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
      audioCtxRef.current = null;
    };

    if (!isOpen || !isPlayingVideo || isMuted || !createdItem || createdItem.type !== 'video') {
      stopAudio();
      return;
    }

    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      const scale =
        createdItem.style === 'cyberpunk'
          ? [164.81, 196.0, 246.94, 329.63, 392.0]
          : createdItem.style === 'anime'
          ? [261.63, 329.63, 392.0, 493.88, 587.33]
          : [174.61, 220.0, 261.63, 329.63, 440.0];

      const playPadNote = (idx: number) => {
        if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = createdItem.style === 'cyberpunk' ? 'sawtooth' : 'sine';
        osc.frequency.setValueAtTime(scale[idx % scale.length], ctx.currentTime);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(750, ctx.currentTime);

        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.06, ctx.currentTime + 0.5);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 2.6);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 2.7);
      };

      let step = 0;
      playPadNote(step++);
      audioTimerRef.current = window.setInterval(() => playPadNote(step++), 1400);
    } catch {}

    return stopAudio;
  }, [isOpen, isPlayingVideo, isMuted, createdItem]);

  // Style-matched Motion Video Canvas renderer (parallax backdrop + shader particles + Ken Burns)
  useEffect(() => {
    if (!createdItem || createdItem.type !== 'video') {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const startTime = Date.now();
    const durationMs = (parseInt(createdItem.duration || '5', 10) || 5) * 1000;
    const itemStyle = (createdItem.style || 'cinematic').toLowerCase();
    const particleMode =
      createdItem.motionProfile?.particles ||
      (itemStyle === 'cyberpunk' ? 'rain' : itemStyle === 'anime' ? 'petals' : 'fireflies');
    const cameraMotion = createdItem.motionProfile?.cameraMotion || 'push-in';

    const drawFrame = (elapsedMs: number) => {
      const progress = (elapsedMs % durationMs) / durationMs;
      const t = progress * Math.PI * 2;
      const w = canvas.width;
      const h = canvas.height;

      ctx.fillStyle = '#070a12';
      ctx.fillRect(0, 0, w, h);

      // Camera choreography matched to the scene
      const camX =
        cameraMotion === 'pan'
          ? Math.sin(t) * 26
          : cameraMotion === 'orbit'
          ? Math.cos(t) * 18
          : Math.sin(t) * 12;
      const camY =
        cameraMotion === 'orbit'
          ? Math.sin(t * 2) * 12
          : Math.cos(t * 0.5) * 8;
      const zoom =
        cameraMotion === 'push-in'
          ? 1.04 + Math.sin(progress * Math.PI) * 0.11
          : 1.07 + Math.sin(t) * 0.04;

      ctx.save();
      ctx.translate(w / 2 + camX, h / 2 + camY);
      ctx.scale(zoom, zoom);
      ctx.translate(-w / 2, -h / 2);

      if (posterImageRef.current) {
        ctx.globalAlpha = 0.92;
        ctx.drawImage(posterImageRef.current, 0, 0, w, h);
        ctx.globalAlpha = 1;
      } else {
        const grad = ctx.createRadialGradient(
          w * 0.5 + Math.sin(t) * 40,
          h * 0.45 + Math.cos(t) * 28,
          w * 0.05,
          w * 0.5,
          h * 0.45,
          w * 0.65
        );
        grad.addColorStop(0, itemStyle === 'cyberpunk' ? 'rgba(6, 182, 212, 0.45)' : 'rgba(56, 189, 248, 0.4)');
        grad.addColorStop(0.45, itemStyle === 'anime' ? 'rgba(251, 146, 60, 0.3)' : 'rgba(236, 72, 153, 0.25)');
        grad.addColorStop(1, 'rgba(2, 6, 23, 0.96)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.restore();

      // Theme & style-matched particle simulation
      if (particleMode === 'rain') {
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.42)';
        ctx.lineWidth = 1.3;
        for (let i = 0; i < 42; i++) {
          const rx = ((i * 59 + elapsedMs * 0.18) % (w + 60)) - 30;
          const ry = ((i * 97 + elapsedMs * 0.58) % (h + 40)) - 20;
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 6, ry + 18);
          ctx.stroke();
        }
      } else if (particleMode === 'petals') {
        for (let i = 0; i < 30; i++) {
          const px = (i * 61 + elapsedMs * 0.07) % w;
          const py = (i * 43 + elapsedMs * 0.04 + Math.sin(elapsedMs * 0.003 + i) * 18) % h;
          ctx.fillStyle = i % 2 === 0 ? 'rgba(251, 146, 60, 0.72)' : 'rgba(244, 114, 182, 0.78)';
          ctx.beginPath();
          ctx.ellipse(px, py, 4.5, 2.2, Math.sin(t + i), 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (particleMode === 'snow') {
        for (let i = 0; i < 40; i++) {
          const sx = (i * 71 + Math.sin(elapsedMs * 0.0015 + i) * 24) % w;
          const sy = (i * 53 + elapsedMs * 0.055) % h;
          ctx.fillStyle = 'rgba(240, 249, 255, 0.75)';
          ctx.beginPath();
          ctx.arc((sx + w) % w, sy, (i % 2) + 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (particleMode === 'embers') {
        for (let i = 0; i < 34; i++) {
          const ex = (i * 67 + Math.sin(elapsedMs * 0.003 + i) * 20) % w;
          const ey = h - ((i * 49 + elapsedMs * 0.07) % h);
          ctx.fillStyle = i % 2 === 0 ? 'rgba(251, 146, 60, 0.8)' : 'rgba(244, 63, 94, 0.72)';
          ctx.beginPath();
          ctx.arc((ex + w) % w, ey, (i % 2) + 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        for (let i = 0; i < 36; i++) {
          const px = (i * 53 + elapsedMs * 0.035) % w;
          const py = (i * 79 + Math.sin(elapsedMs * 0.002 + i) * 26) % h;
          const size = (i % 3) + 1.2;
          ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 255, 255, 0.65)' : 'rgba(56, 189, 248, 0.75)';
          ctx.beginPath();
          ctx.arc(px, py, size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Subtle animated lens flare sweep
      const flareX = w * (0.2 + 0.6 * ((Math.sin(t) + 1) / 2));
      const flare = ctx.createRadialGradient(flareX, h * 0.35, 2, flareX, h * 0.35, w * 0.25);
      flare.addColorStop(0, 'rgba(255,255,255,0.12)');
      flare.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = flare;
      ctx.fillRect(0, 0, w, h);

      // Progress bar at bottom
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(16, h - 14, w - 32, 3);
      ctx.fillStyle = createdItem.motionProfile?.accentColor || '#38bdf8';
      ctx.fillRect(16, h - 14, (w - 32) * progress, 3);
    };

    if (!isPlayingVideo) {
      drawFrame(1200);
      return;
    }

    const renderLoop = () => {
      drawFrame(Date.now() - startTime);
      animFrameRef.current = requestAnimationFrame(renderLoop);
    };

    renderLoop();

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [createdItem, isPlayingVideo, posterLoadedTick]);

  if (!isOpen) return null;

  const handleExpandThought = async () => {
    if (!thought.trim()) return;
    triggerHaptic?.(15);
    setIsExpanding(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/imagine/expand-thought', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ thought: thought.trim(), mediaType }),
      });
      const data = await res.json();
      if (data && !data.error) {
        setExpandedConcept(data);
        if (data.style && STYLE_OPTIONS.some((s) => s.id === data.style)) setStyle(data.style);
        if (data.suggestedAspectRatio && ASPECT_RATIOS.some((a) => a.id === data.suggestedAspectRatio)) {
          setAspectRatio(data.suggestedAspectRatio);
        }
      }
    } catch {
      setErrorMsg('Could not expand thought right now — try generating directly.');
    } finally {
      setIsExpanding(false);
    }
  };

  const handleGenerate = async (overrideType?: 'picture' | 'video') => {
    if (!thought.trim()) return;
    const targetType = overrideType || mediaType;
    if (overrideType) setMediaType(overrideType);
    triggerHaptic?.([15, 30]);

    setIsGenerating(true);
    setGenerationStep(1);
    setErrorMsg(null);
    setImgLoadError(false);
    setCreatedItem(null);
    setIsPlayingVideo(false);

    const stepTimer1 = setTimeout(() => setGenerationStep(2), 900);
    const stepTimer2 = setTimeout(() => setGenerationStep(3), 2100);

    const endpoint = targetType === 'picture' ? '/api/imagine/picture' : '/api/imagine/video';
    const basePrompt =
      targetType === 'picture'
        ? expandedConcept?.visualPrompt || thought.trim()
        : expandedConcept?.motionPrompt || expandedConcept?.visualPrompt || thought.trim();
    const payload = {
      thought: thought.trim(),
      title: expandedConcept?.title,
      prompt: lightingModifier ? `${basePrompt}, ${lightingModifier}` : basePrompt,
      style,
      aspectRatio,
      duration: targetType === 'video' ? duration : undefined,
    };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (data.item) {
        setCreatedItem(data.item);
        setGallery((prev) => [data.item, ...prev.filter((i) => i.id !== data.item.id)]);
        triggerHaptic?.([20, 40, 20]);
        if (data.item.type === 'video') {
          setIsPlayingVideo(true);
        }
      } else {
        setErrorMsg(data.error || 'Synthesis failed. Try another prompt.');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Network error during visual synthesis.');
    } finally {
      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);
      setIsGenerating(false);
      setGenerationStep(0);
    }
  };

  const handleDeleteGalleryItem = async (id: string) => {
    triggerHaptic?.(15);
    setGallery((prev) => prev.filter((item) => item.id !== id));
    if (createdItem?.id === id) {
      setCreatedItem(null);
      setIsPlayingVideo(false);
    }
    try {
      await fetch(`/api/imagine/gallery?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    } catch {}
  };

  const handleSendResultToChat = () => {
    if (!createdItem || !onSendToChat) return;
    triggerHaptic?.(20);
    const mediaPrompt = `Lily, look at this ${createdItem.type} created from my thought: "${createdItem.thought}"`;
    onSendToChat(mediaPrompt, createdItem);
    onClose();
  };

  const handleDownload = async () => {
    if (!createdItem) return;
    triggerHaptic?.(20);

    // 1. Real MP4 returned directly
    if (createdItem.mediaUrl && createdItem.mediaUrl.startsWith('data:video')) {
      const link = document.createElement('a');
      link.href = createdItem.mediaUrl;
      link.download = `lily-dream-video-${Date.now()}.mp4`;
      link.click();
      return;
    }

    // 2. Canvas Motion Video -> record playable WebM clip via MediaRecorder (PNG keyframe fallback)
    if (createdItem.type === 'video' && canvasRef.current) {
      if (typeof (canvasRef.current as any).captureStream === 'function' && typeof MediaRecorder !== 'undefined') {
        try {
          setIsExportingVideo(true);
          setIsPlayingVideo(true);
          const stream = (canvasRef.current as any).captureStream(30);
          const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
            ? 'video/webm;codecs=vp9'
            : MediaRecorder.isTypeSupported('video/webm')
            ? 'video/webm'
            : '';
          const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
          const chunks: BlobPart[] = [];
          recorder.ondataavailable = (e) => {
            if (e.data.size > 0) chunks.push(e.data);
          };
          recorder.onstop = () => {
            if (chunks.length > 0) {
              const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
              const url = URL.createObjectURL(blob);
              const link = document.createElement('a');
              link.href = url;
              link.download = `lily-dream-motion-${Date.now()}.webm`;
              link.click();
              setTimeout(() => URL.revokeObjectURL(url), 5000);
            } else {
              const pngUrl = canvasRef.current?.toDataURL('image/png');
              if (pngUrl) {
                const link = document.createElement('a');
                link.href = pngUrl;
                link.download = `lily-dream-frame-${Date.now()}.png`;
                link.click();
              }
            }
            setIsExportingVideo(false);
          };
          recorder.start();
          setTimeout(() => {
            if (recorder.state !== 'inactive') recorder.stop();
          }, 3200);
          return;
        } catch {
          setIsExportingVideo(false);
        }
      }
      const pngUrl = canvasRef.current.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = pngUrl;
      link.download = `lily-dream-frame-${Date.now()}.png`;
      link.click();
      return;
    }

    // 3. Picture: rasterize SVG onto high-res canvas so Android/desktop gallery opens crisp PNG
    const href = createdItem.mediaUrl || createdItem.posterUrl || '';
    if (!href) return;
    if (href.startsWith('data:image/svg')) {
      try {
        const img = new Image();
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error('SVG rasterize failed'));
          img.src = href;
        });
        const exportW = createdItem.aspectRatio === '9:16' ? 720 : createdItem.aspectRatio === '1:1' ? 1024 : 1280;
        const exportH = createdItem.aspectRatio === '9:16' ? 1280 : createdItem.aspectRatio === '1:1' ? 1024 : 720;
        const offscreen = document.createElement('canvas');
        offscreen.width = img.naturalWidth || exportW;
        offscreen.height = img.naturalHeight || exportH;
        const ctx = offscreen.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, offscreen.width, offscreen.height);
          const pngHref = offscreen.toDataURL('image/png');
          const link = document.createElement('a');
          link.href = pngHref;
          link.download = `lily-dream-picture-${Date.now()}.png`;
          link.click();
          return;
        }
      } catch {}
    }

    const isSvg = href.startsWith('data:image/svg');
    const link = document.createElement('a');
    link.href = href;
    link.download = `lily-imagined-${createdItem.type}-${Date.now()}.${isSvg ? 'svg' : 'png'}`;
    link.click();
  };

  const handleCopyPrompt = () => {
    const textToCopy = expandedConcept?.visualPrompt || createdItem?.prompt || thought;
    navigator.clipboard?.writeText(textToCopy);
    setCopied(true);
    triggerHaptic?.(15);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-2xl max-h-[92vh] flex flex-col bg-[#0f111a] border border-cyan-500/25 rounded-3xl shadow-2xl overflow-hidden">
        <div className="absolute -top-24 -left-24 w-72 h-72 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-72 h-72 bg-pink-500/15 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="relative z-10 flex items-center justify-between px-5 py-4 border-b border-white/10 bg-[#0f111a]/80 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500 to-pink-500 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white tracking-wide">Lily Dream Studio</h2>
                <span className="text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
                  Mind-to-Visual
                </span>
              </div>
              <p className="text-xs text-white/50">Synthesize pictures and motion videos directly from your thoughts</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-white/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Controls: Create vs Gallery */}
        <div className="relative z-10 flex items-center justify-between px-5 pt-3 pb-2 border-b border-white/5 bg-[#141724]">
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('create')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'create'
                  ? 'bg-cyan-500 text-black shadow-md shadow-cyan-500/25'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
            >
              <Wand2 className="w-3.5 h-3.5" />
              Imagine Now
            </button>
            <button
              onClick={() => setActiveTab('gallery')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'gallery'
                  ? 'bg-white/15 text-white'
                  : 'text-white/60 hover:text-white hover:bg-white/5'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Creations ({gallery.length})
            </button>
          </div>

          {activeTab === 'create' && (
            <div className="flex items-center p-1 bg-black/40 rounded-xl border border-white/10">
              <button
                onClick={() => {
                  setMediaType('picture');
                  triggerHaptic?.(10);
                }}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  mediaType === 'picture'
                    ? 'bg-gradient-to-r from-pink-500 to-rose-500 text-white shadow'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                Picture
              </button>
              <button
                onClick={() => {
                  setMediaType('video');
                  triggerHaptic?.(10);
                }}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                  mediaType === 'video'
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                Motion Video
              </button>
            </div>
          )}
        </div>

        {/* Modal Body */}
        <div className="relative z-10 flex-1 overflow-y-auto p-5 space-y-5 custom-scrollbar">
          {activeTab === 'create' ? (
            <>
              {/* Thought Input Box */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-white/80 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                    What thought, memory, or scene are you envisioning?
                  </label>
                  <button
                    onClick={handleExpandThought}
                    disabled={isExpanding || !thought.trim()}
                    className="flex items-center gap-1 text-[11px] font-medium text-cyan-400 hover:text-cyan-300 disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <Wand2 className={`w-3 h-3 ${isExpanding ? 'animate-spin' : ''}`} />
                    {isExpanding ? 'Expanding with Hydrogen 4...' : 'Expand with Lily AI'}
                  </button>
                </div>

                <div className="relative">
                  <textarea
                    rows={3}
                    value={thought}
                    onChange={(e) => setThought(e.target.value)}
                    onKeyDown={(e) => {
                      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && thought.trim() && !isGenerating) {
                        e.preventDefault();
                        handleGenerate();
                      }
                    }}
                    placeholder="Describe any poetic thought, visual dream, or concept..."
                    className="w-full px-4 py-3 rounded-2xl bg-black/40 border border-white/10 text-sm text-white placeholder-white/30 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 resize-none transition-all"
                  />
                  {thought && (
                    <button
                      onClick={() => setThought('')}
                      className="absolute top-3 right-3 p-1 rounded-full text-white/30 hover:text-white hover:bg-white/10 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                  <span className="text-[10px] text-white/40 uppercase font-bold tracking-wider shrink-0">
                    Sparks:
                  </span>
                  {PRESET_THOUGHTS.map((pt, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        setThought(pt);
                        setExpandedConcept(null);
                        triggerHaptic?.(10);
                      }}
                      className="px-2.5 py-1 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] text-white/70 whitespace-nowrap transition-all cursor-pointer"
                    >
                      {pt.slice(0, 32)}...
                    </button>
                  ))}
                </div>

                {/* Lighting & Lens Mood Boosters */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                  <span className="text-[10px] text-amber-300/80 uppercase font-bold tracking-wider shrink-0 flex items-center gap-1">
                    <Sun className="w-3 h-3" /> Lens:
                  </span>
                  {[
                    { label: 'Default', val: '' },
                    { label: 'Golden Hour', val: 'warm golden hour sunlight, soft volumetric rays' },
                    { label: 'Anamorphic Bokeh', val: '85mm anamorphic lens, creamy shallow depth of field bokeh' },
                    { label: 'Bioluminescent', val: 'ethereal bioluminescent ambient glow, deep twilight contrast' },
                    { label: 'Studio Rim Light', val: 'dramatic crisp rim lighting, ultra-detailed editorial finish' },
                  ].map((l) => (
                    <button
                      key={l.label}
                      type="button"
                      onClick={() => {
                        triggerHaptic?.(8);
                        setLightingModifier(l.val);
                      }}
                      className={`px-2.5 py-1 rounded-full border text-[11px] whitespace-nowrap transition cursor-pointer ${
                        lightingModifier === l.val
                          ? 'bg-amber-500/25 border-amber-400/50 text-amber-200 font-semibold'
                          : 'bg-white/5 border-white/10 text-white/60 hover:text-white'
                      }`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-xs text-red-200">
                  {errorMsg}
                </div>
              )}

              {expandedConcept && (
                <div className="p-4 rounded-2xl bg-cyan-950/20 border border-cyan-500/30 space-y-2.5 animate-scale-up">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                      Lily's Visual Concept: {expandedConcept.title}
                    </span>
                    <button
                      onClick={handleCopyPrompt}
                      className="text-[11px] text-white/50 hover:text-white flex items-center gap-1 cursor-pointer"
                    >
                      {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Layers className="w-3 h-3" />}
                      {copied ? 'Copied' : 'Copy prompt'}
                    </button>
                  </div>
                  <p className="text-xs text-white/80 leading-relaxed font-mono bg-black/30 p-2.5 rounded-xl border border-white/5">
                    {mediaType === 'picture' ? expandedConcept.visualPrompt : expandedConcept.motionPrompt}
                  </p>
                  {expandedConcept.directorNotes && (
                    <p className="text-[11px] text-cyan-200/60 italic">
                      Director Note: {expandedConcept.directorNotes}
                    </p>
                  )}
                </div>
              )}

              {/* Controls: Style & Aspect Ratio */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-white/80 flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-pink-400" />
                    Artistic Style
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {STYLE_OPTIONS.map((s) => (
                      <button
                        key={s.id}
                        onClick={() => {
                          setStyle(s.id);
                          triggerHaptic?.(10);
                        }}
                        className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                          style === s.id
                            ? 'bg-pink-500/20 border-pink-500/50 text-white'
                            : 'bg-white/5 border-white/5 text-white/60 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        <p className="text-xs font-bold">{s.label}</p>
                        <p className="text-[10px] text-white/40 truncate">{s.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-white/80 flex items-center gap-1.5">
                      <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                      Aspect Ratio
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {ASPECT_RATIOS.map((ar) => (
                        <button
                          key={ar.id}
                          onClick={() => {
                            setAspectRatio(ar.id);
                            triggerHaptic?.(10);
                          }}
                          className={`text-center p-2 rounded-xl border transition-all cursor-pointer ${
                            aspectRatio === ar.id
                              ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300'
                              : 'bg-white/5 border-white/5 text-white/60 hover:text-white hover:bg-white/10'
                          }`}
                        >
                          <p className="text-xs font-bold">{ar.label}</p>
                          <p className="text-[9px] text-white/40">{ar.desc}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  {mediaType === 'video' && (
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-white/80 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-purple-400" />
                        Video Motion Length
                      </label>
                      <div className="flex gap-2">
                        {(['5s', '10s'] as const).map((d) => (
                          <button
                            key={d}
                            onClick={() => {
                              setDuration(d);
                              triggerHaptic?.(10);
                            }}
                            className={`flex-1 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                              duration === d
                                ? 'bg-purple-500/20 border-purple-500/50 text-purple-300'
                                : 'bg-white/5 border-white/5 text-white/60 hover:text-white'
                            }`}
                          >
                            {d === '5s' ? '5s Fast Cut' : '10s Extended'}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <button
                onClick={() => handleGenerate()}
                disabled={isGenerating || !thought.trim()}
                className={`w-full py-3.5 rounded-2xl font-bold text-sm flex items-center justify-center gap-2.5 shadow-xl transition-all cursor-pointer ${
                  mediaType === 'picture'
                    ? 'bg-gradient-to-r from-pink-500 via-rose-500 to-amber-500 text-white shadow-pink-500/25 hover:brightness-110 active:scale-[0.99]'
                    : 'bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 text-white shadow-cyan-500/25 hover:brightness-110 active:scale-[0.99]'
                } disabled:opacity-50 disabled:pointer-events-none`}
              >
                {isGenerating ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>
                      {generationStep === 1
                        ? 'Envisioning Scene Dynamics...'
                        : generationStep === 2
                        ? 'Synthesizing Volumetric Shaders...'
                        : 'Rendering High-Definition Visual...'}
                    </span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>
                      {mediaType === 'picture' ? 'Generate Picture from Thought' : 'Generate Motion Video'}
                    </span>
                  </>
                )}
              </button>

              {createdItem && (
                <div className="p-4 rounded-3xl bg-[#141824] border border-white/10 space-y-4 animate-fade-in">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-white flex items-center gap-2 truncate">
                        <span>{createdItem.type === 'picture' ? '🖼️' : '🎬'}</span>
                        <span className="truncate">{createdItem.title}</span>
                      </h3>
                      <p className="text-[11px] text-white/50">
                        {createdItem.style.toUpperCase()} • Ratio {createdItem.aspectRatio}
                        {createdItem.duration ? ` • ${createdItem.duration}` : ''} • Stylized Vector/Motion Engine
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      {createdItem.type === 'picture' && (
                        <button
                          onClick={() => handleGenerate('video')}
                          disabled={isGenerating}
                          title="Turn this visual into an animated Motion Video"
                          className="px-2.5 py-1.5 rounded-xl bg-purple-500/20 hover:bg-purple-500/30 border border-purple-400/35 text-purple-200 text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Film className="w-3.5 h-3.5" />
                          <span>Animate</span>
                        </button>
                      )}
                      {createdItem.type === 'video' && (
                        <button
                          onClick={() => {
                            triggerHaptic?.(10);
                            setIsMuted((m) => !m);
                          }}
                          title={isMuted ? 'Unmute ambient motion score' : 'Mute ambient score'}
                          className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                            isMuted
                              ? 'bg-white/5 border-white/10 text-white/60 hover:text-white'
                              : 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300'
                          }`}
                        >
                          {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                        </button>
                      )}
                      <button
                        onClick={handleDownload}
                        disabled={isExportingVideo}
                        title={createdItem.type === 'video' ? 'Export video' : 'Download PNG artwork'}
                        className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/15 text-white/80 hover:text-white transition-colors text-xs flex items-center gap-1 cursor-pointer disabled:opacity-50"
                      >
                        {isExportingVideo ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin text-cyan-400" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                        <span className="hidden sm:inline">
                          {isExportingVideo ? 'Recording...' : 'Export'}
                        </span>
                      </button>
                      {onSendToChat && (
                        <button
                          onClick={handleSendResultToChat}
                          title="Send to Lily Chat"
                          className="px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs flex items-center gap-1.5 transition-colors shadow cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          Send to Chat
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Media Viewport */}
                  <div className="relative rounded-2xl overflow-hidden bg-black/60 border border-white/10 flex items-center justify-center max-h-[400px]">
                    {createdItem.type === 'picture' ? (
                      imgLoadError ? (
                        <div className="w-full py-12 flex flex-col items-center justify-center gap-2 text-center px-4">
                          <p className="text-xs text-red-300">Could not decode generated image frame.</p>
                          <button
                            type="button"
                            onClick={() => handleGenerate('picture')}
                            className="px-3 py-1.5 rounded-lg bg-cyan-500 text-black text-xs font-bold cursor-pointer"
                          >
                            Retry Generation
                          </button>
                        </div>
                      ) : (
                        <div className="relative w-full flex items-center justify-center group">
                          <img
                            src={createdItem.mediaUrl}
                            alt={createdItem.title}
                            onError={() => setImgLoadError(true)}
                            onClick={() => setZoomedImageUrl({ url: createdItem.mediaUrl, title: createdItem.title })}
                            className="w-full h-auto max-h-[380px] object-contain rounded-2xl cursor-zoom-in"
                          />
                          <button
                            type="button"
                            onClick={() => setZoomedImageUrl({ url: createdItem.mediaUrl, title: createdItem.title })}
                            className="absolute bottom-3 right-3 p-2 rounded-xl bg-black/70 hover:bg-black/90 text-white/85 border border-white/15 opacity-90 sm:opacity-0 group-hover:opacity-100 transition cursor-pointer"
                            title="Zoom artwork fullscreen"
                          >
                            <Maximize2 className="w-4 h-4" />
                          </button>
                        </div>
                      )
                    ) : (
                      (() => {
                        const isPortrait = createdItem.aspectRatio === '9:16';
                        const isSquare = createdItem.aspectRatio === '1:1';
                        const canvasW = isPortrait ? 405 : isSquare ? 640 : 720;
                        const canvasH = isPortrait ? 720 : isSquare ? 640 : 405;
                        const aspectClass = isPortrait
                          ? 'aspect-[9/16] max-h-[380px] w-auto'
                          : isSquare
                          ? 'aspect-square max-h-[380px] w-auto'
                          : 'aspect-video w-full';
                        return (
                          <div className={`relative flex items-center justify-center bg-black ${aspectClass}`}>
                            {createdItem.mediaUrl && createdItem.mediaUrl.startsWith('data:video') ? (
                              <video
                                src={createdItem.mediaUrl}
                                controls
                                autoPlay
                                loop
                                muted={isMuted}
                                className="w-full h-full object-contain rounded-2xl"
                              />
                            ) : (
                              <>
                                <canvas
                                  ref={canvasRef}
                                  width={canvasW}
                                  height={canvasH}
                                  className="w-full h-full object-cover rounded-2xl"
                                />
                                <button
                                  onClick={() => setIsPlayingVideo(!isPlayingVideo)}
                                  className="absolute inset-0 flex items-center justify-center bg-black/15 hover:bg-black/30 transition-colors group cursor-pointer"
                                >
                                  <div className="w-14 h-14 rounded-full bg-cyan-500/90 text-black flex items-center justify-center shadow-lg transform group-hover:scale-110 transition-transform">
                                    {isPlayingVideo ? (
                                      <Pause className="w-6 h-6 fill-current" />
                                    ) : (
                                      <Play className="w-6 h-6 fill-current ml-1" />
                                    )}
                                  </div>
                                </button>
                                <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-[11px] text-white/85 pointer-events-none">
                                  <span className="px-2 py-0.5 rounded-md bg-black/65 font-mono">
                                    {isPlayingVideo ? 'Playing Motion Render' : 'Paused (Tap to play)'}
                                  </span>
                                  <span className="px-2 py-0.5 rounded-md bg-black/65 font-mono">
                                    {createdItem.style.toUpperCase()} • {createdItem.duration || '5s'}
                                  </span>
                                </div>
                              </>
                            )}
                          </div>
                        );
                      })()
                    )}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-white/60">
                  Synthesized visions ({gallery.length})
                </p>
                <button
                  onClick={() => {
                    fetch('/api/imagine/gallery')
                      .then((r) => r.json())
                      .then((d) => setGallery(d.items || []));
                  }}
                  className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Refresh
                </button>
              </div>

              {gallery.length === 0 ? (
                <div className="py-16 text-center space-y-3">
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-white/40">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <p className="text-sm text-white/60">No visions created yet</p>
                  <p className="text-xs text-white/40 max-w-xs mx-auto">
                    Type any thought in the Imagine tab to create your first picture or motion video!
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {gallery.map((item) => {
                    const thumbSrc =
                      item.mediaUrl && !item.mediaUrl.startsWith('data:video')
                        ? item.mediaUrl
                        : item.posterUrl;
                    return (
                      <div
                        key={item.id}
                        className="group p-3 rounded-2xl bg-[#141724] border border-white/10 hover:border-cyan-500/40 transition-all flex flex-col justify-between"
                      >
                        <div className="space-y-2">
                          <div className="relative aspect-video rounded-xl overflow-hidden bg-black/40 border border-white/5">
                            {item.mediaUrl && item.mediaUrl.startsWith('data:video') ? (
                              <video src={item.mediaUrl} className="w-full h-full object-cover" />
                            ) : thumbSrc ? (
                              <img src={thumbSrc} alt={item.title} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-cyan-950/20 text-cyan-400">
                                <Film className="w-8 h-8 opacity-40" />
                              </div>
                            )}
                            <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/75 backdrop-blur-sm text-[10px] font-bold text-white uppercase tracking-wider">
                              {item.type}
                            </span>
                          </div>

                          <div>
                            <h4 className="text-xs font-bold text-white truncate">{item.title}</h4>
                            <p className="text-[11px] text-white/50 line-clamp-2 mt-0.5">"{item.thought}"</p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-3 mt-2 border-t border-white/5">
                          <span className="text-[10px] text-white/40 uppercase">{item.style}</span>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => {
                                triggerHaptic?.(12);
                                setThought(item.thought);
                                setMediaType(item.type);
                                if (STYLE_OPTIONS.some((s) => s.id === item.style)) setStyle(item.style);
                                setExpandedConcept(null);
                                setActiveTab('create');
                              }}
                              className="px-2 py-1 rounded-lg bg-pink-500/15 hover:bg-pink-500/25 text-xs text-pink-300 flex items-center gap-1 transition-colors cursor-pointer"
                              title="Remix this thought in composer"
                            >
                              <Wand2 className="w-3 h-3" />
                              Remix
                            </button>
                            <button
                              onClick={() => {
                                setCreatedItem(item);
                                setActiveTab('create');
                                if (item.type === 'video') setIsPlayingVideo(true);
                              }}
                              className="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-cyan-300 flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <Eye className="w-3 h-3" />
                              View
                            </button>
                            {onSendToChat && (
                              <button
                                onClick={() => {
                                  onSendToChat(`Look at this ${item.type} created from my thought: "${item.thought}"`, item);
                                  onClose();
                                }}
                                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/70 hover:text-white transition-colors cursor-pointer"
                                title="Send to chat"
                              >
                                <Send className="w-3 h-3" />
                              </button>
                            )}
                            <button
                              onClick={() => handleDeleteGalleryItem(item.id)}
                              className="p-1.5 rounded-lg bg-white/5 hover:bg-red-500/20 text-white/40 hover:text-red-300 transition-colors cursor-pointer"
                              title="Delete item"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Fullscreen Artwork Lightbox */}
        {zoomedImageUrl && (
          <div
            onClick={() => setZoomedImageUrl(null)}
            className="fixed inset-0 z-[60] bg-black/95 backdrop-blur-lg flex flex-col items-center justify-center p-4 animate-in fade-in"
          >
            <div className="w-full max-w-4xl flex items-center justify-between mb-3">
              <span className="text-sm font-bold text-white truncate">{zoomedImageUrl.title}</span>
              <button
                type="button"
                onClick={() => setZoomedImageUrl(null)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={zoomedImageUrl.url}
              alt={zoomedImageUrl.title}
              onClick={(e) => e.stopPropagation()}
              className="max-w-full max-h-[82dvh] object-contain rounded-2xl border border-white/15 shadow-2xl"
            />
          </div>
        )}
      </div>
    </div>
  );
};
