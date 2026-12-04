import React, { useState, useEffect } from 'react';
import {
  Battery,
  BatteryCharging,
  Wifi,
  WifiOff,
  Download,
  Sparkles,
  CheckCircle2,
  Radio,
  QrCode,
  Menu,
  Command,
} from 'lucide-react';
import { DeviceInfo } from '../types';

interface AndroidStatusBarProps {
  deviceInfo: DeviceInfo;
  isInstallable: boolean;
  isInstalled: boolean;
  onOpenInstallModal: () => void;
  onOpenLiveVoice: () => void;
  onOpenQRModal: () => void;
  onToggleSidebar?: () => void;
  onOpenCommandPalette?: () => void;
}

export const AndroidStatusBar: React.FC<AndroidStatusBarProps> = ({
  deviceInfo,
  isInstallable,
  isInstalled,
  onOpenInstallModal,
  onOpenLiveVoice,
  onOpenQRModal,
  onToggleSidebar,
  onOpenCommandPalette,
}) => {
  const [currentTime, setCurrentTime] = useState('');

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 10000);
    return () => clearInterval(timer);
  }, []);

  const batLevel = deviceInfo.batteryLevel ?? 88;

  return (
    <header className="shrink-0 w-full z-40 bg-[var(--bg)] border-b border-[var(--border)] px-3 sm:px-6 py-2.5 flex items-center justify-between text-xs select-none">
      {/* Mobile brand, sidebar toggle & Status Meta */}
      <div className="flex items-center gap-2.5 sm:gap-4">
        {/* Mobile menu toggle & brand */}
        <div className="flex md:hidden items-center gap-2">
          {onToggleSidebar && (
            <button
              onClick={onToggleSidebar}
              className="p-1 rounded-lg text-[rgba(240,240,250,0.7)] hover:text-[#f0f0f2] hover:bg-[rgba(240,240,250,0.08)] active:scale-95 transition cursor-pointer"
              title="Toggle Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}
          <img
            src="/lily-avatar.jpg"
            alt="Lily"
            className="w-7 h-7 rounded-lg object-cover border border-[#ff4d94]"
          />
          <span className="font-syne font-extrabold text-sm tracking-tight text-[#f0f0f2]">
            LILY
          </span>
        </div>

        {/* Status Bar Indicators (JetBrains Mono) */}
        <div className="hidden sm:flex items-center gap-3 md:gap-4 font-jetbrains text-[11px] text-[rgba(240,240,250,0.6)]">
          <div className="flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                deviceInfo.isOnline ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-amber-400'
              } animate-pulse`}
            />
            <span className="text-[#f0f0f2] font-semibold">
              {deviceInfo.isOnline ? 'SYS_ONLINE' : 'SYS_OFFLINE'}
            </span>
            <span className="text-[rgba(240,240,250,0.4)]">// 118ms</span>
          </div>

          <div className="hidden lg:flex items-center gap-1.5 text-[rgba(240,240,250,0.6)]">
            <span className="text-[rgba(240,240,250,0.3)]">|</span>
            <span>MODEL:</span>
            <span className="text-[#ff4d94] font-medium">GEMINI-4-HYDROGEN</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[rgba(240,240,250,0.3)]">|</span>
            <span>BATT:</span>
            <span className="text-[#f0f0f2]">{batLevel}%</span>
            {deviceInfo.isCharging ? (
              <span className="text-emerald-400 font-semibold">[CHARGING]</span>
            ) : (
              <span className="text-[rgba(240,240,250,0.4)]">[DISCHARGING]</span>
            )}
          </div>
        </div>
      </div>

      {/* Header Action Buttons */}
      <div className="flex items-center gap-2">
        {onOpenCommandPalette && (
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="flex items-center gap-1 px-2 py-1.5 rounded-lg bg-[rgba(240,240,250,0.06)] hover:bg-[rgba(240,240,250,0.14)] border border-[rgba(240,240,250,0.12)] text-[rgba(240,240,250,0.85)] font-jetbrains text-[11px] active:scale-95 transition cursor-pointer"
            title="Quick Command Palette (Ctrl+K / Cmd+K)"
          >
            <Command className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">⌘K</span>
          </button>
        )}

        {/* Live Call Button */}
        <button
          onClick={onOpenLiveVoice}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#ff4d94] hover:bg-[#ff3385] text-[#0c0c0e] font-syne font-extrabold text-xs uppercase tracking-wider active:scale-95 transition shadow-sm cursor-pointer"
          title="Start real-time voice call with Lily (Gemini 4 Hydrogen)"
        >
          <Radio className="w-3.5 h-3.5 animate-pulse" />
          <span>Live Call</span>
        </button>

        {/* QR Code Install Button */}
        <button
          onClick={onOpenQRModal}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[rgba(240,240,250,0.08)] hover:bg-[rgba(240,240,250,0.14)] border border-[rgba(240,240,250,0.12)] text-[#f0f0f2] font-space text-xs active:scale-95 transition cursor-pointer"
          title="Scan QR Code to install on Android"
        >
          <QrCode className="w-3.5 h-3.5 text-[#ff4d94]" />
          <span className="hidden xs:inline">QR Code</span>
        </button>

        {/* Install Button for Android */}
        {!isInstalled && (
          <button
            onClick={onOpenInstallModal}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-space text-xs active:scale-95 transition cursor-pointer"
            title="Install Lily APK / WebAPK on Android"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Install APK</span>
          </button>
        )}
      </div>
    </header>
  );
};
