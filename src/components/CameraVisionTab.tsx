import React, { useState, useRef, useEffect } from 'react';
import {
  Camera,
  RefreshCw,
  Sparkles,
  Volume2,
  VolumeX,
  Share2,
  Copy,
  Check,
  AlertCircle,
  Image as ImageIcon,
  Send,
  FilePlus2,
  MessageSquare,
  History,
  Trash2,
  Languages,
  List,
  Lightbulb,
} from 'lucide-react';
import { VisionPreset, NoteItem } from '../types';

interface VisionHistoryItem {
  id: string;
  imageDataUrl: string;
  mode: VisionPreset;
  summary: string;
  timestamp: number;
}

interface CameraVisionTabProps {
  triggerHaptic: (pattern?: number | number[]) => void;
  shareContent: (data: { title: string; text: string }) => Promise<any>;
  onSendToChat?: (text: string, imageDataUrl?: string) => void;
}

function renderVisionMarkdown(text: string) {
  return text.split('\n').map((line, i) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={i} className="h-1.5" />;
    if (trimmed.startsWith('### ') || trimmed.startsWith('## ')) {
      return (
        <h4 key={i} className="font-syne font-bold text-xs uppercase tracking-wider text-cyan-300 mt-2.5 first:mt-0 mb-1">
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
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ') || /^\d+\.\s/.test(trimmed)) {
      return (
        <div key={i} className="flex items-start gap-2 my-0.5 pl-1 text-slate-200">
          <span className="text-[#ff4d94] font-bold">•</span>
          <span>{parts}</span>
        </div>
      );
    }
    return (
      <p key={i} className="my-0.5 leading-relaxed text-slate-200">
        {parts}
      </p>
    );
  });
}

export const CameraVisionTab: React.FC<CameraVisionTabProps> = ({
  triggerHaptic,
  shareContent,
  onSendToChat,
}) => {
  const [selectedMode, setSelectedMode] = useState<VisionPreset>('general');
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);
  const [customQuestion, setCustomQuestion] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [savedToNotes, setSavedToNotes] = useState(false);
  const [visionHistory, setVisionHistory] = useState<VisionHistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem('lily_vision_history');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);

  const presets: { id: VisionPreset; label: string; icon: string; desc: string }[] = [
    { id: 'general', label: 'Identify', icon: '🔍', desc: 'Identify objects, scenes & landmarks' },
    { id: 'ocr', label: 'Extract Text', icon: '📄', desc: 'Scan documents, signs & receipts' },
    { id: 'solve', label: 'Math / Logic', icon: '🧮', desc: 'Solve equations, code & puzzles' },
    { id: 'food_plant', label: 'Food & Plants', icon: '🌿', desc: 'Recognize flora, dishes & ingredients' },
    { id: 'troubleshoot', label: 'Android Help', icon: '🛠️', desc: 'Scan phone errors or tech hardware' },
  ];

  const startCamera = async (mode: 'environment' | 'user' = facingMode) => {
    setCameraError(null);
    try {
      if (videoRef.current?.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach((track) => track.stop());
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: mode },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setIsCameraActive(true);
      }
    } catch {
      setCameraError('Unable to access camera directly. You can upload an image from your gallery.');
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  useEffect(() => {
    startCamera();
    return () => {
      stopCamera();
      if (currentAudioRef.current) {
        currentAudioRef.current.pause();
      }
    };
  }, []);

  const flipCamera = () => {
    triggerHaptic(15);
    const newFacing = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(newFacing);
    startCamera(newFacing);
  };

  const capturePhoto = () => {
    triggerHaptic([20, 40]);
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);

    setCapturedImage(dataUrl);
    stopCamera();
    analyzeImage(dataUrl, selectedMode);
  };

  const handleGalleryUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    triggerHaptic(15);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setCapturedImage(dataUrl);
      stopCamera();
      analyzeImage(dataUrl, selectedMode);
    };
    reader.readAsDataURL(file);
  };

  const analyzeImage = async (imageDataUrl: string, mode: VisionPreset, overridePrompt?: string) => {
    setIsAnalyzing(true);
    setAnalysisResult(null);
    setSavedToNotes(false);

    try {
      const res = await fetch('/api/vision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: imageDataUrl,
          mimeType: 'image/jpeg',
          mode,
          prompt: overridePrompt || undefined,
        }),
      });

      if (!res.ok) {
        throw new Error(`Vision API error: ${res.status}`);
      }

      const data = await res.json();
      const resultText = data.text || 'No description returned.';
      setAnalysisResult(resultText);
      triggerHaptic(20);

      // Save to Recent Scans History (cap at 6 items)
      const newEntry: VisionHistoryItem = {
        id: `vscan-${Date.now()}`,
        imageDataUrl,
        mode,
        summary: resultText,
        timestamp: Date.now(),
      };
      setVisionHistory((prev) => {
        const filtered = prev.filter((item) => item.imageDataUrl !== imageDataUrl || item.mode !== mode);
        const updated = [newEntry, ...filtered].slice(0, 6);
        try {
          localStorage.setItem('lily_vision_history', JSON.stringify(updated));
        } catch {
          try {
            localStorage.setItem('lily_vision_history', JSON.stringify(updated.slice(0, 3)));
          } catch {}
        }
        return updated;
      });
    } catch (err: any) {
      setAnalysisResult(`Analysis failed: ${err.message || 'Please check connection'}`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAskCustomQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!capturedImage || !customQuestion.trim() || isAnalyzing) return;
    triggerHaptic(15);
    const q = customQuestion.trim();
    setCustomQuestion('');
    analyzeImage(capturedImage, selectedMode, q);
  };

  const retakePhoto = () => {
    triggerHaptic(15);
    setCapturedImage(null);
    setAnalysisResult(null);
    setCustomQuestion('');
    setSavedToNotes(false);
    if (currentAudioRef.current) {
      currentAudioRef.current.pause();
      setIsPlayingAudio(false);
    }
    startCamera(facingMode);
  };

  const speakResult = async () => {
    if (!analysisResult) return;
    triggerHaptic(15);

    if (isPlayingAudio) {
      if (currentAudioRef.current) {
        currentAudioRef.current.pause();
        currentAudioRef.current = null;
      }
      setIsPlayingAudio(false);
      return;
    }

    setIsPlayingAudio(true);
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: analysisResult.slice(0, 800),
          voice: 'Kore',
        }),
      });
      const data = await res.json();
      if (data.audio) {
        const audio = new Audio(`data:audio/wav;base64,${data.audio}`);
        currentAudioRef.current = audio;
        audio.onended = () => setIsPlayingAudio(false);
        audio.onerror = () => setIsPlayingAudio(false);
        await audio.play();
      } else {
        throw new Error('TTS error');
      }
    } catch {
      if ('speechSynthesis' in window) {
        const u = new SpeechSynthesisUtterance(analysisResult.slice(0, 500));
        u.onend = () => setIsPlayingAudio(false);
        u.onerror = () => setIsPlayingAudio(false);
        window.speechSynthesis.speak(u);
      } else {
        setIsPlayingAudio(false);
      }
    }
  };

  const copyResult = () => {
    if (!analysisResult) return;
    triggerHaptic(15);
    navigator.clipboard.writeText(analysisResult);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleSaveToNotes = () => {
    if (!analysisResult) return;
    triggerHaptic([15, 25]);
    try {
      const existing: NoteItem[] = JSON.parse(localStorage.getItem('lily_notes') || '[]');
      const presetLabel = presets.find((p) => p.id === selectedMode)?.label || 'Vision Scan';
      const newNote: NoteItem = {
        id: `vision-note-${Date.now()}`,
        title: `📷 ${presetLabel} Scan (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`,
        content: analysisResult,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        tags: ['vision', selectedMode],
      };
      localStorage.setItem('lily_notes', JSON.stringify([newNote, ...existing]));
      setSavedToNotes(true);
      setTimeout(() => setSavedToNotes(false), 3000);
    } catch {}
  };

  const handleDiscussInChat = () => {
    if (!capturedImage || !onSendToChat) return;
    triggerHaptic(20);
    const context = analysisResult
      ? `Here is what Lily Vision scanned (${selectedMode} mode):\n\n${analysisResult.slice(0, 600)}\n\nLet's discuss this photo further!`
      : `Analyze this photo from my camera (${selectedMode} mode).`;
    onSendToChat(context, capturedImage);
  };

  return (
    <div className="flex flex-col flex-1 h-full min-h-0 w-full max-w-xl mx-auto overflow-y-auto px-3 py-3 space-y-3 pb-4">
      <canvas ref={canvasRef} className="hidden" />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleGalleryUpload}
      />

      {/* Preset selector bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1 shrink-0">
        {presets.map((preset) => (
          <button
            key={preset.id}
            onClick={() => {
              triggerHaptic(10);
              setSelectedMode(preset.id);
              if (capturedImage && !isAnalyzing) {
                analyzeImage(capturedImage, preset.id);
              }
            }}
            className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition active:scale-95 cursor-pointer ${
              selectedMode === preset.id
                ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 text-white border-cyan-400/40 shadow-sm'
                : 'bg-slate-900/80 text-slate-300 border-slate-800 hover:bg-slate-800'
            }`}
          >
            <span>{preset.icon}</span>
            <span>{preset.label}</span>
          </button>
        ))}
      </div>

      {/* Viewfinder / Preview Card */}
      <div className="relative aspect-[4/3] w-full shrink-0 rounded-2xl overflow-hidden bg-black border border-slate-800 shadow-xl flex items-center justify-center">
        {capturedImage ? (
          <img src={capturedImage} alt="Captured" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full relative">
            <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />

            {isCameraActive && (
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                <div className="w-48 h-48 sm:w-56 sm:h-56 border-2 border-cyan-400/60 rounded-3xl relative animate-pulse">
                  <div className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-cyan-400 rounded-tl-xl" />
                  <div className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-cyan-400 rounded-tr-xl" />
                  <div className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-cyan-400 rounded-bl-xl" />
                  <div className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-cyan-400 rounded-br-xl" />
                  <div className="absolute inset-x-4 top-1/2 h-[1px] bg-cyan-400/30" />
                  <div className="absolute inset-y-4 left-1/2 w-[1px] bg-cyan-400/30" />
                </div>
              </div>
            )}

            {isCameraActive && (
              <div className="absolute top-3 right-3 flex items-center gap-2">
                <button
                  onClick={flipCamera}
                  className="p-2.5 rounded-full bg-black/60 backdrop-blur-md text-white border border-white/20 active:scale-90 transition cursor-pointer"
                  title="Switch Front/Back Lens"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {cameraError && !capturedImage && (
          <div className="p-4 text-center max-w-xs space-y-3">
            <AlertCircle className="w-10 h-10 text-amber-400 mx-auto" />
            <p className="text-xs text-slate-300">{cameraError}</p>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-medium text-xs transition cursor-pointer"
            >
              Choose from Android Gallery
            </button>
          </div>
        )}
      </div>

      {/* Shutter / Capture Controls Bar */}
      {!capturedImage ? (
        <div className="flex items-center justify-around py-2 shrink-0">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex flex-col items-center gap-1 text-slate-400 hover:text-white active:scale-95 transition cursor-pointer"
          >
            <div className="w-11 h-11 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center">
              <ImageIcon className="w-5 h-5 text-slate-300" />
            </div>
            <span className="text-[11px]">Gallery</span>
          </button>

          <button
            onClick={capturePhoto}
            disabled={!isCameraActive}
            className="w-18 h-18 rounded-full border-4 border-white/80 p-1 flex items-center justify-center shadow-lg active:scale-95 transition disabled:opacity-40 cursor-pointer"
            title="Take Photo"
          >
            <div className="w-full h-full rounded-full bg-gradient-to-tr from-cyan-400 to-indigo-500 flex items-center justify-center shadow-inner">
              <Camera className="w-7 h-7 text-white" />
            </div>
          </button>

          <button
            onClick={flipCamera}
            className="flex flex-col items-center gap-1 text-slate-400 hover:text-white active:scale-95 transition cursor-pointer"
          >
            <div className="w-11 h-11 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center">
              <RefreshCw className="w-5 h-5 text-slate-300" />
            </div>
            <span className="text-[11px]">Flip</span>
          </button>
        </div>
      ) : (
        <div className="space-y-2.5 shrink-0">
          <div className="flex items-center justify-between gap-2.5">
            <button
              onClick={retakePhoto}
              className="flex-1 py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-200 font-medium text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <Camera className="w-4 h-4" />
              <span>Retake</span>
            </button>

            <button
              onClick={() => analyzeImage(capturedImage, selectedMode)}
              disabled={isAnalyzing}
              className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 text-white font-medium text-xs flex items-center justify-center gap-1.5 shadow-md transition disabled:opacity-50 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Re-scan</span>
            </button>

            {onSendToChat && (
              <button
                onClick={handleDiscussInChat}
                className="flex-1 py-2.5 px-3 rounded-xl bg-[#ff4d94] hover:bg-[#ff3385] text-[#0c0c0e] font-bold text-xs flex items-center justify-center gap-1.5 shadow-md transition cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>In Chat</span>
              </button>
            )}
          </div>

          {/* Custom Follow-Up Question about this photo */}
          <form onSubmit={handleAskCustomQuestion} className="flex items-center gap-2">
            <input
              type="text"
              value={customQuestion}
              onChange={(e) => setCustomQuestion(e.target.value)}
              placeholder="Ask anything specific about this photo..."
              className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
            <button
              type="submit"
              disabled={isAnalyzing || !customQuestion.trim()}
              className="px-3 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-[#0c0c0e] font-bold text-xs flex items-center gap-1 disabled:opacity-40 transition cursor-pointer shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Ask</span>
            </button>
          </form>
        </div>
      )}

      {isAnalyzing && (
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-cyan-500/30 flex items-center gap-3 animate-pulse">
          <Sparkles className="w-5 h-5 text-cyan-400 animate-spin shrink-0" />
          <div className="text-xs">
            <p className="font-semibold text-white">Lily Vision is analyzing...</p>
            <p className="text-slate-400">Processing high-resolution visual tokens</p>
          </div>
        </div>
      )}

      {analysisResult && !isAnalyzing && (
        <div className="p-4 sm:p-5 rounded-3xl bg-slate-900/60 backdrop-blur-2xl border border-white/10 shadow-xl space-y-3 animate-in fade-in">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <div className="flex items-center gap-1.5 font-bold text-xs text-white">
              <Sparkles className="w-3.5 h-3.5 text-pink-400" />
              <span>Vision Breakdown</span>
            </div>

            <div className="flex items-center gap-1 text-slate-400">
              <button
                onClick={handleSaveToNotes}
                className={`px-2 py-1 rounded-lg text-[10px] font-semibold flex items-center gap-1 transition cursor-pointer ${
                  savedToNotes
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'hover:bg-slate-800 text-slate-300 hover:text-emerald-300'
                }`}
                title="Save scan to Memos & Notes"
              >
                {savedToNotes ? <Check className="w-3.5 h-3.5" /> : <FilePlus2 className="w-3.5 h-3.5" />}
                <span>{savedToNotes ? 'Saved!' : 'Save Note'}</span>
              </button>

              <button
                onClick={speakResult}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-pink-400 transition cursor-pointer"
                title="Speak result"
              >
                {isPlayingAudio ? (
                  <VolumeX className="w-4 h-4 text-pink-400 animate-pulse" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>

              <button
                onClick={copyResult}
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition cursor-pointer"
                title="Copy text"
              >
                {isCopied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
              </button>

              <button
                onClick={() =>
                  shareContent({
                    title: 'Lily Vision Analysis',
                    text: analysisResult,
                  })
                }
                className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition cursor-pointer"
                title="Share to Android apps"
              >
                <Share2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Quick Lens Actions */}
          {capturedImage && (
            <div className="flex flex-wrap items-center gap-1.5 pb-1">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(12);
                  analyzeImage(
                    capturedImage,
                    'ocr',
                    'Detect any visible text in this image and translate all of it accurately into natural English, preserving structure.'
                  );
                }}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 text-[11px] font-semibold transition cursor-pointer"
              >
                <Languages className="w-3 h-3" />
                <span>Translate to English</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(12);
                  analyzeImage(
                    capturedImage,
                    selectedMode,
                    'Extract only the crisp, structured key facts and specifications from this image as concise Markdown bullets.'
                  );
                }}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/30 text-purple-300 text-[11px] font-semibold transition cursor-pointer"
              >
                <List className="w-3 h-3" />
                <span>Extract Bullets</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(12);
                  analyzeImage(
                    capturedImage,
                    selectedMode,
                    'Explain what is shown in this image in simple, crystal-clear everyday language (ELI5 style) in under 5 sentences.'
                  );
                }}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-[11px] font-semibold transition cursor-pointer"
              >
                <Lightbulb className="w-3 h-3" />
                <span>Explain Simply (ELI5)</span>
              </button>
            </div>
          )}

          <div className="text-xs sm:text-sm max-h-80 overflow-y-auto pr-1 custom-scrollbar">
            {renderVisionMarkdown(analysisResult)}
          </div>
        </div>
      )}

      {/* Recent Scans Strip */}
      {visionHistory.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-2.5 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
              <History className="w-3.5 h-3.5 text-cyan-400" />
              <span>Recent Vision Scans ({visionHistory.length})</span>
            </div>
            <button
              type="button"
              onClick={() => {
                triggerHaptic(12);
                setVisionHistory([]);
                localStorage.removeItem('lily_vision_history');
              }}
              className="flex items-center gap-1 text-[10px] font-semibold text-slate-400 hover:text-rose-400 transition cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>Clear History</span>
            </button>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {visionHistory.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  triggerHaptic(10);
                  stopCamera();
                  setCapturedImage(item.imageDataUrl);
                  setSelectedMode(item.mode);
                  setAnalysisResult(item.summary);
                  setSavedToNotes(false);
                }}
                className={`group shrink-0 w-24 rounded-xl overflow-hidden border text-left transition cursor-pointer ${
                  capturedImage === item.imageDataUrl && analysisResult === item.summary
                    ? 'border-cyan-400 ring-1 ring-cyan-400/50'
                    : 'border-slate-700 hover:border-cyan-400/50'
                }`}
              >
                <div className="relative h-14 bg-black">
                  <img src={item.imageDataUrl} alt={item.mode} className="w-full h-full object-cover" />
                  <span className="absolute bottom-1 left-1 px-1.5 py-0.2 rounded bg-black/75 text-[9px] font-bold uppercase text-cyan-300">
                    {item.mode.replace('_', ' ')}
                  </span>
                </div>
                <div className="p-1.5 bg-slate-950 text-[9px] text-slate-400 truncate">
                  {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
