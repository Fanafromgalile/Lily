import React from 'react';

interface LilySpeakingAvatarProps {
  status: 'connecting' | 'listening' | 'speaking' | 'muted' | 'error' | 'permission_denied';
  speechIntensity: number; // 0 to 1 real-time voice audio level
  moodEmoji: string;
  moodLabel: string;
  auraGradient: string;
  shadowColor: string;
}

export const LilySpeakingAvatar: React.FC<LilySpeakingAvatarProps> = ({
  status,
  speechIntensity,
  moodEmoji,
  moodLabel,
  auraGradient,
  shadowColor,
}) => {
  const isSpeaking = status === 'speaking';

  return (
    <div className="relative flex items-center justify-center select-none">
      {/* Contained, Stationary Mood Halo Rings (glow light without moving the picture) */}
      <div
        className={`absolute -inset-3.5 rounded-full border pointer-events-none transition-opacity duration-300 ${
          isSpeaking
            ? 'border-pink-500/40 opacity-70'
            : 'border-white/10 opacity-25'
        }`}
        style={{
          boxShadow: isSpeaking
            ? `0 0 35px 6px rgba(244, 114, 182, ${0.25 + speechIntensity * 0.35})`
            : undefined,
        }}
      />
      <div
        className={`absolute -inset-1.5 rounded-full border pointer-events-none transition-opacity duration-300 ${
          isSpeaking
            ? 'border-purple-400/50 opacity-80'
            : 'border-white/15 opacity-35'
        }`}
      />

      {/* Main Avatar Container - Completely Stationary (No movement or scaling) */}
      <div
        className={`w-38 h-38 sm:w-44 sm:h-44 rounded-full p-1.5 transition-colors duration-300 shadow-2xl relative bg-gradient-to-tr ${auraGradient} ${shadowColor}`}
      >
        <div className="w-full h-full rounded-full overflow-hidden relative border-2 border-slate-950 bg-slate-950 shadow-inner">
          {/* Base Real Photo of Lily - Completely Static without any transformation or distortion */}
          <img
            src="/lily-avatar.jpg"
            alt="Lily AI"
            className="w-full h-full object-cover select-none pointer-events-none"
          />

          {/* Subtle static rim light highlight */}
          <div
            className={`absolute inset-0 bg-gradient-to-t pointer-events-none transition-opacity duration-300 ${
              isSpeaking
                ? 'from-pink-500/20 via-transparent to-purple-500/10 opacity-100'
                : 'from-slate-950/30 via-transparent to-transparent opacity-60'
            }`}
          />
        </div>

        {/* Reaction Mood Badge on Avatar Rim - Stationary */}
        <div
          className="absolute -bottom-2 right-1.5 px-2.5 py-1 rounded-full bg-slate-900/95 backdrop-blur-md border border-white/20 shadow-lg flex items-center gap-1.5 text-xs text-white z-30"
          title={`Lily's active reaction: ${moodLabel}`}
        >
          <span className="text-sm">{moodEmoji}</span>
          <span className="text-[10px] font-bold tracking-tight bg-gradient-to-r from-pink-300 via-rose-200 to-purple-200 bg-clip-text text-transparent">
            {moodLabel.split('&')[0].trim()}
          </span>
        </div>
      </div>
    </div>
  );
};

