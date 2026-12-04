import React, { useEffect, useRef } from 'react';
import { LiveAudioPlayer } from '../utils/audioStream';
import { Mic, Volume2, Radio } from 'lucide-react';

interface AudioWaveformVisualizerProps {
  inputAnalyser: AnalyserNode | null;
  player: LiveAudioPlayer | null;
  status: 'connecting' | 'listening' | 'speaking' | 'muted' | 'error' | 'permission_denied';
  isMuted: boolean;
  moodColor: string;
  onLilyLevelChange?: (level: number) => void;
  onUserLevelChange?: (level: number) => void;
}

export const AudioWaveformVisualizer: React.FC<AudioWaveformVisualizerProps> = ({
  inputAnalyser,
  player,
  status,
  isMuted,
  moodColor,
  onLilyLevelChange,
  onUserLevelChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // Smooth lerped bar values (32 frequency bars)
  const smoothedBarsRef = useRef<number[]>(new Array(32).fill(4));
  const activeLevelRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const barCount = 28;
    const freqBuffer = new Uint8Array(64);
    const timeBuffer = new Uint8Array(128);
    let time = 0;

    const render = () => {
      time += 0.04;
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;

      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      let targetLevel = 0;
      let isSourceActive = false;
      const isLilySpeaking = status === 'speaking' && player;
      const isUserSpeaking = status === 'listening' && inputAnalyser && !isMuted;

      if (isLilySpeaking) {
        player.getByteFrequencyData(freqBuffer);
        player.getByteTimeDomainData(timeBuffer);
        let sum = 0;
        for (let i = 0; i < 32; i++) {
          sum += freqBuffer[i];
        }
        targetLevel = Math.min(1, (sum / 32) / 110);
        isSourceActive = targetLevel > 0.04;
        onLilyLevelChange?.(targetLevel);
      } else if (isUserSpeaking) {
        inputAnalyser.getByteFrequencyData(freqBuffer as any);
        inputAnalyser.getByteTimeDomainData(timeBuffer as any);
        let sum = 0;
        for (let i = 0; i < 32; i++) {
          sum += freqBuffer[i];
        }
        targetLevel = Math.min(1, (sum / 32) / 90);
        isSourceActive = targetLevel > 0.04;
        onUserLevelChange?.(targetLevel);
      } else {
        onLilyLevelChange?.(0);
        onUserLevelChange?.(0);
      }

      // Smooth interpolation of level
      activeLevelRef.current += (targetLevel - activeLevelRef.current) * 0.28;
      const smoothedLevel = activeLevelRef.current;

      // Draw background glow track
      const barSpacing = w / (barCount + 1);
      const barWidth = Math.max(3, Math.min(5, barSpacing * 0.55));
      const centerY = h * 0.5;

      // Draw 28 mirrored vertical audio spectrum bars
      for (let i = 0; i < barCount; i++) {
        // Map bar index to frequency bin with natural human voice emphasis
        const freqIndex = Math.floor((i / barCount) * 26);
        const rawFreq = freqBuffer[freqIndex] || 0;
        
        // Target height calculation
        let targetHeight = 4;
        if (isSourceActive) {
          // Dynamic active height
          const freqNorm = rawFreq / 255;
          targetHeight = 5 + freqNorm * (h * 0.82) * (0.4 + smoothedLevel * 0.7);
        } else {
          // Resting serene ripple wave
          const wavePhase = Math.sin(time * 1.8 + i * 0.35);
          targetHeight = 4 + Math.max(0, wavePhase * 3.5);
        }

        // Smooth bar height lerp
        smoothedBarsRef.current[i] =
          smoothedBarsRef.current[i] + (targetHeight - smoothedBarsRef.current[i]) * 0.32;
        const barH = smoothedBarsRef.current[i];

        const x = barSpacing * (i + 1) - barWidth / 2;
        const yTop = centerY - barH / 2;

        // Gradient styling depending on speech source
        const grad = ctx.createLinearGradient(0, yTop, 0, yTop + barH);
        if (isLilySpeaking) {
          grad.addColorStop(0, '#f472b6'); // Pink 400
          grad.addColorStop(0.5, '#c084fc'); // Purple 400
          grad.addColorStop(1, '#67e8f9'); // Cyan 300
        } else if (isUserSpeaking && smoothedLevel > 0.03) {
          grad.addColorStop(0, '#22d3ee'); // Cyan 400
          grad.addColorStop(0.5, '#34d399'); // Emerald 400
          grad.addColorStop(1, '#06b6d4'); // Cyan 500
        } else {
          grad.addColorStop(0, 'rgba(255, 255, 255, 0.35)');
          grad.addColorStop(1, 'rgba(255, 255, 255, 0.12)');
        }

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(x, yTop, barWidth, barH, barWidth / 2);
        ctx.fill();

        // Subtle glow on highest speaking frequencies
        if (isSourceActive && smoothedBarsRef.current[i] > h * 0.45) {
          ctx.save();
          ctx.shadowColor = isLilySpeaking ? 'rgba(244, 114, 182, 0.6)' : 'rgba(34, 211, 238, 0.6)';
          ctx.shadowBlur = 6;
          ctx.fillStyle = isLilySpeaking ? '#f9a8d4' : '#67e8f9';
          ctx.beginPath();
          ctx.arc(x + barWidth / 2, yTop, 1.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Draw continuous oscilloscope sine wave line through center
      ctx.beginPath();
      ctx.lineWidth = 1.5;
      const strokeGrad = ctx.createLinearGradient(0, 0, w, 0);
      if (isLilySpeaking) {
        strokeGrad.addColorStop(0, 'rgba(244, 114, 182, 0.2)');
        strokeGrad.addColorStop(0.5, 'rgba(244, 114, 182, 0.9)');
        strokeGrad.addColorStop(1, 'rgba(192, 132, 252, 0.2)');
      } else if (isUserSpeaking && smoothedLevel > 0.03) {
        strokeGrad.addColorStop(0, 'rgba(34, 211, 238, 0.2)');
        strokeGrad.addColorStop(0.5, 'rgba(52, 211, 153, 0.9)');
        strokeGrad.addColorStop(1, 'rgba(34, 211, 238, 0.2)');
      } else {
        strokeGrad.addColorStop(0, 'rgba(255, 255, 255, 0.05)');
        strokeGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.25)');
        strokeGrad.addColorStop(1, 'rgba(255, 255, 255, 0.05)');
      }
      ctx.strokeStyle = strokeGrad;

      for (let x = 0; x < w; x += 4) {
        let waveY = centerY;
        if (isSourceActive) {
          const sampleIdx = Math.floor((x / w) * timeBuffer.length);
          const rawAmp = (timeBuffer[sampleIdx] - 128) / 128;
          waveY = centerY + rawAmp * (h * 0.35) * smoothedLevel;
        } else {
          waveY = centerY + Math.sin(x * 0.04 + time * 2) * 2;
        }

        if (x === 0) {
          ctx.moveTo(x, waveY);
        } else {
          ctx.lineTo(x, waveY);
        }
      }
      ctx.stroke();

      ctx.restore();
      animFrameRef.current = requestAnimationFrame(render);
    };

    animFrameRef.current = requestAnimationFrame(render);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [inputAnalyser, player, status, isMuted, moodColor, onLilyLevelChange, onUserLevelChange]);

  return (
    <div className="w-full flex flex-col items-center gap-1.5 z-20">
      {/* Real-time Waveform Canvas */}
      <div className="w-full h-11 px-3 py-1 bg-black/45 backdrop-blur-md rounded-2xl border border-white/10 flex items-center justify-center relative overflow-hidden shadow-inner">
        <canvas
          ref={canvasRef}
          className="w-full h-full block"
          style={{ width: '100%', height: '100%' }}
        />
        {/* Subtle Edge Vignette */}
        <div className="absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-black/60 to-transparent pointer-events-none" />
        <div className="absolute inset-y-0 right-0 w-4 bg-gradient-to-l from-black/60 to-transparent pointer-events-none" />
      </div>

      {/* Real-time Voice State & Waveform Status Label */}
      <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-tight">
        {status === 'speaking' ? (
          <span className="flex items-center gap-1.5 text-pink-300 animate-pulse">
            <Volume2 className="w-3.5 h-3.5 text-pink-400" />
            <span>Lily is speaking</span>
          </span>
        ) : status === 'listening' ? (
          isMuted ? (
            <span className="text-red-400 flex items-center gap-1">
              <span>Microphone muted</span>
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-cyan-300">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
              <span>Mic synced • speak freely</span>
            </span>
          )
        ) : status === 'connecting' ? (
          <span className="text-amber-300/80 flex items-center gap-1">
            <Radio className="w-3 h-3 animate-spin" />
            <span>Connecting audio stream...</span>
          </span>
        ) : null}
      </div>
    </div>
  );
};
