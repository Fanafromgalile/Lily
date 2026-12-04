import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  PhoneOff,
  Sparkles,
  Volume2,
  Radio,
  AlertCircle,
  Eye,
  Sliders,
  Flame,
  User,
  Heart,
  Smile,
  Lightbulb,
  Compass,
  Music,
  VolumeX,
  Clock,
  Check,
  Send,
  MessageCircleHeart,
  Coffee,
  Shield,
  Hourglass,
  MessageSquare,
  Copy,
  FileText,
  X,
} from 'lucide-react';
import { floatTo16BitPCM, pcmToBase64, LiveAudioPlayer } from '../utils/audioStream';
import { LilyMood } from '../types';
import { LilySpeakingAvatar } from './LilySpeakingAvatar';
import { AudioWaveformVisualizer } from './AudioWaveformVisualizer';
import { MoodSoundscapeEngine, SOUNDSCAPE_PRESETS } from '../utils/soundscapeEngine';

type MoodType = LilyMood;
export type TurnPacingMode = 'snappy' | 'natural' | 'patient' | 'push_to_finish';

interface MoodConfig {
  id: MoodType;
  emoji: string;
  label: string;
  auraGradient: string;
  shadowColor: string;
  ambientLight: string;
}

const MOODS: Record<MoodType, MoodConfig> = {
  cheerful: {
    id: 'cheerful',
    emoji: '🌸',
    label: 'Cheerful & Warm',
    auraGradient: 'from-pink-500 via-rose-400 to-purple-500',
    shadowColor: 'shadow-pink-500/50',
    ambientLight: 'rgba(244, 114, 182, 0.55)',
  },
  thoughtful: {
    id: 'thoughtful',
    emoji: '💡',
    label: 'Thoughtful & Focused',
    auraGradient: 'from-violet-500 via-purple-600 to-indigo-500',
    shadowColor: 'shadow-purple-500/50',
    ambientLight: 'rgba(168, 85, 247, 0.55)',
  },
  empathetic: {
    id: 'empathetic',
    emoji: '💖',
    label: 'Empathetic & Caring',
    auraGradient: 'from-rose-400 via-pink-500 to-amber-400',
    shadowColor: 'shadow-rose-500/50',
    ambientLight: 'rgba(251, 113, 133, 0.55)',
  },
  playful: {
    id: 'playful',
    emoji: '✨',
    label: 'Playful & Witty',
    auraGradient: 'from-amber-400 via-pink-500 to-purple-500',
    shadowColor: 'shadow-amber-500/40',
    ambientLight: 'rgba(251, 191, 36, 0.5)',
  },
  curious: {
    id: 'curious',
    emoji: '🔮',
    label: 'Curious & Attentive',
    auraGradient: 'from-cyan-400 via-teal-400 to-indigo-500',
    shadowColor: 'shadow-cyan-500/50',
    ambientLight: 'rgba(56, 189, 248, 0.5)',
  },
};

const MOOD_COLOR_PALETTES: Record<
  MoodType,
  {
    primary: [number, number, number];
    secondary: [number, number, number];
    accent: [number, number, number];
  }
> = {
  cheerful: {
    primary: [244, 114, 182],
    secondary: [192, 132, 252],
    accent: [251, 113, 133],
  },
  thoughtful: {
    primary: [168, 85, 247],
    secondary: [99, 102, 241],
    accent: [192, 132, 252],
  },
  empathetic: {
    primary: [251, 113, 133],
    secondary: [244, 114, 182],
    accent: [245, 158, 11],
  },
  playful: {
    primary: [245, 158, 11],
    secondary: [236, 72, 153],
    accent: [168, 85, 247],
  },
  curious: {
    primary: [56, 189, 248],
    secondary: [45, 212, 191],
    accent: [99, 102, 241],
  },
};

interface LiveVoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  triggerHaptic: (pattern?: number | number[]) => void;
  currentMood?: LilyMood;
  onMoodChange?: (mood: LilyMood) => void;
  voicePersona?: string;
  onSaveTranscriptToChat?: (transcriptText: string) => void;
}

export const LiveVoiceModal: React.FC<LiveVoiceModalProps> = ({
  isOpen,
  onClose,
  triggerHaptic,
  currentMood: parentMood = 'cheerful',
  onMoodChange,
  voicePersona = 'Aoede',
  onSaveTranscriptToChat,
}) => {
  const [status, setStatus] = useState<
    'connecting' | 'listening' | 'speaking' | 'muted' | 'error' | 'permission_denied'
  >('connecting');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [volumeLevel, setVolumeLevel] = useState(0);
  const [lilySpeechLevel, setLilySpeechLevel] = useState(0);
  const [userSpeechLevel, setUserSpeechLevel] = useState(0);
  const [visualMode, setVisualMode] = useState<'realistic' | 'aurora'>('realistic');
  const [currentMood, setCurrentMood] = useState<MoodType>(parentMood);
  const [isRequestingPermission, setIsRequestingPermission] = useState(false);
  const [isSoundscapeMuted, setIsSoundscapeMuted] = useState(false);
  const [soundscapeVolume, setSoundscapeVolume] = useState(0.12);

  // Conversational Pacing & Rapid Response State (Default to Snappy 0.45s for instant feel)
  const [pacingMode, setPacingMode] = useState<TurnPacingMode>('snappy');
  const [isHoldingFloor, setIsHoldingFloor] = useState(false);
  const [holdingFloorSeconds, setHoldingFloorSeconds] = useState(0);
  const [showPacingMenu, setShowPacingMenu] = useState(false);
  const [showStarters, setShowStarters] = useState(true);
  const [isThinkingTurn, setIsThinkingTurn] = useState(false);
  const [liveCaption, setLiveCaption] = useState<string>('');
  const [callTranscript, setCallTranscript] = useState<string[]>([]);
  const [whisperInput, setWhisperInput] = useState('');
  const [showTranscript, setShowTranscript] = useState(false);
  const [copiedTranscript, setCopiedTranscript] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const playerRef = useRef<LiveAudioPlayer | null>(null);
  const soundscapeEngineRef = useRef<MoodSoundscapeEngine | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const inputAnalyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const isMutedRef = useRef(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // Turn-taking and Patience refs
  const pacingModeRef = useRef<TurnPacingMode>(pacingMode);
  const userHasSpokenInTurnRef = useRef(false);
  const silenceTimeoutRef = useRef<number | null>(null);
  const consecutiveLoudFramesRef = useRef(0);

  // High-frequency animation refs for 60fps speech reactivity without component re-renders
  const statusRef = useRef(status);
  const lilySpeechLevelRef = useRef(lilySpeechLevel);
  const currentMoodRef = useRef(currentMood);

  useEffect(() => {
    statusRef.current = status;
    if (status === 'speaking') {
      setIsHoldingFloor(false);
      userHasSpokenInTurnRef.current = false;
      if (silenceTimeoutRef.current) {
        clearTimeout(silenceTimeoutRef.current);
        silenceTimeoutRef.current = null;
      }
    }
  }, [status]);

  useEffect(() => {
    lilySpeechLevelRef.current = lilySpeechLevel;
  }, [lilySpeechLevel]);

  useEffect(() => {
    currentMoodRef.current = currentMood;
  }, [currentMood]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    pacingModeRef.current = pacingMode;
  }, [pacingMode]);

  // Synchronize mood with parent
  useEffect(() => {
    if (parentMood) {
      setCurrentMood(parentMood);
    }
  }, [parentMood]);

  // Ambient soundscape initialization and lifecycle
  useEffect(() => {
    if (!isOpen) return;

    const engine = new MoodSoundscapeEngine(currentMood);
    soundscapeEngineRef.current = engine;
    engine.setVolume(soundscapeVolume);
    engine.setMuted(isSoundscapeMuted);
    engine.start().catch((err) => console.warn('Soundscape startup error:', err));

    return () => {
      engine.stop();
      soundscapeEngineRef.current = null;
    };
  }, [isOpen]);

  // Update soundscape parameters dynamically whenever Lily's mood aura shifts
  useEffect(() => {
    if (soundscapeEngineRef.current) {
      soundscapeEngineRef.current.setMood(currentMood);
    }
  }, [currentMood]);

  // Handle soundscape volume and mute preferences
  useEffect(() => {
    if (soundscapeEngineRef.current) {
      soundscapeEngineRef.current.setVolume(soundscapeVolume);
      soundscapeEngineRef.current.setMuted(isSoundscapeMuted);
    }
  }, [soundscapeVolume, isSoundscapeMuted]);

  // Dynamic soundscape ducking: gently lower ambient bed during speech for clarity
  useEffect(() => {
    const isVoiceActive = status === 'speaking' || lilySpeechLevel > 0.05 || userSpeechLevel > 0.05;
    soundscapeEngineRef.current?.duck(isVoiceActive);
  }, [status, lilySpeechLevel, userSpeechLevel]);

  const handleMoodSelect = (moodKey: MoodType) => {
    triggerHaptic(10);
    setCurrentMood(moodKey);
    onMoodChange?.(moodKey);
  };

  // Dynamically change Lily's reaction mood as conversation flows
  useEffect(() => {
    if (status === 'speaking') {
      const speakingMoods: MoodType[] = ['cheerful', 'empathetic', 'thoughtful', 'playful'];
      const randomMood = speakingMoods[Math.floor(Math.random() * speakingMoods.length)];
      setCurrentMood(randomMood);
      onMoodChange?.(randomMood);
    } else if (status === 'listening') {
      setCurrentMood('empathetic');
      onMoodChange?.('empathetic');
    }
  }, [status, onMoodChange]);

  // Dynamic Background Fluid Movement & Responsive Voice Motion
  useEffect(() => {
    if (!isOpen) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;
    let smoothedIntensity = 0;

    const particles = Array.from({ length: 42 }, () => ({
      x: Math.random(),
      y: Math.random(),
      size: 1.0 + Math.random() * 2.2,
      baseVy: 0.0006 + Math.random() * 0.0012,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.2 + Math.random() * 0.45,
    }));

    const render = () => {
      const isSpeaking = statusRef.current === 'speaking';
      const speechLevel = lilySpeechLevelRef.current;
      const moodKey = currentMoodRef.current;
      const palette = MOOD_COLOR_PALETTES[moodKey] || MOOD_COLOR_PALETTES.cheerful;

      const targetIntensity = isSpeaking ? Math.max(0.35, Math.min(1.0, speechLevel * 1.6)) : 0.04;
      smoothedIntensity += (targetIntensity - smoothedIntensity) * 0.14;

      const speedStep = 0.01 + smoothedIntensity * 0.042;
      time += speedStep;

      const w = (canvas.width = canvas.offsetWidth || 340);
      const h = (canvas.height = canvas.offsetHeight || 500);

      ctx.clearRect(0, 0, w, h);

      const [p1r, p1g, p1b] = palette.primary;
      const [s2r, s2g, s2b] = palette.secondary;
      const [a3r, a3g, a3b] = palette.accent;

      // 1. Primary Swirling Aurora Blob
      const orb1X = w * 0.5 + Math.sin(time * 0.9) * (w * (0.16 + smoothedIntensity * 0.22));
      const orb1Y = h * 0.38 + Math.cos(time * 0.7) * (h * (0.12 + smoothedIntensity * 0.16));
      const orb1Radius = w * (0.52 + smoothedIntensity * 0.38);

      const grad1 = ctx.createRadialGradient(orb1X, orb1Y, 15, orb1X, orb1Y, orb1Radius);
      grad1.addColorStop(0, `rgba(${p1r}, ${p1g}, ${p1b}, ${0.38 + smoothedIntensity * 0.44})`);
      grad1.addColorStop(0.55, `rgba(${s2r}, ${s2g}, ${s2b}, ${0.16 + smoothedIntensity * 0.26})`);
      grad1.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = grad1;
      ctx.beginPath();
      ctx.arc(orb1X, orb1Y, orb1Radius, 0, Math.PI * 2);
      ctx.fill();

      // 2. Secondary Harmonic Swirling Blob
      const orb2X = w * 0.5 + Math.cos(time * 1.15 + 1.8) * (w * (0.22 + smoothedIntensity * 0.2));
      const orb2Y = h * 0.42 + Math.sin(time * 0.85 + 2.3) * (h * (0.18 + smoothedIntensity * 0.18));
      const orb2Radius = w * (0.46 + smoothedIntensity * 0.3);

      const grad2 = ctx.createRadialGradient(orb2X, orb2Y, 20, orb2X, orb2Y, orb2Radius);
      grad2.addColorStop(0, `rgba(${s2r}, ${s2g}, ${s2b}, ${0.3 + smoothedIntensity * 0.4})`);
      grad2.addColorStop(0.6, `rgba(${a3r}, ${a3g}, ${a3b}, ${0.12 + smoothedIntensity * 0.22})`);
      grad2.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = grad2;
      ctx.beginPath();
      ctx.arc(orb2X, orb2Y, orb2Radius, 0, Math.PI * 2);
      ctx.fill();

      // 3. Floating Cosmic Particles
      particles.forEach((p) => {
        p.y -= p.baseVy * (1 + smoothedIntensity * 4.5);
        p.x += Math.sin(time * 2.5 + p.phase) * (0.0008 + smoothedIntensity * 0.0035);

        if (p.y < -0.05) {
          p.y = 1.05;
          p.x = Math.random();
        }

        const px = p.x * w;
        const py = p.y * h;
        const pAlpha = p.alpha * (1 + smoothedIntensity * 1.8);
        const pRadius = p.size * (1 + smoothedIntensity * 0.6);

        ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.9, pAlpha)})`;
        ctx.beginPath();
        ctx.arc(px, py, pRadius, 0, Math.PI * 2);
        ctx.fill();
      });

      animFrameRef.current = requestAnimationFrame(render);
    };

    animFrameRef.current = requestAnimationFrame(render);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isOpen]);

  const requestMicrophoneAndConnect = async () => {
    triggerHaptic(15);
    setIsRequestingPermission(true);
    setErrorMessage(null);
    setStatus('connecting');

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setStatus('error');
        setErrorMessage('Your browser environment does not support audio input.');
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      if (!playerRef.current) {
        playerRef.current = new LiveAudioPlayer();
      }
      await playerRef.current.resume();

      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const inputCtx = new AudioContextClass({ sampleRate: 16000 });
      inputAudioCtxRef.current = inputCtx;

      const source = inputCtx.createMediaStreamSource(stream);

      // AnalyserNode for real-time visualization
      const inputAnalyser = inputCtx.createAnalyser();
      inputAnalyser.fftSize = 128;
      inputAnalyser.smoothingTimeConstant = 0.75;
      inputAnalyserRef.current = inputAnalyser;
      source.connect(inputAnalyser);

      const processor = inputCtx.createScriptProcessor(1024, 1, 1);
      source.connect(processor);
      processor.connect(inputCtx.destination);

      // Smart Voice Activity & Snappy Low-Latency Turn-Taking Logic
      processor.onaudioprocess = (e) => {
        if (isMutedRef.current || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;

        const channelData = e.inputBuffer.getChannelData(0);

        // Calculate Root-Mean-Square (RMS) audio energy
        let sumSquares = 0;
        for (let i = 0; i < channelData.length; i++) {
          sumSquares += channelData[i] * channelData[i];
        }
        const rms = Math.sqrt(sumSquares / channelData.length);
        const level = Math.min(1, rms * 6);
        setVolumeLevel(level);
        setUserSpeechLevel(level);

        const currentStatus = statusRef.current;
        const currentPacing = pacingModeRef.current;

        // 1. ECHO SHIELD: When Lily is actively speaking, only allow intentional human interruption
        if (currentStatus === 'speaking') {
          if (rms > 0.14) {
            consecutiveLoudFramesRef.current += 1;
            if (consecutiveLoudFramesRef.current >= 2) {
              // Deliberate user interruption: interrupt playback & start fresh voice turn
              playerRef.current?.interrupt();
              setStatus('listening');
              setIsThinkingTurn(false);
              wsRef.current.send(JSON.stringify({ interrupt: true }));
              const pcmBuffer = floatTo16BitPCM(channelData);
              wsRef.current.send(JSON.stringify({ audio: pcmToBase64(pcmBuffer) }));
              userHasSpokenInTurnRef.current = true;
            }
          } else {
            consecutiveLoudFramesRef.current = 0;
            return;
          }
          return;
        }

        // 2. LISTENING MODE & SNAPPY TURN RESPONSIVENESS
        const SPEECH_THRESHOLD = 0.020; // Vocal energy threshold above room noise
        const isSpeakingNow = rms >= SPEECH_THRESHOLD;

        if (isSpeakingNow) {
          // User is actively speaking
          userHasSpokenInTurnRef.current = true;
          setIsHoldingFloor(false);

          if (silenceTimeoutRef.current) {
            clearTimeout(silenceTimeoutRef.current);
            silenceTimeoutRef.current = null;
          }

          // Forward user voice audio chunk to Gemini 4 Hydrogen Live pipeline
          const pcmBuffer = floatTo16BitPCM(channelData);
          wsRef.current.send(JSON.stringify({ audio: pcmToBase64(pcmBuffer) }));
        } else {
          // Audio is quiet / paused
          if (userHasSpokenInTurnRef.current) {
            if (currentPacing === 'push_to_finish') {
              setIsHoldingFloor(true);
            } else {
              setIsHoldingFloor(true);

              if (!silenceTimeoutRef.current) {
                const waitDuration =
                  currentPacing === 'snappy'
                    ? 180
                    : currentPacing === 'natural'
                    ? 350
                    : 850;

                silenceTimeoutRef.current = window.setTimeout(() => {
                  setIsHoldingFloor(false);
                  userHasSpokenInTurnRef.current = false;
                  silenceTimeoutRef.current = null;
                  if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
                    setIsThinkingTurn(true);
                    wsRef.current.send(JSON.stringify({ endOfTurn: true }));
                  }
                }, waitDuration);
              }
            }
          }
        }
      };

      setStatus('listening');
      triggerHaptic(15);
    } catch (err: any) {
      console.warn('Microphone access request result:', err.name || err.message);
      if (
        err.name === 'NotAllowedError' ||
        err.name === 'PermissionDeniedError' ||
        err.message?.toLowerCase().includes('permission denied')
      ) {
        setStatus('permission_denied');
        setErrorMessage('Microphone access is blocked or denied. Please grant permission in your browser.');
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setStatus('error');
        setErrorMessage('No microphone device detected on this system.');
      } else {
        setStatus('error');
        setErrorMessage(err.message || 'Could not access Android microphone.');
      }
    } finally {
      setIsRequestingPermission(false);
    }
  };

  // Live WebSocket Connection and Audio
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    setStatus('connecting');
    setErrorMessage(null);
    triggerHaptic(20);

    const player = new LiveAudioPlayer();
    playerRef.current = player;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const customPersona = localStorage.getItem('lily_custom_persona') || '';
    const wsUrl = `${protocol}//${window.location.host}/live?voice=${encodeURIComponent(
      voicePersona || 'Aoede'
    )}&engine=hydrogen${customPersona ? `&persona=${encodeURIComponent(customPersona)}` : ''}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = async () => {
      if (!isMounted) return;
      try {
        await requestMicrophoneAndConnect();
      } catch (err) {}
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.status === 'thinking') {
          setIsThinkingTurn(true);
        }
        if (msg.replyText) {
          setLiveCaption(msg.replyText);
          setCallTranscript((prev) =>
            prev[prev.length - 1] === msg.replyText ? prev : [...prev, msg.replyText]
          );
        }
        if (msg.audio) {
          setIsThinkingTurn(false);
          setStatus('speaking');
          player.playChunk(msg.audio);
        }
        if (msg.fallbackSpeakText && 'speechSynthesis' in window) {
          setIsThinkingTurn(false);
          setStatus('speaking');
          setCallTranscript((prev) =>
            prev[prev.length - 1] === msg.fallbackSpeakText ? prev : [...prev, msg.fallbackSpeakText]
          );
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(msg.fallbackSpeakText);
          utterance.rate = 1.05;
          utterance.onend = () => setStatus('listening');
          utterance.onerror = () => setStatus('listening');
          window.speechSynthesis.speak(utterance);
        }
        if (msg.interrupted) {
          player.interrupt();
          setIsThinkingTurn(false);
          setStatus('listening');
          setIsHoldingFloor(false);
          userHasSpokenInTurnRef.current = false;
        }
        if (msg.turnComplete) {
          setIsThinkingTurn(false);
          setStatus('listening');
          setIsHoldingFloor(false);
          userHasSpokenInTurnRef.current = false;
        }
        if (msg.error) {
          setIsThinkingTurn(false);
          setStatus('error');
          setErrorMessage(msg.error);
        }
      } catch (err) {
        console.error('Error handling WebSocket message:', err);
      }
    };

    ws.onerror = () => {
      setIsThinkingTurn(false);
      setStatus('error');
      setErrorMessage('Could not establish real-time voice connection to Gemini 4 Hydrogen.');
    };

    ws.onclose = () => {
      if (isMounted && status !== 'error' && status !== 'permission_denied') {
        setIsThinkingTurn(false);
        setStatus('listening');
      }
    };

    return () => {
      isMounted = false;
      if (ws.readyState === WebSocket.OPEN) ws.close();
      if (playerRef.current) {
        playerRef.current.close();
        playerRef.current = null;
      }
      if (inputAnalyserRef.current) {
        try {
          inputAnalyserRef.current.disconnect();
        } catch (e) {}
        inputAnalyserRef.current = null;
      }
      if (inputAudioCtxRef.current) {
        inputAudioCtxRef.current.close();
        inputAudioCtxRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      if (silenceTimeoutRef.current) {
        clearTimeout(silenceTimeoutRef.current);
        silenceTimeoutRef.current = null;
      }
    };
  }, [isOpen, voicePersona]);

  if (!isOpen) return null;

  const toggleMute = () => {
    triggerHaptic(15);
    setIsMuted((prev) => !prev);
  };

  const handleInterrupt = () => {
    triggerHaptic(15);
    if (playerRef.current) playerRef.current.interrupt();
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setIsThinkingTurn(false);
    setStatus('listening');
    setIsHoldingFloor(false);
    userHasSpokenInTurnRef.current = false;
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ interrupt: true }));
    }
  };

  // Manual "I'm Done Speaking" trigger for Push-to-finish mode
  const handleDoneSpeaking = () => {
    triggerHaptic(18);
    setIsHoldingFloor(false);
    userHasSpokenInTurnRef.current = false;
    if (silenceTimeoutRef.current) {
      clearTimeout(silenceTimeoutRef.current);
      silenceTimeoutRef.current = null;
    }
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      setIsThinkingTurn(true);
      wsRef.current.send(JSON.stringify({ endOfTurn: true }));
    }
  };

  const handleEndCall = () => {
    triggerHaptic([20, 20]);
    onClose();
  };

  const handleSendWhisper = (e: React.FormEvent) => {
    e.preventDefault();
    const text = whisperInput.trim();
    if (!text || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    triggerHaptic(12);
    setWhisperInput('');
    setIsThinkingTurn(true);
    setCallTranscript((prev) => [...prev, `You (text): ${text}`]);
    wsRef.current.send(JSON.stringify({ text }));
  };

  const handleCopyTranscript = () => {
    if (callTranscript.length === 0) return;
    triggerHaptic(10);
    navigator.clipboard.writeText(callTranscript.join('\n'));
    setCopiedTranscript(true);
    setTimeout(() => setCopiedTranscript(false), 2000);
  };

  const activeMood = MOODS[currentMood];
  const activePreset = SOUNDSCAPE_PRESETS[currentMood] || SOUNDSCAPE_PRESETS.cheerful;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-2xl p-2 sm:p-4 animate-in fade-in duration-200 select-none">
      <div className="w-full max-w-sm h-full max-h-[96dvh] sm:max-h-[720px] bg-slate-950/80 backdrop-blur-3xl border border-white/15 rounded-3xl shadow-[0_25px_60px_rgba(0,0,0,0.95)] flex flex-col items-center justify-between p-3.5 sm:p-4 relative overflow-hidden">
        {/* Dynamic Canvas Background */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full pointer-events-none opacity-90 transition-opacity duration-300"
        />

        {/* Dark Vignette */}
        <div className="absolute inset-0 bg-radial-gradient from-transparent via-[#050813]/40 to-[#02050c]/85 pointer-events-none" />

        {/* Top Header & Pacing Bar */}
        <div className="w-full shrink-0 space-y-2 z-20">
          {/* Top Header Bar */}
          <div className="w-full flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/80 backdrop-blur-md border border-white/10 text-slate-200 shadow-sm">
              <Radio className="w-3.5 h-3.5 text-pink-400 animate-pulse" />
              <span className="text-[11px] font-bold tracking-tight">Gemini 4 Hydrogen</span>
              <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-pink-500/20 text-pink-300 font-mono">
                {voicePersona}
              </span>
            </div>

            {/* Right Side: Mode Switcher & Top-Right Button for Pace & Heart Resonance */}
            <div className="flex items-center gap-1.5">
              {/* Visual Mode Switcher */}
              <div className="flex items-center p-0.5 rounded-full bg-black/40 backdrop-blur-md border border-white/10">
                <button
                  onClick={() => {
                    triggerHaptic(10);
                    setVisualMode('realistic');
                  }}
                  className={`px-2 py-0.8 rounded-full text-[10px] font-bold transition active:scale-95 ${
                    visualMode === 'realistic'
                      ? 'bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Avatar
                </button>
                <button
                  onClick={() => {
                    triggerHaptic(10);
                    setVisualMode('aurora');
                  }}
                  className={`px-2 py-0.8 rounded-full text-[10px] font-bold transition active:scale-95 ${
                    visualMode === 'aurora'
                      ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Aurora
                </button>
              </div>

              {/* Button on top right hand side: Hides Listening Pace & Gentle Heart Resonance */}
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(10);
                  setShowPacingMenu((prev) => !prev);
                }}
                className={`p-1.5 sm:px-2.5 sm:py-1 rounded-full border transition active:scale-95 flex items-center gap-1 cursor-pointer ${
                  showPacingMenu
                    ? 'bg-gradient-to-r from-pink-500 to-purple-600 text-white border-pink-400 shadow-md shadow-pink-500/25 ring-1 ring-white/30'
                    : 'bg-black/50 text-slate-300 border-white/15 hover:bg-white/10 hover:text-white'
                }`}
                title="Listening Pace & Gentle Heart Resonance Ambience"
              >
                <Sliders className="w-3.5 h-3.5 text-pink-400" />
                <span className="text-[10px] font-bold hidden sm:inline">
                  {showPacingMenu ? 'Close' : 'Pace & Ambience'}
                </span>
              </button>
            </div>
          </div>

          {/* Unified Voice Pacing & Gentle Heart Resonance Panel (Hidden by default, shown by top right button) */}
          {showPacingMenu && (
            <div className="w-full rounded-2xl bg-slate-900/95 backdrop-blur-2xl border border-pink-500/30 p-3 sm:p-3.5 space-y-3 shadow-2xl animate-in slide-in-from-top-2 duration-200">
              {/* Panel Header */}
              <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                  <Sliders className="w-3.5 h-3.5 text-pink-400" />
                  <span>Voice Pacing & Heart Resonance</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPacingMenu(false)}
                  className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer text-xs"
                >
                  ✕
                </button>
              </div>

              {/* 1. Listening Pace & Patience */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <div className="flex items-center gap-1.5 text-slate-200 font-bold">
                    <Clock className="w-3.5 h-3.5 text-pink-400" />
                    <span>Listening Pace</span>
                  </div>
                  <span className="text-[10px] text-pink-300 font-medium">
                    {pacingMode === 'snappy' && '⚡ 0.45s Instant Response'}
                    {pacingMode === 'natural' && '🌸 0.75s Natural Pause'}
                    {pacingMode === 'patient' && '🧘 1.4s Patient Thinking'}
                    {pacingMode === 'push_to_finish' && '👆 Manual Tap When Done'}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {[
                    { id: 'snappy' as TurnPacingMode, label: '⚡ Snappy', sub: '0.45s instant' },
                    { id: 'natural' as TurnPacingMode, label: '🌸 Natural', sub: '0.75s pause' },
                    { id: 'patient' as TurnPacingMode, label: '🧘 Patient', sub: '1.4s wait' },
                    { id: 'push_to_finish' as TurnPacingMode, label: '👆 Manual', sub: 'Tap when done' },
                  ].map((m) => {
                    const isSelected = pacingMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          triggerHaptic(10);
                          setPacingMode(m.id);
                        }}
                        className={`p-2 rounded-xl text-left border transition active:scale-95 cursor-pointer ${
                          isSelected
                            ? 'bg-gradient-to-r from-pink-500/25 to-purple-500/25 border-pink-400 text-white shadow-sm ring-1 ring-pink-500/40'
                            : 'bg-black/40 border-white/10 text-slate-400 hover:text-slate-200 hover:border-white/20'
                        }`}
                      >
                        <div className="text-[10px] font-bold leading-tight">{m.label}</div>
                        <div className="text-[8px] text-slate-400 mt-0.5">{m.sub}</div>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[9px] text-slate-400 leading-snug">
                  Snappy responds right after you pause speaking, giving real-time conversation feel.
                </p>
              </div>

              {/* 2. Gentle Heart Resonance & Soundscape Ambience */}
              <div className="space-y-1.5 pt-2 border-t border-white/10">
                <div className="flex items-center justify-between text-[11px]">
                  <div className="flex items-center gap-1.5 text-slate-200 font-bold">
                    <Heart className="w-3.5 h-3.5 text-pink-400 fill-pink-400" />
                    <span>Gentle Heart Resonance</span>
                  </div>
                  <span className="text-[10px] text-pink-300 font-medium">
                    {isSoundscapeMuted ? 'Muted' : activePreset.name}
                  </span>
                </div>

                <div className="flex items-center justify-between p-2 rounded-xl bg-black/40 border border-white/10">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic(12);
                        setIsSoundscapeMuted((prev) => !prev);
                      }}
                      className={`p-1.5 rounded-lg border transition active:scale-90 cursor-pointer ${
                        isSoundscapeMuted
                          ? 'bg-white/5 border-white/10 text-slate-500'
                          : 'bg-pink-500/25 border-pink-400/40 text-pink-300 shadow-sm'
                      }`}
                      title={isSoundscapeMuted ? 'Unmute Ambient Soundscape' : 'Mute Ambient Soundscape'}
                    >
                      {isSoundscapeMuted ? (
                        <VolumeX className="w-3.5 h-3.5" />
                      ) : (
                        <Music className="w-3.5 h-3.5 animate-pulse text-pink-400" />
                      )}
                    </button>
                    <div className="flex flex-col text-left">
                      <span className="text-[10px] font-extrabold text-white">
                        {activePreset.name}
                      </span>
                      <span className="text-[9px] text-slate-400">
                        {isSoundscapeMuted ? 'Soundscape off' : 'Velvety acoustic bed'}
                      </span>
                    </div>
                  </div>

                  {/* Volume buttons */}
                  <div className="flex items-center gap-1">
                    {[
                      { label: 'Off', val: 0 },
                      { label: 'Soft', val: 0.08 },
                      { label: 'Rich', val: 0.18 },
                    ].map((preset) => {
                      const isCurrent =
                        preset.val === 0
                          ? isSoundscapeMuted || soundscapeVolume === 0
                          : !isSoundscapeMuted && Math.abs(soundscapeVolume - preset.val) < 0.04;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            triggerHaptic(8);
                            if (preset.val === 0) {
                              setIsSoundscapeMuted(true);
                            } else {
                              setIsSoundscapeMuted(false);
                              setSoundscapeVolume(preset.val);
                            }
                          }}
                          className={`px-2 py-1 rounded-md text-[9px] font-bold transition active:scale-95 cursor-pointer ${
                            isCurrent
                              ? 'bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-sm'
                              : 'text-slate-400 hover:text-slate-200 bg-white/5'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Center Presentation Area */}
        <div className="my-auto flex-1 min-h-0 flex flex-col items-center justify-center space-y-2.5 z-20 w-full overflow-hidden">
          {/* Realistic Moving Avatar */}
          {visualMode === 'realistic' && (
            <LilySpeakingAvatar
              status={status}
              speechIntensity={lilySpeechLevel}
              moodEmoji={activeMood.emoji}
              moodLabel={activeMood.label}
              auraGradient={activeMood.auraGradient}
              shadowColor={activeMood.shadowColor}
            />
          )}

          {/* Fluid Aurora Orb */}
          {visualMode === 'aurora' && (
            <div className="relative flex items-center justify-center">
              <div
                className={`w-36 h-36 rounded-full flex items-center justify-center shadow-2xl transition-all duration-300 ${
                  status === 'speaking'
                    ? `bg-gradient-to-tr ${activeMood.auraGradient} shadow-pink-500/60 scale-105`
                    : 'bg-gradient-to-tr from-cyan-400 via-teal-400 to-indigo-600 shadow-cyan-500/50 scale-100'
                }`}
              >
                <div className="w-28 h-28 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center border border-white/20">
                  <span className="text-3xl animate-bounce">{activeMood.emoji}</span>
                </div>
              </div>
            </div>
          )}

          {/* Name & Dynamic Human Status Indicator */}
          <div className="text-center space-y-1.5 z-10 w-full px-2">
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center justify-center gap-2">
              <span>Lily</span>
              <span className="text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-gradient-to-r from-pink-500/20 to-purple-500/20 text-pink-300 border border-pink-500/30 shadow-sm flex items-center gap-1">
                <Heart className="w-3 h-3 text-pink-400 fill-pink-400" />
                Human Companion
              </span>
            </h2>

            {/* Dynamic Status Text with Patience & Gemini 4 Hydrogen Thinking Feedback */}
            <div className="text-xs font-semibold min-h-[24px] flex items-center justify-center">
              {status === 'connecting' && (
                <span className="text-amber-400 animate-pulse">Connecting to Gemini 4 Hydrogen...</span>
              )}

              {isThinkingTurn && status !== 'speaking' && (
                <span className="text-cyan-300 font-bold flex items-center justify-center gap-1.5 bg-cyan-950/50 px-3 py-1 rounded-full border border-cyan-500/40 animate-pulse">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-400 animate-spin" />
                  <span>Gemini 4 Hydrogen thinking...</span>
                </span>
              )}

              {!isThinkingTurn && status === 'listening' && isHoldingFloor && (
                <span className="text-amber-300 font-bold flex items-center justify-center gap-1.5 bg-amber-950/50 px-3 py-1 rounded-full border border-amber-500/40 animate-pulse">
                  <Hourglass className="w-3.5 h-3.5 text-amber-400 animate-spin" />
                  <span>Waiting for you to continue • Take your time...</span>
                </span>
              )}

              {status === 'speaking' && (
                <span className="text-pink-300 font-extrabold flex items-center justify-center gap-1.5 bg-pink-950/40 px-3 py-1 rounded-full border border-pink-500/40">
                  <Volume2 className="w-3.5 h-3.5 text-pink-400 animate-bounce" />
                  <span>Lily speaking • Gemini 4 Hydrogen</span>
                </span>
              )}

              {status === 'muted' && <span className="text-red-400 font-bold">Microphone Muted</span>}

              {status === 'error' && (
                <span className="text-rose-400 flex items-center justify-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> Connection error
                </span>
              )}
            </div>

            {liveCaption && (
              <div className="mx-auto max-w-xs px-3 py-1.5 rounded-xl bg-black/45 border border-white/10 text-[11px] text-slate-200 leading-snug line-clamp-2">
                "{liveCaption}"
              </div>
            )}

            {/* Push-to-finish explicit "Done Speaking" button when in manual mode */}
            {pacingMode === 'push_to_finish' && status === 'listening' && (
              <button
                type="button"
                onClick={handleDoneSpeaking}
                className="mx-auto mt-1 flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-pink-500 via-rose-500 to-purple-600 hover:from-pink-400 hover:to-purple-500 text-white font-syne font-extrabold text-xs shadow-lg shadow-pink-500/30 active:scale-95 transition cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Done Speaking • Lily's Turn</span>
              </button>
            )}
          </div>

          {/* Microphone Permission Recovery Card */}
          {status === 'permission_denied' ? (
            <div className="w-full bg-slate-900/90 backdrop-blur-2xl border border-rose-500/40 rounded-3xl p-5 text-center space-y-4 z-30 shadow-2xl">
              <div className="w-14 h-14 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center mx-auto border border-rose-500/30 shadow-lg shadow-rose-500/20">
                <MicOff className="w-7 h-7 animate-pulse text-rose-300" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-white tracking-tight">
                  Microphone Access Required
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed px-1">
                  Lily needs microphone access for natural real-time voice conversations.
                </p>
              </div>
              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={requestMicrophoneAndConnect}
                  disabled={isRequestingPermission}
                  className="w-full py-3 rounded-2xl bg-gradient-to-r from-pink-500 via-rose-500 to-purple-600 hover:from-pink-400 hover:to-purple-500 text-white text-xs font-bold shadow-lg shadow-pink-500/25 active:scale-95 transition disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Mic className="w-4 h-4" />
                  <span>{isRequestingPermission ? 'Requesting...' : 'Grant Microphone Permission'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleEndCall}
                  className="w-full py-2.5 rounded-2xl bg-white/10 hover:bg-white/15 text-slate-300 text-xs font-medium active:scale-95 transition"
                >
                  Continue in Chat Tab
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Real-time Audio Waveform Visualizer */}
              <div className="w-full max-w-[280px] mx-auto z-10">
                <AudioWaveformVisualizer
                  inputAnalyser={inputAnalyserRef.current}
                  player={playerRef.current}
                  status={status}
                  isMuted={isMuted}
                  moodColor={activeMood.ambientLight}
                  onLilyLevelChange={setLilySpeechLevel}
                  onUserLevelChange={setUserSpeechLevel}
                />
              </div>

              {/* Interactive Mood Selector Pill Strip */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1 max-w-full px-2 z-10">
                {(Object.keys(MOODS) as MoodType[]).map((moodKey) => {
                  const m = MOODS[moodKey];
                  const isSelected = currentMood === moodKey;
                  return (
                    <button
                      key={moodKey}
                      type="button"
                      onClick={() => handleMoodSelect(moodKey)}
                      className={`shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border transition active:scale-95 ${
                        isSelected
                          ? `bg-gradient-to-r ${m.auraGradient} text-white border-white/30 shadow-md`
                          : 'bg-black/40 text-slate-300 border-white/10 hover:bg-white/10'
                      }`}
                    >
                      <span>{m.emoji}</span>
                      <span>{m.label.split('&')[0].trim()}</span>
                    </button>
                  );
                })}
              </div>

            {errorMessage && (
                <div className="px-3.5 py-2 rounded-2xl bg-red-950/70 backdrop-blur-md border border-red-500/40 text-rose-300 text-xs max-w-xs text-center z-10">
                  {errorMessage}
                </div>
              )}
            </>
          )}
        </div>

        {/* Toggleable Live Transcript Drawer (Upgrade #35) */}
        {showTranscript && (
          <div className="w-full mb-2 rounded-2xl bg-slate-900/95 border border-white/15 p-3 space-y-2 max-h-40 overflow-y-auto z-30 shadow-xl animate-in fade-in">
            <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
              <span className="text-[11px] font-bold text-cyan-300 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" />
                Live Call Transcript ({callTranscript.length})
              </span>
              <div className="flex items-center gap-1.5">
                {callTranscript.length > 0 && (
                  <button
                    type="button"
                    onClick={handleCopyTranscript}
                    className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[10px] text-white flex items-center gap-1 cursor-pointer"
                  >
                    {copiedTranscript ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedTranscript ? 'Copied' : 'Copy'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowTranscript(false)}
                  className="p-0.5 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            {callTranscript.length === 0 ? (
              <p className="text-[11px] text-slate-400 text-center py-2">
                Speak or send a silent whisper below to start your live transcript.
              </p>
            ) : (
              <div className="space-y-1 text-[11px] text-slate-200 leading-snug">
                {callTranscript.map((line, i) => (
                  <p
                    key={i}
                    className={`px-2 py-1 rounded-lg ${
                      line.startsWith('You (text):')
                        ? 'bg-pink-500/15 text-pink-200 border border-pink-500/20'
                        : 'bg-white/5 text-slate-200'
                    }`}
                  >
                    {line.startsWith('You (text):') ? line : `Lily: ${line}`}
                  </p>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Silent Whisper Text Input while Muted or in Noisy Spaces (Upgrade #34) */}
        <form onSubmit={handleSendWhisper} className="w-full shrink-0 flex items-center gap-1.5 mb-2 z-20">
          <button
            type="button"
            onClick={() => {
              triggerHaptic(8);
              setShowTranscript((prev) => !prev);
            }}
            className={`p-2 rounded-xl border text-xs transition cursor-pointer shrink-0 ${
              showTranscript
                ? 'bg-cyan-500/25 border-cyan-400/50 text-cyan-200'
                : 'bg-black/40 border-white/10 text-slate-300 hover:text-white'
            }`}
            title="Toggle Call Transcript Drawer"
          >
            <MessageSquare className="w-4 h-4" />
          </button>
          <input
            type="text"
            value={whisperInput}
            onChange={(e) => setWhisperInput(e.target.value)}
            placeholder="Silent whisper to Lily (type while muted)..."
            className="flex-1 min-w-0 px-3 py-1.5 rounded-xl bg-black/50 border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-pink-400"
          />
          <button
            type="submit"
            disabled={!whisperInput.trim()}
            className="px-3 py-1.5 rounded-xl bg-pink-500 hover:bg-pink-400 text-white text-xs font-bold disabled:opacity-35 transition cursor-pointer shrink-0"
            title="Send silent message"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>

        {/* Bottom Call Controls */}
        <div className="w-full shrink-0 flex items-center justify-around z-20 pt-2.5 sm:pt-3 border-t border-white/10">
          {/* Mute Button */}
          <button
            onClick={toggleMute}
            className={`p-3.5 rounded-full border transition active:scale-90 ${
              isMuted
                ? 'bg-red-500/25 text-red-400 border-red-500/40 shadow-lg shadow-red-500/20'
                : 'bg-white/10 text-slate-200 border-white/15 hover:bg-white/15'
            }`}
            title={isMuted ? 'Unmute microphone' : 'Mute microphone'}
          >
            {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          {/* Interrupt Button (When Lily is speaking) */}
          {status === 'speaking' && (
            <button
              onClick={handleInterrupt}
              className="px-4 py-2.5 rounded-full bg-white/15 hover:bg-white/25 text-xs text-pink-300 border border-pink-400/40 font-bold active:scale-95 transition shadow-sm backdrop-blur-md"
            >
              Interrupt Lily
            </button>
          )}

          {/* Save Call Transcript to Chat */}
          {onSaveTranscriptToChat && callTranscript.length > 0 && status !== 'speaking' && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic(15);
                const formatted = callTranscript.map((t, idx) => `${idx + 1}. "${t}"`).join('\n');
                onSaveTranscriptToChat(`Here is what we just discussed on our Live Voice call:\n\n${formatted}\n\nCan you summarize key takeaways or action items?`);
                setCallTranscript([]);
                onClose();
              }}
              className="px-3.5 py-2.5 rounded-full bg-cyan-500/20 hover:bg-cyan-500/30 text-[11px] text-cyan-200 border border-cyan-400/40 font-bold active:scale-95 transition backdrop-blur-md flex items-center gap-1.5 cursor-pointer"
              title="Save spoken call notes to Assistant Chat"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Save Call ({callTranscript.length})</span>
            </button>
          )}

          {/* End Call Button */}
          <button
            onClick={handleEndCall}
            className="p-3.5 rounded-full bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white shadow-xl shadow-red-600/40 active:scale-90 transition border border-red-400/30"
            title="End voice call"
          >
            <PhoneOff className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
